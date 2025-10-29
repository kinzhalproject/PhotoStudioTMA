const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const pricingService = require('../services/pricing.service');
const { telegramAuthMiddleware } = require('../middleware/telegramAuth');
const { ensureUser, updateActivity } = require('../middleware/user.middleware');

// Применяем middleware для авторизованных роутов
router.use(telegramAuthMiddleware);
router.use(ensureUser);
router.use(updateActivity);

// ✅ НОВЫЙ ENDPOINT: Получить доступные пакеты пополнения
// GET /api/payment/packages
router.get('/packages', (req, res) => {
  try {
    const packages = pricingService.getTopUpPackages();
    res.json({
      success: true,
      packages
    });
  } catch (error) {
    console.error('❌ Ошибка получения пакетов:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Создать платеж и получить URL для оплаты
// POST /api/payment/create
// Body: { amount: 100, description: "Пополнение баланса" }
router.post('/create', paymentController.createPayment);

// Проверить статус платежа
// GET /api/payment/status/:paymentId
router.get('/status/:paymentId', paymentController.checkPaymentStatus);

// Отменить платеж
// POST /api/payment/cancel/:paymentId
router.post('/cancel/:paymentId', paymentController.cancelPayment);

// Получить историю платежей пользователя
// GET /api/payment/history?limit=20&skip=0
router.get('/history', paymentController.getPaymentHistory);

// Webhook для уведомлений от YooKassa
// POST /api/payment/webhook
const webhookRouter = express.Router();
webhookRouter.post('/webhook', paymentController.handleWebhook);

module.exports = { 
  paymentRoutes: router, 
  webhookRoutes: webhookRouter 
};