const broadcastService = require('../services/broadcast.service');

class BroadcastController {
  /**
   * Отправить рассылку (только для администраторов)
   */
  async send(req, res) {
    try {
      // Проверяем права администратора
      const adminIds = (process.env.ADMIN_TELEGRAM_IDS || '').split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
      const userTelegramId = req.user?.telegramId;

      if (!adminIds.includes(userTelegramId)) {
        return res.status(403).json({ success: false, error: 'Access denied - admin only' });
      }

      const { type, userIds, message, options } = req.body;

      // Валидация
      if (!type || !message) {
        return res.status(400).json({ success: false, error: 'type и message обязательны' });
      }

      if (type !== 'all' && type !== 'users') {
        return res.status(400).json({ success: false, error: 'type должен быть "all" или "users"' });
      }

      if (type === 'users' && (!userIds || !Array.isArray(userIds) || userIds.length === 0)) {
        return res.status(400).json({ success: false, error: 'Для типа "users" нужен массив userIds' });
      }

      // Проверяем длину сообщения (Telegram лимит 4096 символов)
      if (message.length > 4096) {
        return res.status(400).json({ success: false, error: 'Сообщение не может быть длиннее 4096 символов' });
      }

      // Выполняем рассылку
      const result = await broadcastService.executeBroadcast({
        type,
        userIds,
        message,
        options: options || { parse_mode: 'HTML' }
      });

      res.json(result);

    } catch (error) {
      console.error('❌ Broadcast error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Отправить сообщение одному пользователю (для администраторов)
   */
  async sendToUser(req, res) {
    try {
      // Проверяем права администратора
      const adminIds = (process.env.ADMIN_TELEGRAM_IDS || '').split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
      const userTelegramId = req.user?.telegramId;

      if (!adminIds.includes(userTelegramId)) {
        return res.status(403).json({ success: false, error: 'Access denied - admin only' });
      }

      const { telegramId, message } = req.body;

      if (!telegramId || !message) {
        return res.status(400).json({ success: false, error: 'telegramId и message обязательны' });
      }

      if (message.length > 4096) {
        return res.status(400).json({ success: false, error: 'Сообщение не может быть длиннее 4096 символов' });
      }

      const result = await broadcastService.sendToUser(telegramId, message, { parse_mode: 'HTML' });

      res.json(result);

    } catch (error) {
      console.error('❌ Send to user error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new BroadcastController();
