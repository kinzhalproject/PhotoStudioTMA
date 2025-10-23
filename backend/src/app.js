const express = require('express');
const cors = require('cors');
const aiRoutes = require('./routes/ai.routes');

const app = express();

// CORS конфигурация - разрешаем запросы с localhost на любых портах
const corsOptions = {
  origin: function (origin, callback) {
    // Разрешаем запросы без origin (например, Postman) или с localhost
    if (!origin || origin.startsWith('http://localhost:')) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Middleware для проверки режима Telegram
// Если APP_MODE=telegram и запрос не из Mini App - показываем страницу регистрации
app.use((req, res, next) => {
  const appMode = process.env.APP_MODE;
  
  // Пропускаем если standalone режим
  if (appMode !== 'telegram') {
    return next();
  }
  
  // Пропускаем API запросы, uploads
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  
  // Проверяем наличие Telegram initData
  const isTelegramMiniApp = req.headers['x-telegram-init-data'] || req.query.initData;
  
  // Если это Mini App - пропускаем
  if (isTelegramMiniApp) {
    return next();
  }
  
  // Если обычный браузер - показываем страницу с редиректом в бота
  if (req.method === 'GET' && req.accepts('html')) {
    const supportBot = process.env.TELEGRAM_SUPPORT_BOT;
    return res.send(`
      <!DOCTYPE html>
      <html lang="ru">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Доступ через Telegram</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            padding: 20px;
          }
          .container {
            background: white;
            border-radius: 24px;
            padding: 48px 40px;
            text-align: center;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            max-width: 480px;
            width: 100%;
          }
          .icon {
            font-size: 64px;
            margin-bottom: 24px;
          }
          h1 {
            color: #1f2937;
            margin-bottom: 16px;
            font-size: 28px;
          }
          p {
            color: #6b7280;
            margin-bottom: 32px;
            line-height: 1.6;
            font-size: 16px;
          }
          .telegram-btn {
            display: inline-block;
            background: linear-gradient(135deg, #0088cc 0%, #0077b5 100%);
            color: white;
            padding: 16px 48px;
            border-radius: 12px;
            text-decoration: none;
            font-weight: 600;
            font-size: 16px;
            transition: all 0.3s;
            box-shadow: 0 4px 12px rgba(0,136,204,0.3);
          }
          .telegram-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 20px rgba(0,136,204,0.4);
          }
          .telegram-btn:active {
            transform: translateY(0);
          }
          .support {
            margin-top: 40px;
            padding-top: 24px;
            border-top: 1px solid #e5e7eb;
          }
          .support-title {
            color: #9ca3af;
            font-size: 14px;
            margin-bottom: 8px;
          }
          .support a {
            color: #0088cc;
            text-decoration: none;
            font-weight: 600;
            font-size: 15px;
          }
          .support a:hover {
            text-decoration: underline;
          }
          .features {
            background: #f9fafb;
            border-radius: 12px;
            padding: 24px;
            margin-top: 32px;
            text-align: left;
          }
          .features h3 {
            color: #1f2937;
            font-size: 16px;
            margin-bottom: 16px;
          }
          .feature-item {
            display: flex;
            align-items: start;
            gap: 12px;
            margin-bottom: 12px;
            color: #4b5563;
            font-size: 14px;
            line-height: 1.5;
          }
          .feature-icon {
            flex-shrink: 0;
            margin-top: 2px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">🤖</div>
          <h1>AI Photo Service</h1>
          <p>
            Этот сервис доступен только через Telegram Mini App.
            Откройте приложение через нашего бота для доступа ко всем функциям.
          </p>
          <a href="https://t.me/${supportBot}" class="telegram-btn">
            📱 Открыть в Telegram
          </a>
          
          <div class="features">
            <h3>✨ Доступные функции:</h3>
            <div class="feature-item">
              <span class="feature-icon">🎬</span>
              <span>Kling Elements — генерация видео из фото</span>
            </div>
            <div class="feature-item">
              <span class="feature-icon">🎨</span>
              <span>Flux Kontext — AI редактирование изображений</span>
            </div>
            <div class="feature-item">
              <span class="feature-icon">⚡</span>
              <span>Быстрая обработка и высокое качество</span>
            </div>
          </div>
          
          <div class="support">
            <div class="support-title">Поддержка</div>
            <a href="https://t.me/${supportBot}">@${supportBot}</a>
          </div>
        </div>
      </body>
      </html>
    `);
  }
  
  next();
});

// Статические файлы для загруженных изображений
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/ai', aiRoutes);

// Информация о приложении
app.get('/api/info', (req, res) => {
  res.json({
    name: 'AI Models API',
    version: '1.0.0',
    mode: process.env.APP_MODE,
    endpoints: {
      realESRGAN: '/api/ai/real-esrgan',
      klingElements: '/api/ai/kling-elements',
      photoRestoration: '/api/ai/photo-restoration',
      status: '/api/ai/status/:requestId'
    }
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('❌ Ошибка:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Внутренняя ошибка сервера'
  });
});

module.exports = app;