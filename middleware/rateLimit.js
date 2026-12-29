/**
 * Zero-dependency in-memory rate limiter for Express routes.
 */
const MAX_STORE_ENTRIES = 10000;

const createRateLimiter = ({
    windowMs = 15 * 60 * 1000,
    max = 20,
    message = 'Demasiadas solicitudes. Por favor intenta nuevamente más tarde.',
    keyGenerator
} = {}) => {
    const store = new Map();

    const cleanupInterval = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of store.entries()) {
            if (entry.resetAt <= now) {
                store.delete(key);
            }
        }
    }, Math.min(windowMs, 5 * 60 * 1000));

    if (typeof cleanupInterval.unref === 'function') {
        cleanupInterval.unref();
    }

    return (req, res, next) => {
        const now = Date.now();
        const key = keyGenerator ? keyGenerator(req) : (req.ip || req.connection?.remoteAddress || 'unknown');

        let entry = store.get(key);
        if (!entry || entry.resetAt <= now) {
            if (store.size >= MAX_STORE_ENTRIES) {
                // Evict oldest expired entries or clear oldest key to bound memory
                const firstKey = store.keys().next().value;
                if (firstKey !== undefined) {
                    store.delete(firstKey);
                }
            }
            entry = { count: 1, resetAt: now + windowMs };
            store.set(key, entry);
        } else {
            entry.count += 1;
        }

        const remaining = Math.max(0, max - entry.count);
        const resetSeconds = Math.ceil((entry.resetAt - now) / 1000);

        res.setHeader('X-RateLimit-Limit', String(max));
        res.setHeader('X-RateLimit-Remaining', String(remaining));
        res.setHeader('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));

        if (entry.count > max) {
            res.setHeader('Retry-After', String(Math.max(1, resetSeconds)));
            return res.status(429).json({
                success: false,
                message
            });
        }

        next();
    };
};

const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: 'Demasiados intentos de autenticación. Intenta nuevamente en 15 minutos.'
});

const strictAuthLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: 'Demasiados intentos. Por favor espera 15 minutos antes de volver a intentar.'
});

const checkoutLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: 'Demasiados intentos de checkout. Intenta nuevamente más tarde.'
});

const contactLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: 'Has enviado demasiados mensajes. Intenta nuevamente más tarde.'
});

module.exports = {
    createRateLimiter,
    authLimiter,
    strictAuthLimiter,
    checkoutLimiter,
    contactLimiter
};
