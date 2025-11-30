const express = require('express');
const router = express.Router();
const broadcastController = require('../controllers/broadcast.controller');
const { telegramAuthMiddleware } = require('../middleware/telegramAuth');
const { ensureUser } = require('../middleware/user.middleware');

// Применяем middleware - нужна авторизация Telegram
router.use(telegramAuthMiddleware);
router.use(ensureUser);

// Отправить рассылку (всем или определённым пользователям)
// POST /api/broadcast/send
// Body: { type: 'all' | 'users', userIds?: [123, 456], message: '...' }
router.post('/send', broadcastController.send);

// Отправить сообщение одному пользователю
// POST /api/broadcast/send-to-user
// Body: { telegramId: 123456, message: '...' }
router.post('/send-to-user', broadcastController.sendToUser);

module.exports = router;
