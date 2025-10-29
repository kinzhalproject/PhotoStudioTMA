const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  // Ссылка на пользователя (внешний ключ)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID обязателен'],
    index: true
  },
  
  // Дублируем telegramId для быстрого поиска (денормализация для производительности)
  telegramId: {
    type: Number,
    required: [true, 'Telegram ID обязателен'],
    index: true
  },
  
  // Тип транзакции
  type: {
    type: String,
    enum: {
      values: ['payment', 'usage', 'refund', 'bonus', 'admin_adjustment'],
      message: '{VALUE} не является допустимым типом транзакции'
    },
    required: [true, 'Тип транзакции обязателен'],
    index: true
  },
  
  // Сумма транзакции (положительная для пополнения, отрицательная для списания)
  amount: {
    type: Number,
    required: [true, 'Сумма обязательна'],
    validate: {
      validator: function(v) {
        return v !== 0;
      },
      message: 'Сумма транзакции не может быть нулевой'
    }
  },
  
  // Баланс после транзакции (для аудита)
  balanceAfter: {
    type: Number,
    required: [true, 'Баланс после транзакции обязателен'],
    min: [0, 'Баланс не может быть отрицательным']
  },
  
  // Баланс до транзакции (для проверки)
  balanceBefore: {
    type: Number,
    required: true,
    min: 0
  },
  
  // Описание транзакции
  description: {
    type: String,
    required: [true, 'Описание обязательно'],
    trim: true,
    maxlength: [500, 'Описание не может быть длиннее 500 символов']
  },
  
  // Метаданные для платежей
  paymentData: {
    provider: {
      type: String,
      enum: ['stars', 'yoomoney', 'cryptomus', 'manual', 'other'],
      trim: true
    },
    providerPaymentId: {
      type: String,
      trim: true,
      index: true,
      sparse: true // Индекс только для документов с этим полем
    },
    currency: {
      type: String,
      default: 'RUB',
      uppercase: true
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded', 'cancelled'],
      default: 'pending',
      index: true
    },
    // Данные чека/инвойса
    invoiceId: String,
    receiptUrl: String,
    paidAt: Date
  },
  
  // Метаданные для использования AI
  usageData: {
    service: {
      type: String,
      enum: ['kling-elements', 'flux-kontext', 'real-esrgan'],
      trim: true
    },
    requestId: {
      type: String,
      trim: true,
      index: true,
      sparse: true
    },
    cost: {
      type: Number,
      min: 0
    },
    // Дополнительная информация
    duration: Number,      // Длительность обработки (секунды)
    inputFiles: Number,    // Количество входных файлов
    outputFiles: Number,   // Количество выходных файлов
    status: {
      type: String,
      enum: ['processing', 'completed', 'failed']
    }
  },
  
  // IP адрес для безопасности
  ipAddress: {
    type: String,
    trim: true
  },
  
  // Для refund - ссылка на оригинальную транзакцию
  originalTransactionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transaction',
    default: null,
    index: true,
    sparse: true
  },
  
  // Статус транзакции
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'cancelled'],
    default: 'completed',
    index: true
  },
  
  // Примечания администратора
  adminNote: {
    type: String,
    maxlength: 1000
  }
}, {
  timestamps: true,
  collection: 'transactions'
});

// ============= ИНДЕКСЫ =============
// Составные индексы для оптимизации запросов
transactionSchema.index({ userId: 1, createdAt: -1 });
transactionSchema.index({ telegramId: 1, createdAt: -1 });
transactionSchema.index({ type: 1, status: 1, createdAt: -1 });
transactionSchema.index({ 'paymentData.providerPaymentId': 1 }, { sparse: true });
transactionSchema.index({ 'usageData.requestId': 1 }, { sparse: true });
transactionSchema.index({ status: 1, createdAt: -1 });

// ============= ВИРТУАЛЬНЫЕ ПОЛЯ =============
// Определяем направление транзакции
transactionSchema.virtual('direction').get(function() {
  return this.amount > 0 ? 'income' : 'expense';
});

// Абсолютная величина суммы
transactionSchema.virtual('absoluteAmount').get(function() {
  return Math.abs(this.amount);
});

// ============= МЕТОДЫ ЭКЗЕМПЛЯРА =============
// Завершить транзакцию
transactionSchema.methods.complete = function() {
  this.status = 'completed';
  if (this.paymentData) {
    this.paymentData.status = 'completed';
    this.paymentData.paidAt = new Date();
  }
  return this.save();
};

// Отменить транзакцию
transactionSchema.methods.cancel = function(reason) {
  this.status = 'cancelled';
  if (this.paymentData) {
    this.paymentData.status = 'cancelled';
  }
  this.adminNote = reason;
  return this.save();
};

// Пометить как неудачную
transactionSchema.methods.fail = function(reason) {
  this.status = 'failed';
  if (this.paymentData) {
    this.paymentData.status = 'failed';
  }
  this.adminNote = reason;
  return this.save();
};

// ============= СТАТИЧЕСКИЕ МЕТОДЫ =============
// Создать транзакцию пополнения
transactionSchema.statics.createPayment = async function(userId, telegramId, amount, balanceAfter, balanceBefore, paymentData) {
  return this.create({
    userId,
    telegramId,
    type: 'payment',
    amount: Math.abs(amount),
    balanceAfter,
    balanceBefore,
    description: `Пополнение баланса через ${paymentData.provider}`,
    paymentData,
    status: 'completed'
  });
};

// Создать транзакцию использования AI
transactionSchema.statics.createUsage = async function(userId, telegramId, amount, balanceAfter, balanceBefore, usageData) {
  return this.create({
    userId,
    telegramId,
    type: 'usage',
    amount: -Math.abs(amount),
    balanceAfter,
    balanceBefore,
    description: `Использование ${usageData.service}`,
    usageData: {
      ...usageData,
      status: 'processing'
    },
    status: 'completed'
  });
};

// Создать транзакцию возврата
transactionSchema.statics.createRefund = async function(userId, telegramId, amount, balanceAfter, balanceBefore, originalTransactionId, reason) {
  return this.create({
    userId,
    telegramId,
    type: 'refund',
    amount: Math.abs(amount),
    balanceAfter,
    balanceBefore,
    description: `Возврат средств: ${reason}`,
    originalTransactionId,
    status: 'completed'
  });
};

// Создать бонусную транзакцию
transactionSchema.statics.createBonus = async function(userId, telegramId, amount, balanceAfter, balanceBefore, description) {
  return this.create({
    userId,
    telegramId,
    type: 'bonus',
    amount: Math.abs(amount),
    balanceAfter,
    balanceBefore,
    description: description || 'Бонус от администрации',
    status: 'completed'
  });
};

// Получить историю транзакций пользователя
transactionSchema.statics.getUserHistory = function(userId, options = {}) {
  const { limit = 50, skip = 0, type = null } = options;
  
  const query = { userId };
  if (type) {
    query.type = type;
  }
  
  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .lean();
};

// Получить статистику по пользователю
transactionSchema.statics.getUserStats = async function(userId) {
  const stats = await this.aggregate([
    { $match: { userId: mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$type',
        totalAmount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    }
  ]);
  
  return stats.reduce((acc, stat) => {
    acc[stat._id] = {
      total: stat.totalAmount,
      count: stat.count
    };
    return acc;
  }, {});
};

// ============= MIDDLEWARE (HOOKS) =============
// Перед сохранением - валидация
transactionSchema.pre('save', function(next) {
  // ✅ Пропускаем валидацию баланса для pending транзакций
  if (this.status === 'pending') {
    console.log('⏳ Пропуск валидации баланса для pending транзакции');
    return next();
  }
  
  // Проверка, что balanceAfter = balanceBefore + amount
  if (this.isNew) {
    const expectedBalance = this.balanceBefore + this.amount;
    if (Math.abs(this.balanceAfter - expectedBalance) > 0.01) {
      console.error('❌ Несоответствие балансов:', {
        balanceBefore: this.balanceBefore,
        amount: this.amount,
        balanceAfter: this.balanceAfter,
        expected: expectedBalance
      });
      return next(new Error('Несоответствие балансов: проверьте расчеты'));
    }
  }
  
  // Проверка данных в зависимости от типа
  if (this.type === 'payment' && !this.paymentData) {
    return next(new Error('Для платежа необходимы paymentData'));
  }
  
  if (this.type === 'usage' && !this.usageData) {
    return next(new Error('Для использования необходимы usageData'));
  }
  
  next();
});

// После сохранения - логирование
transactionSchema.post('save', function(doc) {
  console.log(`💳 Транзакция: ${doc.type} | ${doc.amount} | User: ${doc.telegramId}`);
});

// Обработка ошибок
transactionSchema.post('save', function(error, doc, next) {
  if (error.name === 'ValidationError') {
    next(new Error(`Ошибка валидации транзакции: ${error.message}`));
  } else {
    next(error);
  }
});

module.exports = mongoose.model('Transaction', transactionSchema);
