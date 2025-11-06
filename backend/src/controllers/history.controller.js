const GenerationHistory = require('../models/GenerationHistory');
const User = require('../models/User');

/**
 * Получить историю генераций пользователя
 * GET /api/history?limit=20&skip=0
 */
exports.getUserHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const skip = parseInt(req.query.skip) || 0;

    const history = await GenerationHistory.getUserHistory(userId, limit, skip);
    const total = await GenerationHistory.countDocuments({ userId });

    res.json({
      success: true,
      data: history,
      pagination: {
        total,
        limit,
        skip,
        hasMore: total > skip + limit
      }
    });
  } catch (error) {
    console.error('Error getting user history:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка получения истории'
    });
  }
};

/**
 * Получить одну запись из истории
 * GET /api/history/:id
 */
exports.getHistoryItem = async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    const item = await GenerationHistory.findOne({
      _id: id,
      userId
    }).lean();

    if (!item) {
      return res.status(404).json({
        success: false,
        error: 'Запись не найдена'
      });
    }

    res.json({
      success: true,
      data: item
    });
  } catch (error) {
    console.error('Error getting history item:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка получения записи'
    });
  }
};

/**
 * Создать запись в истории (используется внутри ai.controller.js)
 */
exports.createHistoryEntry = async (data) => {
  try {
    const entry = new GenerationHistory(data);
    await entry.save();
    return entry;
  } catch (error) {
    console.error('Error creating history entry:', error);
    throw error;
  }
};

/**
 * Обновить запись в истории (используется внутри ai.controller.js)
 */
exports.updateHistoryEntry = async (id, updates) => {
  try {
    const entry = await GenerationHistory.findByIdAndUpdate(
      id,
      updates,
      { new: true }
    );
    return entry;
  } catch (error) {
    console.error('Error updating history entry:', error);
    throw error;
  }
};

/**
 * Получить статистику пользователя
 * GET /api/history/stats
 */
exports.getUserStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const stats = await GenerationHistory.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalCost = await GenerationHistory.aggregate([
      { $match: { userId, status: 'completed' } },
      {
        $group: {
          _id: null,
          total: { $sum: '$cost' }
        }
      }
    ]);

    const statsByService = await GenerationHistory.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$service',
          count: { $sum: 1 },
          successCount: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        byStatus: stats.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        totalSpent: totalCost[0]?.total || 0,
        byService: statsByService.reduce((acc, item) => {
          acc[item._id] = {
            total: item.count,
            success: item.successCount
          };
          return acc;
        }, {})
      }
    });
  } catch (error) {
    console.error('Error getting user stats:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка получения статистики'
    });
  }
};

/**
 * Удалить запись из истории (только если статус failed или network_error)
 * DELETE /api/history/:id
 */
exports.deleteHistoryItem = async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    const item = await GenerationHistory.findOne({ _id: id, userId });

    if (!item) {
      return res.status(404).json({
        success: false,
        error: 'Запись не найдена'
      });
    }

    // Удалять можно только неудачные попытки
    if (!['failed', 'network_error'].includes(item.status)) {
      return res.status(400).json({
        success: false,
        error: 'Можно удалять только неудачные генерации'
      });
    }

    await GenerationHistory.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Запись удалена'
    });
  } catch (error) {
    console.error('Error deleting history item:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка удаления записи'
    });
  }
};

module.exports = exports;
