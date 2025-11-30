const User = require('../models/User');
const Transaction = require('../models/Transaction');

class UserController {
  // Получить информацию о пользователе (баланс, статистика)
  async getProfile(req, res) {
    try {
      const user = req.user;
      
      res.json({
        success: true,
        user: {
          telegramId: user.telegramId,
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName,
          balance: user.balance,
          stats: user.stats,
          createdAt: user.createdAt
        }
      });
    } catch (error) {
      console.error('Error getting profile:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Получить историю транзакций
  async getTransactions(req, res) {
    try {
      const user = req.user;
      const limit = parseInt(req.query.limit) || 20;
      const skip = parseInt(req.query.skip) || 0;
      
      const transactions = await Transaction.find({ userId: user._id })
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip);
      
      const total = await Transaction.countDocuments({ userId: user._id });
      
      res.json({
        success: true,
        transactions,
        pagination: {
          total,
          limit,
          skip,
          hasMore: skip + transactions.length < total
        }
      });
    } catch (error) {
      console.error('Error getting transactions:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Пополнение баланса (заглушка для интеграции с платежной системой)
  async topUp(req, res) {
      try {
    console.log('📥 Top-up request:', req.body);
    
    const { telegramId, amount } = req.body;
    
    if (!telegramId || !amount) {
      return res.status(400).json({
        success: false,
        error: 'Telegram ID and amount are required'
      });
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid amount'
      });
    }

    // Находим пользователя
    let user = await User.findOne({ telegramId });
    
    if (!user) {
      console.log('👤 Creating new user:', telegramId);
      user = new User({
        telegramId,
        balance: 0,
        stats: {}
      });
      await user.save();
    }

    const balanceBefore = user.balance;
    
    // Используем метод addBalance который не вызывает параллельное сохранение
    const newBalance = await user.addBalance(numAmount);
    
    // Создаем транзакцию
    await Transaction.createTopUp(
      user._id,
      telegramId,
      numAmount,
      newBalance,
      balanceBefore
    );

    console.log(`✅ Balance updated: ${balanceBefore} → ${newBalance}`);

    res.json({
      success: true,
      balance: newBalance,
      added: numAmount
    });

  } catch (error) {
    console.error('❌ Error topping up balance:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to top up balance'
    });
  }
  }

  // Получить текущий баланс
  async getBalance(req, res) {
    try {
      const user = req.user;
      
      res.json({
        success: true,
        balance: user.balance
      });
    } catch (error) {
      console.error('Error getting balance:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Получить статистику использования
  async getStats(req, res) {
    try {
      const user = req.user;
      
      // Получаем общую статистику транзакций
      const totalSpent = await Transaction.aggregate([
        { 
          $match: { 
            userId: user._id, 
            type: 'usage' 
          } 
        },
        { 
          $group: { 
            _id: null, 
            total: { $sum: '$amount' } 
          } 
        }
      ]);

      const totalDeposited = await Transaction.aggregate([
        { 
          $match: { 
            userId: user._id, 
            type: 'payment' 
          } 
        },
        { 
          $group: { 
            _id: null, 
            total: { $sum: '$amount' } 
          } 
        }
      ]);

      res.json({
        success: true,
        stats: {
          services: user.stats,
          spent: totalSpent[0]?.total || 0,
          deposited: totalDeposited[0]?.total || 0,
          balance: user.balance
        }
      });
    } catch (error) {
      console.error('Error getting stats:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Получить общую статистику сервиса (публичный эндпоинт)
  async getServiceStats(req, res) {
    try {
      // Подсчёт общей статистики
      const totalUsers = await User.countDocuments({ isBlocked: false });
      
      // Считаем общее количество поколений (генераций)
      // Считаем все usage транзакции (независимо от статуса)
      const totalGenerations = await Transaction.countDocuments({ 
        type: 'usage'
      });

      console.log('📊 Service Stats:', { totalUsers, totalGenerations });

      res.json({
        success: true,
        stats: {
          totalUsers: totalUsers || 0,
          totalGenerations: totalGenerations || 0,
          uptime: 99.9,
          timestamp: new Date()
        }
      });
    } catch (error) {
      console.error('Error getting service stats:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new UserController();
