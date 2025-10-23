const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const upload = require('../middleware/upload.middleware');
const { telegramAuthMiddleware } = require('../middleware/telegramAuth');

// Применяем Telegram auth middleware ко всем роутам
// Если APP_MODE=standalone, middleware пропускает запросы
// Если APP_MODE=telegram, middleware проверяет наличие Telegram initData
router.use(telegramAuthMiddleware);

// Real ESRGAN - улучшение качества изображения (временно отключено)
// router.post('/real-esrgan', upload.single('image'), aiController.realESRGAN);

// Kling Elements - генерация видео из изображений
router.post('/kling-elements', upload.array('images', 5), aiController.klingElements);

// Flux Kontext - редактирование изображений
router.post('/flux-kontext', upload.array('images', 5), aiController.fluxKontext);

// Photo Restoration - УДАЛЕНО (VseGPT API больше не используется)
// router.post('/photo-restoration', upload.single('image'), aiController.photoRestoration);

// Проверка статуса задачи
router.get('/status/:requestId', aiController.checkStatus);

module.exports = router;
