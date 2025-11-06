const yookassaService = require('../services/yookassa.service');
const pricingService = require('../services/pricing.service');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const bot = require('../telegram-bot');

/**
 * Создать новый платеж
 */
exports.createPayment = async (req, res) => {
  try {
    const { amount, description } = req.body;
    const user = req.user;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Некорректная сумма платежа'
      });
    }

    // ✅ ЗАЩИТА: Проверяем, что сумма соответствует одному из пакетов
    if (!pricingService.isValidTopUpAmount(amount)) {
      console.error('❌ Попытка оплаты некорректной суммы:', { 
        telegramId: user.telegramId, 
        amount,
        allowedAmounts: pricingService.getTopUpPackages().map(p => p.amount)
      });
      return res.status(400).json({
        success: false,
        error: 'Некорректная сумма пополнения. Выберите один из доступных пакетов.'
      });
    }

    if (amount < 10) {
      return res.status(400).json({
        success: false,
        error: 'Минимальная сумма пополнения: 10₽'
      });
    }

    console.log('💳 Создание платежа для пользователя:', {
      telegramId: user.telegramId,
      amount,
      currentBalance: user.balance
    });

    // Создаем платеж через YooKassa
    const payment = await yookassaService.createPayment({
      amount,
      description: description || `Пополнение баланса на ${amount}₽`,
      metadata: {
        userId: user._id.toString(),
        telegramId: user.telegramId,
        username: user.username
      }
    });

    // ✅ Создаем pending транзакцию
    const transaction = await Transaction.create({
      userId: user._id,
      telegramId: user.telegramId,
      type: 'payment',
      amount: amount,
      balanceBefore: user.balance,
      balanceAfter: user.balance,
      description: description || `Пополнение баланса на ${amount}₽`,
      paymentData: {
        provider: 'yoomoney',
        providerPaymentId: payment.id,
        currency: 'RUB',
        status: 'pending'
      },
      status: 'pending'
    });

    console.log('✅ Платеж создан и сохранен в БД:', payment.id);

    res.json({
      success: true,
      payment: {
        id: payment.id,
        amount: payment.amount,
        status: payment.status,
        confirmationUrl: payment.confirmationUrl,
        createdAt: payment.createdAt
      }
    });

  } catch (error) {
    console.error('❌ Ошибка создания платежа:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Ошибка создания платежа'
    });
  }
};

/**
 * Проверить статус платежа
 */
exports.checkPaymentStatus = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const user = req.user;

    // Проверяем платеж в YooKassa
    const payment = await yookassaService.getPayment(paymentId);

    // Проверяем платеж в нашей БД
    const transaction = await Transaction.findOne({ 
      'paymentData.providerPaymentId': paymentId,
      userId: user._id 
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Платеж не найден'
      });
    }

    res.json({
      success: true,
      payment: {
        id: payment.id,
        status: payment.status,
        amount: payment.amount,
        paid: payment.paid,
        createdAt: payment.createdAt,
        localStatus: transaction.status
      }
    });

  } catch (error) {
    console.error('❌ Ошибка проверки статуса платежа:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Ошибка проверки статуса'
    });
  }
};

/**
 * Отменить платеж
 */
exports.cancelPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const user = req.user;

    const transaction = await Transaction.findOne({ 
      'paymentData.providerPaymentId': paymentId,
      userId: user._id 
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Платеж не найден'
      });
    }

    if (transaction.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Невозможно отменить завершенный платеж'
      });
    }

    const canceledPayment = await yookassaService.cancelPayment(paymentId);
    await transaction.cancel('Отменен пользователем');

    console.log('❌ Платеж отменен:', paymentId);

    res.json({
      success: true,
      payment: {
        id: canceledPayment.id,
        status: canceledPayment.status
      }
    });

  } catch (error) {
    console.error('❌ Ошибка отмены платежа:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Ошибка отмены платежа'
    });
  }
};

/**
 * Получить историю платежей пользователя
 */
exports.getPaymentHistory = async (req, res) => {
  try {
    const user = req.user;
    const { limit = 20, skip = 0 } = req.query;

    const payments = await Transaction.find({ 
      userId: user._id,
      type: 'payment'
    })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await Transaction.countDocuments({ 
      userId: user._id,
      type: 'payment'
    });

    res.json({
      success: true,
      payments,
      pagination: {
        total,
        limit: parseInt(limit),
        skip: parseInt(skip)
      }
    });

  } catch (error) {
    console.error('❌ Ошибка получения истории платежей:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Ошибка получения истории'
    });
  }
};

/**
 * Обработать webhook от YooKassa
 */
exports.handleWebhook = async (req, res) => {
  try {
    console.log('🔔 ============ WEBHOOK ПОЛУЧЕН ============');
    console.log('📦 Полное тело запроса:', JSON.stringify(req.body, null, 2));

    // ✅ БЕЗОПАСНОСТЬ: Получаем IP отправителя
    // Nginx передает реальный IP в x-real-ip или x-forwarded-for
    const sourceIP = req.headers['x-real-ip'] || 
                     req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
                     req.ip || 
                     req.connection.remoteAddress;
    
    console.log('🌐 IP отправителя webhook:', sourceIP);
    console.log('📋 Все заголовки:', {
      'x-real-ip': req.headers['x-real-ip'],
      'x-forwarded-for': req.headers['x-forwarded-for'],
      'req.ip': req.ip,
      'remoteAddress': req.connection.remoteAddress
    });

    const notification = req.body;
    
    // ⚠️ ВРЕМЕННО: Пропускаем проверку IP для диагностики
    // После того как увидим реальный IP от YooKassa, добавим его в whitelist
    console.log('⚠️ Проверка IP временно отключена для диагностики');
    const webhookData = yookassaService.handleWebhook(notification, null); // null = пропустить проверку IP
    
    const { event, payment } = webhookData;

    console.log('🎯 Событие:', event);
    console.log('💳 ID платежа:', payment.id);
    console.log('💰 Сумма:', payment.amount);
    console.log('✅ Оплачено:', payment.paid);

    // Находим транзакцию в БД
    const transaction = await Transaction.findOne({ 
      'paymentData.providerPaymentId': payment.id 
    });

    if (!transaction) {
      console.error('❌ Транзакция не найдена в БД:', payment.id);
      return res.status(404).json({ error: 'Transaction not found' });
    }

    console.log('📋 Транзакция найдена:', {
      _id: transaction._id,
      userId: transaction.userId,
      amount: transaction.amount,
      status: transaction.status
    });

    // ✅ ЗАЩИТА: Проверяем соответствие суммы
    const transactionAmount = parseFloat(transaction.amount);
    const paymentAmount = parseFloat(payment.amount.value);
    
    if (Math.abs(transactionAmount - paymentAmount) > 0.01) {
      console.error('🚫 БЕЗОПАСНОСТЬ: Сумма в webhook не совпадает с транзакцией!', {
        transactionAmount,
        paymentAmount,
        difference: transactionAmount - paymentAmount
      });
      return res.status(400).json({ error: 'Amount mismatch' });
    }

    // Обрабатываем событие payment.succeeded
    if (event === 'payment.succeeded' && payment.paid) {
      console.log('✅ ============ ПЛАТЕЖ УСПЕШЕН ============');

      // Проверяем, не был ли платеж уже обработан
      if (transaction.status === 'completed') {
        console.log('⚠️ Платеж уже был обработан ранее, пропускаем');
        return res.status(200).json({ success: true, message: 'Already processed' });
      }

      // Находим пользователя
      const user = await User.findById(transaction.userId);
      if (!user) {
        console.error('❌ Пользователь не найден:', transaction.userId);
        return res.status(404).json({ error: 'User not found' });
      }

      console.log('👤 Пользователь найден:', {
        telegramId: user.telegramId,
        currentBalance: user.balance
      });

      const previousBalance = user.balance;
      const amountToAdd = transaction.amount;
      const newBalance = previousBalance + amountToAdd;

      console.log('💰 Обновление баланса:', {
        previousBalance,
        amountToAdd,
        newBalance
      });

      // ✅ Используем findOneAndUpdate для атомарного обновления
      const updatedUser = await User.findOneAndUpdate(
        { _id: user._id },
        { 
          $inc: { balance: amountToAdd },
          $set: { lastActivity: new Date() }
        },
        { new: true, runValidators: true }
      );

      if (!updatedUser) {
        console.error('❌ Не удалось обновить пользователя');
        return res.status(500).json({ error: 'Failed to update user' });
      }

      console.log('✅ Баланс пользователя обновлен:', {
        telegramId: updatedUser.telegramId,
        newBalance: updatedUser.balance
      });

      // ✅ Обновляем транзакцию
      transaction.balanceBefore = previousBalance;
      transaction.balanceAfter = updatedUser.balance;
      transaction.status = 'completed';
      transaction.paymentData.status = 'completed';
      transaction.paymentData.paidAt = new Date();
      await transaction.save();

      console.log('✅ Транзакция обновлена:', {
        status: transaction.status,
        balanceBefore: transaction.balanceBefore,
        balanceAfter: transaction.balanceAfter
      });

      // 🎯 ОТПРАВЛЯЕМ ЧЕК В TELEGRAM
      await sendReceiptToTelegram(updatedUser.telegramId, payment, transaction, previousBalance);

      console.log('🎉 ============ WEBHOOK УСПЕШНО ОБРАБОТАН ============');
    }

    // Обрабатываем событие payment.canceled
    if (event === 'payment.canceled') {
      console.log('❌ Платеж отменен:', payment.id);
      await transaction.cancel('Отменен провайдером');
    }

    // Отвечаем YooKassa успехом
    res.status(200).json({ success: true });

  } catch (error) {
    console.error('❌ ============ ОШИБКА WEBHOOK ============');
    console.error('❌ Ошибка:', error);
    console.error('❌ Stack:', error.stack);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Отправить чек пользователю в Telegram
 */
async function sendReceiptToTelegram(telegramId, payment, transaction, previousBalance) {
  try {
    const amount = parseFloat(payment.amount.value);
    const createdAt = new Date(payment.createdAt);
    const paidAt = transaction.paymentData.paidAt || new Date();
    const newBalance = transaction.balanceAfter;

    const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Moscow'
    });

    const receiptMessage = 
      `🧾 <b>Чек об оплате</b>\n\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `💳 <b>Платеж успешно завершен!</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
      `<b>📋 Детали платежа:</b>\n` +
      `• Сумма: <b>${amount} ₽</b>\n` +
      `• ID платежа: <code>${payment.id}</code>\n` +
      `• Описание: ${transaction.description}\n\n` +
      `<b>🕐 Время:</b>\n` +
      `• Создан: ${dateFormatter.format(createdAt)}\n` +
      `• Оплачен: ${dateFormatter.format(paidAt)}\n\n` +
      `<b>💰 Баланс:</b>\n` +
      `• Было: ${previousBalance} ₽\n` +
      `• Пополнено: +${amount} ₽\n` +
      `• Стало: <b>${newBalance} ₽</b>\n\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `<i>Спасибо за использование нашего сервиса! 🎉</i>`;

    await bot.sendMessage(telegramId, receiptMessage, {
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: '🚀 Открыть приложение',
              web_app: { url: process.env.MINI_APP_URL }
            }
          ]
        ]
      }
    });

    console.log('✅ Чек отправлен пользователю:', telegramId);

  } catch (error) {
    console.error('❌ Ошибка отправки чека в Telegram:', error);
  }
}

module.exports = exports;