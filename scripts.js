// Variables globales
let currentUser = null;
let userId2 = null;

// Elementos DOM
const sections = {
    login: document.getElementById('login-section'),
    client: document.getElementById('client-section'),
    technician: document.getElementById('technician-section'),
    admin: document.getElementById('admin-section')
};

// Mostrar sección
function showSection(sectionName) {
    Object.values(sections).forEach(section => {
        if (section) section.classList.remove('active-section');
    });
    if (sections[sectionName]) {
        sections[sectionName].classList.add('active-section');
    }
    
    // Añadir o quitar clase al body para el estilo de login
    if (sectionName === 'login') {
        document.body.classList.add('login-active');
    } else {
        document.body.classList.remove('login-active');
    }
}

// Función genérica para cargar datos desde la API
async function loadData(endpoint, elementId, rowTemplate) {
    try {
        const response = await fetch(`http://127.0.0.1:5000/api/${endpoint}?userIDValue=${encodeURIComponent(userId2)}`);
        const data = await response.json();
        
        if (data.success) {
            const items = data[endpoint.split('/')[0]] || data[endpoint] || data.reparaciones || data.usuarios || data.clientes;
            const listElement = document.getElementById(elementId);
            listElement.innerHTML = "";
            
            if (!items || items.length === 0) {
                listElement.innerHTML = '<tr><td colspan="6" style="text-align: center;">No hay datos registrados</td></tr>';
                return;
            }
            
            items.forEach(item => {
                const row = document.createElement('tr');
                row.innerHTML = rowTemplate(item);
                listElement.appendChild(row);
            });
            
            // Agregar event listeners específicos si es necesario
            if (elementId === 'Tabla_usuarios') {
                addUserDeleteListeners();
            } else if (elementId === 'admin-tabla_reparaciones') {
                addRepairDeleteListeners();
                addAdminViewListeners(); // Añadido para botones Ver en admin
            } else if (elementId === 'tabla_reparaciones') {
                addRepairUpdateListeners();
                addTechnicianViewListeners(); // Añadido para botones Ver en técnico
            } else if (elementId === 'client-repairs-table') {
                addClientRepairViewListeners();
            }
        } else {
            console.error(`Error al cargar ${endpoint}:`, data.message);
            document.getElementById(elementId).innerHTML = '<tr><td colspan="6" style="text-align: center;">Error al cargar datos</td></tr>';
        }
    } catch (error) {
        console.error(`Error cargando ${endpoint}:`, error);
        document.getElementById(elementId).innerHTML = '<tr><td colspan="6" style="text-align: center;">Error de conexión</td></tr>';
    }
}

// Plantillas para las filas de cada tabla
const rowTemplates = {
    usuarios: (user) => `
        <td>${user.id}</td>
        <td>${user.email}</td>
        <td>${user.nombre}</td>
        <td>${user.tipo}</td>
        <td>${user.fecha_creacion}</td>
        <td><button class="btn delete-user-btn" data-id="${user.id}">Eliminar</button></td>
    `,
    
    reparacionesAdmin: (repair) => `
        <td>${repair.id}</td>
        <td>${repair.numero_seguimiento}</td>
        <td>${repair.producto}</td>
        <td>${repair.nombre_cliente || 'No asignado'}</td>
        <td><span class="status-badge ${repair.estado || 'pending'}">${getStatusText(repair.estado || 'pending')}</span></td>
        <td>
            <button class="btn view-btn" data-id="${repair.id}">Ver</button>
            <button class="btn delete-repair-btn" data-id="${repair.id}">Eliminar</button>
        </td>
    `,
    
    reparacionesTechnician: (repair) => `
        <td>${repair.numero_seguimiento}</td>
        <td>${repair.producto}</td>
        <td>${repair.modelo}</td>
        <td>${repair.problema}</td>
        <td><span class="status-badge ${repair.estado || 'pending'}">${getStatusText(repair.estado || 'pending')}</span></td>
        <td>
            <button class="btn view-btn" data-id="${repair.id}">Ver</button>
            <button class="btn btn-primary update-btn" data-id="${repair.id}">Actualizar</button>
        </td>
    `,
    
    reparacionesClient: (repair) => `
        <td>${repair.numero_seguimiento}</td>
        <td>${repair.producto}</td>
        <td>${repair.modelo}</td>
        <td>${repair.problema}</td>
        <td><span class="status-badge ${repair.estado || 'pending'}">${getStatusText(repair.estado || 'pending')}</span></td>
        <td>${repair.fecha_ingreso}</td>
        <td>
            <button class="btn btn-primary view-repair-btn" data-id="${repair.id}">Ver Detalles</button>
        </td>
    `
};

// Funciones para agregar event listeners
function addUserDeleteListeners() {
    document.querySelectorAll('.delete-user-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const userId = btn.getAttribute('data-id');
            if (confirm('¿Está seguro de que desea eliminar este usuario?')) {
                try {
                    const response = await fetch(`http://127.0.0.1:5000/api/usuarios/${userId}`, {
                        method: 'DELETE',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userIDValue: userId2 })
                    });
                    const data = await response.json();
                    alert(data.message);
                    if (data.success) {
                        loadAdminData();
                    }
                } catch (error) {
                    alert('Error eliminando usuario');
                }
            }
        });
    });
}

function addRepairDeleteListeners() {
    document.querySelectorAll('.delete-repair-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const repairId = btn.getAttribute('data-id');
            if (confirm('¿Está seguro de que desea eliminar esta reparación?')) {
                try {
                    const response = await fetch(`http://127.0.0.1:5000/api/reparaciones/${repairId}`, {
                        method: 'DELETE',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userIDValue: userId2 })
                    });
                    const data = await response.json();
                    alert(data.message);
                    if (data.success) {
                        loadAdminData();
                    }
                } catch (error) {
                    alert('Error eliminando reparación');
                }
            }
        });
    });
}

// Función para manejar los botones "Ver" en el panel de admin
function addAdminViewListeners() {
    document.querySelectorAll('#admin-tabla_reparaciones .view-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const repairId = btn.getAttribute('data-id');
            try {
                const response = await fetch(`http://127.0.0.1:5000/api/reparaciones/id/${repairId}?userIDValue=${encodeURIComponent(userId2)}`);
                const data = await response.json();
                
                if (data.success) {
                    showAdminRepairDetails(data.reparacion);
                } else {
                    alert('Error al cargar los detalles: ' + data.message);
                }
            } catch (error) {
                alert('Error de conexión');
            }
        });
    });
}

// Función para manejar los botones "Ver" en el panel de técnico
function addTechnicianViewListeners() {
    document.querySelectorAll('#tabla_reparaciones .view-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const repairId = btn.getAttribute('data-id');
            try {
                const response = await fetch(`http://127.0.0.1:5000/api/reparaciones/id/${repairId}?userIDValue=${encodeURIComponent(userId2)}`);
                const data = await response.json();
                
                if (data.success) {
                    showTechnicianRepairDetails(data.reparacion);
                } else {
                    alert('Error al cargar los detalles: ' + data.message);
                }
            } catch (error) {
                alert('Error de conexión');
            }
        });
    });
}

function addRepairUpdateListeners() {
    document.querySelectorAll('.update-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const repairId = btn.getAttribute('data-id');
            showUpdateRepairForm(repairId);
        });
    });
}

function addClientRepairViewListeners() {
    document.querySelectorAll('.view-repair-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const repairId = btn.getAttribute('data-id');
            try {
                const response = await fetch(`http://127.0.0.1:5000/api/reparaciones/id/${repairId}?userIDValue=${encodeURIComponent(userId2)}`);
                const data = await response.json();
                
                if (data.success) {
                    showRepairDetails(data.reparacion);
                } else {
                    alert('Error al cargar los detalles: ' + data.message);
                }
            } catch (error) {
                alert('Error de conexión');
            }
        });
    });
}

// Login
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const response = await fetch('http://127.0.0.1:5000/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        console.log("Datos recibidos después del login");
        console.log(data.user.id);
        userId2 = data.user.id;
        if (data.success) {
            currentUser = data.user;
            updateNavigation();
            if (currentUser.tipo === 'client') {
                showSection('client');
                loadClientRepairs(); // Cargar reparaciones del cliente
            } else if (currentUser.tipo === 'technician') {
                showSection('technician');
                loadTechnicianRepairs();
                loadClientes('nuevo-cliente'); // Precargar clientes para el select
            } else if (currentUser.tipo === 'admin') {
                showSection('admin');
                loadAdminData();
                loadClientes('nuevo-cliente-admin'); // Precargar clientes para el select
            }
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        alert('Error de conexión');
    }
});

// Logout
document.getElementById('logout-btn').addEventListener('click', async () => {
    try {
        await fetch('http://127.0.0.1:5000/api/logout', { method: 'POST' });
        currentUser = null;
        updateNavigation();
        showSection('login');
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
    }
});

// Mostrar formulario para crear cuenta de cliente
document.getElementById('btn-crear-cuenta').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('crear-cuenta-form').style.display = 'block';
});

// Cancelar creación de cuenta de cliente
document.getElementById('cancel-create-client').addEventListener('click', () => {
    document.getElementById('crear-cuenta-form').style.display = 'none';
});

// Crear cuenta de cliente
document.getElementById('create-client-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('nuevo-email-cliente').value;
    const password = document.getElementById('nuevo-password-cliente').value;
    const nombre = document.getElementById('nuevo-nombre-cliente').value;
    
    try {
        const response = await fetch('http://127.0.0.1:5000/api/usuarios', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, nombre, tipo: 'client' })
        });
        
        const data = await response.json();
        alert(data.message);
        if (data.success) {
            document.getElementById('create-client-form').reset();
            document.getElementById('crear-cuenta-form').style.display = 'none';
        }
    } catch (error) {
        alert('Error creando usuario');
    }
});

// Mostrar formulario para nueva reparación (técnico)
document.getElementById('btn-nueva-reparacion').addEventListener('click', () => {
    document.getElementById('nueva-reparacion-form').style.display = 'block';
    loadClientes('nuevo-cliente');
});

// Cancelar creación de reparación (técnico)
document.getElementById('cancel-create').addEventListener('click', () => {
    document.getElementById('nueva-reparacion-form').style.display = 'none';
});

// Crear reparación (técnico) - MODIFICADO para número automático
document.getElementById('create-repair-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const producto = document.getElementById('nuevo-producto').value;
    const modelo = document.getElementById('nuevo-modelo').value;
    const problema = document.getElementById('nuevo-problema').value;
    let cliente_id = document.getElementById('nuevo-cliente').value;
    
    // Si el campo está vacío, enviar null
    if (cliente_id === '') {
        cliente_id = null;
    }
    
    try {
        const response = await fetch('http://127.0.0.1:5000/api/reparaciones', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                producto, 
                modelo, 
                problema, 
                cliente_id,
                userIDValue: userId2
            })
        });
        
        const data = await response.json();
        alert(data.message + '. Número de seguimiento: ' + data.numero_seguimiento);
        if (data.success) {
            document.getElementById('create-repair-form').reset();
            document.getElementById('nueva-reparacion-form').style.display = 'none';
            loadTechnicianRepairs();
        }
    } catch (error) {
        alert('Error creando reparación: ' + error.message);
    }
});

// Mostrar formulario para nueva reparación (admin)
document.getElementById('btn-nueva-reparacion-admin').addEventListener('click', () => {
    document.getElementById('nueva-reparacion-admin-form').style.display = 'block';
    loadClientes('nuevo-cliente-admin');
});

// Cancelar creación de reparación (admin)
document.getElementById('cancel-create-admin').addEventListener('click', () => {
    document.getElementById('nueva-reparacion-admin-form').style.display = 'none';
});

// Crear reparación (admin) - MODIFICADO para número automático
document.getElementById('create-repair-admin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const producto = document.getElementById('nuevo-producto-admin').value;
    const modelo = document.getElementById('nuevo-modelo-admin').value;
    const problema = document.getElementById('nuevo-problema-admin').value;
    let cliente_id = document.getElementById('nuevo-cliente-admin').value;
    
    // Si el campo está vacío, enviar null
    if (cliente_id === '') {
        cliente_id = null;
    }
    
    try {
        const response = await fetch('http://127.0.0.1:5000/api/reparaciones', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                producto, 
                modelo, 
                problema, 
                cliente_id,
                userIDValue: userId2
            })
        });
        
        const data = await response.json();
        alert(data.message + '. Número de seguimiento: ' + data.numero_seguimiento);
        if (data.success) {
            document.getElementById('create-repair-admin-form').reset();
            document.getElementById('nueva-reparacion-admin-form').style.display = 'none';
            loadAdminData();
        }
    } catch (error) {
        alert('Error creando reparación: ' + error.message);
    }
});

// Mostrar formulario para nuevo usuario
document.getElementById('btn-nuevo-usuario').addEventListener('click', () => {
    document.getElementById('nuevo-usuario-form').style.display = 'block';
});

// Cancelar creación de usuario
document.getElementById('cancel-user').addEventListener('click', () => {
    document.getElementById('nuevo-usuario-form').style.display = 'none';
});

// Crear usuario
document.getElementById('create-user-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('nuevo-email').value;
    const password = document.getElementById('nuevo-password').value;
    const nombre = document.getElementById('nuevo-nombre').value;
    const tipo = document.getElementById('nuevo-tipo').value;
    
    try {
        const response = await fetch('http://127.0.0.1:5000/api/usuarios', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, nombre, tipo })
        });
        
        const data = await response.json();
        alert(data.message);
        if (data.success) {
            document.getElementById('create-user-form').reset();
            document.getElementById('nuevo-usuario-form').style.display = 'none';
            loadAdminData();
        }
    } catch (error) {
        alert('Error creando usuario');
    }
});

// Cargar clientes en un select
async function loadClientes(selectId) {
    try {
        const response = await fetch(`http://127.0.0.1:5000/api/usuarios/clientes?userIDValue=${encodeURIComponent(userId2)}`);
        const data = await response.json();
        
        if (data.success) {
            const select = document.getElementById(selectId);
            // Limpiar todas las opciones excepto la primera
            while (select.options.length > 1) {
                select.remove(1);
            }
            
            // Añadir clientes
            data.clientes.forEach(cliente => {
                const option = document.createElement('option');
                option.value = cliente.id;
                option.textContent = `${cliente.nombre} (${cliente.email})`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error cargando clientes:', error);
        // Crear opción de error
        const select = document.getElementById(selectId);
        const option = document.createElement('option');
        option.value = '';
        option.textContent = 'Error cargando clientes';
        if (select.options.length === 1) {
            select.appendChild(option);
        }
    }
}

// Cargar reparaciones para cliente
async function loadClientRepairs() {
    await loadData('reparaciones/cliente', 'client-repairs-table', rowTemplates.reparacionesClient);
}

// Cargar reparaciones para técnico
async function loadTechnicianRepairs() {
    await loadData('reparaciones', 'tabla_reparaciones', rowTemplates.reparacionesTechnician);
}

// Cargar datos de admin
async function loadAdminData() {
    await loadData('usuarios', 'Tabla_usuarios', rowTemplates.usuarios);
    await loadData('reparaciones', 'admin-tabla_reparaciones', rowTemplates.reparacionesAdmin);
}

// Mostrar formulario para actualizar reparación
function showUpdateRepairForm(repairId) {
    // Crear formulario de actualización
    const updateForm = `
        <div id="update-repair-form" style="display: block; margin-top: 20px;">
            <h3>Actualizar Estado de Reparación</h3>
            <form id="update-repair-form-data">
                <div class="form-group">
                    <label for="update-estado">Estado</label>
                    <select id="update-estado" class="form-control" required>
                        <option value="pending">Pendiente</option>
                        <option value="in-progress">En Progreso</option>
                        <option value="completed">Completado</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="update-notas">Notas del Técnico</label>
                    <textarea id="update-notas" class="form-control" rows="3" required></textarea>
                </div>
                <input type="hidden" id="update-repair-id" value="${repairId}">
                <button type="submit" class="btn btn-primary">Actualizar Reparación</button>
                <button type="button" id="cancel-update" class="btn btn-secondary">Cancelar</button>
            </form>
        </div>
    `;
    
    // Insertar el formulario en la sección de técnico
    const technicianSection = document.getElementById('technician-section');
    const existingForm = document.getElementById('update-repair-form');
    if (existingForm) {
        existingForm.remove();
    }
    
    technicianSection.insertAdjacentHTML('beforeend', updateForm);
    
    // Event listener para el formulario de actualización
    document.getElementById('update-repair-form-data').addEventListener('submit', async (e) => {
        e.preventDefault();
        const estado = document.getElementById('update-estado').value;
        const notas = document.getElementById('update-notas').value;
        const repairId = document.getElementById('update-repair-id').value;
        
        try {
            const response = await fetch(`http://127.0.0.1:5000/api/reparaciones/${repairId}`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    estado, 
                    notas_tecnico: notas,
                    userIDValue: userId2
                })
            });
            
            const data = await response.json();
            alert(data.message);
            if (data.success) {
                document.getElementById('update-repair-form').remove();
                loadTechnicianRepairs();
            }
        } catch (error) {
            alert('Error actualizando reparación: ' + error.message);
        }
    });
    
    // Event listener para cancelar
    document.getElementById('cancel-update').addEventListener('click', () => {
        document.getElementById('update-repair-form').remove();
    });
}

// Funciones auxiliares
function getStatusText(status) {
    const statusMap = {
        'pending': 'Pendiente',
        'in-progress': 'En Progreso', 
        'completed': 'Completado'
    };
    return statusMap[status] || status;
}

function showRepairDetails(repair) {
    document.getElementById('detail-product').textContent = repair.producto;
    document.getElementById('detail-model').textContent = repair.modelo;
    document.getElementById('detail-issue').textContent = repair.problema;
    document.getElementById('detail-status').textContent = getStatusText(repair.estado || 'pending');
    document.getElementById('detail-status').className = `status-badge ${repair.estado || 'pending'}`;
    document.getElementById('detail-date').textContent = repair.fecha_ingreso;
    document.getElementById('detail-technician').textContent = repair.nombre_tecnico || 'No asignado';
    document.getElementById('detail-notes').textContent = repair.notas_tecnico || 'Sin notas';
    document.getElementById('repair-details').style.display = 'block';
    
    // Scroll a la sección de detalles
    document.getElementById('repair-details').scrollIntoView({ behavior: 'smooth' });
}

// Función para mostrar detalles en panel de técnico
function showTechnicianRepairDetails(repair) {
    document.getElementById('technician-detail-product').textContent = repair.producto;
    document.getElementById('technician-detail-model').textContent = repair.modelo;
    document.getElementById('technician-detail-issue').textContent = repair.problema;
    document.getElementById('technician-detail-status').textContent = getStatusText(repair.estado || 'pending');
    document.getElementById('technician-detail-status').className = `status-badge ${repair.estado || 'pending'}`;
    document.getElementById('technician-detail-date').textContent = repair.fecha_ingreso;
    document.getElementById('technician-detail-client').textContent = repair.nombre_cliente || 'No asignado';
    document.getElementById('technician-detail-notes').textContent = repair.notas_tecnico || 'Sin notas';
    document.getElementById('technician-repair-details').style.display = 'block';
    
    // Scroll a la sección de detalles
    document.getElementById('technician-repair-details').scrollIntoView({ behavior: 'smooth' });
}

// Función para mostrar detalles en panel de admin
function showAdminRepairDetails(repair) {
    document.getElementById('admin-detail-product').textContent = repair.producto;
    document.getElementById('admin-detail-model').textContent = repair.modelo;
    document.getElementById('admin-detail-issue').textContent = repair.problema;
    document.getElementById('admin-detail-status').textContent = getStatusText(repair.estado || 'pending');
    document.getElementById('admin-detail-status').className = `status-badge ${repair.estado || 'pending'}`;
    document.getElementById('admin-detail-date').textContent = repair.fecha_ingreso;
    document.getElementById('admin-detail-client').textContent = repair.nombre_cliente || 'No asignado';
    document.getElementById('admin-detail-technician').textContent = repair.nombre_tecnico || 'No asignado';
    document.getElementById('admin-detail-notes').textContent = repair.notas_tecnico || 'Sin notas';
    document.getElementById('admin-repair-details').style.display = 'block';
    
    // Scroll a la sección de detalles
    document.getElementById('admin-repair-details').scrollIntoView({ behavior: 'smooth' });
}

function updateNavigation() {
    const userInfo = document.getElementById('user-info');
    const userName = document.getElementById('user-name');
    
    if (currentUser) {
        userInfo.style.display = 'flex';
        userName.textContent = currentUser.nombre;
        document.getElementById('nav-login').style.display = 'none';
    } else {
        userInfo.style.display = 'none';
        document.getElementById('nav-login').style.display = 'block';
    }
}

// Event listeners para navegación
document.getElementById('nav-login').addEventListener('click', (e) => {
    e.preventDefault();
    showSection('login');
});

document.getElementById('nav-client').addEventListener('click', (e) => {
    e.preventDefault();
    if (currentUser && currentUser.tipo === 'client') {
        loadClientRepairs();
        showSection('client');
    } else {
        showSection('login');
    }
});

document.getElementById('nav-technician').addEventListener('click', (e) => {
    e.preventDefault();
    if (currentUser && currentUser.tipo === 'technician') {
        loadTechnicianRepairs();
        showSection('technician');
    } else {
        showSection('login');
    }
});

document.getElementById('nav-admin').addEventListener('click', (e) => {
    e.preventDefault();
    if (currentUser && currentUser.tipo === 'admin') {
        loadAdminData();
        showSection('admin');
    } else {
        showSection('login');
    }
});

// Event listeners para cerrar detalles
document.getElementById('close-details-btn').addEventListener('click', () => {
    document.getElementById('repair-details').style.display = 'none';
});

document.getElementById('close-technician-details-btn').addEventListener('click', () => {
    document.getElementById('technician-repair-details').style.display = 'none';
});

document.getElementById('close-admin-details-btn').addEventListener('click', () => {
    document.getElementById('admin-repair-details').style.display = 'none';
});

// Inicialización
showSection('login');

// Función para minimizar/maximizar secciones
function toggleSection(sectionId) {
    const section = document.getElementById(sectionId);
    const content = section.querySelector('.card-body') || section.querySelector('.table') || section;
    const toggleBtn = section.querySelector('.toggle-section-btn');
    
    if (content.style.display === 'none') {
        content.style.display = 'block';
        toggleBtn.textContent = '−';
        toggleBtn.title = 'Minimizar';
    } else {
        content.style.display = 'none';
        toggleBtn.textContent = '+';
        toggleBtn.title = 'Maximizar';
    }
}

// Añadir botones de minimizar a las secciones después de cargar la página
document.addEventListener('DOMContentLoaded', function() {
    // Añadir botones de minimizar a las cards
    document.querySelectorAll('.card').forEach(card => {
        const title = card.querySelector('.card-title');
        if (title) {
            const toggleBtn = document.createElement('button');
            toggleBtn.className = 'toggle-section-btn';
            toggleBtn.textContent = '−';
            toggleBtn.title = 'Minimizar';
            toggleBtn.style.cssText = 'float: right; background: none; border: none; font-size: 18px; cursor: pointer; color: #7a1c2e;';
            toggleBtn.onclick = function() {
                const content = card.querySelector('.table') || Array.from(card.children).find(el => el !== title);
                if (content.style.display === 'none') {
                    content.style.display = 'block';
                    toggleBtn.textContent = '−';
                    toggleBtn.title = 'Minimizar';
                } else {
                    content.style.display = 'none';
                    toggleBtn.textContent = '+';
                    toggleBtn.title = 'Maximizar';
                }
            };
            title.appendChild(toggleBtn);
        }
    });

    // Añadir botones de minimizar a los formularios de creación
    const forms = [
        'crear-cuenta-form',
        'nueva-reparacion-form',
        'nuevo-usuario-form',
        'nueva-reparacion-admin-form'
    ];
    
    forms.forEach(formId => {
        const form = document.getElementById(formId);
        if (form) {
            const title = form.querySelector('h3');
            if (title) {
                const toggleBtn = document.createElement('button');
                toggleBtn.className = 'toggle-section-btn';
                toggleBtn.textContent = '−';
                toggleBtn.title = 'Minimizar';
                toggleBtn.style.cssText = 'float: right; background: none; border: none; font-size: 18px; cursor: pointer; color: #7a1c2e;';
                toggleBtn.onclick = function() {
                    const formContent = form.querySelector('form');
                    if (formContent.style.display === 'none') {
                        formContent.style.display = 'block';
                        toggleBtn.textContent = '−';
                        toggleBtn.title = 'Minimizar';
                    } else {
                        formContent.style.display = 'none';
                        toggleBtn.textContent = '+';
                        toggleBtn.title = 'Maximizar';
                    }
                };
                title.appendChild(toggleBtn);
            }
        }
    });
});