const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const upload = require('../middleware/upload.middleware');
const { telegramAuthMiddleware } = require('../middleware/telegramAuth');
const { ensureUser, updateActivity } = require('../middleware/user.middleware');

// ✅ Прокси для скачивания (БЕЗ авторизации - доступен всем)
router.get('/download-proxy', aiController.downloadProxy);

// Применяем Telegram auth middleware ко всем ОСТАЛЬНЫМ роутам
// Если APP_MODE=standalone, middleware пропускает запросы
// Если APP_MODE=telegram, middleware проверяет наличие Telegram initData
router.use(telegramAuthMiddleware);

// Создаем/обновляем пользователя из Telegram данных
router.use(ensureUser);

// Обновляем активность пользователя
router.use(updateActivity);

// Real ESRGAN - улучшение качества изображения (временно отключено)
// router.post('/real-esrgan', upload.single('image'), aiController.realESRGAN);

// Kling Elements - генерация видео из изображений
router.post('/kling-elements', upload.array('images', 1), aiController.klingElements);

// Flux Kontext - редактирование изображений
router.post('/flux-kontext', upload.array('images', 1), aiController.fluxKontext);

// Проверка статуса задачи
router.get('/status/:requestId', aiController.checkStatus);

module.exports = router;
