# 🚀 Guía de Inicio Rápido - Café Premium

## 📋 Requisitos Previos

- Node.js (v14 o superior) instalado
- Navegador web moderno (Chrome, Firefox, Edge, Safari)

## 🔧 Instalación

### 1. Instalar Dependencias

Abre una terminal en el directorio del proyecto (`C:\Juan`) y ejecuta:

```bash
npm install
```

### 2. Iniciar el Servidor Backend

```bash
npm start
```

Verás este mensaje cuando el servidor esté funcionando:

```
🚀 Servidor corriendo en el puerto 3000
📡 API disponible en http://localhost:3000/api
🔗 Health check: http://localhost:3000/api/health
⚙️  Configuración:
   - Envío gratis: >2 productos
   - Costo de envío: $2000
   - WhatsApp: 5492974059160
Conectado a la base de datos SQLite
```

### 3. Abrir la Tienda

Abre el archivo `index.html` en tu navegador o haz doble clic en él.

## 👤 Primeros Pasos

### 1. Crear una Cuenta

1. Haz clic en el botón **"Registrarse"** en la esquina superior derecha
2. Completa el formulario:
   - **Nombre**: Tu nombre completo
   - **Email**: Tu dirección de email
   - **Contraseña**: Mínimo 6 caracteres
   - **Confirmar Contraseña**: Repite la contraseña
3. Haz clic en **"Crear Cuenta"**
4. **IMPORTANTE**: Anota el código de verificación de 6 dígitos que aparece en la consola del servidor
5. Ingresa el código en el formulario de verificación
6. ¡Listo! Tu cuenta está verificada y lista para usar

### 2. Explorar Productos

1. Navega por la tienda usando los filtros de categoría:
   - **Todos**: Muestra todos los productos
   - **América**: Cafés de América del Sur
   - **África**: Cafés africanos
   - **Asia**: Cafés asiáticos
2. Haz clic en cualquier producto para ver más detalles
3. Usa el botón **"Agregar al Carrito"** para agregar productos

### 3. Gestionar tu Carrito

1. Haz clic en el icono del carrito 🛒 en la esquina superior derecha
2. Verás todos los productos que has agregado
3. Puedes:
   - **Aumentar cantidad**: Click en el botón **"+"**
   - **Disminuir cantidad**: Click en el botón **"-"**
   - **Eliminar producto**: Click en el botón **"×"**
4. El total se actualiza automáticamente

### 4. Completar tu Pedido

1. Haz clic en **"Proceder al Pago"** en el carrito
2. Verás un resumen de tu pedido:
   - **Subtotal**: Suma de los productos
   - **Envío**: 
     - Gratis si tienes más de 2 productos
     - $2000 si tienes 2 o menos productos
   - **Total**: Subtotal + Envío
3. Haz clic en **"Aceptar"** para confirmar
4. **¡IMPORTANTE!** Serás redirigido automáticamente a WhatsApp con tu pedido pre-formateado
5. Envía el mensaje para completar tu pedido

## 🛠️ Panel de Administración

### Acceder al Panel

1. Asegúrate de haber iniciado sesión
2. Abre el archivo `admin.html` en tu navegador
3. Verás el panel de administración con estadísticas

### Gestión de Productos

#### Agregar un Nuevo Producto

1. Haz clic en la pestaña **"Productos"**
2. Haz clic en el botón **"➕ Agregar Producto"**
3. Completa el formulario:
   - **Nombre del Producto**: Ej: "Café Colombia Supremo"
   - **Origen**: Ej: "Colombia"
   - **Precio**: Ej: 25.99
   - **Stock**: Cantidad disponible (ej: 50)
   - **Categoría**: america, africa, o asia
   - **Estado**: Activo o Inactivo
   - **URL de Imagen**: Enlace a la imagen del producto
   - **Descripción**: Descripción detallada del producto
4. Haz clic en **"Guardar Producto"**

#### Editar un Producto Existente

1. En la lista de productos, haz clic en **"✏️ Editar"**
2. Modifica los campos que desees
3. Haz clic en **"Guardar Producto"**

#### Eliminar un Producto

1. En la lista de productos, haz clic en **"🗑️ Eliminar"**
2. Confirma la eliminación

#### Modificar Precios

1. Haz clic en **"✏️ Editar"** del producto
2. Modifica el campo **"Precio"**
3. Haz clic en **"Guardar Producto"**

### Ver Estadísticas

En la pestaña **"Dashboard"** puedes ver:
- **Total Productos**: Cantidad de productos en la tienda
- **Productos Activos**: Productos disponibles para venta
- **Total Órdenes**: Cantidad de pedidos realizados
- **Ingresos Totales**: Suma de todas las ventas

## 📱 Integración con WhatsApp

### Número de WhatsApp
**+5492974059160**

### Formato del Mensaje

Cuando completes un pedido, se generará automáticamente un mensaje con este formato:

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

### Lógica de Envío

- **Más de 2 productos**: Envío gratis 🎉
- **2 o menos productos**: Recargo de $2000

**Ejemplos:**
- 3 productos: Envío gratis
- 2 productos: $2000 de envío
- 1 producto: $2000 de envío

## 🔐 Recuperación de Contraseña

Si olvidaste tu contraseña:

1. En la página de login, haz clic en **"¿Olvidaste tu contraseña?"**
2. Ingresa tu email registrado
3. **IMPORTANTE**: Anota el código de recuperación de 6 dígitos que aparece en la consola del servidor
4. Ingresa el código en el formulario de recuperación
5. Crea una nueva contraseña
6. ¡Listo! Ya puedes iniciar sesión con tu nueva contraseña

## 🎯 Tips de Uso

### Para Clientes

- **Verifica tu email**: Debes verificar tu email para poder comprar
- **Aprovecha el envío gratis**: Compra más de 2 productos para obtener envío gratis
- **Revisa tu carrito**: Verifica los productos y cantidades antes de pagar
- **Guarda el número de WhatsApp**: +5492974059160 para consultas

### Para Administradores

- **Mantén el stock actualizado**: Actualiza el stock regularmente
- **Usa imágenes de alta calidad**: Las imágenes mejoran la presentación
- **Escribe descripciones detalladas**: Ayuda a los clientes a decidir
- **Revisa las estadísticas**: Monitorea ventas y productos populares
- **Mantén el servidor funcionando**: El servidor debe estar activo para que la tienda funcione

## 🐛 Solución de Problemas

### El servidor no inicia

```bash
# Verificar que Node.js está instalado
node --version

# Reinstalar dependencias
rm -rf node_modules package-lock.json
npm install

# Iniciar servidor nuevamente
npm start
```

### No puedo registrar usuario

- Verifica que el email no esté ya registrado
- Asegúrate de que la contraseña tenga al menos 6 caracteres
- Confirma que las contraseñas coincidan
- Revisa el código de verificación en la consola del servidor

### No puedo agregar productos al carrito

- Asegúrate de haber iniciado sesión
- Verifica que tu email esté verificado
- Revisa que el producto tenga stock disponible

### WhatsApp no abre

- Verifica que el número en `.env` sea correcto: `5492974059160`
- Asegúrate de tener WhatsApp instalado en tu dispositivo
- Verifica que tu navegador permita redirecciones

### El panel de administración no carga

- Asegúrate de haber iniciado sesión
- Verifica que el servidor esté funcionando
- Revisa la consola del navegador para errores

## 📞 Soporte

Si tienes problemas o preguntas:

1. Revisa la documentación:
   - `README.md` - Documentación general
   - `BACKEND_README.md` - Documentación del backend
   - `SISTEMA_AUTENTICACION.md` - Documentación de autenticación

2. Verifica la consola del servidor para errores

3. Revisa la consola del navegador (F12) para errores de JavaScript

## 🎉 ¡Disfruta tu Tienda!

Ahora tienes una tienda de café completamente funcional con:
- ✅ Sistema de autenticación seguro
- ✅ Verificación de email
- ✅ Recuperación de contraseña
- ✅ Carrito de compras completo
- ✅ Integración con WhatsApp Business
- ✅ Panel de administración
- ✅ Gestión de productos
- ✅ Cálculo automático de envíos
- ✅ Diseño premium y profesional

¡Empieza a vender tus cafés premium! ☕

---

**¿Necesitas ayuda?** Revisa la documentación o contacta al soporte técnico.

**¿Quieres personalizar algo?** Modifica los archivos según tus necesidades.

**¿Listo para empezar?** Abre `index.html` y comienza a vender! 🚀
