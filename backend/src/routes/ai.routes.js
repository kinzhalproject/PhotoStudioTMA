const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');

// ADDED: import middlewares and upload
const { telegramAuthMiddleware } = require('../middleware/telegramAuth');
const upload = require('../middleware/upload.middleware');
const userMiddleware = require('../middleware/user.middleware');

// ✅ Прокси для скачивания (БЕЗ авторизации - доступен всем)
router.get('/download-proxy', aiController.downloadProxy);

// Применяем Telegram auth middleware ко всем ОСТАЛЬНЫМ роутам
router.use(telegramAuthMiddleware);

// Создаем/обновляем пользователя из Telegram данных
router.use(userMiddleware.ensureUser);

// Обновляем активность пользователя
router.use(userMiddleware.updateActivity);

// Middleware для обработки ошибок Multer
const handleMulterError = (err, req, res, next) => {
  if (err instanceof require('multer').MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        error: 'File too large',
        message: 'Файл слишком большой. Максимум 10MB'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Too many files',
        message: 'Слишком много файлов'
      });
    }
  }
  if (err) {
    return res.status(400).json({
      success: false,
      error: err.message || 'Upload error'
    });
  }
  next();
};

// Kling Elements - генерация видео из изображений
router.post('/kling-elements', upload.array('images', 1), handleMulterError, aiController.klingElements);

// Flux Kontext - редактирование изображений
router.post('/flux-kontext', upload.array('images', 1), handleMulterError, aiController.fluxKontext);

// Проверка статуса задачи
router.get('/status/:requestId', aiController.checkStatus);

// NEW: endpoint for frontend to quickly get user's active/last generation
// Use ensureUser (or ensureUser/ensureAuth depending on your naming) — do not use undefined ensureAuth
router.get('/my-generation', userMiddleware.ensureUser, aiController.myGeneration);

module.exports = router;
