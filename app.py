from flask import Flask, request, jsonify, session, render_template
from flask_cors import CORS
import pymysql
import pymysql.cursors   
from datetime import datetime
import random

app = Flask(__name__)
app.secret_key = 'clave_secreta_mantenimiento'
CORS(app)

# Función para obtener conexión a la base de datos
def get_db():
    return pymysql.connect(
        host="localhost",
        user="root",           
        password="Juan12345.",     
        database="sistema_reparaciones",
        cursorclass=pymysql.cursors.DictCursor
    )

@app.route('/')
def home():
    return render_template('mantenimiento.html')

@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')
        
        db = get_db()
        cursor = db.cursor()
        cursor.execute('SELECT * FROM usuarios WHERE email = %s AND password = %s', (email, password))
        user = cursor.fetchone()
        cursor.close()
        db.close()
        
        if user:
            session['user_id'] = user['id']
            session['user_type'] = user['tipo']
            session['user_name'] = user['nombre']
            return jsonify({'success': True, 'user': user})
        else:
            return jsonify({'success': False, 'message': 'Credenciales incorrectas'})
            
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/api/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'success': True})

@app.route('/api/reparaciones', methods=['GET'])
def get_reparaciones():
    userID = request.args.get('userIDValue')
    if userID is None:
        return jsonify({'success': False, 'message': 'No autorizado'})
    
    try:
        db = get_db()
        cursor = db.cursor()
        
        # Verificar el tipo de usuario desde la sesión
        if 'user_id' in session and session['user_type'] == 'client':
            cursor.execute('''
                SELECT r.*, u.nombre as nombre_cliente, t.nombre as nombre_tecnico 
                FROM reparaciones r 
                LEFT JOIN usuarios u ON r.cliente_id = u.id 
                LEFT JOIN usuarios t ON r.tecnico_asignado = t.id 
                WHERE r.cliente_id = %s
            ''', (session['user_id'],))
        else:
            cursor.execute('''
                SELECT r.*, u.nombre as nombre_cliente, t.nombre as nombre_tecnico 
                FROM reparaciones r 
                LEFT JOIN usuarios u ON r.cliente_id = u.id 
                LEFT JOIN usuarios t ON r.tecnico_asignado = t.id
            ''')
        
        reparaciones = cursor.fetchall()
        cursor.close()
        db.close()
        
        # Convertir objetos datetime a strings para JSON
        for reparacion in reparaciones:
            for key, value in reparacion.items():
                if isinstance(value, datetime):
                    reparacion[key] = value.strftime('%Y-%m-%d %H:%M:%S')
        
        return jsonify({'success': True, 'reparaciones': reparaciones})
        
    except Exception as e:
        print(f"Error en get_reparaciones: {str(e)}")
        return jsonify({'success': False, 'message': str(e)})

# Nuevo endpoint para obtener reparaciones de un cliente específico
@app.route('/api/reparaciones/cliente', methods=['GET'])
def get_reparaciones_cliente():
    userID = request.args.get('userIDValue')
    if userID is None:
        return jsonify({'success': False, 'message': 'No autorizado'})
    
    try:
        db = get_db()
        cursor = db.cursor()
        
        cursor.execute('''
            SELECT r.*, u.nombre as nombre_cliente, t.nombre as nombre_tecnico 
            FROM reparaciones r 
            LEFT JOIN usuarios u ON r.cliente_id = u.id 
            LEFT JOIN usuarios t ON r.tecnico_asignado = t.id 
            WHERE r.cliente_id = %s
            ORDER BY r.fecha_ingreso DESC
        ''', (userID,))
        
        reparaciones = cursor.fetchall()
        cursor.close()
        db.close()
        
        # Convertir objetos datetime a strings para JSON
        for reparacion in reparaciones:
            for key, value in reparacion.items():
                if isinstance(value, datetime):
                    reparacion[key] = value.strftime('%Y-%m-%d %H:%M:%S')
        
        return jsonify({'success': True, 'reparaciones': reparaciones})
        
    except Exception as e:
        print(f"Error en get_reparaciones_cliente: {str(e)}")
        return jsonify({'success': False, 'message': str(e)})

# Nuevo endpoint para obtener reparación por ID (no por número de seguimiento)
@app.route('/api/reparaciones/id/<int:id>', methods=['GET'])
def get_reparacion_por_id(id):
    userID = request.args.get('userIDValue')
    if userID is None:
        return jsonify({'success': False, 'message': 'No autorizado'})
    
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('''
            SELECT r.*, u.nombre as nombre_cliente, t.nombre as nombre_tecnico 
            FROM reparaciones r 
            LEFT JOIN usuarios u ON r.cliente_id = u.id 
            LEFT JOIN usuarios t ON r.tecnico_asignado = t.id 
            WHERE r.id = %s
        ''', (id,))
        
        reparacion = cursor.fetchone()
        cursor.close()
        db.close()
        
        if reparacion:
            # Convertir objetos datetime to strings for JSON
            for key, value in reparacion.items():
                if isinstance(value, datetime):
                    reparacion[key] = value.strftime('%Y-%m-%d %H:%M:%S')
                    
            return jsonify({'success': True, 'reparacion': reparacion})
        else:
            return jsonify({'success': False, 'message': 'No encontrado'})
            
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/api/reparaciones/<numero>', methods=['GET'])
def get_reparacion(numero):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('''
            SELECT r.*, u.nombre as nombre_cliente, t.nombre as nombre_tecnico 
            FROM reparaciones r 
            LEFT JOIN usuarios u ON r.cliente_id = u.id 
            LEFT JOIN usuarios t ON r.tecnico_asignado = t.id 
            WHERE r.numero_seguimiento = %s
        ''', (numero,))
        reparacion = cursor.fetchone()
        cursor.close()
        db.close()
        
        if reparacion:
            # Convertir objetos datetime to strings for JSON
            for key, value in reparacion.items():
                if isinstance(value, datetime):
                    reparacion[key] = value.strftime('%Y-%m-%d %H:%M:%S')
                    
            return jsonify({'success': True, 'reparacion': reparacion})
        else:
            return jsonify({'success': False, 'message': 'No encontrado'})
            
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/api/usuarios', methods=['GET'])
def get_usuarios():
    userID = request.args.get('userIDValue')
    if userID is None:
        return jsonify({'success': False, 'message': 'No autorizado'})

    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('SELECT id, email, nombre, tipo, fecha_creacion FROM usuarios')
        usuarios = cursor.fetchall()
        cursor.close()
        db.close()
        
        # Convertir objetos datetime a strings para JSON
        for usuario in usuarios:
            for key, value in usuario.items():
                if isinstance(value, datetime):
                    usuario[key] = value.strftime('%Y-%m-%d %H:%M:%S')
        
        return jsonify({'success': True, 'usuarios': usuarios})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/api/usuarios/clientes', methods=['GET'])
def get_clientes():
    userID = request.args.get('userIDValue')
    if userID is None:
        return jsonify({'success': False, 'message': 'No autorizado'})
    
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('SELECT id, email, nombre FROM usuarios WHERE tipo = "client"')
        clientes = cursor.fetchall()
        cursor.close()
        db.close()
        
        return jsonify({'success': True, 'clientes': clientes})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/api/usuarios', methods=['POST'])
def crear_usuario():
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')
        nombre = data.get('nombre')
        tipo = data.get('tipo', 'client')
        
        db = get_db()
        cursor = db.cursor()
        cursor.execute(
            'INSERT INTO usuarios (email, password, nombre, tipo) VALUES (%s, %s, %s, %s)',
            (email, password, nombre, tipo)
        )
        db.commit();
        cursor.close()
        db.close()
        return jsonify({'success': True, 'message': 'Usuario creado'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/api/reparaciones', methods=['POST'])
def crear_reparacion():
    data = request.get_json()
    userID = data.get('userIDValue')
    if userID is None:
        return jsonify({'success': False, 'message': 'No autorizado'})
    
    try:
        db = get_db()
        cursor = db.cursor()
        
        # Generar número de seguimiento automático (año + mes + día + 4 dígitos aleatorios)
        now = datetime.now()
        random_digits = random.randint(1000, 9999)
        numero_seguimiento = f"{now.year}{now.month:02d}{now.day:02d}{random_digits}"
        
        # Si no se proporciona cliente_id, se deja como NULL
        cliente_id = data.get('cliente_id')
        if cliente_id == '' or cliente_id is None:
            cliente_id = None
        
        cursor.execute('''
            INSERT INTO reparaciones (numero_seguimiento, producto, modelo, problema, fecha_ingreso, cliente_id)
            VALUES (%s, %s, %s, %s, %s, %s)
        ''', (numero_seguimiento, data['producto'], data['modelo'], data['problema'], now.date(), cliente_id))
        
        db.commit()
        cursor.close()
        db.close()
        return jsonify({'success': True, 'message': 'Reparación creada', 'numero_seguimiento': numero_seguimiento})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

# Endpoint para actualizar reparaciones
@app.route('/api/reparaciones/<int:id>', methods=['PUT'])
def actualizar_reparacion(id):
    data = request.get_json()
    userID = data.get('userIDValue')
    if userID is None:
        return jsonify({'success': False, 'message': 'No autorizado'})
    
    try:
        db = get_db()
        cursor = db.cursor()
        
        # Actualizar la reparación
        cursor.execute('''
            UPDATE reparaciones 
            SET estado = %s, notas_tecnico = %s, tecnico_asignado = %s
            WHERE id = %s
        ''', (data['estado'], data['notas_tecnico'], userID, id))
        
        db.commit()
        cursor.close()
        db.close()
        return jsonify({'success': True, 'message': 'Reparación actualizada'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/api/usuarios/<int:id>', methods=['DELETE'])
def eliminar_usuario(id):
    data = request.get_json()
    userID = data.get('userIDValue')
    if userID is None:
        return jsonify({'success': False, 'message': 'No autorizado'})
    
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('DELETE FROM usuarios WHERE id = %s', (id,))
        db.commit()
        cursor.close()
        db.close()
        return jsonify({'success': True, 'message': 'Usuario eliminado'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/api/reparaciones/<int:id>', methods=['DELETE'])
def eliminar_reparacion(id):
    data = request.get_json()
    userID = data.get('userIDValue')
    if userID is None:
        return jsonify({'success': False, 'message': 'No autorizado'})
    
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('DELETE FROM reparaciones WHERE id = %s', (id,))
        db.commit()
        cursor.close()
        db.close()
        return jsonify({'success': True, 'message': 'Reparación eliminada'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

if __name__ == '__main__':
    app.run(debug=True, port=5000)