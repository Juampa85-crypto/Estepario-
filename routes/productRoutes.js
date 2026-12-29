const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Obtener todos los productos activos (público)
router.get('/', productController.getAllProducts);

// Obtener categorías activas (público)
router.get('/categories', productController.getCategories);

// Obtener todos los productos incluyendo inactivos (solo admin)
router.get('/admin/all', authenticateToken, requireAdmin, productController.getAllProductsAdmin);

// Obtener un producto activo por ID (público)
router.get('/:id', productController.getProductById);

// Crear producto (requiere autenticación de admin)
router.post('/', authenticateToken, requireAdmin, productController.createProduct);

// Actualizar producto (requiere autenticación de admin)
router.put('/:id', authenticateToken, requireAdmin, productController.updateProduct);

// Eliminar producto (requiere autenticación de admin)
router.delete('/:id', authenticateToken, requireAdmin, productController.deleteProduct);

module.exports = router;
