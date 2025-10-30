const express = require('express');
const cors = require('cors');
const path = require('path');
const mime = require('mime-types');
const aiRoutes = require('./routes/ai.routes');
const userRoutes = require('./routes/user.routes');
const reviewRoutes = require('./routes/review.routes');
const pricingRoutes = require('./routes/pricing.routes');
const { paymentRoutes, webhookRoutes } = require('./routes/payment.routes');

const app = express();

// CORS
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      'http://localhost:3000',
      'https://живоефото.shop',
      'https://xn--b1agbi5aba5aq.shop',
      'https://web.telegram.org'
    ];
    
    if (!origin || allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Webhook (без авторизации)
app.use('/api/payment/webhook', webhookRoutes);

// Статические файлы
app.use('/uploads', express.static('uploads'));

// Публичные документы
const documentsDir = path.join(__dirname, '../public/files');
app.use('/documents', express.static(documentsDir, {
  setHeaders: (res, filePath) => {
    const mimeType = mime.lookup(filePath) || 'application/pdf';
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'public, max-age=86400');
  }
}));

// Telegram режим - блокировка браузера
app.use((req, res, next) => {
  if (res.headersSent) return next();
  
  const appMode = process.env.APP_MODE;
  if (appMode !== 'telegram') return next();
  
  // Пропускаем API и статику
  if (req.path.startsWith('/api') || 
      req.path.startsWith('/uploads') ||
      req.path.startsWith('/documents')) {
    return next();
  }
  
  // Блокируем только главную страницу
  if (req.method === 'GET' && req.accepts('html') && req.path === '/') {
    const botUsername = process.env.TELEGRAM_SUPPORT_BOT;
    
    return res.send(`
      <!DOCTYPE html>
      <html lang="ru">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Доступ через Telegram</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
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
          }
          .icon { font-size: 72px; margin-bottom: 24px; }
          h1 { color: #1f2937; margin-bottom: 16px; font-size: 32px; }
          .subtitle { color: #6b7280; margin-bottom: 32px; }
          .alert {
            background: #fef2f2;
            border: 2px solid #fca5a5;
            border-radius: 12px;
            padding: 16px;
            margin-bottom: 32px;
            color: #991b1b;
            font-weight: 600;
          }
          .telegram-btn {
            display: inline-block;
            background: linear-gradient(135deg, #0088cc 0%, #0077b5 100%);
            color: white;
            padding: 18px 48px;
            border-radius: 14px;
            text-decoration: none;
            font-weight: 600;
            font-size: 18px;
          }
          .documents {
            margin-top: 28px;
            padding-top: 28px;
            border-top: 2px solid #e5e7eb;
          }
          .doc-link {
            display: block;
            padding: 12px;
            background: #f3f4f6;
            border-radius: 8px;
            margin: 8px 0;
            color: #4b5563;
            text-decoration: none;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">🔒</div>
          <h1>Живое фото AI</h1>
          <p class="subtitle">Сервис доступен только через Telegram</p>
          
          <div class="alert">⚠️ Доступ через браузер запрещен</div>
          
          <a href="https://t.me/${botUsername}/${process.env.MINI_APP_SHORT_NAME || 'app'}" class="telegram-btn">
            📱 Открыть в Telegram
          </a>
          
          <div class="documents">
            <h3>📄 Документы</h3>
            <a href="/documents/terms.pdf" class="doc-link">Пользовательское соглашение</a>
            <a href="/documents/politica.pdf" class="doc-link">Политика конфиденциальности</a>
          </div>
        </div>
      </body>
      </html>
    `);
  }
  
  next();
});

// Routes
app.use('/api/ai', aiRoutes);
app.use('/api/user', userRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/pricing', pricingRoutes);
app.use('/api/payment', paymentRoutes);

// API Info
// app.get('/api/info', (req, res) => {
//   res.json({
//     name: 'AI Models API',
//     version: '1.0.0',
//     mode: process.env.APP_MODE,
//     endpoints: {
//       ai: {
//         klingElements: '/api/ai/kling-elements',
//         fluxKontext: '/api/ai/flux-kontext',
//         status: '/api/ai/status/:requestId'
//       },
//       user: {
//         profile: '/api/user/profile',
//         balance: '/api/user/balance',
//         topup: '/api/user/topup',
//         transactions: '/api/user/transactions',
//         stats: '/api/user/stats'
//       },
//       pricing: {
//         services: '/api/pricing/services',
//         packages: '/api/pricing/packages'
//       },
//       payment: {
//         create: '/api/payment/create',
//         status: '/api/payment/status/:paymentId',
//         cancel: '/api/payment/cancel/:paymentId',
//         history: '/api/payment/history',
//         packages: '/api/payment/packages'
//       },
//       documents: {
//         terms: '/documents/terms.pdf',
//         privacy: '/documents/politica.pdf'
//       }
//     }
//   });
// });

// Error handling
app.use((err, req, res, next) => {
  console.error('❌ Ошибка:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Внутренняя ошибка сервера'
  });
});

module.exports = app;
