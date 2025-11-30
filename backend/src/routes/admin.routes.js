const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { telegramAuthMiddleware } = require('../middleware/telegramAuth');
const { ensureUser } = require('../middleware/user.middleware');

// Применяем middleware - нужна авторизация Telegram
router.use(telegramAuthMiddleware);
router.use(ensureUser);

// Получить статистику администратора
router.get('/stats', adminController.getStats);

// Отправить рассылку сообщений
router.post('/broadcast', adminController.broadcast);

module.exports = router;
