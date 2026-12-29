const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { authLimiter, strictAuthLimiter } = require('../middleware/rateLimit');

// Registro
router.post('/register', authLimiter, authController.register);

// Verificar email
router.post('/verify-email', strictAuthLimiter, authController.verifyEmail);

// Reenviar código de verificación
router.post('/resend-verification', strictAuthLimiter, authController.resendVerificationCode);

// Login
router.post('/login', authLimiter, authController.login);

// Recuperar contraseña
router.post('/forgot-password', strictAuthLimiter, authController.forgotPassword);

// Restablecer contraseña
router.post('/reset-password', strictAuthLimiter, authController.resetPassword);

// Obtener perfil (requiere autenticación)
router.get('/profile', authenticateToken, authController.getProfile);

module.exports = router;
