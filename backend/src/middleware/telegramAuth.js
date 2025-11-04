const crypto = require('crypto');

const validateTelegramWebAppData = (initData, botToken) => {
  try {
    const urlParams = new URLSearchParams(initData);
    const hash = urlParams.get('hash');
    urlParams.delete('hash');

    // ✅ ЗАЩИТА ОТ REPLAY-АТАК: Проверяем auth_date
    const authDate = urlParams.get('auth_date');
    if (authDate) {
      const authTimestamp = parseInt(authDate);
      const currentTimestamp = Math.floor(Date.now() / 1000);
      const maxAge = 86400; // 24 часа в секундах

      // Если токен старше 24 часов - отклоняем
      if (currentTimestamp - authTimestamp > maxAge) {
        console.warn('⚠️ Telegram auth token expired:', {
          authDate: new Date(authTimestamp * 1000),
          age: currentTimestamp - authTimestamp
        });
        return null;
      }
    }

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

  // Пропускаем документы
  if (req.path.startsWith('/documents')) {
    return next();
  }

  // Standalone режим
  if (appMode !== 'telegram') {
    return next();
  }

  const initData = req.headers['x-telegram-init-data'] || req.query.initData;

  if (!initData) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Access only via Telegram Mini App',
      botUsername: process.env.TELEGRAM_SUPPORT_BOT
    });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return res.status(500).json({ error: 'Bot token not configured' });
  }

  const user = validateTelegramWebAppData(initData, botToken);

  if (!user) {
    return res.status(401).json({
      error: 'Invalid Telegram data',
      message: 'Please open via Telegram Bot',
      botUsername: process.env.TELEGRAM_SUPPORT_BOT || 'imgcreateaibot'
    });
  }

  req.telegramUser = user;
  next();
};

module.exports = { validateTelegramWebAppData, telegramAuthMiddleware };
