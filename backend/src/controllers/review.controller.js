const Review = require('../models/Review');
const User = require('../models/User');

class ReviewController {
  // Получить все публичные отзывы
  async getPublicReviews(req, res) {
    try {
      const { 
        service = null, 
        limit = 50, 
        skip = 0,
        sortBy = 'createdAt'
      } = req.query;

      // ✅ Получаем только одобренные публичные отзывы
      const publicQuery = { status: 'approved', isPublic: true };
      if (service && service !== 'general' && service !== 'both') {
        publicQuery.service = service;
      }
      
      let reviews = await Review.find(publicQuery)
        .sort({ [sortBy]: -1 })
        .limit(parseInt(limit))
        .skip(parseInt(skip))
        .lean();
      
      // Если пользователь авторизован, добавляем метки canEdit и canDelete
      if (req.user) {
        const adminTelegramIds = process.env.ADMIN_TELEGRAM_IDS
          ? process.env.ADMIN_TELEGRAM_IDS.split(',').map(id => parseInt(id.trim()))
          : [];
        const isAdmin = adminTelegramIds.includes(req.user.telegramId);
        
        reviews = reviews.map(review => ({
          ...review,
          canEdit: review.userId.toString() === req.user._id.toString(),
          canDelete: isAdmin // Только админы могут удалять
        }));
      }

      const total = await Review.countDocuments(publicQuery);

      res.json({
        success: true,
        reviews,
        pagination: {
          total,
          limit: parseInt(limit),
          skip: parseInt(skip),
          hasMore: parseInt(skip) + reviews.length < total
        }
      });
    } catch (error) {
      console.error('Error getting reviews:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Создать новый отзыв
  async createReview(req, res) {
    try {
      const user = req.user;
      const { rating, text, service } = req.body;

      // Валидация
      if (!rating || !text) {
        return res.status(400).json({ 
          success: false, 
          error: 'Рейтинг и текст обязательны' 
        });
      }

      if (rating < 1 || rating > 5) {
        return res.status(400).json({ 
          success: false, 
          error: 'Рейтинг должен быть от 1 до 5' 
        });
      }
      //BadReview
      // ✅ Автоматически отклоняем отзывы с рейтингом 3 и ниже
      if (rating <= 3) {
        console.log(`🚫 Отзыв с низким рейтингом автоматически отклонен: ${rating}⭐ | User: ${user.telegramId}`);
        return res.status(400).json({ 
          success: false, 
          error: 'Спасибо за отзыв! ⭐' 
        });
      }

      if (text.length < 10 || text.length > 1000) {
        return res.status(400).json({ 
          success: false, 
          error: 'Текст отзыва должен быть от 10 до 1000 символов' 
        });
      }

      // Проверяем, не оставлял ли пользователь отзыв на этот сервис
      const hasReviewed = await Review.hasUserReviewed(user._id, service || 'general');
      if (hasReviewed) {
        return res.status(400).json({ 
          success: false, 
          error: 'Вы уже оставили отзыв на этот сервис' 
        });
      }

      // Формируем имя пользователя (приоритет: username > firstName + lastName > telegramId)
      let userName = user.username || '';
      if (!userName && (user.firstName || user.lastName)) {
        userName = [user.firstName, user.lastName].filter(Boolean).join(' ');
      }
      if (!userName) {
        userName = `User${user.telegramId}`;
      }

      // ✅ Создаем отзыв СРАЗУ ОДОБРЕННЫМ (без модерации)
      const review = await Review.create({
        userId: user._id,
        telegramId: user.telegramId,
        userName: userName,
        rating: parseInt(rating),
        text: text.trim(),
        service: service || 'general',
        status: 'approved', // ✅ Сразу одобрен
        isPublic: true,     // ✅ Сразу публичный
        metadata: {
          platform: req.headers['user-agent'] || 'unknown',
          ipAddress: req.ip || req.connection.remoteAddress
        }
      });

      console.log(`📝 Новый отзыв создан и одобрен: ${review._id} | ${rating}⭐ | ${user.telegramId}`);

      res.status(201).json({
        success: true,
        review,
        message: 'Спасибо за отзыв! ⭐'
      });
    } catch (error) {
      console.error('Error creating review:', error);
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }

  // Получить средний рейтинг
  async getAverageRating(req, res) {
    try {
      const { service = null } = req.query;
      
      const stats = await Review.getAverageRating(service);

      res.json({
        success: true,
        stats
      });
    } catch (error) {
      console.error('Error getting average rating:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Получить топ отзывов (самые полезные)
  async getTopReviews(req, res) {
    try {
      const { limit = 10 } = req.query;

      const reviews = await Review.getTopReviews(parseInt(limit));

      res.json({
        success: true,
        reviews
      });
    } catch (error) {
      console.error('Error getting top reviews:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // ✅ Удалить отзыв (ТОЛЬКО ДЛЯ АДМИНОВ)
  async deleteReview(req, res) {
    try {
      const { reviewId } = req.params;
      const user = req.user;

      // Проверяем права администратора
      const adminTelegramIds = process.env.ADMIN_TELEGRAM_IDS
        ? process.env.ADMIN_TELEGRAM_IDS.split(',').map(id => parseInt(id.trim()))
        : [];

      if (!adminTelegramIds.includes(user.telegramId)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
          message: 'Требуются права администратора для удаления отзывов'
        });
      }

      const review = await Review.findById(reviewId);
      if (!review) {
        return res.status(404).json({
          success: false,
          error: 'Review not found'
        });
      }

      await review.deleteOne();

      console.log(`🗑️ Отзыв удален администратором: ${reviewId} | Admin: ${user.telegramId}`);

      res.json({
        success: true,
        message: 'Отзыв удален'
      });
    } catch (error) {
      console.error('Error deleting review:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // ✅ Обновить отзыв (для владельца отзыва или админа)
  async updateReview(req, res) {
    try {
      const { reviewId } = req.params;
      const { rating, text, service } = req.body;
      const user = req.user;

      const review = await Review.findById(reviewId);
      if (!review) {
        return res.status(404).json({
          success: false,
          error: 'Отзыв не найден'
        });
      }

      // Проверяем права администратора
      const adminTelegramIds = process.env.ADMIN_TELEGRAM_IDS
        ? process.env.ADMIN_TELEGRAM_IDS.split(',').map(id => parseInt(id.trim()))
        : [];
      const isAdmin = adminTelegramIds.includes(user.telegramId);

      // ✅ Разрешаем редактировать владельцу отзыва или админу
      if (review.userId.toString() !== user._id.toString() && !isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
          message: 'Вы можете редактировать только свои отзывы'
        });
      }

      // Валидация
      if (rating !== undefined) {
        if (rating < 1 || rating > 5) {
          return res.status(400).json({
            success: false,
            error: 'Рейтинг должен быть от 1 до 5'
          });
        }
        //BadReview
        // ✅ Автоматически отклоняем отзывы с рейтингом 3 и ниже
        if (rating <= 3) {
          console.log(`🚫 Попытка изменить рейтинг на низкий: ${rating}⭐ | User: ${user.telegramId}`);
          return res.status(400).json({ 
            success: false, 
            error: 'Спасибо за отзыв! ⭐' 
          });
        }
        
        review.rating = parseInt(rating);
      }

      if (text !== undefined) {
        const trimmedText = text.trim();
        if (trimmedText.length < 10 || trimmedText.length > 1000) {
          return res.status(400).json({
            success: false,
            error: 'Текст отзыва должен быть от 10 до 1000 символов'
          });
        }
        review.text = trimmedText;
      }

      if (service !== undefined) {
        review.service = service;
      }

      // ✅ Без модерации - отзыв остается публичным
      review.status = 'approved';
      review.isPublic = true;

      await review.save();

      console.log(`✏️ Отзыв обновлен: ${reviewId} | User: ${user.telegramId}`);

      res.json({
        success: true,
        message: 'Отзыв обновлен! ⭐',
        review
      });
    } catch (error) {
      console.error('Error updating review:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Получить отзывы пользователя
  async getUserReviews(req, res) {
    try {
      const user = req.user;

      const reviews = await Review.find({ userId: user._id })
        .sort({ createdAt: -1 });

      res.json({
        success: true,
        reviews
      });
    } catch (error) {
      console.error('Error getting user reviews:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // ===== ADMIN ENDPOINTS =====

  // Получить отзывы на модерацию (только для админов)
  async getPendingReviews(req, res) {
    try {
      const { limit = 50 } = req.query;

      const reviews = await Review.getPendingReviews(parseInt(limit));

      res.json({
        success: true,
        reviews
      });
    } catch (error) {
      console.error('Error getting pending reviews:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Одобрить отзыв (только для админов)
  async approveReview(req, res) {
    try {
      const { reviewId } = req.params;

      const review = await Review.findById(reviewId);
      if (!review) {
        return res.status(404).json({
          success: false,
          error: 'Review not found'
        });
      }

      await review.approve();

      console.log(`✅ Отзыв одобрен: ${reviewId}`);

      res.json({
        success: true,
        message: 'Review approved',
        review
      });
    } catch (error) {
      console.error('Error approving review:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Отклонить отзыв (только для админов)
  async rejectReview(req, res) {
    try {
      const { reviewId } = req.params;
      const { reason } = req.body;

      const review = await Review.findById(reviewId);
      if (!review) {
        return res.status(404).json({
          success: false,
          error: 'Review not found'
        });
      }

      await review.reject(reason);

      console.log(`❌ Отзыв отклонен: ${reviewId} | Причина: ${reason}`);

      res.json({
        success: true,
        message: 'Review rejected',
        review
      });
    } catch (error) {
      console.error('Error rejecting review:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // Добавить ответ администратора
  async addAdminResponse(req, res) {
    try {
      const { reviewId } = req.params;
      const { text } = req.body;
      const adminName = req.user.fullName || req.user.username || 'Admin';

      if (!text || text.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Response text is required'
        });
      }

      const review = await Review.findById(reviewId);
      if (!review) {
        return res.status(404).json({
          success: false,
          error: 'Review not found'
        });
      }

      await review.addAdminResponse(text.trim(), adminName);

      res.json({
        success: true,
        message: 'Admin response added',
        review
      });
    } catch (error) {
      console.error('Error adding admin response:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new ReviewController();