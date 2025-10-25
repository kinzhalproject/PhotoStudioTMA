const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/review.controller');
const { telegramAuthMiddleware } = require('../middleware/telegramAuth');
const { ensureUser, updateActivity, isAdmin } = require('../middleware/user.middleware');

// Применяем middleware
router.use(telegramAuthMiddleware);
router.use(ensureUser);
router.use(updateActivity);

// Публичные endpoints (для всех пользователей)
router.get('/public', reviewController.getPublicReviews);
router.get('/average-rating', reviewController.getAverageRating);
router.get('/top', reviewController.getTopReviews);

// Для авторизованных пользователей
router.post('/', reviewController.createReview);
router.get('/my-reviews', reviewController.getUserReviews);
router.delete('/:reviewId', reviewController.deleteReview);
router.put('/:reviewId', reviewController.updateReview);

// Админские endpoints (требуют права администратора)
router.get('/pending', isAdmin, reviewController.getPendingReviews);
router.post('/:reviewId/approve', isAdmin, reviewController.approveReview);
router.post('/:reviewId/reject', isAdmin, reviewController.rejectReview);
router.post('/:reviewId/response', isAdmin, reviewController.addAdminResponse);

module.exports = router;
