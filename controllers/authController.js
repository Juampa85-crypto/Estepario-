const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database/db');
const emailService = require('../services/emailService');

const VERIFICATION_TTL_MS = 15 * 60 * 1000; // 15 minutos
const RESET_TTL_MS = 60 * 60 * 1000; // 1 hora
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

const isValidEmail = (email) => typeof email === 'string' && email.length <= 254 && EMAIL_REGEX.test(email);

const generateCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();

const timingSafeCodeMatch = (expected, provided) => {
    if (typeof expected !== 'string' || typeof provided !== 'string') return false;
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(provided, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
};

const signToken = (user) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET no configurado');
    }
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            name: user.name,
            verified: user.verified ? 1 : 0,
            is_admin: user.is_admin ? 1 : 0
        },
        secret,
        {
            algorithm: 'HS256',
            expiresIn: process.env.JWT_EXPIRES_IN || '7d'
        }
    );
};

// Registrar usuario
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Todos los campos son obligatorios'
            });
        }

        const cleanName = name.trim();
        const cleanEmail = normalizeEmail(email);

        if (!cleanName || !cleanEmail || !password) {
            return res.status(400).json({
                success: false,
                message: 'Todos los campos son obligatorios'
            });
        }

        if (cleanName.length < 2 || cleanName.length > 100) {
            return res.status(400).json({
                success: false,
                message: 'El nombre debe tener entre 2 y 100 caracteres'
            });
        }

        if (!isValidEmail(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Formato de email inválido'
            });
        }

        if (password.length < 6 || password.length > 72) {
            return res.status(400).json({
                success: false,
                message: 'La contraseña debe tener entre 6 y 72 caracteres'
            });
        }

        const existingUser = await db.getAsync(
            'SELECT id FROM users WHERE LOWER(email) = ?',
            [cleanEmail]
        );

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'El email ya está registrado'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const verificationCode = generateCode();
        const verificationExpires = new Date(Date.now() + VERIFICATION_TTL_MS).toISOString();

        const insertResult = await db.runAsync(
            'INSERT INTO users (name, email, password, verification_code, verification_expires, is_admin) VALUES (?, ?, ?, ?, ?, 0)',
            [cleanName, cleanEmail, hashedPassword, verificationCode, verificationExpires]
        );

        try {
            await emailService.sendVerificationEmail(cleanEmail, cleanName, verificationCode);
        } catch (emailErr) {
            console.error('Error al enviar correo de verificación:', emailErr.message);
            await db.runAsync('DELETE FROM users WHERE id = ?', [insertResult.lastID]);
            return res.status(503).json({
                success: false,
                message: 'No se pudo enviar el correo de verificación. Intenta nuevamente más tarde.'
            });
        }

        return res.status(201).json({
            success: true,
            message: 'Usuario registrado exitosamente. Por favor verifica tu email.',
            userId: insertResult.lastID
        });
    } catch (error) {
        console.error('Error en registro:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Verificar email
const verifyEmail = async (req, res) => {
    try {
        const { email, code } = req.body || {};

        if (typeof email !== 'string' || typeof code !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Email y código son requeridos'
            });
        }

        const cleanEmail = normalizeEmail(email);
        const cleanCode = code.trim().toUpperCase();

        if (!cleanEmail || !cleanCode) {
            return res.status(400).json({
                success: false,
                message: 'Email y código son requeridos'
            });
        }

        const user = await db.getAsync(
            'SELECT * FROM users WHERE LOWER(email) = ?',
            [cleanEmail]
        );

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Código de verificación inválido o expirado'
            });
        }

        if (user.verified) {
            return res.status(400).json({
                success: false,
                message: 'El email ya ha sido verificado'
            });
        }

        if (!user.verification_code || !timingSafeCodeMatch(user.verification_code, cleanCode)) {
            return res.status(400).json({
                success: false,
                message: 'Código de verificación inválido o expirado'
            });
        }

        if (!user.verification_expires || new Date(user.verification_expires) < new Date()) {
            return res.status(400).json({
                success: false,
                message: 'El código de verificación ha expirado. Solicita uno nuevo.'
            });
        }

        await db.runAsync(
            'UPDATE users SET verified = 1, verification_code = NULL, verification_expires = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [user.id]
        );

        const updatedUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            verified: 1,
            is_admin: user.is_admin ? 1 : 0
        };

        const token = signToken(updatedUser);

        return res.json({
            success: true,
            message: 'Email verificado exitosamente',
            token,
            user: updatedUser
        });
    } catch (error) {
        console.error('Error en verificación:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Reenviar código de verificación
const resendVerificationCode = async (req, res) => {
    try {
        const { email } = req.body || {};

        if (typeof email !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'El email es obligatorio'
            });
        }

        const cleanEmail = normalizeEmail(email);
        if (!cleanEmail || !isValidEmail(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Formato de email inválido'
            });
        }

        const uniformMessage = 'Si el email existe y no está verificado, recibirás un nuevo código de verificación.';

        const user = await db.getAsync(
            'SELECT * FROM users WHERE LOWER(email) = ?',
            [cleanEmail]
        );

        if (!user || user.verified) {
            return res.json({
                success: true,
                message: uniformMessage
            });
        }

        const newCode = generateCode();
        const expiresAt = new Date(Date.now() + VERIFICATION_TTL_MS).toISOString();

        await db.runAsync(
            'UPDATE users SET verification_code = ?, verification_expires = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [newCode, expiresAt, user.id]
        );

        try {
            await emailService.sendVerificationEmail(user.email, user.name, newCode);
        } catch (emailErr) {
            console.error('Error al reenviar correo de verificación:', emailErr.message);
            return res.status(503).json({
                success: false,
                message: 'No se pudo enviar el correo de verificación. Intenta nuevamente más tarde.'
            });
        }

        return res.json({
            success: true,
            message: uniformMessage
        });
    } catch (error) {
        console.error('Error al reenviar código:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Iniciar sesión
const login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Email y contraseña son obligatorios'
            });
        }

        const cleanEmail = normalizeEmail(email);
        if (!cleanEmail || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email y contraseña son obligatorios'
            });
        }

        const user = await db.getAsync(
            'SELECT * FROM users WHERE LOWER(email) = ?',
            [cleanEmail]
        );

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales inválidas'
            });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales inválidas'
            });
        }

        const userPayload = {
            id: user.id,
            name: user.name,
            email: user.email,
            verified: user.verified ? 1 : 0,
            is_admin: user.is_admin ? 1 : 0
        };

        const token = signToken(userPayload);

        return res.json({
            success: true,
            message: 'Inicio de sesión exitoso',
            token,
            user: userPayload
        });
    } catch (error) {
        console.error('Error en login:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Solicitar recuperación de contraseña
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body || {};

        if (typeof email !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'El email es obligatorio'
            });
        }

        const cleanEmail = normalizeEmail(email);
        if (!cleanEmail || !isValidEmail(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Formato de email inválido'
            });
        }

        const uniformMessage = 'Si el email existe, recibirás un código de recuperación.';

        const user = await db.getAsync(
            'SELECT * FROM users WHERE LOWER(email) = ?',
            [cleanEmail]
        );

        if (!user) {
            return res.json({
                success: true,
                message: uniformMessage
            });
        }

        const resetCode = generateCode();
        const expiresAt = new Date(Date.now() + RESET_TTL_MS).toISOString();

        await db.runAsync(
            'UPDATE users SET reset_password_code = ?, reset_password_expires = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [resetCode, expiresAt, user.id]
        );

        try {
            await emailService.sendResetPasswordEmail(user.email, user.name, resetCode);
        } catch (emailErr) {
            console.error('Error al enviar correo de recuperación:', emailErr.message);
            return res.status(503).json({
                success: false,
                message: 'No se pudo enviar el correo de recuperación. Intenta nuevamente más tarde.'
            });
        }

        return res.json({
            success: true,
            message: uniformMessage
        });
    } catch (error) {
        console.error('Error en recuperación:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Restablecer contraseña
const resetPassword = async (req, res) => {
    try {
        const { email, code, newPassword } = req.body || {};

        if (typeof email !== 'string' || typeof code !== 'string' || typeof newPassword !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Todos los campos son obligatorios'
            });
        }

        const cleanEmail = normalizeEmail(email);
        const cleanCode = code.trim().toUpperCase();

        if (!cleanEmail || !cleanCode || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Todos los campos son obligatorios'
            });
        }

        if (newPassword.length < 6 || newPassword.length > 72) {
            return res.status(400).json({
                success: false,
                message: 'La contraseña debe tener entre 6 y 72 caracteres'
            });
        }

        const user = await db.getAsync(
            'SELECT * FROM users WHERE LOWER(email) = ?',
            [cleanEmail]
        );

        if (!user || !user.reset_password_code || !timingSafeCodeMatch(user.reset_password_code, cleanCode)) {
            return res.status(400).json({
                success: false,
                message: 'Código de recuperación inválido o expirado'
            });
        }

        if (!user.reset_password_expires || new Date(user.reset_password_expires) < new Date()) {
            return res.status(400).json({
                success: false,
                message: 'El código de recuperación ha expirado'
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await db.runAsync(
            'UPDATE users SET password = ?, reset_password_code = NULL, reset_password_expires = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [hashedPassword, user.id]
        );

        return res.json({
            success: true,
            message: 'Contraseña restablecida exitosamente'
        });
    } catch (error) {
        console.error('Error al restablecer contraseña:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener perfil de usuario
const getProfile = async (req, res) => {
    try {
        const userId = req.user.id;

        const user = await db.getAsync(
            'SELECT id, name, email, verified, is_admin, created_at FROM users WHERE id = ?',
            [userId]
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        return res.json({
            success: true,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                verified: user.verified ? 1 : 0,
                is_admin: user.is_admin ? 1 : 0,
                created_at: user.created_at
            }
        });
    } catch (error) {
        console.error('Error al obtener perfil:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

module.exports = {
    register,
    verifyEmail,
    resendVerificationCode,
    login,
    forgotPassword,
    resetPassword,
    getProfile
};
