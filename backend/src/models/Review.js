const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  // Ссылка на пользователя (внешний ключ)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID обязателен'],
    index: true
  },
  
  // Дублируем telegramId для быстрого поиска
  telegramId: {
    type: Number,
    required: [true, 'Telegram ID обязателен'],
    index: true
  },
  
  // Имя пользователя (для отображения без JOIN)
  userName: {
    type: String,
    required: [true, 'Имя пользователя обязательно'],
    trim: true,
    maxlength: [100, 'Имя не может быть длиннее 100 символов']
  },
  
  // Рейтинг (1-5 звезд)
  rating: {
    type: Number,
    required: [true, 'Рейтинг обязателен'],
    min: [1, 'Минимальный рейтинг - 1 звезда'],
    max: [5, 'Максимальный рейтинг - 5 звезд'],
    validate: {
      validator: Number.isInteger,
      message: 'Рейтинг должен быть целым числом'
    },
    index: true
  },
  
  // Текст отзыва
  text: {
    type: String,
    required: [true, 'Текст отзыва обязателен'],
    trim: true,
    minlength: [10, 'Отзыв должен содержать минимум 10 символов'],
    maxlength: [1000, 'Отзыв не может быть длиннее 1000 символов']
  },
  
  // Сервис, к которому относится отзыв
  service: {
    type: String,
    enum: {
      values: ['general', 'kling-elements', 'flux-kontext', 'real-esrgan', 'flux', 'kling', 'both'],
      message: '{VALUE} не является допустимым сервисом'
    },
    default: 'general',
    index: true
  },
  
  // Статус модерации
  status: {
    type: String,
    enum: {
      values: ['pending', 'approved', 'rejected'],
      message: '{VALUE} не является допустимым статусом'
    },
    default: 'pending',
    index: true
  },
  
  // Видимость отзыва
  isPublic: {
    type: Boolean,
    default: false,
    index: true
  },
  
  // Причина отклонения (если rejected)
  rejectionReason: {
    type: String,
    maxlength: [500, 'Причина отклонения не может быть длиннее 500 символов'],
    default: null
  },
  
  // Ответ администратора на отзыв
  adminResponse: {
    text: {
      type: String,
      maxlength: [1000, 'Ответ не может быть длиннее 1000 символов']
    },
    respondedAt: Date,
    respondedBy: String
  },
  
  // Метаданные
  metadata: {
    // IP адрес для защиты от спама
    ipAddress: String,
    // Устройство/платформа
    platform: String,
    // Версия приложения
    appVersion: String
  }
}, {
  timestamps: true,
  collection: 'reviews'
});

// ============= ИНДЕКСЫ =============
// Составные индексы для оптимизации запросов
reviewSchema.index({ userId: 1, createdAt: -1 });
reviewSchema.index({ status: 1, isPublic: 1, rating: -1 });
reviewSchema.index({ service: 1, isPublic: 1, createdAt: -1 });
reviewSchema.index({ rating: -1, helpfulCount: -1 });
reviewSchema.index({ telegramId: 1, service: 1 });

// Текстовый поиск по отзывам
reviewSchema.index({ text: 'text', userName: 'text' });

// ============= ВИРТУАЛЬНЫЕ ПОЛЯ =============
// Проверка, одобрен ли отзыв
reviewSchema.virtual('isApproved').get(function() {
  return this.status === 'approved' && this.isPublic;
});

// Количество звезд в процентах
reviewSchema.virtual('ratingPercent').get(function() {
  return (this.rating / 5) * 100;
});

// ============= МЕТОДЫ ЭКЗЕМПЛЯРА =============
// Одобрить отзыв
reviewSchema.methods.approve = function() {
  this.status = 'approved';
  this.isPublic = true;
  this.rejectionReason = null;
  return this.save();
};

// Отклонить отзыв
reviewSchema.methods.reject = function(reason) {
  this.status = 'rejected';
  this.isPublic = false;
  this.rejectionReason = reason || 'Не соответствует правилам';
  return this.save();
};

// Добавить ответ администратора
reviewSchema.methods.addAdminResponse = function(text, adminName) {
  this.adminResponse = {
    text,
    respondedAt: new Date(),
    respondedBy: adminName
  };
  return this.save();
};

// Удалить отзыв (для админа)
reviewSchema.methods.deleteReview = function() {
  return this.remove();
};

// Обновить отзыв (для админа)
reviewSchema.methods.updateReview = function(updates) {
  if (updates.rating !== undefined) this.rating = updates.rating;
  if (updates.text !== undefined) this.text = updates.text;
  if (updates.service !== undefined) this.service = updates.service;
  return this.save();
};

// ============= СТАТИЧЕСКИЕ МЕТОДЫ =============
// Получить публичные отзывы
const getPublicReviews = async (req, res) => {
  try {
    const { service, limit = 50, skip = 0 } = req.query;
    
    // Получаем публичные одобренные отзывы
    const publicQuery = { status: 'approved', isPublic: true };
    if (service && service !== 'general') {
      publicQuery.service = service;
    }
    
    let reviews = await Review.find(publicQuery)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .lean();
    
    // Если пользователь авторизован, добавляем его pending отзывы
    if (req.user) {
      const userPendingReviews = await Review.find({
        userId: req.user._id,
        status: 'pending'
      })
      .sort({ createdAt: -1 })
      .lean();
      
      // Добавляем маркер для pending отзывов
      const markedPendingReviews = userPendingReviews.map(review => ({
        ...review,
        isPending: true
      }));
      
      // Объединяем списки
      reviews = [...markedPendingReviews, ...reviews];
    }
    
    res.json({
      success: true,
      reviews,
      total: reviews.length
    });
  } catch (error) {
    console.error('Error getting public reviews:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

// Получить средний рейтинг по сервису
reviewSchema.statics.getAverageRating = async function(service = null) {
  const match = { status: 'approved', isPublic: true };
  if (service && service !== 'general') {
    match.service = service;
  }
  
  const result = await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
        ratingDistribution: {
          $push: '$rating'
        }
      }
    }
  ]);
  
  if (result.length === 0) {
    return { averageRating: 0, totalReviews: 0, distribution: {} };
  }
  
  // Распределение рейтингов
  const distribution = result[0].ratingDistribution.reduce((acc, rating) => {
    acc[rating] = (acc[rating] || 0) + 1;
    return acc;
  }, {});
  
  return {
    averageRating: Math.round(result[0].averageRating * 10) / 10,
    totalReviews: result[0].totalReviews,
    distribution
  };
};

// Получить отзывы на модерацию
reviewSchema.statics.getPendingReviews = function(limit = 50) {
  return this.find({ status: 'pending' })
    .sort({ createdAt: 1 })
    .limit(limit)
    .populate('userId', 'username firstName lastName telegramId');
};

// Проверка, оставлял ли пользователь отзыв на сервис
reviewSchema.statics.hasUserReviewed = async function(userId, service) {
  const count = await this.countDocuments({ 
    userId, 
    service,
    status: { $in: ['pending', 'approved'] }
  });
  return count > 0;
};

// Получить топ отзывов (самые полезные)
reviewSchema.statics.getTopReviews = function(limit = 10) {
  return this.find({ status: 'approved', isPublic: true })
    .sort({ helpfulCount: -1, rating: -1, createdAt: -1 })
    .limit(limit)
    .populate('userId', 'username firstName lastName')
    .lean();
};

// ============= MIDDLEWARE (HOOKS) =============
// Перед сохранением
reviewSchema.pre('save', function(next) {
  // Автоматически одобряем отзывы с высоким рейтингом
  if (this.isNew && this.rating >= 4) {
    this.status = 'approved';
    this.isPublic = true;
  }
  
  // Нормализация текста
  if (this.isModified('text')) {
    this.text = this.text.trim();
  }
  
  // Нормализация service names (сокращенные версии -> полные)
  if (this.isModified('service')) {
    if (this.service === 'flux') {
      this.service = 'flux-kontext';
    } else if (this.service === 'kling') {
      this.service = 'kling-elements';
    }
  }
  
  next();
});


// После сохранения
reviewSchema.post('save', function(doc) {
  console.log(`📝 Отзыв: ${doc._id} | ${doc.rating}⭐ | ${doc.status}`);
});

// Обработка ошибок
reviewSchema.post('save', function(error, doc, next) {
  if (error.name === 'ValidationError') {
    next(new Error(`Ошибка валидации отзыва: ${error.message}`));
  } else {
    next(error);
  }
});

module.exports = mongoose.model('Review', reviewSchema);