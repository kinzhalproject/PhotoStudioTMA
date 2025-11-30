const User = require('../models/User');
const bot = require('../telegram-bot');

class BroadcastService {
  /**
   * Отправить сообщение одному пользователю
   * @param {number} telegramId - Telegram ID пользователя
   * @param {string} message - Текст сообщения
   * @param {Object} options - Дополнительные опции (parse_mode, reply_markup и т.д.)
   * @returns {Promise<Object>} Результат отправки
   */
  async sendToUser(telegramId, message, options = {}) {
    try {
      const defaultOptions = {
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        ...options
      };

      const result = await bot.sendMessage(telegramId, message, defaultOptions);
      console.log(`✅ Сообщение отправлено пользователю ${telegramId}`);
      return { success: true, telegramId, messageId: result.message_id };
    } catch (error) {
      console.error(`❌ Ошибка отправки ${telegramId}:`, error.message);
      
      // Если ошибка связана с тем, что бот был заблокирован
      if (error.response?.body?.error_code === 403) {
        return { success: false, telegramId, error: 'blocked', message: 'Пользователь заблокировал бота' };
      }
      
      return { success: false, telegramId, error: error.message };
    }
  }

  /**
   * Отправить сообщение нескольким пользователям
   * @param {number[]} telegramIds - Массив Telegram ID пользователей
   * @param {string} message - Текст сообщения
   * @param {Object} options - Дополнительные опции
   * @returns {Promise<Object>} Статистика отправки
   */
  async sendToUsers(telegramIds, message, options = {}) {
    const results = {
      total: telegramIds.length,
      sent: 0,
      failed: 0,
      blocked: 0,
      details: []
    };

    console.log(`\n📨 Начало рассылки ${telegramIds.length} пользователям...`);

    for (let i = 0; i < telegramIds.length; i++) {
      const telegramId = telegramIds[i];
      const result = await this.sendToUser(telegramId, message, options);

      if (result.success) {
        results.sent++;
      } else if (result.error === 'blocked') {
        results.blocked++;
        results.failed++;
      } else {
        results.failed++;
      }

      results.details.push(result);

      // Небольшая задержка между отправками (чтобы не перегружать Telegram API)
      if ((i + 1) % 10 === 0) {
        await this.delay(500);
      }
    }

    console.log(`\n✅ Рассылка завершена: ${results.sent}/${results.total} успешно`);
    console.log(`⚠️  Заблокировано: ${results.blocked}`);
    console.log(`❌ Ошибок: ${results.failed}\n`);

    return results;
  }

  /**
   * Отправить сообщение всем пользователям в БД
   * @param {string} message - Текст сообщения
   * @param {Object} options - Дополнительные опции (например, фильтры)
   * @returns {Promise<Object>} Статистика отправки
   */
  async broadcastToAll(message, options = {}) {
    try {
      // Фильтры: по умолчанию отправляем только активным, незаблокированным пользователям
      const filter = {
        isActive: options.includeInactive !== true ? true : { $ne: true },
        isBlocked: options.includeBlo === true ? true : false
      };

      // Если нужно, можем добавить другие фильтры
      if (options.filter) {
        Object.assign(filter, options.filter);
      }

      console.log(`\n📊 Поиск пользователей с фильтрами:`, filter);

      // Получаем список Telegram ID всех подходящих пользователей
      const users = await User.find(filter).select('telegramId').lean();
      const telegramIds = users.map(u => u.telegramId);

      console.log(`📋 Найдено пользователей: ${telegramIds.length}`);

      if (telegramIds.length === 0) {
        return {
          total: 0,
          sent: 0,
          failed: 0,
          blocked: 0,
          details: [],
          message: 'Нет пользователей для отправки'
        };
      }

      // Отправляем всем найденным пользователям
      return await this.sendToUsers(telegramIds, message, options);
    } catch (error) {
      console.error('❌ Ошибка при рассылке всем:', error);
      throw error;
    }
  }

  /**
   * Вспомогательный метод для задержки
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Отправить рассылку с отслеживанием
   * @param {Object} broadcastData - Данные рассылки { type: 'all'|'users', userIds?: [], message: '' }
   * @returns {Promise<Object>} Полный результат с временем выполнения
   */
  async executeBroadcast(broadcastData) {
    const startTime = Date.now();

    try {
      let result;

      if (broadcastData.type === 'all') {
        console.log('🚀 Запуск глобальной рассылки...');
        result = await this.broadcastToAll(broadcastData.message, broadcastData.options || {});
      } else if (broadcastData.type === 'users') {
        console.log(`🚀 Запуск рассылки для ${broadcastData.userIds?.length || 0} пользователей...`);
        result = await this.sendToUsers(broadcastData.userIds || [], broadcastData.message, broadcastData.options || {});
      } else {
        throw new Error('Неизвестный тип рассылки');
      }

      const duration = Date.now() - startTime;

      return {
        success: true,
        type: broadcastData.type,
        ...result,
        duration: `${(duration / 1000).toFixed(2)}s`,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Ошибка выполнения рассылки:', error);
      return {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
}

module.exports = new BroadcastService();
