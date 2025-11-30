const User = require('../models/User');
const Transaction = require('../models/Transaction');

class AdminController {
  // Получить статистику сервиса (только для администраторов)
  async getStats(req, res) {
    try {
      // Проверяем admin access
      const adminIds = (process.env.ADMIN_TELEGRAM_IDS || '').split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
      const userTelegramId = req.user?.telegramId;

      if (!adminIds.includes(userTelegramId)) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }

      // Подсчёт общей статистики
      const totalUsers = await User.countDocuments();
      const activeUsers = await User.countDocuments({ isActive: true, isBlocked: false });
      const blockedUsers = await User.countDocuments({ isBlocked: true });

      // Новые пользователи (за последние 7 дней)
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const newUsersLast7Days = await User.countDocuments({ createdAt: { $gte: sevenDaysAgo } });

      // Последние активные пользователи (сортировка по lastActivity)
      const recentUsers = await User.find()
        .sort({ lastActivity: -1 })
        .limit(10)
        .select('telegramId firstName lastName username balance lastActivity createdAt stats');

      // Последние действия (транзакции)
      const recentTransactions = await Transaction.find()
        .sort({ createdAt: -1 })
        .limit(20)
        .populate('userId', 'telegramId firstName lastName username')
        .select('userId telegramId type amount description createdAt status usageData');

      // Новые пользователи (первый раз открывшие бота)
      // Сортируем по createdAt от новых к старым
      const newUsers = await User.find()
        .sort({ createdAt: -1 })
        .limit(15)
        .select('telegramId firstName lastName username balance createdAt stats');

      // Статистика по услугам (из transactions)
      const servicesStats = await Transaction.aggregate([
        { $match: { type: 'usage' } },
        {
          $group: {
            _id: '$usageData.service',
            count: { $sum: 1 }
          }
        }
      ]);
      
      const klingCount = servicesStats.find(s => s._id === 'kling-elements')?.count || 0;
      const fluxCount = servicesStats.find(s => s._id === 'flux-kontext')?.count || 0;

      // 💳 Получаем все успешные пополнения (платежи после webhook)
      const paymentResult = await Transaction.aggregate([
        { $match: { type: 'payment', status: 'completed' } },
        { $group: { _id: null, totalAmount: { $sum: '$amount' } } }
      ]);
      const totalPayments = paymentResult.length > 0 ? paymentResult[0].totalAmount : 0;

      // 💰 ДОХОД = Все пополнения минус комиссия Юкассы
      const yookassaCommission = totalPayments * 0.05;      // 5% комиссия Юкассы
      const totalRevenue = totalPayments - yookassaCommission; // Чистый доход

      // 💸 РАСХОДЫ на AI (себестоимость услуг)
      const COST_KLING = 46;       // 45 руб + 0.5 за промт
      const COST_FLUX = 9;         // Flux
      const totalKlingCost = klingCount * COST_KLING;
      const totalFluxCost = fluxCount * COST_FLUX;
      const totalUsageCost = totalKlingCost + totalFluxCost;  // Общие расходы на AI

      // 📊 ИТОГОВАЯ СТАТИСТИКА
      const netProfit = totalRevenue - totalUsageCost;  // Чистая прибыль = Доход - Расходы

      res.json({
        success: true,
        stats: {
          users: {
            total: totalUsers,
            active: activeUsers,
            blocked: blockedUsers,
            newLast7Days: newUsersLast7Days
          },
          services: {
            klingElements: klingCount,
            fluxKontext: fluxCount
          },
          revenue: {
            totalRevenue,
            totalUsageCost,
            netProfit: totalRevenue - totalUsageCost
          },
          recentUsers,
          recentTransactions,
          newUsers
        }
      });
    } catch (error) {
      console.error('❌ Admin stats error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Отправить рассылку сообщений пользователям
  async broadcast(req, res) {
    try {
      // Проверяем admin access
      const adminIds = (process.env.ADMIN_TELEGRAM_IDS || '').split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
      const userTelegramId = req.user?.telegramId;

      if (!adminIds.includes(userTelegramId)) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }

      const { type, userIds, message } = req.body;

      // Валидация сообщения
      if (!message || message.length === 0 || message.length > 4096) {
        return res.status(400).json({
          success: false,
          error: 'Message must be 1-4096 characters'
        });
      }

      // Валидация типа рассылки
      if (!['all', 'users'].includes(type)) {
        return res.status(400).json({
          success: false,
          error: 'Type must be "all" or "users"'
        });
      }

      // Валидация для рассылки конкретным пользователям
      if (type === 'users') {
        if (!Array.isArray(userIds) || userIds.length === 0) {
          return res.status(400).json({
            success: false,
            error: 'userIds must be a non-empty array'
          });
        }

        if (userIds.length > 100) {
          return res.status(400).json({
            success: false,
            error: 'Maximum 100 users per broadcast'
          });
        }

        // Проверяем что все ID - числа
        if (!userIds.every(id => typeof id === 'number' && id > 0)) {
          return res.status(400).json({
            success: false,
            error: 'All userIds must be positive numbers'
          });
        }
      }

      let sent = 0;
      let failed = 0;
      const errors = [];

      // Получаем Telegram бота
      const bot = require('../telegram-bot');

      if (type === 'all') {
        // Рассылка всем пользователям
        const users = await User.find({ isBlocked: false }).select('telegramId');

        console.log(`📢 Начало рассылки всем ${users.length} пользователям`);

        for (const user of users) {
          try {
            await bot.sendMessage(user.telegramId, message, {
              parse_mode: 'HTML',
              disable_web_page_preview: true
            });
            sent++;
          } catch (error) {
            failed++;
            // Если бот заблокирован - помечаем пользователя как заблокировавшего
            if (error.response?.error_code === 403) {
              await User.updateOne({ telegramId: user.telegramId }, { isBlocked: true });
            }
            errors.push({
              telegramId: user.telegramId,
              error: error.message
            });
          }
        }
      } else if (type === 'users') {
        // Рассылка конкретным пользователям
        console.log(`📢 Начало рассылки ${userIds.length} пользователям`);

        for (const telegramId of userIds) {
          try {
            await bot.sendMessage(telegramId, message, {
              parse_mode: 'HTML',
              disable_web_page_preview: true
            });
            sent++;
          } catch (error) {
            failed++;
            // Если бот заблокирован - помечаем пользователя как заблокировавшего
            if (error.response?.error_code === 403) {
              await User.updateOne({ telegramId }, { isBlocked: true });
            }
            errors.push({
              telegramId,
              error: error.message
            });
          }
        }
      }

      console.log(`✅ Рассылка завершена: отправлено ${sent}, ошибок ${failed}`);

      res.json({
        success: true,
        sent,
        failed,
        total: sent + failed,
        errors: errors.slice(0, 10) // Показываем первые 10 ошибок
      });
    } catch (error) {
      console.error('❌ Broadcast error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new AdminController();
