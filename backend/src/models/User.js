const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // Telegram данные
  telegramId: {
    type: Number,
    required: true,
    unique: true,
    index: true
  },
  username: {
    type: String,
    default: null
  },
  firstName: {
    type: String,
    required: true
  },
  lastName: {
    type: String,
    default: null
  },
  languageCode: {
    type: String,
    default: 'ru'
  },
  
  // Баланс
  balance: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Метаданные
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastActivity: {
    type: Date,
    default: Date.now
  },
  
  // Статистика использования
  stats: {
    totalRequests: {
      type: Number,
      default: 0
    },
    klingElementsUsed: {
      type: Number,
      default: 0
    },
    fluxKontextUsed: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Индексы для быстрого поиска
userSchema.index({ telegramId: 1 });
userSchema.index({ createdAt: -1 });

// Метод для обновления последней активности
userSchema.methods.updateActivity = function() {
  this.lastActivity = new Date();
  return this.save();
};

// Метод для добавления/вычитания баланса
userSchema.methods.updateBalance = function(amount) {
  this.balance += amount;
  if (this.balance < 0) {
    throw new Error('Insufficient balance');
  }
  return this.save();
};

// Метод для проверки достаточности баланса
userSchema.methods.hasBalance = function(amount) {
  return this.balance >= amount;
};

module.exports = mongoose.model('User', userSchema);
