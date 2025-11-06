const express = require('express');
const router = express.Router();
const historyController = require('../controllers/history.controller');
const { validateTelegramWebAppData } = require('../middleware/telegramAuth');
const { ensureUser } = require('../middleware/user.middleware');

// Все роуты защищены аутентификацией
router.use(validateTelegramWebAppData);
router.use(ensureUser);

/**
 * GET /api/history
 * Получить историю генераций пользователя с пагинацией
 * Query params: limit (default 20, max 50), skip (default 0)
 */
router.get('/', historyController.getUserHistory);

/**
 * GET /api/history/stats
 * Получить статистику пользователя
 */
router.get('/stats', historyController.getUserStats);

/**
 * GET /api/history/:id
 * Получить детали одной генерации
 */
router.get('/:id', historyController.getHistoryItem);

/**
 * DELETE /api/history/:id
 * Удалить неудачную генерацию
 */
router.delete('/:id', historyController.deleteHistoryItem);

module.exports = router;
