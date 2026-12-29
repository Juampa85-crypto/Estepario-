const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Ruta de la base de datos
const dbPath = path.join(__dirname, 'cafe_premium.db');

let resolveReady;
let rejectReady;
const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
});

// Crear conexión a la base de datos
const db = new sqlite3.Database(dbPath, (err) => {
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

function runAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) {
                return reject(err);
            }
            resolve({ lastID: this.lastID, changes: this.changes });
        });
    });
}

function getAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) {
                return reject(err);
            }
            resolve(row);
        });
    });
}

function allAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) {
                return reject(err);
            }
            resolve(rows);
        });
    });
}

// Mutex de transacciones para evitar intercalado de BEGIN IMMEDIATE en una misma conexión SQLite
let txQueue = Promise.resolve();

function runInTransaction(work) {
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
}

async function safeAddColumn(table, columnDef) {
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
    await runAsync('PRAGMA foreign_keys = ON');
    await runAsync('PRAGMA journal_mode = WAL');
    await runAsync('PRAGMA busy_timeout = 5000');

    // Tabla de usuarios
    await runAsync(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        verified BOOLEAN DEFAULT 0,
        verification_code TEXT,
        verification_expires DATETIME,
        reset_password_code TEXT,
        reset_password_expires DATETIME,
        is_admin BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    console.log('Tabla users creada o verificada');

    // Migraciones seguras para bases existentes
    await safeAddColumn('users', 'is_admin BOOLEAN DEFAULT 0');
    await safeAddColumn('users', 'verification_expires DATETIME');

    // Tabla de productos
    await runAsync(`CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        origin TEXT NOT NULL,
        price REAL NOT NULL,
        image TEXT NOT NULL,
        category TEXT NOT NULL,
        description TEXT NOT NULL,
        stock INTEGER DEFAULT 0,
        active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    console.log('Tabla products creada o verificada');

    // Tabla de órdenes
    await runAsync(`CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        user_name TEXT NOT NULL,
        user_email TEXT NOT NULL,
        items TEXT NOT NULL,
        subtotal REAL NOT NULL,
        shipping_cost REAL NOT NULL,
        total REAL NOT NULL,
        status TEXT DEFAULT 'pending',
        whatsapp_message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )`);
    console.log('Tabla orders creada o verificada');

    // Tabla de carritos
    await runAsync(`CREATE TABLE IF NOT EXISTS carts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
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
    if (row && row.count === 0) {
        console.log('La tabla de productos está vacía. Poblando menú inicial...');
        await insertInitialProducts();
    } else {
        console.log(`Tabla de productos ya contiene ${row ? row.count : 0} elementos. Omitiendo reinserción.`);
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

module.exports = db;
