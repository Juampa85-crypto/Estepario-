const jwt = require('jsonwebtoken');
const db = require('../database/db');

// Middleware para verificar token JWT y validar estado vivo en base de datos
const authenticateToken = (req, res, next) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        console.error('Error crítico: JWT_SECRET no configurado');
        return res.status(500).json({
            success: false,
            message: 'Error de configuración de autenticación'
        });
    }

    const authHeader = req.headers['authorization'];
    const token = typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : null;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Acceso denegado. Token no proporcionado.'
        });
    }

    jwt.verify(token, secret, { algorithms: ['HS256'] }, async (err, decoded) => {
        if (err || !decoded || !decoded.id) {
            return res.status(401).json({
                success: false,
                message: 'Token inválido o expirado.'
            });
        }

        try {
            const user = await db.getAsync(
                'SELECT id, name, email, verified, is_admin FROM users WHERE id = ?',
                [decoded.id]
            );

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Sesión inválida. Usuario no encontrado.'
                });
            }

            req.user = {
                id: user.id,
                name: user.name,
                email: user.email,
                verified: user.verified ? 1 : 0,
                is_admin: user.is_admin ? 1 : 0
            };

            next();
        } catch (dbErr) {
            console.error('Error al validar usuario en authenticateToken:', dbErr.message);
            return res.status(500).json({
                success: false,
                message: 'Error interno al verificar sesión'
            });
        }
    });
};

// Middleware para verificar si el usuario está verificado
const requireVerified = (req, res, next) => {
    if (!req.user || !req.user.verified) {
        return res.status(403).json({
            success: false,
            message: 'Debes verificar tu email para realizar esta acción.'
        });
    }
    next();
};

// Middleware para verificar si es admin
const requireAdmin = (req, res, next) => {
    if (!req.user || !req.user.is_admin) {
        return res.status(403).json({
            success: false,
            message: 'Acceso denegado. Se requieren privilegios de administrador.'
        });
    }
    next();
};

module.exports = {
    authenticateToken,
    requireVerified,
    requireAdmin
};
