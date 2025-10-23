const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  // Ссылка на пользователя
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
  
  // Тип транзакции
  type: {
    type: String,
    enum: ['payment', 'usage', 'refund', 'bonus'],
    required: true
  },
  
  // Сумма (положительная для пополнения, отрицательная для списания)
  amount: {
    type: Number,
    required: true
  },
  
  // Баланс после транзакции
  balanceAfter: {
    type: Number,
    required: true
  },
  
  // Описание
  description: {
    type: String,
    required: true
  },
  
  // Метаданные для платежей
  paymentData: {
    provider: String,        // Провайдер платежа (Stars, YooMoney, etc.)
    providerPaymentId: String, // ID платежа у провайдера
    currency: String,
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending'
    }
  },
  
  // Метаданные для использования AI
  usageData: {
    service: String,         // 'kling-elements', 'flux-kontext', etc.
    requestId: String,       // ID запроса к API
    cost: Number             // Стоимость запроса
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Индексы
transactionSchema.index({ userId: 1, createdAt: -1 });
transactionSchema.index({ telegramId: 1, createdAt: -1 });
transactionSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
