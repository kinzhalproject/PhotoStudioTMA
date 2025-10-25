const crypto = require('crypto');

const validateTelegramWebAppData = (initData, botToken) => {
  try {
    const urlParams = new URLSearchParams(initData);
    const hash = urlParams.get('hash');
    urlParams.delete('hash');

    const dataCheckString = Array.from(urlParams.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(botToken)
      .digest();

    const calculatedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    if (calculatedHash !== hash) return null;

    const user = urlParams.get('user');
    return user ? JSON.parse(user) : null;
  } catch (err) {
    return null;
  }
};

const telegramAuthMiddleware = (req, res, next) => {
  const appMode = process.env.APP_MODE;

  console.log(`\n🔐 Auth Middleware (Mode: ${appMode})`);
  console.log(`📍 Path: ${req.method} ${req.path}`);

  if (appMode !== 'telegram') {
    console.log('✅ Standalone режим - пропускаем');
    return next();
  }

  const initData = req.headers['x-telegram-init-data'] || req.query.initData;

  if (!initData) {
    console.log('❌ Отсутствует x-telegram-init-data');
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Access only via Telegram Mini App',
      botUsername: process.env.TELEGRAM_SUPPORT_BOT || 'imgcreateaibot'
    });
  }

  console.log('📥 Получен initData (первые 50 символов):', initData.substring(0, 50) + '...');

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    console.error('❌ TELEGRAM_BOT_TOKEN не настроен');
    return res.status(500).json({ error: 'Bot token not configured' });
  }

  const user = validateTelegramWebAppData(initData, botToken);

  if (!user) {
    console.log('❌ Неверная подпись Telegram');
    return res.status(401).json({
      error: 'Invalid Telegram data',
      message: 'Please open via Telegram Bot',
      botUsername: process.env.TELEGRAM_SUPPORT_BOT || 'imgcreateaibot'
    });
  }

  console.log('✅ Аутентификация успешна:', {
    id: user.id,
    username: user.username || 'no username',
    first_name: user.first_name
  });

  req.telegramUser = user;
  next();
};

module.exports = { validateTelegramWebAppData, telegramAuthMiddleware };
