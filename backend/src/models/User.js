const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // Telegram данные (первичный ключ)
  telegramId: {
    type: Number,
    required: [true, 'Telegram ID обязателен'],
    unique: true,
    index: true,
    validate: {
      validator: function(v) {
        return v > 0;
      },
      message: 'Telegram ID должен быть положительным числом'
    }
  },
  
  // Персональные данные
  firstName: {
    type: String,
    default: null,
    trim: true,
    maxlength: [100, 'Имя не может быть длиннее 100 символов']
  },
  lastName: {
    type: String,
    default: null,
    trim: true,
    maxlength: [100, 'Фамилия не может быть длиннее 100 символов']
  },
  username: {
    type: String,
    default: null,
    trim: true,
    lowercase: true,
    maxlength: [50, 'Username не может быть длиннее 50 символов']
  },
  languageCode: {
    type: String,
    default: 'ru',
    enum: ['ru', 'en', 'uk'],
    lowercase: true
  },
  
  // Баланс (только положительные значения)
  balance: {
    type: Number,
    required: true,
    default: 0,
    min: [0, 'Баланс не может быть отрицательным'],
    validate: {
      validator: Number.isFinite,
      message: 'Баланс должен быть числом'
    }
  },
  
  // Статистика использования
  stats: {
    totalRequests: {
      type: Number,
      default: 0,
      min: 0
    },
    klingElementsUsed: {
      type: Number,
      default: 0,
      min: 0
    },
    fluxKontextUsed: {
      type: Number,
      default: 0,
      min: 0
    },
    totalSpent: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  
  // Последняя активность
  lastActivity: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // Статус аккаунта
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  
  // Блокировка
  isBlocked: {
    type: Boolean,
    default: false,
    index: true
  },
  blockedReason: {
    type: String,
    default: null
  },
  blockedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true, // Автоматически добавляет createdAt и updatedAt
  collection: 'users',
  // Оптимизация запросов
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ============= ИНДЕКСЫ =============
// Составные индексы для частых запросов
userSchema.index({ telegramId: 1 }, { unique: true });
userSchema.index({ createdAt: -1 });
userSchema.index({ balance: -1 });
userSchema.index({ isActive: 1, isBlocked: 1 });
userSchema.index({ lastActivity: -1 });

// ============= ВИРТУАЛЬНЫЕ ПОЛЯ =============
// Полное имя пользователя
userSchema.virtual('fullName').get(function() {
  if (this.firstName && this.lastName) {
    return `${this.firstName} ${this.lastName}`;
  }
  return this.firstName || this.username || `User${this.telegramId}`;
});

// Связь с транзакциями (виртуальная популяция)
userSchema.virtual('transactions', {
  ref: 'Transaction',
  localField: '_id',
  foreignField: 'userId'
});

// Связь с отзывами
userSchema.virtual('reviews', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'userId'
});

// ============= МЕТОДЫ ЭКЗЕМПЛЯРА =============
// Обновление последней активности
userSchema.methods.updateActivity = function() {
  this.lastActivity = new Date();
  return this.save();
};

// Проверка достаточности баланса
userSchema.methods.hasBalance = function(amount) {
  return this.balance >= amount;
};

// Списание средств с баланса (с использованием транзакций)
userSchema.methods.deductBalance = async function(amount) {
  if (amount > this.balance) {
    throw new Error('Insufficient balance');
  }
  
  // Используем findOneAndUpdate вместо прямого изменения и save()
  const updatedUser = await this.constructor.findOneAndUpdate(
    { _id: this._id, balance: { $gte: amount } },
    { 
      $inc: { balance: -amount },
      $set: { lastActivity: new Date() }
    },
    { new: true, runValidators: true }
  );
  
  if (!updatedUser) {
    throw new Error('Insufficient balance or user not found');
  }
  
  this.balance = updatedUser.balance;
  this.lastActivity = updatedUser.lastActivity;
  
  return this.balance;
};

// Пополнение баланса
userSchema.methods.addBalance = async function(amount) {
  console.log(`💰 Adding ${amount} to balance for user ${this.telegramId}`);
  
  // Используем findOneAndUpdate вместо прямого изменения и save()
  const updatedUser = await this.constructor.findOneAndUpdate(
    { _id: this._id },
    { 
      $inc: { balance: amount },
      $set: { lastActivity: new Date() }
    },
    { new: true, runValidators: true }
  );
  
  if (updatedUser) {
    this.balance = updatedUser.balance;
    this.lastActivity = updatedUser.lastActivity;
  }
  
  console.log(`💾 New balance: ${this.balance}`);
  return this.balance;
};

// Блокировка пользователя
userSchema.methods.block = function(reason) {
  this.isBlocked = true;
  this.blockedReason = reason;
  this.blockedAt = new Date();
  return this.save();
};

// Разблокировка пользователя
userSchema.methods.unblock = function() {
  this.isBlocked = false;
  this.blockedReason = null;
  this.blockedAt = null;
  return this.save();
};

// Инкремент статистики
userSchema.methods.incrementStats = async function(service) {
  const field = `stats.${service}`;
  
  const updatedUser = await this.constructor.findOneAndUpdate(
    { _id: this._id },
    { 
      $inc: { [field]: 1 },
      $set: { lastActivity: new Date() }
    },
    { new: true, runValidators: true }
  );
  
  if (updatedUser) {
    this.stats = updatedUser.stats;
    this.lastActivity = updatedUser.lastActivity;
  }
};

// ============= СТАТИЧЕСКИЕ МЕТОДЫ =============
// Найти или создать пользователя по Telegram ID
userSchema.statics.findOrCreateByTelegramId = async function(telegramData) {
  const { id, first_name, last_name, username, language_code } = telegramData;
  
  let user = await this.findOne({ telegramId: id });
  
  if (!user) {
    user = await this.create({
      telegramId: id,
      firstName: first_name,
      lastName: last_name,
      username: username,
      languageCode: language_code || 'ru'
    });
    console.log(`✅ Создан новый пользователь: ${id} (${first_name})`);
  } else {
    // Обновляем информацию при входе
    user.firstName = first_name || user.firstName;
    user.lastName = last_name || user.lastName;
    user.username = username || user.username;
    user.lastActivity = new Date();
    await user.save();
  }
  
  return user;
};

// Получить топ пользователей по балансу
userSchema.statics.getTopByBalance = function(limit = 10) {
  return this.find({ isActive: true, isBlocked: false })
    .sort({ balance: -1 })
    .limit(limit)
    .select('telegramId firstName lastName username balance stats');
};

// ============= MIDDLEWARE (HOOKS) =============
// Перед сохранением
userSchema.pre('save', function(next) {
  // Валидация баланса
  if (this.balance < 0) {
    return next(new Error('Баланс не может быть отрицательным'));
  }
  
  // Обновляем lastActivity при изменении
  if (this.isModified() && !this.isModified('lastActivity')) {
    this.lastActivity = new Date();
  }
  
  next();
});

// После сохранения (логирование)
userSchema.post('save', function(doc) {
  console.log(`💾 Пользователь сохранен: ${doc.telegramId} | Баланс: ${doc.balance}`);
});

// Обработка ошибок
userSchema.post('save', function(error, doc, next) {
  if (error.name === 'MongoServerError' && error.code === 11000) {
    next(new Error('Пользователь с таким Telegram ID уже существует'));
  } else {
    next(error);
  }
});

module.exports = mongoose.model('User', userSchema);
