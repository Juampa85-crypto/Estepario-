const path = require('path');
const { AsyncLocalStorage } = require('async_hooks');

const usePostgres = Boolean(process.env.DATABASE_URL);
const db = {};

let runAsync;
let getAsync;
let allAsync;
let runInTransaction;
let closeDb;
let ready;

function toPgPlaceholders(sql) {
    let index = 0;
    let inSingleQuote = false;
    let out = '';
    for (let i = 0; i < sql.length; i += 1) {
        const ch = sql[i];
        if (ch === "'") {
            inSingleQuote = !inSingleQuote;
            out += ch;
        } else if (ch === '?' && !inSingleQuote) {
            index += 1;
            out += `$${index}`;
        } else {
            out += ch;
        }
    }
    return out;
}

function appendReturningId(sql) {
    const trimmed = sql.trim().replace(/;+$/, '');
    if (/^INSERT\s+INTO\b/i.test(trimmed) && !/\bRETURNING\b/i.test(trimmed)) {
        return `${trimmed} RETURNING id`;
    }
    return sql;
}

if (usePostgres) {
    const { Pool } = require('pg');
    const txStorage = new AsyncLocalStorage();

    const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false }
    });

    const queryTarget = () => txStorage.getStore() || pool;

    runAsync = async (sql, params = []) => {
        const pgSql = appendReturningId(toPgPlaceholders(sql));
        const res = await queryTarget().query(pgSql, params);
        return {
            lastID: res.rows && res.rows[0] && res.rows[0].id !== undefined ? res.rows[0].id : null,
            changes: res.rowCount || 0
        };
    };

    getAsync = async (sql, params = []) => {
        const res = await queryTarget().query(toPgPlaceholders(sql), params);
        return res.rows[0];
    };

    allAsync = async (sql, params = []) => {
        const res = await queryTarget().query(toPgPlaceholders(sql), params);
        return res.rows;
    };

    runInTransaction = async (work) => {
        const client = await pool.connect();
        await client.query('BEGIN');
        try {
            const result = await txStorage.run(client, work);
            await client.query('COMMIT');
            return result;
        } catch (err) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackErr) {
                console.error('Error al hacer ROLLBACK:', rollbackErr.message);
            }
            throw err;
        } finally {
            client.release();
        }
    };

    closeDb = (cb) => {
        pool.end()
            .then(() => {
                if (cb) cb(null);
            })
            .catch((err) => {
                if (cb) cb(err);
            });
    };

    ready = pool.query('SELECT 1')
        .then(() => {
            console.log('Conectado a la base de datos PostgreSQL (Supabase)');
            return initializeDatabase();
        })
        .catch((err) => {
            console.error('Error al conectar/inicializar PostgreSQL:', err.message);
            throw err;
        });
} else {
    const sqlite3 = require('sqlite3').verbose();
    const dbPath = path.join(__dirname, 'cafe_premium.db');

    let resolveReady;
    let rejectReady;
    ready = new Promise((resolve, reject) => {
        resolveReady = resolve;
        rejectReady = reject;
    });

    const sqliteDb = new sqlite3.Database(dbPath, (err) => {
        if (err) {
            console.error('Error al conectar con la base de datos:', err.message);
            rejectReady(err);
        } else {
            console.log('Conectado a la base de datos SQLite');
            initializeDatabase()
                .then(resolveReady)
                .catch((initErr) => {
                    console.error('Error al inicializar la base de datos:', initErr.message);
                    rejectReady(initErr);
                });
        }
    });

    runAsync = (sql, params = []) => new Promise((resolve, reject) => {
        sqliteDb.run(sql, params, function (err) {
            if (err) {
                return reject(err);
            }
            resolve({ lastID: this.lastID, changes: this.changes });
        });
    });

    getAsync = (sql, params = []) => new Promise((resolve, reject) => {
        sqliteDb.get(sql, params, (err, row) => {
            if (err) {
                return reject(err);
            }
            resolve(row);
        });
    });

    allAsync = (sql, params = []) => new Promise((resolve, reject) => {
        sqliteDb.all(sql, params, (err, rows) => {
            if (err) {
                return reject(err);
            }
            resolve(rows);
        });
    });

    // Mutex de transacciones para evitar intercalado de BEGIN IMMEDIATE en una misma conexión SQLite
    let txQueue = Promise.resolve();

    runInTransaction = (work) => {
        const next = txQueue.then(async () => {
            await runAsync('BEGIN IMMEDIATE');
            try {
                const result = await work();
                await runAsync('COMMIT');
                return result;
            } catch (err) {
                try {
                    await runAsync('ROLLBACK');
                } catch (rollbackErr) {
                    console.error('Error al hacer ROLLBACK:', rollbackErr.message);
                }
                throw err;
            }
        });

        txQueue = next.catch(() => {});
        return next;
    };

    closeDb = (cb) => sqliteDb.close(cb);
}

async function safeAddColumn(table, columnDef) {
    if (usePostgres) {
        await runAsync(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${columnDef}`);
        return;
    }
    try {
        await runAsync(`ALTER TABLE ${table} ADD COLUMN ${columnDef}`);
        console.log(`Migración: Columna "${columnDef}" agregada a ${table}`);
    } catch (err) {
        if (!err.message.includes('duplicate column name')) {
            throw err;
        }
    }
}

// Inicializar la base de datos con las tablas necesarias
async function initializeDatabase() {
    if (!usePostgres) {
        await runAsync('PRAGMA foreign_keys = ON');
        await runAsync('PRAGMA journal_mode = WAL');
        await runAsync('PRAGMA busy_timeout = 5000');
    }

    const idType = usePostgres ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    const flagType = usePostgres ? 'INTEGER' : 'BOOLEAN';
    const floatType = usePostgres ? 'DOUBLE PRECISION' : 'REAL';
    const dateType = usePostgres ? 'TIMESTAMPTZ' : 'DATETIME';

    // Tabla de usuarios
    await runAsync(`CREATE TABLE IF NOT EXISTS users (
        id ${idType},
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        verified ${flagType} DEFAULT 0,
        verification_code TEXT,
        verification_expires ${dateType},
        reset_password_code TEXT,
        reset_password_expires ${dateType},
        is_admin ${flagType} DEFAULT 0,
        created_at ${dateType} DEFAULT CURRENT_TIMESTAMP,
        updated_at ${dateType} DEFAULT CURRENT_TIMESTAMP
    )`);
    console.log('Tabla users creada o verificada');

    // Migraciones seguras para bases existentes
    await safeAddColumn('users', `is_admin ${flagType} DEFAULT 0`);
    await safeAddColumn('users', `verification_expires ${dateType}`);

    // Tabla de productos
    await runAsync(`CREATE TABLE IF NOT EXISTS products (
        id ${idType},
        name TEXT NOT NULL,
        origin TEXT NOT NULL,
        price ${floatType} NOT NULL,
        image TEXT NOT NULL,
        category TEXT NOT NULL,
        description TEXT NOT NULL,
        stock INTEGER DEFAULT 0,
        active ${flagType} DEFAULT 1,
        created_at ${dateType} DEFAULT CURRENT_TIMESTAMP,
        updated_at ${dateType} DEFAULT CURRENT_TIMESTAMP
    )`);
    console.log('Tabla products creada o verificada');

    // Tabla de órdenes
    await runAsync(`CREATE TABLE IF NOT EXISTS orders (
        id ${idType},
        user_id INTEGER NOT NULL,
        user_name TEXT NOT NULL,
        user_email TEXT NOT NULL,
        items TEXT NOT NULL,
        subtotal ${floatType} NOT NULL,
        shipping_cost ${floatType} NOT NULL,
        total ${floatType} NOT NULL,
        status TEXT DEFAULT 'pending',
        whatsapp_message TEXT,
        created_at ${dateType} DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )`);
    console.log('Tabla orders creada o verificada');

    // Tabla de carritos
    await runAsync(`CREATE TABLE IF NOT EXISTS carts (
        id ${idType},
        user_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER DEFAULT 1,
        created_at ${dateType} DEFAULT CURRENT_TIMESTAMP,
        updated_at ${dateType} DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (product_id) REFERENCES products (id),
        UNIQUE(user_id, product_id)
    )`);
    console.log('Tabla carts creada o verificada');

    // Índices para consultas frecuentes
    await runAsync('CREATE INDEX IF NOT EXISTS idx_carts_user_id ON carts(user_id)');
    await runAsync('CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id)');
    await runAsync('CREATE INDEX IF NOT EXISTS idx_products_category_active ON products(category, active)');

    // Insertar productos iniciales solo si la tabla está vacía
    const row = await getAsync('SELECT COUNT(*) AS count FROM products');
    const productCount = row ? Number(row.count) : 0;
    if (productCount === 0) {
        console.log('La tabla de productos está vacía. Poblando menú inicial...');
        await insertInitialProducts();
    } else {
        console.log(`Tabla de productos ya contiene ${productCount} elementos. Omitiendo reinserción.`);
    }
}

// Insertar productos iniciales
async function insertInitialProducts() {
    const initialProducts = [
        // CAFÉ CALIENTE (HOT LATTES) - $3500
        {
            name: 'Café Caliente - Vainilla',
            origin: 'Artesanal',
            price: 3500.00,
            image: 'Imagenes cafe caliente/cafe caliente.png',
            category: 'cafe-caliente',
            description: 'Doble shot de espresso artesanal con leche cremosa al vapor y un toque de vainilla.',
            stock: 99
        },
        {
            name: 'Café Caliente - Caramelo',
            origin: 'Artesanal',
            price: 3500.00,
            image: 'Imagenes cafe caliente/cafe caliente.png',
            category: 'cafe-caliente',
            description: 'Doble shot de espresso artesanal con leche cremosa al vapor y dulce de caramelo.',
            stock: 99
        },
        {
            name: 'Café Caliente - Caramelo Salado',
            origin: 'Artesanal',
            price: 3500.00,
            image: 'Imagenes cafe caliente/cafe caliente.png',
            category: 'cafe-caliente',
            description: 'Doble shot de espresso artesanal con leche cremosa al vapor y caramelo con un toque de sal marina.',
            stock: 99
        },
        {
            name: 'Café Caliente - Avellana',
            origin: 'Artesanal',
            price: 3500.00,
            image: 'Imagenes cafe caliente/cafe caliente.png',
            category: 'cafe-caliente',
            description: 'Doble shot de espresso artesanal con leche cremosa al vapor e infusión de avellana.',
            stock: 99
        },
        {
            name: 'Café Caliente - Pistacho',
            origin: 'Artesanal',
            price: 3500.00,
            image: 'Imagenes cafe caliente/cafe caliente.png',
            category: 'cafe-caliente',
            description: 'Doble shot de espresso artesanal con leche cremosa al vapor y crema artesanal de pistacho.',
            stock: 99
        },
        {
            name: 'Café Caliente - Chocolate Blanco',
            origin: 'Artesanal',
            price: 3500.00,
            image: 'Imagenes cafe caliente/cafe caliente.png',
            category: 'cafe-caliente',
            description: 'Doble shot de espresso artesanal con leche cremosa al vapor y suave chocolate blanco derretido.',
            stock: 99
        },
        {
            name: 'Café Caliente - Chocolate Negro',
            origin: 'Artesanal',
            price: 3500.00,
            image: 'Imagenes cafe caliente/cafe caliente.png',
            category: 'cafe-caliente',
            description: 'Doble shot de espresso artesanal con leche cremosa al vapor y rico chocolate negro semi-amargo.',
            stock: 99
        },

        // FRAPPÉS FRÍOS (con café) - $4200
        {
            name: 'Frappé de Vainilla',
            origin: 'Artesanal',
            price: 4200.00,
            image: 'Imagenes frappe/Smoothie Vainilla.png',
            category: 'frappe-cafe',
            description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y jarabe de vainilla, batidos a la perfección.',
            stock: 99
        },
        {
            name: 'Frappé de Caramelo',
            origin: 'Artesanal',
            price: 4200.00,
            image: 'Imagenes frappe/Smoothie Caramel.png',
            category: 'frappe-cafe',
            description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y dulce salsa de caramelo, batidos a la perfección.',
            stock: 99
        },
        {
            name: 'Frappé de Caramelo Salado',
            origin: 'Artesanal',
            price: 4200.00,
            image: 'Imagenes frappe/Smoothie Caramelo Salado.png',
            category: 'frappe-cafe',
            description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y caramelo salado, batidos a la perfección.',
            stock: 99
        },
        {
            name: 'Frappé de Avellana',
            origin: 'Artesanal',
            price: 4200.00,
            image: 'Imagenes frappe/Smoothie Caramel.png',
            category: 'frappe-cafe',
            description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y delicado jarabe de avellana, batidos a la perfección.',
            stock: 99
        },
        {
            name: 'Frappé de Pistacho',
            origin: 'Artesanal',
            price: 4200.00,
            image: 'Imagenes frappe/Smoothie Pistacho.png',
            category: 'frappe-cafe',
            description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y rica crema de pistacho, batidos a la perfección.',
            stock: 99
        },
        {
            name: 'Frappé de Chocolate Blanco',
            origin: 'Artesanal',
            price: 4200.00,
            image: 'Imagenes frappe/Smoothie chocolate blanco.png',
            category: 'frappe-cafe',
            description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y salsa de chocolate blanco, batidos a la perfección.',
            stock: 99
        },
        {
            name: 'Frappé de Chocolate Negro',
            origin: 'Artesanal',
            price: 4200.00,
            image: 'Imagenes frappe/Smoothie Chocolate negro.png',
            category: 'frappe-cafe',
            description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y salsa de chocolate negro, batidos a la perfección.',
            stock: 99
        },

        // Frappés FRÍOS (SIN CAFÉ) - $4000
        {
            name: 'Crema de Vainilla',
            origin: 'Artesanal',
            price: 4000.00,
            image: 'Imagenes frappe/Smoothie Vainilla.png',
            category: 'frappe-sin-cafe',
            description: 'Bebida cremosa batida con hielo y esencia de vainilla premium. Ideal para cualquier momento del día.',
            stock: 99
        },
        {
            name: 'Crema de Caramelo',
            origin: 'Artesanal',
            price: 4000.00,
            image: 'Imagenes frappe/Smoothie Caramel.png',
            category: 'frappe-sin-cafe',
            description: 'Bebida cremosa batida con hielo y dulce salsa de caramelo. Ideal para cualquier momento del día.',
            stock: 99
        },
        {
            name: 'Crema de Caramelo Salado',
            origin: 'Artesanal',
            price: 4000.00,
            image: 'Imagenes frappe/Smoothie Caramelo Salado.png',
            category: 'frappe-sin-cafe',
            description: 'Bebida cremosa batida con hielo y caramelo con sal marina. Ideal para cualquier momento del día.',
            stock: 99
        },
        {
            name: 'Crema de Avellana',
            origin: 'Artesanal',
            price: 4000.00,
            image: 'Imagenes frappe/Smoothie Caramel.png',
            category: 'frappe-sin-cafe',
            description: 'Bebida cremosa batida con hielo y sabor a avellanas tostadas. Ideal para cualquier momento del día.',
            stock: 99
        },
        {
            name: 'Crema de Pistacho',
            origin: 'Artesanal',
            price: 4000.00,
            image: 'Imagenes frappe/Smoothie Pistacho.png',
            category: 'frappe-sin-cafe',
            description: 'Bebida cremosa batida con hielo y crema pura de pistacho. Ideal para cualquier momento del día.',
            stock: 99
        },
        {
            name: 'Crema de Chocolate Blanco',
            origin: 'Artesanal',
            price: 4000.00,
            image: 'Imagenes frappe/Smoothie chocolate blanco.png',
            category: 'frappe-sin-cafe',
            description: 'Bebida cremosa batida con hielo y salsa de chocolate blanco selecto. Ideal para cualquier momento del día.',
            stock: 99
        },
        {
            name: 'Crema de Chocolate Negro',
            origin: 'Artesanal',
            price: 4000.00,
            image: 'Imagenes frappe/Smoothie Chocolate negro.png',
            category: 'frappe-sin-cafe',
            description: 'Bebida cremosa batida con hielo y salsa de chocolate negro profundo. Ideal para cualquier momento del día.',
            stock: 99
        },

        // CUBANITOS - Precios según info cubanitos.txt
        {
            name: 'Cubanito Común - Unidad',
            origin: 'Tradicional',
            price: 1200.00,
            image: 'Cubanitos/cubanitos comunes.png',
            category: 'cubanitos',
            description: 'Cubanito crujiente relleno de abundante dulce de leche tradicional.',
            stock: 99
        },
        {
            name: 'Cubanito Común - Media Docena',
            origin: 'Tradicional',
            price: 6000.00,
            image: 'Cubanitos/cubanitos comunes.png',
            category: 'cubanitos',
            description: 'Pack de 6 cubanitos crujientes rellenos de abundante dulce de leche tradicional.',
            stock: 99
        },
        {
            name: 'Cubanito Común - Docena',
            origin: 'Tradicional',
            price: 14000.00,
            image: 'Cubanitos/cubanitos comunes.png',
            category: 'cubanitos',
            description: 'Pack de 12 cubanitos crujientes rellenos de abundante dulce de leche tradicional.',
            stock: 99
        },
        {
            name: 'Cubanito Bañado - Unidad',
            origin: 'Premium',
            price: 1400.00,
            image: 'Cubanitos/cubanitos todos.png',
            category: 'cubanitos',
            description: 'Cubanito crujiente relleno de dulce de leche y bañado en exquisito chocolate semi-amargo.',
            stock: 99
        },
        {
            name: 'Cubanito Bañado - Media Docena',
            origin: 'Premium',
            price: 9000.00,
            image: 'Cubanitos/cubanitos todos.png',
            category: 'cubanitos',
            description: 'Pack de 6 cubanitos crujientes rellenos de dulce de leche y bañados en exquisito chocolate semi-amargo.',
            stock: 99
        },
        {
            name: 'Cubanito Bañado - Docena',
            origin: 'Premium',
            price: 19000.00,
            image: 'Cubanitos/cubanitos todos.png',
            category: 'cubanitos',
            description: 'Pack de 12 cubanitos crujientes rellenos de dulce de leche y bañados en exquisito chocolate semi-amargo.',
            stock: 99
        },

        // CAFÉ DE ESPECIALIDAD (Granos)
        {
            name: 'Café de Especialidad - Brasil',
            origin: 'Brasil',
            price: 18000.00,
            image: 'Imagenes cafe granos/Paquete Brasil.png',
            category: 'cafe-grano',
            description: 'Café en granos de especialidad (250g). Tueste medio con notas a chocolate con leche y nueces tostadas.',
            stock: 99
        },
        {
            name: 'Café de Especialidad - Colombia',
            origin: 'Colombia',
            price: 22000.00,
            image: 'Imagenes cafe granos/Paquete Colombia.png',
            category: 'cafe-grano',
            description: 'Café en granos de especialidad (250g). Notas frutales, acidez brillante y un balance perfecto.',
            stock: 99
        },
        {
            name: 'Café de Especialidad - Honduras',
            origin: 'Honduras',
            price: 20000.00,
            image: 'Imagenes cafe granos/Paquete Honduras.png',
            category: 'cafe-grano',
            description: 'Café en granos de especialidad (250g). Excelente cuerpo con notas dulces a caramelo y retrogusto especiado.',
            stock: 99
        }
    ];

    console.log('Insertando menú actualizado en base de datos...');
    for (const product of initialProducts) {
        await runAsync(
            'INSERT INTO products (name, origin, price, image, category, description, stock) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [product.name, product.origin, product.price, product.image, product.category, product.description, product.stock]
        );
    }
    console.log(`Menú premium de ${initialProducts.length} productos insertado correctamente`);
}

db.ready = ready;
db.runAsync = runAsync;
db.getAsync = getAsync;
db.allAsync = allAsync;
db.runInTransaction = runInTransaction;
db.close = closeDb;

module.exports = db;
