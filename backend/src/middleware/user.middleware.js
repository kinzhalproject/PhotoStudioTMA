const User = require('../models/User');

/**
 * Middleware для создания/обновления пользователя из Telegram данных
 * Автоматически создает пользователя при первом входе
 */
const ensureUser = async (req, res, next) => {
  try {
    const appMode = process.env.APP_MODE;

    // В standalone режиме создаем тестового пользователя
    if (appMode !== 'telegram') {
      // Получаем ID тестового пользователя из .env (по умолчанию 999999999 - админ)
      const testUserId = parseInt(process.env.STANDALONE_USER_ID);
      
      let testUser = await User.findOne({ telegramId: testUserId });
      
      if (!testUser) {
        // Определяем, является ли пользователь админом
        const adminTelegramIds = process.env.ADMIN_TELEGRAM_IDS
          ? process.env.ADMIN_TELEGRAM_IDS.split(',').map(id => parseInt(id.trim()))
          : [];
        
        const isAdmin = adminTelegramIds.includes(testUserId);
        
        testUser = await User.create({
          telegramId: testUserId,
          firstName: isAdmin ? 'Test Admin' : 'Test',
          lastName: isAdmin ? '' : 'User',
          username: isAdmin ? 'testadmin' : 'testuser',
          languageCode: 'ru',
          balance: 1000,
          role: isAdmin ? 'admin' : 'user'
        });
        
        console.log(`✅ Создан тестовый ${isAdmin ? 'администратор' : 'пользователь'} для standalone режима (ID: ${testUserId})`);
      }
      
      req.user = testUser;
      return next();
    }

    // Telegram режим - используем данные из telegramAuthMiddleware
    if (!req.telegramUser) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Telegram данные не найдены'
      });
    }

    // Находим или создаем пользователя
    const user = await User.findOrCreateByTelegramId(req.telegramUser);
    
    if (!user) {
      return res.status(500).json({
        success: false,
        error: 'Failed to create user'
      });
    }

    // Проверяем, не заблокирован ли пользователь
    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        error: 'Account blocked',
        message: user.blockedReason || 'Ваш аккаунт заблокирован',
        blockedAt: user.blockedAt
      });
    }

    // Добавляем пользователя в request
    req.user = user;
    next();
  } catch (error) {
    // Проверяем на ошибки валидации
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      console.warn('⚠️ Validation error in ensureUser:', messages);
      // Пусть пользователь пройдет, но с языком по умолчанию
      return next();
    }
    
    console.error('❌ Ошибка в ensureUser middleware:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
};

/**
 * Middleware для проверки баланса пользователя
 * Используется перед операциями, требующими оплаты
 */
const checkBalance = (requiredAmount) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'User not found',
          message: 'Пользователь не авторизован'
        });
      }

      const user = req.user;
      
      // Проверяем достаточность баланса
      if (!user.hasBalance(requiredAmount)) {
        return res.status(402).json({
          success: false,
          error: 'Insufficient balance',
          message: 'Недостаточно средств на балансе',
          required: requiredAmount,
          current: user.balance,
          deficit: requiredAmount - user.balance
        });
      }

      // Сохраняем требуемую сумму для последующего списания
      req.requiredAmount = requiredAmount;
      next();
    } catch (error) {
      console.error('❌ Ошибка в checkBalance middleware:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message
      });
    }
  };
};

/**
 * Middleware для динамической проверки баланса
 * Сумма определяется в req.body или req.query
 */
const checkDynamicBalance = (amountField = 'amount') => {
  return async (req, res, next) => {
    try {
      const amount = parseFloat(req.body[amountField] || req.query[amountField]);
      
      if (!amount || amount <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid amount',
          message: 'Некорректная сумма'
        });
      }

      return checkBalance(amount)(req, res, next);
    } catch (error) {
      console.error('❌ Ошибка в checkDynamicBalance middleware:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message
      });
    }
  };
};

/**
 * Middleware для обновления активности пользователя
 * Вызывается на каждый запрос
 */
const updateActivity = async (req, res, next) => {
  try {
    if (req.user) {
      // Обновляем активность асинхронно, не блокируя запрос
      req.user.updateActivity().catch(err => {
        console.error('⚠️  Ошибка обновления активности:', err.message);
      });
    }
    next();
  } catch (error) {
    // Не блокируем запрос при ошибке
    console.error('⚠️  Ошибка в updateActivity middleware:', error);
    next();
  }
};

/**
 * Middleware для проверки, является ли пользователь администратором
 * Можно расширить логику проверки
 */
const isAdmin = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized'
      });
    }

    // Список администраторов (можно вынести в .env)
    const adminTelegramIds = process.env.ADMIN_TELEGRAM_IDS
      ? process.env.ADMIN_TELEGRAM_IDS.split(',').map(id => parseInt(id.trim()))
      : [];

    if (!adminTelegramIds.includes(req.user.telegramId)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Требуются права администратора'
      });
    }

    next();
  } catch (error) {
    console.error('❌ Ошибка в isAdmin middleware:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};

/**
 * Middleware для rate limiting по пользователю
 * Ограничивает количество запросов в минуту
 */
const userRateLimit = (maxRequests = 10, windowMs = 60000) => {
  const userRequests = new Map();

  return async (req, res, next) => {
    try {
      if (!req.user) {
        return next();
      }

      const userId = req.user._id.toString();
      const now = Date.now();

      if (!userRequests.has(userId)) {
        userRequests.set(userId, []);
      }

      const requests = userRequests.get(userId);
      
      // Удаляем старые запросы за пределами окна
      const validRequests = requests.filter(time => now - time < windowMs);
      
      if (validRequests.length >= maxRequests) {
        return res.status(429).json({
          success: false,
          error: 'Too many requests',
          message: `Превышен лимит запросов. Максимум ${maxRequests} запросов в минуту`,
          retryAfter: Math.ceil((validRequests[0] + windowMs - now) / 1000)
        });
      }

      validRequests.push(now);
      userRequests.set(userId, validRequests);

      next();
    } catch (error) {
      console.error('❌ Ошибка в userRateLimit middleware:', error);
      next(); // Не блокируем запрос при ошибке rate limit
    }
  };
};

module.exports = {
  ensureUser,
  checkBalance,
  checkDynamicBalance,
  updateActivity,
  isAdmin,
  userRateLimit
};
