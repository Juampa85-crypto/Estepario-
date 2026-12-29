# Café Premium - Rediseño Visual Premium + Backend Completo

## 🎨 Descripción del Proyecto

Tienda de café premium con diseño sofisticado, sistema completo de autenticación, carrito de compras, integración con WhatsApp Business y panel de administración.

## ✨ Características del Nuevo Diseño

### Paleta de Colores Premium
- **Primario**: `#2C1810` (Café oscuro elegante)
- **Secundario**: `#8B5A2B` (Café medio)
- **Acento**: `#D4AF37` (Dorado metálico)
- **Fondo claro**: `#FDF8F3` (Crema suave)
- **Fondo secundario**: `#F5EBE0` (Beige)
- **Texto principal**: `#2C2C2C` (Gris oscuro)
- **Texto secundario**: `#666666` (Gris medio)

### Tipografía Sofisticada
- **Títulos**: Playfair Display (serif elegante)
- **Texto**: Inter (sans-serif moderna)
- **Jerarquía tipográfica**:
  - H1: 3.5rem, 700 weight
  - H2: 2.5rem, 600 weight
  - H3: 1.8rem, 600 weight
  - Body: 1rem, 400 weight

## 🚀 Tecnologías Utilizadas

### Frontend
- **HTML5**: Estructura semántica
- **CSS3**: Variables CSS, Flexbox, Grid, Animaciones
- **JavaScript (ES6+)**: Funcionalidad interactiva, Clases ES6
- **GSAP**: Animaciones profesionales
- **Google Fonts**: Playfair Display e Inter
- **Axios**: Cliente HTTP para API

### Backend
- **Node.js**: Runtime de JavaScript
- **Express**: Framework web
- **SQLite**: Base de datos relacional
- **JWT**: Autenticación con tokens
- **bcryptjs**: Encriptación de contraseñas
- **dotenv**: Variables de entorno

## 🔐 Sistema de Autenticación

### Características
- ✅ Registro de usuarios (Nombre, Email, Contraseña)
- ✅ Verificación de email con código
- ✅ Inicio de sesión seguro con JWT
- ✅ Recuperación de contraseña
- ✅ Reenvío de código de verificación
- ✅ Persistencia de sesión
- ✅ UI con modales elegantes

### Base de Datos
- **Usuarios**: Almacenados en SQLite
- **Sesiones**: Gestión con JWT
- **Persistencia**: Datos guardados en base de datos

### Seguridad
- Validación de email único
- Contraseña mínima de 6 caracteres
- Confirmación de contraseña
- Verificación de autenticación para compras
- Contraseñas hasheadas con bcrypt

## 🛒 Sistema de Carrito de Compras

### Características
- ✅ Agregar productos (solo usuarios autenticados y verificados)
- ✅ Eliminar productos del carrito
- ✅ Actualizar cantidades (+/-)
- ✅ Cálculo automático de total
- ✅ Persistencia en base de datos
- ✅ Proceso de checkout completo
- ✅ Validación de stock

### Gestión de Órdenes
- Historial de compras
- Detalles de orden
- Confirmación de compra
- Integración con WhatsApp

## 📱 Integración con WhatsApp Business

### Características
- ✅ Número: +5492974059160
- ✅ Mensaje automático con detalles del pedido
- ✅ Redirección al checkout
- ✅ Formato profesional del mensaje

### Lógica de Envío
- **Más de 2 productos**: Envío gratis
- **2 o menos productos**: Recargo de $2000

### Formato del Mensaje
```
📋 DETALLE DEL PEDIDO #1

👤 Cliente: Juan Pérez
📧 Email: juan@email.com

📦 Productos:
• Café Colombia (x2) - $37.98
• Café Etiopía (x1) - $22.99

💰 Subtotal: $60.97
🚚 Envío: ¡GRATIS!
💵 TOTAL: $60.97
```

## 📦 Panel de Administración

### Características
- ✅ Dashboard con estadísticas
- ✅ Gestión completa de productos (CRUD)
- ✅ Agregar nuevos productos
- ✅ Editar productos existentes
- ✅ Modificar precios
- ✅ Control de stock
- ✅ Activar/desactivar productos
- ✅ Vista de ingresos totales

### Acceso
1. Inicia sesión en la tienda
2. Ve a `admin.html`
3. Gestiona tus productos

## 🎯 Mejoras Implementadas

### 1. Paleta de Colores
- ✅ Colores café y dorado elegantes
- ✅ Fondos crema y beige suaves
- ✅ Contraste mejorado para accesibilidad
- ✅ Variables CSS para consistencia

### 2. Tipografía
- ✅ Fuentes Google Fonts premium
- ✅ Jerarquía tipográfica clara
- ✅ Espaciado optimizado
- ✅ Legibilidad mejorada

### 3. Componentes UI
- ✅ Tarjetas de productos refinadas
- ✅ Botones con gradientes y sombras
- ✅ Formularios con estados focus mejorados
- ✅ Modal de carrito elegante

### 4. Animaciones
- ✅ Transiciones suaves y profesionales
- ✅ Animaciones de scroll optimizadas
- ✅ Efectos hover sofisticados
- ✅ Performance mejorada con will-change

### 5. Responsive Design
- ✅ Diseño mobile-first
- ✅ Breakpoints optimizados
- ✅ Grid system flexible
- ✅ Menú hamburguesa para móviles

## 📱 Responsive Design

### Breakpoints
- **Mobile**: < 768px
- **Tablet**: 768px - 1024px
- **Desktop**: > 1024px

### Ajustes por dispositivo
- **Mobile**: Grid de 1 columna, menú hamburguesa
- **Tablet**: Grid de 2 columnas
- **Desktop**: Grid de 3-4 columnas

## ♿ Accesibilidad

- ✅ Contraste de colores WCAG AA
- ✅ Focus visible para navegación por teclado
- ✅ Reduced motion support
- ✅ ARIA labels donde es necesario
- ✅ Estructura semántica HTML5

## 🎨 Variables CSS

El proyecto utiliza variables CSS para mantener la consistencia y facilitar el mantenimiento:

```css
:root {
    /* Colores */
    --primary-color: #2C1810;
    --secondary-color: #8B5A2B;
    --accent-color: #D4AF37;
    
    /* Fondos */
    --bg-primary: #FDF8F3;
    --bg-secondary: #F5EBE0;
    
    /* Texto */
    --text-primary: #2C2C2C;
    --text-secondary: #666666;
    
    /* Sombras */
    --shadow-md: 0 4px 20px rgba(44, 24, 16, 0.08);
    --shadow-lg: 0 8px 30px rgba(44, 24, 16, 0.12);
    
    /* Transiciones */
    --transition-base: 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    
    /* Espaciado */
    --spacing-md: 1.5rem;
    --spacing-lg: 2rem;
    
    /* Border Radius */
    --radius-md: 8px;
    --radius-lg: 12px;
}
```

## 🔧 Instalación y Uso

1. **Clonar o descargar el proyecto**
2. **Abrir `index.html`** en un navegador web
3. **Explorar la tienda** de café premium
4. **Ver `demo.html`** para animaciones GSAP

No se requiere instalación de dependencias, todo funciona directamente en el navegador.

## 📝 Notas de Desarrollo

### Archivos Modificados
- ✅ `styles.css` - Reescrito completamente con diseño premium
- ✅ `index.html` - Actualizado con Google Fonts y meta tags
- ✅ `demo.html` - Actualizado con estilo premium consistente
- ✅ `script.js` - Actualizado notificaciones con variables CSS

### Próximas Mejoras
- [ ] Agregar más productos
- [ ] Implementar pasarela de pagos
- [ ] Agregar sección de blog
- [ ] Optimizar imágenes
- [ ] Agregar testing

## 🤝 Contribución

Las contribuciones son bienvenidas. Por favor:
1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📁 Estructura del Proyecto

```
C:\Juan\
├── index.html                    # Página principal de la tienda
├── admin.html                    # Panel de administración
├── demo.html                     # Página de demostración de animaciones
├── styles.css                    # Hoja de estilos premium
├── script.js                     # Funcionalidad JavaScript principal
├── auth.js                       # Sistema de autenticación y carrito (frontend)
├── server.js                     # Servidor Express principal
├── package.json                  # Dependencias del proyecto
├── .env                          # Variables de entorno
├── database/
│   ├── db.js                     # Configuración de SQLite
│   └── cafe_premium.db           # Base de datos SQLite
├── routes/
│   ├── authRoutes.js             # Rutas de autenticación
│   ├── productRoutes.js          # Rutas de productos
│   └── orderRoutes.js            # Rutas de órdenes y carrito
├── controllers/
│   ├── authController.js        # Lógica de autenticación
│   ├── productController.js     # Lógica de productos
│   └── orderController.js       # Lógica de órdenes
├── middleware/
│   └── auth.js                   # Middleware de autenticación
├── README.md                     # Documentación del proyecto
├── RESUMEN.md                    # Resumen del proyecto
├── SISTEMA_AUTENTICACION.md      # Documentación del sistema de autenticación
└── BACKEND_README.md            # Documentación del backend
```

## 🔧 Instalación y Uso

### Requisitos Previos
- Node.js (v14 o superior)
- npm o yarn

### Instalación del Backend

1. **Navegar al directorio del proyecto**
   ```bash
   cd C:\Juan
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Iniciar el servidor**
   ```bash
   npm start
   ```

   Para desarrollo con auto-reload:
   ```bash
   npm run dev
   ```

4. **Abrir la tienda**
   
   Abre `index.html` en tu navegador.

### Uso del Sistema

1. **Registro de Usuario**
   - Click en "Registrarse"
   - Completa el formulario
   - Verifica tu email con el código recibido

2. **Explorar Productos**
   - Navega por la tienda
   - Usa los filtros por categoría
   - Agrega productos al carrito

3. **Gestionar Carrito**
   - Agrega/elimina productos
   - Ajusta cantidades
   - Ve el total actualizado

4. **Checkout**
   - Click en "Proceder al Pago"
   - Serás redirigido a WhatsApp
   - Completa tu pedido

5. **Panel de Administración**
   - Ve a `admin.html`
   - Gestiona productos
   - Modifica precios
   - Controla stock

## 📄 Licencia

Este proyecto está bajo la Licencia MIT.

## 👨‍💻 Autor

**Café Premium** - Diseño y Desarrollo

## 🙏 Agradecimientos

- Google Fonts por las tipografías premium
- GSAP por las animaciones profesionales
- Unsplash por las imágenes de café de alta calidad

---

**Fecha de creación**: Abril 2026  
**Última actualización**: Mayo 2026  
**Versión**: 3.0 - Backend Completo + WhatsApp Business
