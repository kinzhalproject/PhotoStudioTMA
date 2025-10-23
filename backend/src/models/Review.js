const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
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
  
  // Имя пользователя (для отображения)
  userName: {
    type: String,
    required: true
  },
  
  // Рейтинг (1-5 звезд)
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  
  // Текст отзыва
  text: {
    type: String,
    required: true,
    maxlength: 1000
  },
  
  // Сервис, к которому относится отзыв
  service: {
    type: String,
    enum: ['general', 'kling-elements', 'flux-kontext'],
    default: 'general'
  },
  
  // Статус модерации
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  
  // Видимость отзыва
  isPublic: {
    type: Boolean,
    default: false
  },
  
  // Полезность отзыва (лайки)
  helpfulCount: {
    type: Number,
    default: 0
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Индексы
reviewSchema.index({ userId: 1, createdAt: -1 });
reviewSchema.index({ status: 1, isPublic: 1, rating: -1 });
reviewSchema.index({ service: 1, isPublic: 1, createdAt: -1 });

// Метод для одобрения отзыва
reviewSchema.methods.approve = function() {
  this.status = 'approved';
  this.isPublic = true;
  return this.save();
};

// Метод для отклонения отзыва
reviewSchema.methods.reject = function() {
  this.status = 'rejected';
  this.isPublic = false;
  return this.save();
};

module.exports = mongoose.model('Review', reviewSchema);
