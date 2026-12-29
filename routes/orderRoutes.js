const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticateToken, requireVerified, requireAdmin } = require('../middleware/auth');
const { checkoutLimiter } = require('../middleware/rateLimit');

// Obtener carrito (requiere autenticación y verificación)
router.get('/cart', authenticateToken, requireVerified, orderController.getCart);

// Agregar al carrito (requiere autenticación y verificación)
router.post('/cart', authenticateToken, requireVerified, orderController.addToCart);

// Actualizar item del carrito (requiere autenticación y verificación)
router.put('/cart/:productId', authenticateToken, requireVerified, orderController.updateCartItem);

// Eliminar del carrito (requiere autenticación y verificación)
router.delete('/cart/:productId', authenticateToken, requireVerified, orderController.removeFromCart);

// Vaciar carrito (requiere autenticación y verificación)
router.delete('/cart', authenticateToken, requireVerified, orderController.clearCart);

// Crear orden (requiere autenticación, verificación y rate limit)
router.post('/checkout', checkoutLimiter, authenticateToken, requireVerified, orderController.createOrder);

// Obtener todas las órdenes globales (solo administradores)
router.get('/admin', authenticateToken, requireAdmin, orderController.getAllOrders);

// Actualizar estado de orden (solo administradores)
router.patch('/admin/:id/status', authenticateToken, requireAdmin, orderController.updateOrderStatus);

// Obtener órdenes del usuario (requiere autenticación)
router.get('/orders', authenticateToken, orderController.getUserOrders);

// Obtener orden por ID (requiere autenticación)
router.get('/orders/:id', authenticateToken, orderController.getOrderById);

module.exports = router;
