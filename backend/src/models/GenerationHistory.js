const mongoose = require('mongoose');

/**
 * История генераций AI
 * Сохраняет ВСЕ попытки генерации с результатами
 * Используется как резервное хранилище при сетевых ошибках
 */
const generationHistorySchema = new mongoose.Schema({
  // ID пользователя
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  telegramId: {
    type: Number,
    required: true,
    index: true
  },

  // Тип сервиса
  service: {
    type: String,
    required: true,
    enum: ['kling-elements', 'flux-kontext', 'real-esrgan'],
    index: true
  },

  // Промпт пользователя
  prompt: {
    type: String,
    required: false,
    maxlength: 2000
  },

  // Параметры запроса
  options: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },

  // Статус генерации
  status: {
    type: String,
    required: true,
    enum: ['pending', 'processing', 'completed', 'failed', 'network_error'],
    default: 'pending',
    index: true
  },

  // Результаты от GenAPI
  result: {
    // URL результата (видео или изображение)
    url: String,
    
    // Миниатюра
    thumbnail: String,
    
    // Request ID от GenAPI
    requestId: String,
    
    // Дополнительные данные
    metadata: mongoose.Schema.Types.Mixed
  },

  // Ошибка (если была)
  error: {
    message: String,
    code: String,
    details: mongoose.Schema.Types.Mixed
  },

  // Стоимость
  cost: {
    type: Number,
    required: true,
    min: 0
  },

  // Отправлено ли в Telegram (при network error)
  sentToTelegram: {
    type: Boolean,
    default: false
  },
  sentToTelegramAt: Date,

  // Время обработки (в секундах)
  processingTime: Number,

  // Количество попыток
  attempts: {
    type: Number,
    default: 1,
    min: 1
  }

}, {
  timestamps: true,
  collection: 'generation_history'
});

// Индексы для быстрого поиска
generationHistorySchema.index({ userId: 1, createdAt: -1 });
generationHistorySchema.index({ telegramId: 1, createdAt: -1 });
generationHistorySchema.index({ status: 1, createdAt: -1 });
generationHistorySchema.index({ sentToTelegram: 1, status: 1 });

// Виртуальное поле - название сервиса
generationHistorySchema.virtual('serviceName').get(function() {
  const names = {
    'kling-elements': 'Оживить фото',
    'flux-kontext': 'Восстановление фото',
    'real-esrgan': 'Улучшение качества'
  };
  return names[this.service] || this.service;
});

// Методы экземпляра
generationHistorySchema.methods.markAsCompleted = function(result) {
  this.status = 'completed';
  this.result = result;
  return this.save();
};

generationHistorySchema.methods.markAsFailed = function(error) {
  this.status = 'failed';
  this.error = {
    message: error.message || 'Unknown error',
    code: error.code || 'UNKNOWN',
    details: error.details || {}
  };
  return this.save();
};

generationHistorySchema.methods.markAsNetworkError = function(error) {
  this.status = 'network_error';
  this.error = {
    message: error.message || 'Network error',
    code: 'NETWORK_ERROR',
    details: error.details || {}
  };
  return this.save();
};

generationHistorySchema.methods.markSentToTelegram = function() {
  this.sentToTelegram = true;
  this.sentToTelegramAt = new Date();
  return this.save();
};

// Статические методы
generationHistorySchema.statics.getUserHistory = function(userId, limit = 20, skip = 0) {
  return this.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .lean();
};

generationHistorySchema.statics.getRecentByTelegramId = function(telegramId, limit = 10) {
  return this.find({ telegramId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
};

// Найти незавершенные (для повторной отправки в Telegram)
generationHistorySchema.statics.getUnsentResults = function() {
  return this.find({
    status: 'completed',
    sentToTelegram: false,
    'result.url': { $exists: true }
  })
  .sort({ createdAt: 1 })
  .limit(50)
  .lean();
};

const GenerationHistory = mongoose.model('GenerationHistory', generationHistorySchema);

module.exports = GenerationHistory;
