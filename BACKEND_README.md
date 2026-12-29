# Café Premium - Backend Node.js

## 📋 Descripción

Backend completo para Café Premium con autenticación, gestión de productos, carrito de compras y integración con WhatsApp Business.

## 🚀 Características

### 🔐 Sistema de Autenticación
- ✅ Registro de usuarios con validación
- ✅ Verificación de email con código
- ✅ Inicio de sesión seguro con JWT
- ✅ Recuperación de contraseña
- ✅ Reenvío de código de verificación
- ✅ Protección de rutas con middleware

### 🛒 Sistema de Carrito
- ✅ Agregar/eliminar productos del carrito
- ✅ Actualizar cantidades
- ✅ Cálculo automático de totales
- ✅ Persistencia en base de datos
- ✅ Validación de stock

### 📦 Gestión de Productos
- ✅ CRUD completo de productos
- ✅ Filtros por categoría
- ✅ Control de stock
- ✅ Activación/desactivación de productos

### 💰 Sistema de Órdenes
- ✅ Creación de órdenes
- ✅ Cálculo de envío (gratis >2 productos, $2000 otherwise)
- ✅ Integración con WhatsApp Business
- ✅ Historial de órdenes por usuario
- ✅ Generación automática de mensajes

### 📱 WhatsApp Business
- ✅ Número: +5492974059160
- ✅ Mensajes formateados con detalles del pedido
- ✅ Redirección automática al checkout
- ✅ Incluye subtotal, envío y total

## 🛠️ Tecnologías

- **Node.js** - Runtime de JavaScript
- **Express** - Framework web
- **SQLite** - Base de datos
- **JWT** - Autenticación
- **bcryptjs** - Encriptación de contraseñas
- **dotenv** - Variables de entorno

## 📦 Instalación

### Prerrequisitos
- Node.js (v14 o superior)
- npm o yarn

### Pasos

1. **Clonar o navegar al directorio del proyecto**
   ```bash
   cd C:\Juan
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno**
   
   Copia `.env.example` a `.env` y completa con valores reales y seguros:
   ```env
   PORT=3000
   NODE_ENV=production
   JWT_SECRET=<secreto_aleatorio_de_64_caracteres_hex>
   JWT_EXPIRES_IN=7d
   SHIPPING_THRESHOLD=2
   SHIPPING_COST=2000
   WHATSAPP_NUMBER=5492974059160
   FRONTEND_URL=https://tu-dominio.com
   ```

4. **Inicializar base de datos y (opcionalmente) crear administrador**
   ```bash
   ADMIN_EMAIL=admin@tudominio.com ADMIN_PASSWORD=<tu_password_seguro> npm run init-db
   ```

5. **Iniciar el servidor**
   ```bash
   npm start
   ```

   Para desarrollo con auto-reload:
   ```bash
   npm run dev
   ```

6. **Verificar que el servidor esté funcionando**
   
   Abre tu navegador y visita:
   - http://localhost:3000/api/health
   - http://localhost:3000/api/config

## 📁 Estructura del Proyecto

```
C:\Juan\
├── server.js                    # Servidor Express principal
├── package.json                 # Dependencias del proyecto
├── .env                        # Variables de entorno
├── database/
│   └── db.js                   # Configuración de SQLite
├── routes/
│   ├── authRoutes.js           # Rutas de autenticación
│   ├── productRoutes.js        # Rutas de productos
│   └── orderRoutes.js          # Rutas de órdenes y carrito
├── controllers/
│   ├── authController.js       # Lógica de autenticación
│   ├── productController.js    # Lógica de productos
│   └── orderController.js      # Lógica de órdenes
├── middleware/
│   └── auth.js                 # Middleware de autenticación
├── index.html                  # Página principal de la tienda
├── admin.html                  # Panel de administración
├── auth.js                     # Sistema de autenticación (frontend)
├── script.js                   # Funcionalidad principal
└── styles.css                  # Estilos CSS
```

## 🔌 API Endpoints

### Autenticación (`/api/auth`)

#### POST `/register`
Registro de nuevo usuario.

**Body:**
```json
{
  "name": "Juan Pérez",
  "email": "juan@email.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Usuario registrado exitosamente. Por favor verifica tu email.",
  "userId": 1
}
```

#### POST `/verify-email`
Verificar email del usuario (devuelve un nuevo JWT con `verified: 1`).

**Body:**
```json
{
  "email": "juan@email.com",
  "code": "ABC123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Email verificado exitosamente",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "Juan Pérez",
    "email": "juan@email.com",
    "verified": 1,
    "is_admin": 0
  }
}
```

#### POST `/resend-verification`
Reenviar código de verificación.

**Body:**
```json
{
  "email": "juan@email.com"
}
```

#### POST `/login`
Iniciar sesión.

**Body:**
```json
{
  "email": "juan@email.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Inicio de sesión exitoso",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "Juan Pérez",
    "email": "juan@email.com",
    "verified": true
  }
}
```

#### POST `/forgot-password`
Solicitar recuperación de contraseña.

**Body:**
```json
{
  "email": "juan@email.com"
}
```

#### POST `/reset-password`
Restablecer contraseña.

**Body:**
```json
{
  "email": "juan@email.com",
  "code": "XYZ789",
  "newPassword": "newpassword123"
}
```

#### GET `/profile`
Obtener perfil del usuario (requiere autenticación).

**Headers:**
```
Authorization: Bearer <token>
```

### Productos (`/api/products`)

#### GET `/`
Obtener todos los productos activos.

**Query params:**
- `category`: Filtrar por categoría (`cafe-caliente`, `frappe-cafe`, `frappe-sin-cafe`, `cubanitos`, `cafe-grano`)

**Response:**
```json
{
  "success": true,
  "products": [
    {
      "id": 1,
      "name": "Café Caliente - Vainilla",
      "origin": "Artesanal",
      "price": 3500,
      "image": "Imagenes cafe caliente/cafe caliente.png",
      "category": "cafe-caliente",
      "description": "...",
      "stock": 99,
      "active": 1
    }
  ]
}
```

#### GET `/categories`
Obtener todas las categorías activas.

#### GET `/admin/all`
Obtener todos los productos incluyendo inactivos (requiere autenticación de administrador).

#### GET `/:id`
Obtener un producto activo por ID.

#### POST `/`
Crear nuevo producto (requiere autenticación de administrador).

**Body:**
```json
{
  "name": "Café Colombia",
  "origin": "Colombia",
  "price": 22000,
  "image": "Imagenes cafe granos/Paquete Colombia.png",
  "category": "cafe-grano",
  "description": "...",
  "stock": 50
}
```

#### PUT `/:id`
Actualizar producto (requiere autenticación de administrador).

#### DELETE `/:id`
Desactivar producto (soft delete, requiere autenticación de administrador).

### Órdenes y Carrito (`/api/orders`)

#### GET `/cart`
Obtener carrito del usuario (requiere autenticación).

**Response:**
```json
{
  "success": true,
  "cart": [...],
  "summary": {
    "subtotal": 37.98,
    "itemsCount": 2,
    "shippingCost": 0,
    "total": 37.98
  }
}
```

#### POST `/cart`
Agregar producto al carrito (requiere autenticación).

**Body:**
```json
{
  "productId": 1,
  "quantity": 1
}
```

#### PUT `/cart/:productId`
Actualizar cantidad de producto (requiere autenticación).

**Body:**
```json
{
  "quantity": 2
}
```

#### DELETE `/cart/:productId`
Eliminar producto del carrito (requiere autenticación).

#### DELETE `/cart`
Vaciar carrito (requiere autenticación).

#### POST `/checkout`
Crear orden y generar mensaje de WhatsApp (requiere autenticación y verificación).

**Response:**
```json
{
  "success": true,
  "message": "Orden creada exitosamente",
  "order": {
    "id": 1,
    "subtotal": 37.98,
    "shippingCost": 0,
    "total": 37.98,
    "itemsCount": 2,
    "whatsappUrl": "https://wa.me/5492974059160?text=..."
  }
}
```

#### GET `/orders`
Obtener órdenes del usuario (requiere autenticación).

#### GET `/orders/:id`
Obtener orden por ID (requiere autenticación).

#### GET `/admin`
Obtener todas las órdenes de la tienda (requiere autenticación de administrador).

#### PATCH `/admin/:id/status`
Actualizar estado de una orden (`pending`, `confirmed`, `preparing`, `delivered`, `cancelled`) (requiere autenticación de administrador).

### Contacto (`/api/contact`)

#### POST `/`
Enviar un mensaje de contacto (`{ name, email, message }`, con rate limiting).

### Configuración (`/api/config`)

#### GET `/config`
Obtener configuración del frontend.

**Response:**
```json
{
  "success": true,
  "config": {
    "shippingThreshold": 2,
    "shippingCost": 2000,
    "whatsappNumber": "5492974059160"
  }
}
```

## 💾 Base de Datos

### Tablas

#### `users`
Almacena información de usuarios.
- `id`: ID único
- `name`: Nombre completo
- `email`: Email único
- `password`: Contraseña hasheada
- `verified`: Estado de verificación
- `verification_code`: Código de verificación
- `verification_expires`: Expiración del código de verificación
- `reset_password_code`: Código de recuperación
- `reset_password_expires`: Expiración del código
- `is_admin`: Flag de administrador
- `created_at`: Fecha de creación
- `updated_at`: Fecha de actualización

#### `products`
Almacena información de productos.
- `id`: ID único
- `name`: Nombre del producto
- `origin`: Origen del café
- `price`: Precio unitario
- `image`: URL de imagen
- `category`: Categoría
- `description`: Descripción
- `stock`: Cantidad en stock
- `active`: Estado activo/inactivo
- `created_at`: Fecha de creación
- `updated_at`: Fecha de actualización

#### `orders`
Almacena información de órdenes.
- `id`: ID único
- `user_id`: ID del usuario
- `user_name`: Nombre del usuario
- `user_email`: Email del usuario
- `items`: Items de la orden (JSON)
- `subtotal`: Subtotal
- `shipping_cost`: Costo de envío
- `total`: Total
- `status`: Estado de la orden
- `whatsapp_message`: Mensaje de WhatsApp
- `created_at`: Fecha de creación

#### `carts`
Almacena items del carrito.
- `id`: ID único
- `user_id`: ID del usuario
- `product_id`: ID del producto
- `quantity`: Cantidad
- `created_at`: Fecha de creación
- `updated_at`: Fecha de actualización

## 🎯 Lógica de Envío

### Reglas
- **Más de 2 productos**: Envío gratis
- **2 o menos productos**: Recargo de $2000

### Ejemplo

```javascript
// 3 productos
itemsCount = 3
shippingCost = 0 (gratis)

// 2 productos
itemsCount = 2
shippingCost = 2000

// 1 producto
itemsCount = 1
shippingCost = 2000
```

## 📱 Integración con WhatsApp

### Número
**+5492974059160**

### Formato del Mensaje

```
Hola! Quiero realizar el siguiente pedido:

📋 DETALLE DEL PEDIDO #1

👤 Cliente: Juan Pérez
📧 Email: juan@email.com

📦 Productos:
• Café Colombia (x2) - $37.98
• Café Etiopía (x1) - $22.99

💰 Subtotal: $60.97
🚚 Envío: ¡GRATIS!
💵 TOTAL: $60.97

📅 Fecha: 03/05/2026 15:30:45

Este pedido fue generado automáticamente desde Café Premium
```

### URL de WhatsApp

```
https://wa.me/5492974059160?text=<mensaje_codificado>
```

## 🔒 Seguridad

### Implementado
- ✅ Contraseñas hasheadas con bcrypt
- ✅ Tokens JWT para autenticación
- ✅ Middleware de protección de rutas
- ✅ Validación de email único
- ✅ Verificación de email obligatoria
- ✅ Códigos de recuperación con expiración
- ✅ Sanitización de inputs

### Recomendaciones para Producción
- ⚠️ Usar HTTPS
- ⚠️ Implementar rate limiting
- ⚠️ Usar variables de entorno seguras
- ⚠️ Implementar logging
- ⚠️ Usar base de datos en la nube
- ⚠️ Implementar backups automáticos

## 🧪 Testing

### Probar la API

#### Health Check
```bash
curl http://localhost:3000/api/health
```

#### Registrar Usuario
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@email.com","password":"test123"}'
```

#### Iniciar Sesión
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@email.com","password":"test123"}'
```

#### Obtener Productos
```bash
curl http://localhost:3000/api/products
```

## 📝 Panel de Administración

### Acceder
1. Inicia sesión en la tienda
2. Ve a `admin.html`
3. Gestiona productos (agregar, editar, eliminar)

### Funcionalidades
- ✅ Ver estadísticas (productos, órdenes, ingresos)
- ✅ Lista de productos con imagen
- ✅ Agregar nuevos productos
- ✅ Editar productos existentes
- ✅ Eliminar productos
- ✅ Activar/desactivar productos

## 🐛 Solución de Problemas

### El servidor no inicia
```bash
# Verificar que Node.js está instalado
node --version

# Reinstalar dependencias
rm -rf node_modules package-lock.json
npm install
```

### Error de conexión a la base de datos
```bash
# La base de datos se crea automáticamente
# Verificar que el directorio database existe
ls database
```

### Error de CORS
```bash
# El servidor ya tiene CORS habilitado
# Verificar que el frontend esté en el puerto correcto
```

### WhatsApp no abre
```bash
# Verificar el número en .env
# Debe ser: 5492974059160 (sin el +)
```

## 📚 Documentación Adicional

- [Express.js](https://expressjs.com/)
- [SQLite3](https://github.com/TryGhost/node-sqlite3)
- [JWT](https://jwt.io/)
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js)
- [WhatsApp Business API](https://developers.facebook.com/docs/whatsapp/business-api)

## 🤝 Contribución

Las contribuciones son bienvenidas. Por favor:
1. Fork el proyecto
2. Crea una rama para tu feature
3. Commit tus cambios
4. Push a la rama
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT.

## 👨‍💻 Autor

**Café Premium** - Desarrollo Backend

---

**Fecha de creación**: 3 de Mayo, 2026  
**Versión**: 1.0  
**Estado**: ✅ Completado y funcional
