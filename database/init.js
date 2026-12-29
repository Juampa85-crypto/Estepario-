require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

const parseCliArgs = (argv) => {
    const args = {};
    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        if (!arg.startsWith('--')) continue;

        const eqIdx = arg.indexOf('=');
        if (eqIdx !== -1) {
            const key = arg.slice(2, eqIdx);
            const value = arg.slice(eqIdx + 1);
            args[key] = value;
        } else {
            const key = arg.slice(2);
            const next = argv[i + 1];
            if (next && !next.startsWith('--')) {
                args[key] = next;
                i += 1;
            } else {
                args[key] = 'true';
            }
        }
    }
    return args;
};

const closeDb = () => new Promise((resolve) => {
    db.close((err) => {
        if (err) {
            console.error('Error al cerrar la base de datos:', err.message);
        }
        resolve();
    });
});

async function main() {
    let exitCode = 0;
    try {
        await db.ready;
        console.log('Base de datos inicializada correctamente.');

        const cli = parseCliArgs(process.argv.slice(2));
        const rawEmail = cli.email || process.env.ADMIN_EMAIL || '';
        const rawPassword = cli.password || process.env.ADMIN_PASSWORD || '';
        const rawName = cli.name || process.env.ADMIN_NAME || 'Administrador';

        const adminEmail = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
        const adminName = typeof rawName === 'string' && rawName.trim() ? rawName.trim() : 'Administrador';

        if (!adminEmail) {
            console.log('Sin ADMIN_EMAIL / --email configurado. No se creó ni promovió ningún administrador.');
            console.log('Uso opcional: ADMIN_EMAIL=admin@dominio.com ADMIN_PASSWORD=... npm run init-db');
            console.log('O mediante flags: node database/init.js --email admin@dominio.com --password ... --name Admin');
            return;
        }

        const existingUser = await db.getAsync(
            'SELECT id, email, is_admin FROM users WHERE LOWER(email) = ?',
            [adminEmail]
        );

        if (existingUser) {
            if (rawPassword) {
                if (rawPassword.length < 8) {
                    throw new Error('La contraseña de administrador debe tener al menos 8 caracteres.');
                }
                const hashedPassword = await bcrypt.hash(rawPassword, 10);
                await db.runAsync(
                    'UPDATE users SET is_admin = 1, verified = 1, password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                    [hashedPassword, existingUser.id]
                );
                console.log(`Usuario ${adminEmail} promovido a administrador y contraseña actualizada.`);
            } else {
                await db.runAsync(
                    'UPDATE users SET is_admin = 1, verified = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                    [existingUser.id]
                );
                console.log(`Usuario existente ${adminEmail} promovido a administrador.`);
            }
        } else {
            if (!rawPassword || rawPassword.length < 8) {
                throw new Error('Para crear un administrador nuevo debes proporcionar ADMIN_PASSWORD (o --password) con al menos 8 caracteres.');
            }
            const hashedPassword = await bcrypt.hash(rawPassword, 10);
            await db.runAsync(
                'INSERT INTO users (name, email, password, verified, is_admin) VALUES (?, ?, ?, 1, 1)',
                [adminName, adminEmail, hashedPassword]
            );
            console.log(`Administrador creado exitosamente para ${adminEmail}.`);
        }
    } catch (error) {
        console.error('Error en init-db:', error.message);
        exitCode = 1;
    } finally {
        await closeDb();
        process.exit(exitCode);
    }
}

main();
