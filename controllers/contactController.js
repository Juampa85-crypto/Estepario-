const emailService = require('../services/emailService');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const submitContact = async (req, res) => {
    try {
        const { name, email, message } = req.body || {};

        if (typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Todos los campos son obligatorios'
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanMessage = message.trim();

        if (cleanName.length < 2 || cleanName.length > 100) {
            return res.status(400).json({
                success: false,
                message: 'El nombre debe tener entre 2 y 100 caracteres'
            });
        }

        if (!cleanEmail || cleanEmail.length > 254 || !EMAIL_REGEX.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Formato de email inválido'
            });
        }

        if (cleanMessage.length < 5 || cleanMessage.length > 2000) {
            return res.status(400).json({
                success: false,
                message: 'El mensaje debe tener entre 5 y 2000 caracteres'
            });
        }

        // Sanitizar saltos de línea para logging seguro
        const safeLogName = cleanName.replace(/[\r\n]/g, ' ');
        console.log(`[CONTACT] Mensaje recibido de ${safeLogName} <${cleanEmail}> (${cleanMessage.length} chars)`);

        try {
            await emailService.sendContactNotification({
                name: cleanName,
                email: cleanEmail,
                message: cleanMessage
            });
        } catch (notifyErr) {
            console.error('Error al notificar mensaje de contacto:', notifyErr.message);
        }

        return res.status(200).json({
            success: true,
            message: 'Mensaje recibido correctamente. Nos pondremos en contacto pronto.'
        });
    } catch (error) {
        console.error('Error en formulario de contacto:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

module.exports = {
    submitContact
};
