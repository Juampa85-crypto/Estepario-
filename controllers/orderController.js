const db = require('../database/db');

const VALID_ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'delivered', 'cancelled'];

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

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

const safeParseItems = (itemsJson) => {
    try {
        const parsed = JSON.parse(itemsJson);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

// Calcular costo de envío
const calculateShipping = (itemsCount) => {
    const threshold = parseInt(process.env.SHIPPING_THRESHOLD, 10);
    const shippingCost = parseInt(process.env.SHIPPING_COST, 10);
    const effectiveThreshold = Number.isFinite(threshold) ? threshold : 2;
    const effectiveCost = Number.isFinite(shippingCost) ? shippingCost : 2000;

    return itemsCount > effectiveThreshold ? 0 : effectiveCost;
};

// Generar mensaje de WhatsApp
const generateWhatsAppMessage = (order) => {
    const items = typeof order.items === 'string' ? safeParseItems(order.items) : (order.items || []);
    const itemsList = items.map((item) =>
        `• ${item.name} (x${item.quantity}) - $${(item.price * item.quantity).toFixed(2)}`
    ).join('\n');

    const header = process.env.WHATSAPP_MESSAGE || 'Hola! Quiero realizar el siguiente pedido:';
    return `${header}

📋 *DETALLE DEL PEDIDO #${order.id}*

👤 *Cliente:* ${order.user_name}
📧 *Email:* ${order.user_email}

📦 *Productos:*
${itemsList}

💰 *Subtotal:* $${Number(order.subtotal).toFixed(2)}
🚚 *Envío:* ${order.shipping_cost === 0 ? '¡GRATIS!' : '$' + Number(order.shipping_cost).toFixed(2)}
💵 *TOTAL:* $${Number(order.total).toFixed(2)}

📅 *Fecha:* ${new Date(order.created_at).toLocaleString('es-AR')}

_Este pedido fue generado automáticamente desde Café Premium_`;
};

const buildWhatsAppUrl = (message) => {
    const whatsappNumber = (process.env.WHATSAPP_NUMBER || '').trim();
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
};

// Obtener carrito del usuario
const getCart = async (req, res) => {
    try {
        const userId = req.user.id;

        const query = `
            SELECT c.*, p.name, p.price, p.image, p.category, p.stock
            FROM carts c
            JOIN products p ON c.product_id = p.id
            WHERE c.user_id = ? AND p.active = 1
        `;

        const cartItems = await db.allAsync(query, [userId]);

        const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const itemsCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
        const shippingCost = calculateShipping(itemsCount);
        const total = subtotal + shippingCost;

        return res.json({
            success: true,
            cart: cartItems,
            summary: {
                subtotal,
                itemsCount,
                shippingCost,
                total
            }
        });
    } catch (error) {
        console.error('Error al obtener carrito:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Agregar producto al carrito (atómico con verificación de stock acumulado)
const addToCart = async (req, res) => {
    try {
        const userId = req.user.id;
        const { productId: rawProductId, quantity: rawQuantity = 1 } = req.body || {};

        const productId = parsePositiveInt(rawProductId);
        if (!productId) {
            return res.status(400).json({
                success: false,
                message: 'ID de producto inválido'
            });
        }

        const quantity = parsePositiveInt(rawQuantity);
        if (!quantity) {
            return res.status(400).json({
                success: false,
                message: 'La cantidad debe ser un número entero mayor o igual a 1'
            });
        }

        await db.runInTransaction(async () => {
            const product = await db.getAsync(
                'SELECT id, name, stock, active FROM products WHERE id = ? AND active = 1',
                [productId]
            );

            if (!product) {
                throw new HttpError(404, 'Producto no encontrado');
            }

            const existingItem = await db.getAsync(
                'SELECT quantity FROM carts WHERE user_id = ? AND product_id = ?',
                [userId, productId]
            );

            const currentQty = existingItem ? existingItem.quantity : 0;
            const newQty = currentQty + quantity;

            if (product.stock < newQty) {
                throw new HttpError(
                    400,
                    `Stock insuficiente. Disponibles: ${product.stock} (ya tienes ${currentQty} en el carrito)`
                );
            }

            await db.runAsync(
                `INSERT INTO carts (user_id, product_id, quantity)
                 VALUES (?, ?, ?)
                 ON CONFLICT(user_id, product_id)
                 DO UPDATE SET quantity = ?, updated_at = CURRENT_TIMESTAMP`,
                [userId, productId, newQty, newQty]
            );
        });

        return res.json({
            success: true,
            message: 'Producto agregado al carrito'
        });
    } catch (error) {
        if (error instanceof HttpError) {
            return res.status(error.status).json({
                success: false,
                message: error.message
            });
        }
        console.error('Error al agregar al carrito:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Actualizar cantidad en el carrito
const updateCartItem = async (req, res) => {
    try {
        const userId = req.user.id;
        const productId = parsePositiveInt(req.params.productId);
        const { quantity: rawQuantity } = req.body || {};

        if (!productId) {
            return res.status(400).json({
                success: false,
                message: 'ID de producto inválido'
            });
        }

        const quantity = parseNonNegativeInt(rawQuantity);
        if (quantity === null) {
            return res.status(400).json({
                success: false,
                message: 'La cantidad debe ser un número entero mayor o igual a 0'
            });
        }

        if (quantity === 0) {
            const delResult = await db.runAsync(
                'DELETE FROM carts WHERE user_id = ? AND product_id = ?',
                [userId, productId]
            );

            if (delResult.changes === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Producto no encontrado en el carrito'
                });
            }

            return res.json({
                success: true,
                message: 'Producto eliminado del carrito'
            });
        }

        const product = await db.getAsync(
            'SELECT stock FROM products WHERE id = ? AND active = 1',
            [productId]
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
        }

        if (product.stock < quantity) {
            return res.status(400).json({
                success: false,
                message: `Solo hay ${product.stock} unidades disponibles`
            });
        }

        const updateResult = await db.runAsync(
            'UPDATE carts SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND product_id = ?',
            [quantity, userId, productId]
        );

        if (updateResult.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado en el carrito'
            });
        }

        return res.json({
            success: true,
            message: 'Carrito actualizado'
        });
    } catch (error) {
        console.error('Error al actualizar carrito:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Eliminar del carrito
const removeFromCart = async (req, res) => {
    try {
        const userId = req.user.id;
        const productId = parsePositiveInt(req.params.productId);

        if (!productId) {
            return res.status(400).json({
                success: false,
                message: 'ID de producto inválido'
            });
        }

        const result = await db.runAsync(
            'DELETE FROM carts WHERE user_id = ? AND product_id = ?',
            [userId, productId]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado en el carrito'
            });
        }

        return res.json({
            success: true,
            message: 'Producto eliminado del carrito'
        });
    } catch (error) {
        console.error('Error al eliminar del carrito:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Vaciar carrito
const clearCart = async (req, res) => {
    try {
        const userId = req.user.id;

        await db.runAsync('DELETE FROM carts WHERE user_id = ?', [userId]);

        return res.json({
            success: true,
            message: 'Carrito vaciado'
        });
    } catch (error) {
        console.error('Error al vaciar carrito:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Crear orden de forma transaccional y enviar a WhatsApp
const createOrder = async (req, res) => {
    try {
        const userId = req.user.id;

        const createdOrder = await db.runInTransaction(async () => {
            const user = await db.getAsync(
                'SELECT id, name, email FROM users WHERE id = ?',
                [userId]
            );

            if (!user) {
                throw new HttpError(401, 'Usuario no encontrado');
            }

            const cartItems = await db.allAsync(
                `SELECT c.product_id, c.quantity, p.name, p.price, p.stock, p.active
                 FROM carts c
                 JOIN products p ON c.product_id = p.id
                 WHERE c.user_id = ?`,
                [userId]
            );

            if (cartItems.length === 0) {
                throw new HttpError(400, 'El carrito está vacío');
            }

            for (const item of cartItems) {
                if (!item.active) {
                    throw new HttpError(400, `El producto "${item.name}" ya no está disponible`);
                }
                if (!Number.isInteger(item.quantity) || item.quantity < 1) {
                    throw new HttpError(400, `Cantidad inválida para "${item.name}"`);
                }
                if (item.stock < item.quantity) {
                    throw new HttpError(
                        400,
                        `Stock insuficiente para "${item.name}". Disponibles: ${item.stock}`
                    );
                }
            }

            for (const item of cartItems) {
                const stockUpdate = await db.runAsync(
                    `UPDATE products
                     SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP
                     WHERE id = ? AND active = 1 AND stock >= ?`,
                    [item.quantity, item.product_id, item.quantity]
                );

                if (stockUpdate.changes === 0) {
                    throw new HttpError(409, `Stock insuficiente para "${item.name}"`);
                }
            }

            const items = cartItems.map((item) => ({
                id: item.product_id,
                name: item.name,
                price: item.price,
                quantity: item.quantity
            }));

            const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const itemsCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
            const shippingCost = calculateShipping(itemsCount);
            const total = subtotal + shippingCost;

            const insertResult = await db.runAsync(
                `INSERT INTO orders (user_id, user_name, user_email, items, subtotal, shipping_cost, total, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
                [userId, user.name, user.email, JSON.stringify(items), subtotal, shippingCost, total]
            );

            const orderId = insertResult.lastID;
            const orderSnapshot = {
                id: orderId,
                user_name: user.name,
                user_email: user.email,
                items,
                subtotal,
                shipping_cost: shippingCost,
                total,
                created_at: new Date().toISOString()
            };

            const whatsappMessage = generateWhatsAppMessage(orderSnapshot);
            const whatsappUrl = buildWhatsAppUrl(whatsappMessage);

            await db.runAsync(
                'UPDATE orders SET whatsapp_message = ? WHERE id = ?',
                [whatsappMessage, orderId]
            );

            await db.runAsync('DELETE FROM carts WHERE user_id = ?', [userId]);

            return {
                id: orderId,
                subtotal,
                shippingCost,
                total,
                itemsCount,
                whatsappUrl
            };
        });

        return res.json({
            success: true,
            message: 'Orden creada exitosamente',
            order: createdOrder
        });
    } catch (error) {
        if (error instanceof HttpError) {
            return res.status(error.status).json({
                success: false,
                message: error.message
            });
        }
        console.error('Error al crear orden:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener órdenes del usuario
const getUserOrders = async (req, res) => {
    try {
        const userId = req.user.id;

        const orders = await db.allAsync(
            'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
            [userId]
        );

        return res.json({
            success: true,
            orders: orders.map((order) => ({
                ...order,
                items: safeParseItems(order.items)
            }))
        });
    } catch (error) {
        console.error('Error al obtener órdenes:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener orden por ID
const getOrderById = async (req, res) => {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'ID de orden inválido'
            });
        }

        const userId = req.user.id;
        const order = await db.getAsync(
            'SELECT * FROM orders WHERE id = ? AND user_id = ?',
            [id, userId]
        );

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Orden no encontrada'
            });
        }

        const parsedItems = safeParseItems(order.items);
        const whatsappMessage = order.whatsapp_message || generateWhatsAppMessage({
            ...order,
            items: parsedItems
        });

        return res.json({
            success: true,
            order: {
                ...order,
                items: parsedItems,
                whatsappUrl: buildWhatsAppUrl(whatsappMessage)
            }
        });
    } catch (error) {
        console.error('Error al obtener orden:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Obtener TODAS las órdenes de la tienda (solo admin)
const getAllOrders = async (req, res) => {
    try {
        const orders = await db.allAsync('SELECT * FROM orders ORDER BY created_at DESC');

        return res.json({
            success: true,
            orders: orders.map((order) => ({
                ...order,
                items: safeParseItems(order.items)
            }))
        });
    } catch (error) {
        console.error('Error al obtener todas las órdenes:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Actualizar estado de una orden (solo admin)
const updateOrderStatus = async (req, res) => {
    try {
        const id = parsePositiveInt(req.params.id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'ID de orden inválido'
            });
        }

        const { status } = req.body || {};
        if (typeof status !== 'string' || !VALID_ORDER_STATUSES.includes(status.trim())) {
            return res.status(400).json({
                success: false,
                message: `Estado inválido. Valores permitidos: ${VALID_ORDER_STATUSES.join(', ')}`
            });
        }

        const cleanStatus = status.trim();
        const existingOrder = await db.getAsync('SELECT * FROM orders WHERE id = ?', [id]);
        if (!existingOrder) {
            return res.status(404).json({
                success: false,
                message: 'Orden no encontrada'
            });
        }

        await db.runAsync('UPDATE orders SET status = ? WHERE id = ?', [cleanStatus, id]);

        return res.json({
            success: true,
            message: 'Estado de orden actualizado',
            order: {
                ...existingOrder,
                status: cleanStatus,
                items: safeParseItems(existingOrder.items)
            }
        });
    } catch (error) {
        console.error('Error al actualizar estado de orden:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    createOrder,
    getUserOrders,
    getOrderById,
    getAllOrders,
    updateOrderStatus
};
