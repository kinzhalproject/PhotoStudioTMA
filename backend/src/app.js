const express = require('express');
const cors = require('cors');
const aiRoutes = require('./routes/ai.routes');
const userRoutes = require('./routes/user.routes');
const reviewRoutes = require('./routes/review.routes');
const pricingRoutes = require('./routes/pricing.routes');
const { paymentRoutes, webhookRoutes } = require('./routes/payment.routes');

const app = express();

// CORS конфигурация
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      'http://localhost:3000',
      'https://живоефото.shop',
      'https://xn--b1agbi5aba5aq.shop',
      'https://web.telegram.org'
    ];
    
    // Разрешаем запросы без origin (например, Postman, мобильные приложения)
    if (!origin) {
      return callback(null, true);
    }
    
    if (allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
      callback(null, true);
    } else {
      console.log('❌ CORS blocked origin:', origin);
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
// Если APP_MODE=telegram и запрос не из Mini App - блокируем доступ
app.use((req, res, next) => {
  const appMode = process.env.APP_MODE;
  
  // Пропускаем если standalone режим
  if (appMode !== 'telegram') {
    return next();
  }
  
  // Пропускаем API запросы и статические файлы
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  
  // Для всех остальных запросов в telegram режиме показываем страницу с инструкцией
  if (req.method === 'GET' && req.accepts('html')) {
    const botUsername = process.env.TELEGRAM_SUPPORT_BOT;
    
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
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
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
            max-width: 500px;
            width: 100%;
            animation: fadeIn 0.5s ease-in;
          }
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(-20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .icon {
            font-size: 72px;
            margin-bottom: 24px;
            animation: bounce 2s infinite;
          }
          @keyframes bounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
          }
          h1 {
            color: #1f2937;
            margin-bottom: 16px;
            font-size: 32px;
            font-weight: 700;
          }
          .subtitle {
            color: #6b7280;
            margin-bottom: 32px;
            line-height: 1.6;
            font-size: 16px;
          }
          .alert {
            background: #fef2f2;
            border: 2px solid #fca5a5;
            border-radius: 12px;
            padding: 16px;
            margin-bottom: 32px;
            color: #991b1b;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 12px;
            justify-content: center;
          }
          .telegram-btn {
            display: inline-flex;
            align-items: center;
            gap: 10px;
            background: linear-gradient(135deg, #0088cc 0%, #0077b5 100%);
            color: white;
            padding: 18px 48px;
            border-radius: 14px;
            text-decoration: none;
            font-weight: 600;
            font-size: 18px;
            transition: all 0.3s;
            box-shadow: 0 6px 20px rgba(0,136,204,0.4);
          }
          .telegram-btn:hover {
            transform: translateY(-3px);
            box-shadow: 0 10px 30px rgba(0,136,204,0.5);
          }
          .telegram-btn:active {
            transform: translateY(-1px);
          }
          .features {
            background: #f9fafb;
            border-radius: 16px;
            padding: 28px;
            margin-top: 36px;
            text-align: left;
          }
          .features h3 {
            color: #1f2937;
            font-size: 18px;
            margin-bottom: 20px;
            text-align: center;
          }
          .feature-item {
            display: flex;
            align-items: start;
            gap: 14px;
            margin-bottom: 14px;
            color: #4b5563;
            font-size: 15px;
            line-height: 1.5;
          }
          .feature-icon {
            flex-shrink: 0;
            font-size: 20px;
          }
          .support {
            margin-top: 36px;
            padding-top: 28px;
            border-top: 2px solid #e5e7eb;
          }
          .support-title {
            color: #9ca3af;
            font-size: 14px;
            margin-bottom: 10px;
            font-weight: 600;
          }
          .support a {
            color: #0088cc;
            text-decoration: none;
            font-weight: 600;
            font-size: 16px;
            transition: color 0.2s;
          }
          .support a:hover {
            color: #0077b5;
            text-decoration: underline;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">🔒</div>
          <h1>Живое фото AI</h1>
          <p class="subtitle">
            Сервис доступен только через Telegram Mini App
          </p>
          
          <div class="alert">
            <span style="font-size: 20px;">⚠️</span>
            <span>Доступ через браузер запрещен</span>
          </div>
          
          <a href="https://t.me/${botUsername}/${miniAppShortName}" class="telegram-btn">
            <span style="font-size: 24px;">📱</span>
            <span>Открыть в Telegram</span>
          </a>
          
          <div class="features">
            <h3>✨ Возможности приложения</h3>
            <div class="feature-item">
              <span class="feature-icon">🎬</span>
              <span><strong>Kling Elements</strong> — превращайте фото в живое видео</span>
            </div>
            <div class="feature-item">
              <span class="feature-icon">🎨</span>
              <span><strong>Flux Kontext</strong> — реставрация и улучшение старых фото</span>
            </div>
            <div class="feature-item">
              <span class="feature-icon">💳</span>
              <span><strong>Удобная оплата</strong> — пополнение баланса прямо в Telegram</span>
            </div>
            <div class="feature-item">
              <span class="feature-icon">⚡</span>
              <span><strong>Быстрая обработка</strong> — результат за 2-5 минут</span>
            </div>
          </div>
          
          <div class="support">
            <div class="support-title">Техническая поддержка</div>
            <a href="https://t.me/${botUsername}">@${botUsername}</a>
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
app.use('/api/user', userRoutes);
app.use('/api/reviews', reviewRoutes);  // ИСПРАВЛЕНО: было /api/review, стало /api/reviews
app.use('/api/pricing', pricingRoutes); // ✅ Публичный доступ к ценам (без авторизации)
app.use('/api/payment', webhookRoutes); // Webhook без авторизации
app.use('/api/payment', paymentRoutes); // Остальные payment routes с авторизацией

// Информация о приложении
app.get('/api/info', (req, res) => {
  res.json({
    name: 'AI Models API',
    version: '1.0.0',
    mode: process.env.APP_MODE,
    endpoints: {
      ai: {
        klingElements: '/api/ai/kling-elements',
        fluxKontext: '/api/ai/flux-kontext',
        status: '/api/ai/status/:requestId'
      },
      user: {
        profile: '/api/user/profile',
        balance: '/api/user/balance',
        topup: '/api/user/topup',
        transactions: '/api/user/transactions',
        stats: '/api/user/stats'
      }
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