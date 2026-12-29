require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

if (!process.env.JWT_SECRET) {
    console.error('❌ Error fatal: JWT_SECRET no está configurado en las variables de entorno.');
    process.exit(1);
}

const db = require('./database/db');
const { securityHeaders } = require('./middleware/security');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const contactRoutes = require('./routes/contactRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Configuración base y proxy
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Headers de seguridad
app.use(securityHeaders);

// Configuración estricta de CORS
const parseAllowedOrigins = () => {
    const raw = process.env.FRONTEND_URL || '';
    const origins = raw
        .split(',')
        .map((origin) => origin.trim().replace(/\/+$/, ''))
        .filter(Boolean);

    if (!isProduction) {
        const devOrigins = [
            `http://localhost:${PORT}`,
            `http://127.0.0.1:${PORT}`,
            'http://localhost:3000',
            'http://127.0.0.1:3000',
            'http://localhost:5500',
            'http://127.0.0.1:5500'
        ];
        devOrigins.forEach((origin) => {
            if (!origins.includes(origin)) {
                origins.push(origin);
            }
        });
    }

    return origins;
};

const allowedOrigins = parseAllowedOrigins();

app.use(cors((req, callback) => {
    const requestOrigin = req.headers.origin;
    if (!requestOrigin) {
        return callback(null, { origin: true });
    }

    const normalizedOrigin = requestOrigin.trim().replace(/\/+$/, '');
    const host = req.get('host');
    const selfOrigin = host ? `${req.protocol}://${host}` : null;

    if (allowedOrigins.includes(normalizedOrigin) || (selfOrigin && normalizedOrigin === selfOrigin)) {
        return callback(null, { origin: true });
    }

    const corsError = new Error('Origen no permitido por política CORS');
    corsError.status = 403;
    return callback(corsError);
}));

// Parsing de body con límites estrictos
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Lista blanca explícita de archivos estáticos públicos del frontend
const sendAllowedFile = (filename) => (req, res, next) => {
    res.sendFile(path.join(__dirname, filename), (err) => {
        if (err) {
            if (err.code === 'ENOENT' || err.statusCode === 404) {
                return res.status(404).json({
                    success: false,
                    message: 'Archivo no encontrado'
                });
            }
            return next(err);
        }
    });
};

app.get('/', sendAllowedFile('index.html'));
app.get('/index.html', sendAllowedFile('index.html'));
app.get('/admin.html', sendAllowedFile('admin.html'));
app.get('/styles.css', sendAllowedFile('styles.css'));
app.get('/script.js', sendAllowedFile('script.js'));
app.get('/auth.js', sendAllowedFile('auth.js'));
app.get('/logo.png', sendAllowedFile('logo.png'));

const staticOptions = { dotfiles: 'ignore', index: false };
app.use('/Imagenes cafe caliente', express.static(path.join(__dirname, 'Imagenes cafe caliente'), staticOptions));
app.use('/Imagenes frappe', express.static(path.join(__dirname, 'Imagenes frappe'), staticOptions));
app.use('/Cubanitos', express.static(path.join(__dirname, 'Cubanitos'), staticOptions));
app.use('/Imagenes cafe granos', express.static(path.join(__dirname, 'Imagenes cafe granos'), staticOptions));

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/contact', contactRoutes);

// Ruta de health check con verificación de SQLite
app.get('/api/health', async (req, res) => {
    try {
        await db.getAsync('SELECT 1 AS ok');
        return res.json({
            success: true,
            message: 'Servidor funcionando correctamente',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error en health check de base de datos:', error.message);
        return res.status(503).json({
            success: false,
            message: 'Base de datos no disponible'
        });
    }
});

// Ruta para obtener configuración del frontend
app.get('/api/config', (req, res) => {
    const threshold = parseInt(process.env.SHIPPING_THRESHOLD, 10);
    const shippingCost = parseInt(process.env.SHIPPING_COST, 10);

    res.json({
        success: true,
        config: {
            shippingThreshold: Number.isFinite(threshold) ? threshold : 2,
            shippingCost: Number.isFinite(shippingCost) ? shippingCost : 2000,
            whatsappNumber: process.env.WHATSAPP_NUMBER || ''
        }
    });
});

// Manejo de errores
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
        return res.status(400).json({
            success: false,
            message: 'JSON inválido en el cuerpo de la solicitud'
        });
    }

    if (err.type === 'entity.too.large') {
        return res.status(413).json({
            success: false,
            message: 'El cuerpo de la solicitud excede el tamaño permitido'
        });
    }

    if (err.status === 403) {
        return res.status(403).json({
            success: false,
            message: err.message || 'Acceso denegado'
        });
    }

    console.error(err.stack || err.message);
    return res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
    });
});

// Ruta 404
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Ruta no encontrada'
    });
});

let server;

if (require.main === module) {
    db.ready
        .then(() => {
            server = app.listen(PORT, () => {
                console.log(`🚀 Servidor corriendo en el puerto ${PORT}`);
                console.log(`📡 API disponible en http://localhost:${PORT}/api`);
                console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
            });
        })
        .catch((err) => {
            console.error('❌ No se pudo inicializar la base de datos:', err.message);
            process.exit(1);
        });
}

const shutdown = (signal) => {
    console.log(`Recibida señal ${signal}. Cerrando servidor...`);
    const finish = () => {
        db.close((err) => {
            if (err) {
                console.error('Error al cerrar SQLite:', err.message);
                process.exit(1);
            }
            process.exit(0);
        });
    };

    if (server) {
        server.close(finish);
    } else {
        finish();
    }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
    console.error('Unhandled Promise Rejection:', reason);
});
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
});

module.exports = app;
