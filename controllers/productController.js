const db = require('../database/db');

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const parsePositiveInt = (value) => {
    if (typeof value === 'number') {
        return Number.isInteger(value) && value >= 1 ? value : null;
    }
    if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
        const n = Number(value.trim());
        return Number.isInteger(n) && n >= 1 ? n : null;
    }
    return null;
};

const parseNonNegativeInt = (value) => {
    if (typeof value === 'number') {
        return Number.isInteger(value) && value >= 0 ? value : null;
    }
    if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
        const n = Number(value.trim());
        return Number.isInteger(n) && n >= 0 ? n : null;
    }
    return null;
};

const parsePositiveNumber = (value) => {
    if (typeof value === 'boolean' || value === null || value === '') return null;
    if (typeof value === 'string' && !value.trim()) return null;
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : null;
};

const parseActiveFlag = (value) => {
    if (value === 1 || value === true || value === '1' || value === 'true') return 1;
    if (value === 0 || value === false || value === '0' || value === 'false') return 0;
    return null;
};

const isSafeImagePath = (value) => {
    if (typeof value !== 'string') return false;
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 500) return false;
    const lower = trimmed.toLowerCase();
    if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
        return false;
    }
    if (/^https?:\/\//i.test(trimmed)) return true;
    return !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !trimmed.startsWith('//');
};

// Obtener todos los productos activos (público)
const getAllProducts = async (req, res) => {
    try {
        const { category } = req.query;

        let query = 'SELECT * FROM products WHERE active = 1';
        const params = [];

        if (typeof category === 'string' && category.trim() && category !== 'all') {
            query += ' AND category = ?';
            params.push(category.trim());
        }

        query += ' ORDER BY name';

        const products = await db.allAsync(query, params);
        return res.json({
            success: true,
            products
        });
    } catch (error) {
        console.error('Error al obtener productos:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener todos los productos incluyendo inactivos (solo admin)
const getAllProductsAdmin = async (req, res) => {
    try {
        const { category } = req.query;

        let query = 'SELECT * FROM products';
        const params = [];

        if (typeof category === 'string' && category.trim() && category !== 'all') {
            query += ' WHERE category = ?';
            params.push(category.trim());
        }

        query += ' ORDER BY active DESC, name ASC';

        const products = await db.allAsync(query, params);
        return res.json({
            success: true,
            products
        });
    } catch (error) {
        console.error('Error al obtener productos (admin):', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener un producto por ID
const getProductById = async (req, res) => {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'ID de producto inválido'
            });
        }

        const product = await db.getAsync(
            'SELECT * FROM products WHERE id = ? AND active = 1',
            [id]
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
        }

        return res.json({
            success: true,
            product
        });
    } catch (error) {
        console.error('Error al obtener producto:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Crear nuevo producto (solo admin)
const createProduct = async (req, res) => {
    try {
        const { name, origin, price, image, category, description, stock, active } = req.body || {};

        if (
            !isNonEmptyString(name) ||
            !isNonEmptyString(origin) ||
            !isNonEmptyString(image) ||
            !isNonEmptyString(category) ||
            !isNonEmptyString(description) ||
            price === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: 'Todos los campos son obligatorios'
            });
        }

        if (!isSafeImagePath(image)) {
            return res.status(400).json({
                success: false,
                message: 'URL o ruta de imagen inválida'
            });
        }

        const parsedPrice = parsePositiveNumber(price);
        if (parsedPrice === null) {
            return res.status(400).json({
                success: false,
                message: 'El precio debe ser un número mayor a 0'
            });
        }

        const parsedStock = stock === undefined ? 0 : parseNonNegativeInt(stock);
        if (parsedStock === null) {
            return res.status(400).json({
                success: false,
                message: 'El stock debe ser un número entero mayor o igual a 0'
            });
        }

        const parsedActive = active === undefined ? 1 : parseActiveFlag(active);
        if (parsedActive === null) {
            return res.status(400).json({
                success: false,
                message: 'El estado activo debe ser 0 o 1'
            });
        }

        const result = await db.runAsync(
            `INSERT INTO products (name, origin, price, image, category, description, stock, active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                name.trim(),
                origin.trim(),
                parsedPrice,
                image.trim(),
                category.trim(),
                description.trim(),
                parsedStock,
                parsedActive
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Producto creado exitosamente',
            productId: result.lastID
        });
    } catch (error) {
        console.error('Error al crear producto:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Actualizar producto (solo admin)
const updateProduct = async (req, res) => {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'ID de producto inválido'
            });
        }

        const { name, origin, price, image, category, description, stock, active } = req.body || {};

        const updates = [];
        const params = [];

        if (name !== undefined) {
            if (!isNonEmptyString(name)) {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre no puede estar vacío'
                });
            }
            updates.push('name = ?');
            params.push(name.trim());
        }

        if (origin !== undefined) {
            if (!isNonEmptyString(origin)) {
                return res.status(400).json({
                    success: false,
                    message: 'El origen no puede estar vacío'
                });
            }
            updates.push('origin = ?');
            params.push(origin.trim());
        }

        if (price !== undefined) {
            const parsedPrice = parsePositiveNumber(price);
            if (parsedPrice === null) {
                return res.status(400).json({
                    success: false,
                    message: 'El precio debe ser un número mayor a 0'
                });
            }
            updates.push('price = ?');
            params.push(parsedPrice);
        }

        if (image !== undefined) {
            if (!isSafeImagePath(image)) {
                return res.status(400).json({
                    success: false,
                    message: 'URL o ruta de imagen inválida'
                });
            }
            updates.push('image = ?');
            params.push(image.trim());
        }

        if (category !== undefined) {
            if (!isNonEmptyString(category)) {
                return res.status(400).json({
                    success: false,
                    message: 'La categoría no puede estar vacía'
                });
            }
            updates.push('category = ?');
            params.push(category.trim());
        }

        if (description !== undefined) {
            if (!isNonEmptyString(description)) {
                return res.status(400).json({
                    success: false,
                    message: 'La descripción no puede estar vacía'
                });
            }
            updates.push('description = ?');
            params.push(description.trim());
        }

        if (stock !== undefined) {
            const parsedStock = parseNonNegativeInt(stock);
            if (parsedStock === null) {
                return res.status(400).json({
                    success: false,
                    message: 'El stock debe ser un número entero mayor o igual a 0'
                });
            }
            updates.push('stock = ?');
            params.push(parsedStock);
        }

        if (active !== undefined) {
            const parsedActive = parseActiveFlag(active);
            if (parsedActive === null) {
                return res.status(400).json({
                    success: false,
                    message: 'El estado activo debe ser 0 o 1'
                });
            }
            updates.push('active = ?');
            params.push(parsedActive);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No se proporcionaron campos válidos para actualizar'
            });
        }

        updates.push('updated_at = CURRENT_TIMESTAMP');
        params.push(id);

        const query = `UPDATE products SET ${updates.join(', ')} WHERE id = ?`;
        const result = await db.runAsync(query, params);

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
        }

        return res.json({
            success: true,
            message: 'Producto actualizado exitosamente'
        });
    } catch (error) {
        console.error('Error al actualizar producto:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Eliminar producto (soft delete, solo admin)
const deleteProduct = async (req, res) => {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'ID de producto inválido'
            });
        }

        const result = await db.runAsync(
            'UPDATE products SET active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [id]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
        }

        return res.json({
            success: true,
            message: 'Producto eliminado exitosamente'
        });
    } catch (error) {
        console.error('Error al eliminar producto:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener categorías activas
const getCategories = async (req, res) => {
    try {
        const categories = await db.allAsync(
            'SELECT DISTINCT category FROM products WHERE active = 1 ORDER BY category'
        );

        return res.json({
            success: true,
            categories: categories.map((c) => c.category)
        });
    } catch (error) {
        console.error('Error al obtener categorías:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

module.exports = {
    getAllProducts,
    getAllProductsAdmin,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    getCategories
};
