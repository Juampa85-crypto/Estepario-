# Sistema de Autenticación y Carrito de Compras

## 📋 Descripción General

Se ha implementado un sistema completo de autenticación de usuarios y un carrito de compras mejorado para Café Premium. El sistema utiliza `localStorage` para simular una base de datos persistente.

## 🔐 Sistema de Autenticación

### Características

- **Registro de usuarios**: Nombre, email y contraseña
- **Inicio de sesión**: Validación de credenciales
- **Cierre de sesión**: Limpieza de sesión
- **Persistencia**: Sesión activa en localStorage
- **Validaciones**: 
  - Email único
  - Contraseña mínima de 6 caracteres
  - Confirmación de contraseña

### Estructura de Datos

#### Usuario
```javascript
{
    id: 1234567890,              // Timestamp único
    name: "Juan Pérez",          // Nombre completo
    email: "juan@email.com",     // Email único
    password: "password123",     // Contraseña (en producción debería estar hasheada)
    createdAt: "2026-05-03T..."  // Fecha de creación
}
```

#### Base de Datos (localStorage)
- **Key**: `cafe_premium_users`
- **Tipo**: Array de usuarios
- **Estructura**: `[User1, User2, User3, ...]`

#### Sesión Activa (localStorage)
- **Key**: `cafe_premium_session`
- **Tipo**: Objeto de usuario
- **Estructura**: `User`

### Funcionalidades

#### 1. Registro de Usuario

```javascript
// Formulario de registro
<form id="registerForm">
    <input type="text" id="registerName" required>
    <input type="email" id="registerEmail" required>
    <input type="password" id="registerPassword" required minlength="6">
    <input type="password" id="registerConfirmPassword" required>
    <button type="submit">Crear Cuenta</button>
</form>
```

**Validaciones**:
- ✅ Todos los campos son requeridos
- ✅ Email debe ser único
- ✅ Contraseña mínima de 6 caracteres
- ✅ Confirmación de contraseña debe coincidir

**Proceso**:
1. Usuario completa el formulario
2. Sistema valida los datos
3. Si es válido, crea nuevo usuario
4. Guarda en localStorage
5. Inicia sesión automáticamente
6. Muestra notificación de éxito

#### 2. Inicio de Sesión

```javascript
// Formulario de login
<form id="loginForm">
    <input type="email" id="loginEmail" required>
    <input type="password" id="loginPassword" required>
    <button type="submit">Iniciar Sesión</button>
</form>
```

**Proceso**:
1. Usuario ingresa email y contraseña
2. Sistema busca usuario en base de datos
3. Si encuentra y contraseña coincide:
   - Crea sesión activa
   - Actualiza UI
   - Muestra notificación de bienvenida
4. Si no encuentra o contraseña incorrecta:
   - Muestra error

#### 3. Cierre de Sesión

```javascript
// Botón de logout
<button id="logoutBtn">Cerrar Sesión</button>
```

**Proceso**:
1. Usuario hace clic en "Cerrar Sesión"
2. Sistema elimina sesión de localStorage
3. Actualiza UI (muestra botones de login/registro)
4. Muestra notificación de despedida

### UI del Sistema de Autenticación

#### Botones de Autenticación (No autenticado)
```html
<div class="auth-buttons">
    <button class="btn btn-outline btn-sm" id="loginBtn">Iniciar Sesión</button>
    <button class="btn btn-primary btn-sm" id="registerBtn">Registrarse</button>
</div>
```

#### Información de Usuario (Autenticado)
```html
<div class="user-info">
    <span class="user-name">Juan Pérez</span>
    <button class="btn btn-secondary btn-sm" id="logoutBtn">Cerrar Sesión</button>
</div>
```

#### Modales

**Modal de Login**
- Fondo oscuro con blur
- Formulario centrado
- Animación de entrada con GSAP
- Botón para cambiar a registro

**Modal de Registro**
- Fondo oscuro con blur
- Formulario centrado
- Animación de entrada con GSAP
- Botón para cambiar a login

## 🛒 Sistema de Carrito de Compras

### Características

- **Agregar productos**: Solo usuarios autenticados
- **Eliminar productos**: Del carrito
- **Actualizar cantidad**: Incrementar/decrementar
- **Persistencia**: Carrito guardado en localStorage
- **Cálculo automático**: Total y cantidad de items
- **Checkout**: Proceso de compra completo

### Estructura de Datos

#### Item del Carrito
```javascript
{
    id: 1,                      // ID del producto
    name: "Café Colombia",      // Nombre del producto
    price: 18.99,              // Precio unitario
    image: "https://...",      // URL de imagen
    quantity: 2                 // Cantidad
}
```

#### Carrito (localStorage)
- **Key**: `cafe_premium_cart`
- **Tipo**: Array de items
- **Estructura**: `[CartItem1, CartItem2, ...]`

#### Orden (localStorage)
- **Key**: `cafe_premium_orders`
- **Tipo**: Array de órdenes
- **Estructura**: `[Order1, Order2, ...]`

#### Orden
```javascript
{
    id: 1234567890,              // ID único de orden
    userId: 1234567890,          // ID del usuario
    userName: "Juan Pérez",      // Nombre del usuario
    userEmail: "juan@email.com", // Email del usuario
    items: [...],                // Items del carrito
    total: 37.98,               // Total de la orden
    createdAt: "2026-05-03T..."  // Fecha de creación
}
```

### Funcionalidades

#### 1. Agregar al Carrito

```javascript
// Botón de agregar
<button class="add-to-cart" data-id="1">Agregar al Carrito</button>
```

**Proceso**:
1. Usuario hace clic en "Agregar al Carrito"
2. Sistema verifica autenticación
3. Si no está autenticado:
   - Muestra error
   - Abre modal de login
4. Si está autenticado:
   - Busca producto
   - Si ya existe en carrito: incrementa cantidad
   - Si no existe: agrega nuevo item
   - Guarda en localStorage
   - Actualiza UI
   - Muestra notificación

#### 2. Eliminar del Carrito

```javascript
// Botón de eliminar
<button class="remove-item" data-id="1">&times;</button>
```

**Proceso**:
1. Usuario hace clic en "×"
2. Sistema elimina item del carrito
3. Guarda en localStorage
4. Actualiza UI
5. Muestra notificación

#### 3. Actualizar Cantidad

```javascript
// Botones de cantidad
<button class="quantity-btn" data-id="1" data-action="decrease">-</button>
<span>2</span>
<button class="quantity-btn" data-id="1" data-action="increase">+</button>
```

**Proceso**:
1. Usuario hace clic en "+" o "-"
2. Sistema actualiza cantidad
3. Si cantidad llega a 0: elimina item
4. Guarda en localStorage
5. Actualiza UI

#### 4. Ver Carrito

```javascript
// Botón de carrito
<button class="cart-btn" id="cartBtn">
    <span class="cart-icon">🛒</span>
    <span class="cart-count" id="cartCount">0</span>
</button>
```

**Proceso**:
1. Usuario hace clic en icono de carrito
2. Sistema abre modal
3. Muestra items del carrito
4. Muestra total
5. Muestra botón de checkout

#### 5. Checkout

```javascript
// Botón de checkout
<button class="checkout-btn" id="checkoutBtn">Proceder al Pago</button>
```

**Proceso**:
1. Usuario hace clic en "Proceder al Pago"
2. Sistema verifica autenticación
3. Si no está autenticado:
   - Muestra error
   - Abre modal de login
4. Si está autenticado:
   - Verifica que el carrito no esté vacío
   - Crea orden con datos del usuario y carrito
   - Guarda orden en localStorage
   - Muestra confirmación con detalles
   - Limpia carrito
   - Cierra modal

### UI del Carrito

#### Modal del Carrito

```html
<div class="cart-modal" id="cartModal">
    <div class="cart-content">
        <div class="cart-header">
            <h2>Tu Carrito</h2>
            <button class="close-cart" id="closeCart">&times;</button>
        </div>
        <div class="cart-items" id="cartItems">
            <!-- Items del carrito -->
        </div>
        <div class="cart-footer">
            <div class="cart-total">
                <span>Total:</span>
                <span id="cartTotal">$0.00</span>
            </div>
            <button class="checkout-btn" id="checkoutBtn">Proceder al Pago</button>
        </div>
    </div>
</div>
```

#### Item del Carrito

```html
<div class="cart-item">
    <div class="cart-item-info">
        <div class="cart-item-name">Café Colombia</div>
        <div class="cart-item-price">$18.99</div>
    </div>
    <div class="cart-item-quantity">
        <button class="quantity-btn" data-id="1" data-action="decrease">-</button>
        <span>2</span>
        <button class="quantity-btn" data-id="1" data-action="increase">+</button>
    </div>
    <button class="remove-item" data-id="1">&times;</button>
</div>
```

## 🔧 Implementación Técnica

### Archivos

#### auth.js
Sistema de autenticación y carrito de compras.

**Clases**:
- `AuthSystem`: Gestión de usuarios y sesiones
- `CartSystem`: Gestión del carrito de compras

**Funciones principales**:
- `loadUsers()`: Cargar usuarios de localStorage
- `saveUsers()`: Guardar usuarios en localStorage
- `handleLogin()`: Procesar login
- `handleRegister()`: Procesar registro
- `logout()`: Cerrar sesión
- `addToCart()`: Agregar producto al carrito
- `removeFromCart()`: Eliminar producto del carrito
- `updateQuantity()`: Actualizar cantidad
- `checkout()`: Procesar checkout

#### script.js
Funcionalidad principal de la tienda.

**Integración**:
- Usa `authSystem` para autenticación
- Usa `cartSystem` para carrito
- Renderiza productos
- Maneja filtros
- Animaciones GSAP

#### index.html
Estructura HTML con formularios de autenticación.

**Elementos agregados**:
- Botones de autenticación
- Información de usuario
- Modal de login
- Modal de registro

#### styles.css
Estilos para formularios de autenticación.

**Clases agregadas**:
- `.auth-buttons`: Contenedor de botones
- `.user-info`: Información de usuario
- `.auth-modal`: Modal de autenticación
- `.auth-content`: Contenido del modal
- `.auth-header`: Header del modal
- `.auth-form`: Formulario de autenticación
- `.form-group`: Grupo de formulario
- `.auth-switch`: Enlace para cambiar entre login/registro

## 📊 Flujo de Usuario

### Registro y Primera Compra

1. **Registro**
   - Usuario hace clic en "Registrarse"
   - Completa formulario (nombre, email, contraseña)
   - Sistema crea cuenta
   - Usuario queda autenticado automáticamente

2. **Explorar Productos**
   - Usuario navega por la tienda
   - Ve productos con filtros
   - Animaciones de entrada

3. **Agregar al Carrito**
   - Usuario hace clic en "Agregar al Carrito"
   - Producto se agrega al carrito
   - Contador se actualiza
   - Notificación de confirmación

4. **Ver Carrito**
   - Usuario hace clic en icono de carrito
   - Modal muestra items
   - Puede ajustar cantidades
   - Ve total actualizado

5. **Checkout**
   - Usuario hace clic en "Proceder al Pago"
   - Sistema crea orden
   - Muestra confirmación
   - Carrito se limpia

### Usuario Registrado

1. **Login**
   - Usuario hace clic en "Iniciar Sesión"
   - Ingresa email y contraseña
   - Sistema autentica
   - UI se actualiza

2. **Compras**
   - Usuario puede agregar productos
   - Carrito persiste entre sesiones
   - Historial de órdenes disponible

3. **Logout**
   - Usuario hace clic en "Cerrar Sesión"
   - Sesión se elimina
   - UI vuelve a estado inicial

## 🔒 Seguridad

### Implementado

- ✅ Validación de email único
- ✅ Validación de contraseña mínima
- ✅ Confirmación de contraseña
- ✅ Verificación de autenticación para compras
- ✅ Sesión persistente

### Recomendaciones para Producción

- ⚠️ Hashear contraseñas (bcrypt, argon2)
- ⚠️ Usar HTTPS
- ⚠️ Implementar CSRF protection
- ⚠️ Usar tokens JWT para sesiones
- ⚠️ Implementar rate limiting
- ⚠️ Validar email con verificación
- ⚠️ Implementar recuperación de contraseña
- ⚠️ Usar base de datos real (PostgreSQL, MongoDB)
- ⚠️ Implementar backend API
- ⚠️ Sanitizar inputs

## 🧪 Testing

### Casos de Prueba

#### Registro
- [x] Registro exitoso con datos válidos
- [x] Error con email duplicado
- [x] Error con contraseña corta
- [x] Error con contraseñas que no coinciden
- [x] Auto-login después del registro

#### Login
- [x] Login exitoso con credenciales correctas
- [x] Error con email incorrecto
- [x] Error con contraseña incorrecta
- [x] Persistencia de sesión

#### Carrito
- [x] Agregar producto al carrito
- [x] Error al agregar sin autenticación
- [x] Eliminar producto del carrito
- [x] Actualizar cantidad
- [x] Eliminar al llegar a cantidad 0
- [x] Cálculo correcto del total
- [x] Persistencia del carrito

#### Checkout
- [x] Checkout exitoso con carrito
- [x] Error con carrito vacío
- [x] Error sin autenticación
- [x] Creación de orden correcta
- [x] Limpieza de carrito después del checkout

## 📝 Notas de Desarrollo

### Decisiones de Diseño

1. **localStorage para persistencia**: 
   - Fácil de implementar
   - No requiere backend
   - Persiste entre sesiones
   - Limitado a 5-10MB

2. **Sistema de clases**:
   - Código organizado
   - Fácil de mantener
   - Reutilizable
   - Escalable

3. **Validaciones en frontend**:
   - Feedback inmediato
   - Mejor UX
   - Debe complementarse con backend

4. **Notificaciones toast**:
   - No intrusivas
   - Animaciones suaves
   - Auto-dismiss
   - Feedback claro

### Limitaciones

- **Sin backend**: Todo es client-side
- **Seguridad limitada**: Contraseñas en texto plano
- **Sin pagos reales**: Solo simulación
- **Sin envío de emails**: Solo notificaciones en UI
- **Capacidad limitada**: localStorage tiene límites

## 🚀 Próximos Pasos

### Mejoras Planeadas

- [ ] Implementar pagos reales (Stripe, PayPal)
- [ ] Agregar historial de órdenes
- [ ] Implementar dirección de envío
- [ ] Agregar sistema de reseñas
- [ ] Implementar wishlist
- [ ] Agregar cupones de descuento
- [ ] Implementar búsqueda de productos
- [ ] Agregar página de perfil de usuario
- [ ] Implementar recuperación de contraseña
- [ ] Agregar verificación de email

### Mejoras Técnicas

- [ ] Migrar a backend real
- [ ] Implementar base de datos
- [ ] Hashear contraseñas
- [ ] Implementar JWT
- [ ] Agregar tests unitarios
- [ ] Implementar CI/CD
- [ ] Agregar monitoring
- [ ] Implementar analytics

## 📚 Referencias

- [localStorage API](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
- [GSAP Documentation](https://greensock.com/docs/)
- [Form Validation](https://developer.mozilla.org/en-US/docs/Learn/Forms/Form_validation)
- [Authentication Best Practices](https://owasp.org/www-project-top-ten/)

---

**Fecha de creación**: 3 de Mayo, 2026  
**Versión**: 1.0  
**Estado**: ✅ Completado y funcional
