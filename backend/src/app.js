const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const mime = require('mime-types');
const crypto = require('crypto');
const aiRoutes = require('./routes/ai.routes');
const userRoutes = require('./routes/user.routes');
const reviewRoutes = require('./routes/review.routes');
const pricingRoutes = require('./routes/pricing.routes');
const adminRoutes = require('./routes/admin.routes');
const broadcastRoutes = require('./routes/broadcast.routes');
const { paymentRoutes, webhookRoutes } = require('./routes/payment.routes');

const app = express();

// ✅ КРИТИЧНО: Доверяем прокси (Cloudflare, nginx, load balancer и т.д.)
// Это нужно для правильной работы rate limiting и X-Forwarded-For заголовков
app.set('trust proxy', 1);

// ✅ БЕЗОПАСНОСТЬ: Helmet защищает от распространенных веб-уязвимостей
app.use(helmet({
  contentSecurityPolicy: false, // Отключаем CSP для Mini App
  crossOriginEmbedderPolicy: false // Для работы в iframe Telegram
}));

// ✅ БЕЗОПАСНОСТЬ: Rate Limiting - защита от DDoS и брутфорса
// 🔥 ОБНОВЛЕНО: Более мягкие лимиты для нормальной работы
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 200, // максимум 200 запросов с одного IP за 15 минут (было 100)
  message: 'Слишком много запросов с этого IP, попробуйте позже',
  standardHeaders: true,
  legacyHeaders: false,
  // Пропускаем для некоторых заголовков (Telegram внутренние запросы)
  skip: (req) => {
    // Пропускаем если есть Telegram initData
    return req.headers['x-telegram-init-data'] && 
           req.headers['x-telegram-init-data'].length > 0;
  }
});

// Применяем rate limiting ко всем запросам кроме webhook и авторизованных Telegram пользователей
app.use('/api', (req, res, next) => {
  // Пропускаем webhook от YooKassa
  if (req.path === '/payment/webhook') {
    return next();
  }
  limiter(req, res, next);
});

// CORS
// 🔥 ОБНОВЛЕНО: Более гибкие настройки CORS для Telegram Mini App
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      'http://localhost:3000',
      'https://живоефото.shop',
      'https://xn--b1agbi5aba5aq.shop',
      'https://web.telegram.org',
      'https://oauth.telegram.org' // Для авторизации Telegram
    ];
    
    // Разрешаем запросы БЕЗ origin (Telegram WebView может не отправлять origin)
    if (!origin) {
      callback(null, true);
      return;
    }
    
    // Разрешаем localhost для разработки
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
      callback(null, true);
      return;
    }
    
    // Разрешаем Telegram домены (могут быть разные поддомены)
    if (origin.includes('telegram.org')) {
      callback(null, true);
      return;
    }
    
    // Проверяем белый список
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.warn('⚠️ CORS заблокирован для origin:', origin);
      callback(null, false);
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// ✅ БЕЗОПАСНОСТЬ + ФУНКЦИОНАЛЬНОСТЬ: Лимит 70MB для загрузки больших изображений
app.use(express.json({ limit: '70mb' }));
app.use(express.urlencoded({ extended: true, limit: '70mb' }));

// Webhook (без авторизации)
app.use('/api/payment', webhookRoutes);

// Статические файлы
app.use('/uploads', express.static('uploads'));

// ✅ CACHE-BUSTING: Генерация хешей файлов для версионирования
const documentsDir = path.join(__dirname, '../public/files');
const fileHashes = {};

function generateFileHash(filePath) {
  try {
    const fileBuffer = fs.readFileSync(filePath);
    const hashSum = crypto.createHash('md5');
    hashSum.update(fileBuffer);
    return hashSum.digest('hex').substring(0, 8);
  } catch (error) {
    console.error('❌ Ошибка генерации хеша:', error);
    return Date.now().toString();
  }
}

// Генерируем хеши при старте сервера
if (fs.existsSync(documentsDir)) {
  const files = fs.readdirSync(documentsDir);
  files.forEach(file => {
    const filePath = path.join(documentsDir, file);
    if (fs.statSync(filePath).isFile()) {
      fileHashes[file] = generateFileHash(filePath);
      console.log(`📄 ${file} → hash: ${fileHashes[file]}`);
    }
  });
}

// ✅ API endpoint для получения версий файлов
app.get('/api/documents/versions', (req, res) => {
  res.json({
    success: true,
    versions: fileHashes
  });
});

// ✅ Публичные документы с правильными заголовками (NO CACHE)
app.get('/documents/:fileName', (req, res) => {
  try {
    const fileName = req.params.fileName;
    
    // Валидация
    if (!/^[a-zA-Z0-9_.-]+$/.test(fileName)) {
      return res.status(400).json({ error: 'Invalid filename' });
    }
    
    const filePath = path.join(documentsDir, fileName);
    
    if (!fs.existsSync(filePath)) {
      console.error('❌ Файл не найден:', filePath);
      return res.status(404).json({ error: 'File not found' });
    }
    
    const stat = fs.statSync(filePath);
    const mimeType = mime.lookup(filePath) || 'application/pdf';
    
    console.log('📄 Отдача документа:', {
      fileName,
      size: stat.size,
      sizeKB: (stat.size / 1024).toFixed(2) + ' KB',
      type: mimeType
    });
    
    // ✅ КРИТИЧНО: Заголовки для предотвращения кеширования
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    
    // ✅ NO CACHE - всегда запрашивать с сервера
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, proxy-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
    
    // CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Accept-Ranges', 'bytes');
    
    // ✅ ETag для версионирования
    const etag = fileHashes[fileName] || generateFileHash(filePath);
    res.setHeader('ETag', `"${etag}"`);
    
    // Проверка If-None-Match (если клиент прислал старый ETag, отдаем 200 с новым файлом)
    const clientEtag = req.headers['if-none-match'];
    if (clientEtag && clientEtag === `"${etag}"`) {
      console.log('✅ ETag совпал, но из-за no-cache отдаем файл заново');
    }
    
    const stream = fs.createReadStream(filePath);
    
    stream.on('error', (err) => {
      console.error('❌ Ошибка потока:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Error reading file' });
      }
    });
    
    stream.on('end', () => {
      console.log('✅ Файл отправлен:', fileName);
    });
    
    stream.pipe(res);
    
  } catch (error) {
    console.error('❌ Ошибка при отдаче документа:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

console.log('✅ Публичные документы доступны: /documents/:fileName');
console.log('✅ Версии документов: /api/documents/versions');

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
app.use('/api/admin', adminRoutes);
app.use('/api/broadcast', broadcastRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/pricing', pricingRoutes);
app.use('/api/payment', paymentRoutes);

// Error handling
app.use((err, req, res, next) => {
  console.error('❌ Ошибка:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Внутренняя ошибка сервера'
  });
});

module.exports = app;