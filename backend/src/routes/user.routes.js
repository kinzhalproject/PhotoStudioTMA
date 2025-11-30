const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { telegramAuthMiddleware } = require('../middleware/telegramAuth');
const { ensureUser, updateActivity } = require('../middleware/user.middleware');

// ✅ Публичный эндпоинт (ДО middleware)
router.get('/service-stats', userController.getServiceStats);

// Применяем middleware
router.use(telegramAuthMiddleware);
router.use(ensureUser);
router.use(updateActivity);

// Профиль пользователя
router.get('/profile', userController.getProfile);

// Баланс
router.get('/balance', userController.getBalance);

// Пополнение баланса
router.post('/topup', userController.topUp);

// История транзакций
router.get('/transactions', userController.getTransactions);

// Статистика
router.get('/stats', userController.getStats);

module.exports = router;
