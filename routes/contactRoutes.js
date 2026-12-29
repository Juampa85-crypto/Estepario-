const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const { contactLimiter } = require('../middleware/rateLimit');

// Enviar mensaje de contacto (público con rate limit)
router.post('/', contactLimiter, contactController.submitContact);

module.exports = router;
