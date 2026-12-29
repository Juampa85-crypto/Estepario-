const nodemailer = require('nodemailer');

const escapeHtml = (value) => {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

const isSmtpConfigured = () => {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASSWORD;
    if (!user || !pass) return false;
    if (user === 'tu_email@gmail.com' || pass === 'tu_password_de_aplicacion') return false;
    return true;
};

// Configurar transportador de Nodemailer
const createTransporter = () => {
    if (!isSmtpConfigured()) {
        if (process.env.NODE_ENV === 'production') {
            console.error('❌ Error crítico: Credenciales SMTP no configuradas en producción.');
        } else {
            console.warn('⚠️ Advertencia: Credenciales de correo SMTP no configuradas. Los correos se simularán en consola de desarrollo.');
        }
        return null;
    }

    const port = parseInt(process.env.EMAIL_PORT, 10) || 587;
    return nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port,
        secure: port === 465,
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD
        }
    });
};

const transporter = createTransporter();

/**
 * Enviar correo electrónico genérico
 * @param {string} to - Destinatario
 * @param {string} subject - Asunto
 * @param {string} text - Contenido en texto plano
 * @param {string} html - Contenido en formato HTML
 */
const sendMail = async (to, subject, text, html) => {
    const from = process.env.EMAIL_FROM || 'Café Premium <noreply@cafepremium.com>';
    const isProd = process.env.NODE_ENV === 'production';

    if (!transporter) {
        if (isProd) {
            throw new Error('Servicio SMTP no configurado en producción');
        }
        console.log('\n==================================================');
        console.log(`✉️ SIMULACIÓN DE CORREO (NODE_ENV=${process.env.NODE_ENV || 'development'}):`);
        console.log(`De: ${from}`);
        console.log(`Para: ${to}`);
        console.log(`Asunto: ${subject}`);
        console.log(`Contenido:\n${text}`);
        console.log('==================================================\n');
        return { success: true, simulated: true };
    }

    try {
        const info = await transporter.sendMail({
            from,
            to,
            subject,
            text,
            html
        });
        console.log(`📨 Correo enviado exitosamente a ${to}. MessageId: ${info.messageId}`);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error(`❌ Error al enviar correo a ${to}:`, error.message);
        if (isProd) {
            throw error;
        }
        console.warn('⚠️ Modo desarrollo: continuando pese al error SMTP.');
        return { success: true, simulated: true, error: error.message };
    }
};

/**
 * Enviar código de verificación de registro
 */
const sendVerificationEmail = async (to, name, code) => {
    const safeName = escapeHtml(name);
    const safeCode = escapeHtml(code);
    const subject = 'Verifica tu email - Café Premium';
    const text = `Hola ${name},\n\nGracias por registrarte en Café Premium.\n\nTu código de verificación es: ${code}\n\nEste código es válido por 15 minutos. Introduce este código en la aplicación para activar tu cuenta.\n\nSaludos,\nEl equipo de Café Premium`;

    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
            <h2 style="color: #2C1810; text-align: center;">¡Bienvenido a Café Premium!</h2>
            <p>Hola <strong>${safeName}</strong>,</p>
            <p>Gracias por registrarte en nuestra tienda. Para completar la creación de tu cuenta, por favor verifica tu correo usando el siguiente código:</p>
            <div style="background-color: #F8F5F2; border-left: 4px solid #D4AF37; padding: 15px; text-align: center; margin: 20px 0; font-size: 24px; font-weight: bold; letter-spacing: 4px; color: #2C1810;">
                ${safeCode}
            </div>
            <p>Este código expira en 15 minutos. Introduce este código en el formulario de la aplicación.</p>
            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="font-size: 12px; color: #777; text-align: center;">Este es un correo automático, por favor no respondas a este mensaje.</p>
        </div>
    `;

    return sendMail(to, subject, text, html);
};

/**
 * Enviar código para restablecer contraseña
 */
const sendResetPasswordEmail = async (to, name, code) => {
    const safeName = escapeHtml(name);
    const safeCode = escapeHtml(code);
    const subject = 'Restablecer contraseña - Café Premium';
    const text = `Hola ${name},\n\nHas solicitado restablecer tu contraseña en Café Premium.\n\nTu código de recuperación es: ${code}\n\nEste código es válido por 1 hora.\n\nSi no has solicitado este cambio, por favor ignora este correo.\n\nSaludos,\nEl equipo de Café Premium`;

    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
            <h2 style="color: #2C1810; text-align: center;">Recuperación de Contraseña</h2>
            <p>Hola <strong>${safeName}</strong>,</p>
            <p>Hemos recibido una solicitud para restablecer la contraseña de tu cuenta en Café Premium. Utiliza el siguiente código para proceder:</p>
            <div style="background-color: #F8F5F2; border-left: 4px solid #D4AF37; padding: 15px; text-align: center; margin: 20px 0; font-size: 24px; font-weight: bold; letter-spacing: 4px; color: #2C1810;">
                ${safeCode}
            </div>
            <p>Este código expira en 1 hora. Si no solicitaste este cambio, puedes ignorar este correo de forma segura.</p>
            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="font-size: 12px; color: #777; text-align: center;">Café Premium - Tu café patagónico</p>
        </div>
    `;

    return sendMail(to, subject, text, html);
};

/**
 * Notificar mensaje recibido desde el formulario de contacto (solo si SMTP está configurado)
 */
const sendContactNotification = async ({ name, email, message }) => {
    if (!transporter) {
        return { success: true, loggedOnly: true };
    }

    const recipient = process.env.CONTACT_EMAIL || process.env.EMAIL_USER;
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');

    return sendMail(
        recipient,
        `Nuevo mensaje de contacto - ${name}`,
        `Nombre: ${name}\nEmail: ${email}\n\nMensaje:\n${message}`,
        `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h3>Nuevo mensaje de contacto</h3>
            <p><strong>Nombre:</strong> ${safeName}</p>
            <p><strong>Email:</strong> ${safeEmail}</p>
            <p><strong>Mensaje:</strong></p>
            <p>${safeMessage}</p>
        </div>`
    );
};

module.exports = {
    sendMail,
    sendVerificationEmail,
    sendResetPasswordEmail,
    sendContactNotification,
    escapeHtml
};
