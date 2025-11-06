const { YooCheckout } = require('@a2seven/yoo-checkout');
const crypto = require('crypto');

/**
 * Сервис для работы с YooKassa (ЮKassa)
 * Обработка платежей, проверка статусов, webhook
 */
class YooKassaService {
  constructor() {
    this.shopId = process.env.YOOKASSA_SHOP_ID;
    this.secretKey = process.env.YOOKASSA_SECRET_KEY;
    
    if (!this.shopId || !this.secretKey) {
      console.warn('⚠️  YooKassa credentials not configured');
      this.checkout = null;
    } else {
      this.checkout = new YooCheckout({
        shopId: this.shopId,
        secretKey: this.secretKey
      });
      console.log('✅ YooKassa service initialized');
    }
    
    // URL для возврата после оплаты (можно настроить в .env)
    this.returnUrl = process.env.YOOKASSA_RETURN_URL || process.env.MINI_APP_URL;
  }

  /**
   * Проверка, настроен ли сервис
   */
  isConfigured() {
    return this.checkout !== null;
  }

  /**
   * Создать платеж
   * @param {Object} params - Параметры платежа
   * @param {number} params.amount - Сумма в рублях
   * @param {string} params.description - Описание платежа
   * @param {Object} params.metadata - Дополнительные данные (userId, telegramId и т.д.)
   * @returns {Promise<Object>} - Объект платежа с URL для оплаты
   */
  async createPayment({ amount, description, metadata = {} }) {
    if (!this.isConfigured()) {
      throw new Error('YooKassa not configured. Check YOOKASSA_SHOP_ID and YOOKASSA_SECRET_KEY in .env');
    }

    try {
      // Генерируем уникальный idempotence key для защиты от дублирования
      const idempotenceKey = crypto.randomUUID();

      console.log('💳 Создание платежа YooKassa:', {
        amount,
        description,
        metadata
      });

      // Формируем email для чека
      const customerEmail = metadata.username 
        ? `${metadata.username}@telegram.user` 
        : `user${metadata.telegramId}@telegram.user`;

      const payment = await this.checkout.createPayment({
        amount: {
          value: parseFloat(amount).toFixed(2), // Сумма должна быть строкой с 2 знаками после запятой
          currency: 'RUB'
        },
        confirmation: {
          type: 'redirect',
          return_url: this.returnUrl // URL для возврата после оплаты
        },
        capture: true, // Автоматическое списание после подтверждения
        description: description || 'Пополнение баланса',
        metadata: {
          ...metadata,
          source: 'telegram_miniapp'
        },
        // Добавляем чек (receipt) - обязательно по 54-ФЗ
        receipt: {
          customer: {
            email: customerEmail
          },
          items: [
            {
              description: 'Пополнение баланса сервиса AI обработки фото',
              quantity: '1',
              amount: {
                value: parseFloat(amount).toFixed(2),
                currency: 'RUB'
              },
              vat_code: 1, // НДС 20%
              payment_mode: 'full_payment',
              payment_subject: 'service'
            }
          ]
        }
      }, idempotenceKey);

      console.log('✅ Платеж создан:', {
        id: payment.id,
        status: payment.status,
        confirmationUrl: payment.confirmation?.confirmation_url
      });

      return {
        id: payment.id,
        status: payment.status,
        amount: payment.amount,
        confirmationUrl: payment.confirmation?.confirmation_url,
        createdAt: payment.created_at,
        metadata: payment.metadata
      };

    } catch (error) {
      console.error('❌ Ошибка создания платежа YooKassa:', error);
      
      if (error.response?.data) {
        // Ошибка от YooKassa API
        const errorData = error.response.data;
        throw new Error(`YooKassa error [${errorData.code}]: ${errorData.description || error.message}`);
      }
      
      throw error;
    }
  }

  /**
   * Получить информацию о платеже
   * @param {string} paymentId - ID платежа
   * @returns {Promise<Object>} - Информация о платеже
   */
  async getPayment(paymentId) {
    if (!this.isConfigured()) {
      throw new Error('YooKassa not configured');
    }

    try {
      const payment = await this.checkout.getPayment(paymentId);
      
      console.log('📋 Информация о платеже:', {
        id: payment.id,
        status: payment.status,
        amount: payment.amount,
        paid: payment.paid
      });

      return {
        id: payment.id,
        status: payment.status,
        amount: payment.amount,
        paid: payment.paid,
        createdAt: payment.created_at,
        metadata: payment.metadata,
        paymentMethod: payment.payment_method
      };

    } catch (error) {
      console.error('❌ Ошибка получения информации о платеже:', error);
      throw error;
    }
  }

  /**
   * Отменить платеж
   * @param {string} paymentId - ID платежа
   * @returns {Promise<Object>} - Информация об отмененном платеже
   */
  async cancelPayment(paymentId) {
    if (!this.isConfigured()) {
      throw new Error('YooKassa not configured');
    }

    try {
      const idempotenceKey = crypto.randomUUID();
      const payment = await this.checkout.cancelPayment(paymentId, idempotenceKey);
      
      console.log('❌ Платеж отменен:', payment.id);
      
      return {
        id: payment.id,
        status: payment.status,
        cancellationDetails: payment.cancellation_details
      };

    } catch (error) {
      console.error('❌ Ошибка отмены платежа:', error);
      throw error;
    }
  }

  /**
   * Создать возврат средств
   * @param {string} paymentId - ID платежа
   * @param {number} amount - Сумма возврата
   * @returns {Promise<Object>} - Информация о возврате
   */
  async createRefund(paymentId, amount) {
    if (!this.isConfigured()) {
      throw new Error('YooKassa not configured');
    }

    try {
      const idempotenceKey = crypto.randomUUID();
      
      const refund = await this.checkout.createRefund({
        payment_id: paymentId,
        amount: {
          value: parseFloat(amount).toFixed(2),
          currency: 'RUB'
        }
      }, idempotenceKey);

      console.log('💸 Возврат создан:', {
        id: refund.id,
        status: refund.status,
        amount: refund.amount
      });

      return {
        id: refund.id,
        status: refund.status,
        amount: refund.amount,
        createdAt: refund.created_at
      };

    } catch (error) {
      console.error('❌ Ошибка создания возврата:', error);
      throw error;
    }
  }

  /**
   * Проверить IP адрес webhook от YooKassa
   * YooKassa отправляет webhook только с определенных IP
   * @param {string} ip - IP адрес отправителя
   * @returns {boolean} - true если IP разрешен
   */
  isValidYooKassaIP(ip) {
    // Официальные IP адреса YooKassa для webhook
    // Источник: https://yookassa.ru/developers/using-api/webhooks
    const allowedIPs = [
      '185.71.76.0/27',   // 185.71.76.0 - 185.71.76.31
      '185.71.77.0/27',   // 185.71.77.0 - 185.71.77.31
      '77.75.153.0/25',   // 77.75.153.0 - 77.75.153.127
      '77.75.156.11',     // Резервный IP
      '77.75.156.35',     // Резервный IP
      '127.0.0.1',        // Localhost для тестирования
      '::1',              // Localhost IPv6
      '::ffff:127.0.0.1'  // Localhost IPv6-mapped IPv4
    ];

    console.log('🔍 Проверка IP:', ip);

    // Простая проверка без библиотек
    for (const allowed of allowedIPs) {
      if (allowed.includes('/')) {
        // Это CIDR, упрощенная проверка
        const [network] = allowed.split('/');
        const networkPrefix = network.split('.').slice(0, 3).join('.');
        const ipPrefix = ip.split('.').slice(0, 3).join('.');
        
        if (ipPrefix === networkPrefix) {
          console.log('✅ IP совпадает с сетью:', allowed);
          return true;
        }
      } else if (ip === allowed || ip.includes(allowed)) {
        console.log('✅ IP точно совпадает:', allowed);
        return true;
      }
    }

    console.log('❌ IP не найден в whitelist');
    return false;
  }

  /**
   * Обработать webhook уведомление от YooKassa
   * @param {Object} notification - Объект уведомления
   * @param {string} sourceIP - IP адрес отправителя (опционально)
   * @returns {Object} - Обработанные данные платежа
   */
  handleWebhook(notification, sourceIP = null) {
    try {
      console.log('🔔 Получено webhook уведомление от YooKassa');
      
      // ✅ ЗАЩИТА: Проверяем IP адрес отправителя (если передан и не null)
      if (sourceIP !== null && !this.isValidYooKassaIP(sourceIP)) {
        console.error('🚫 БЕЗОПАСНОСТЬ: Webhook от неразрешенного IP:', sourceIP);
        console.error('💡 СОВЕТ: Добавьте этот IP в whitelist в isValidYooKassaIP()');
        throw new Error('Unauthorized webhook source IP');
      }
      
      // Если sourceIP === null, пропускаем проверку (для диагностики)
      if (sourceIP === null) {
        console.log('⚠️ Проверка IP пропущена (режим диагностики)');
      } else {
        console.log('✅ IP проверен и разрешен:', sourceIP);
      }

      const event = notification.event;
      const payment = notification.object;

      // ✅ ЗАЩИТА: Проверяем структуру webhook
      if (!event || !payment || !payment.id) {
        console.error('❌ Неверная структура webhook:', notification);
        throw new Error('Invalid webhook structure');
      }

      console.log('📋 Webhook детали:', {
        event,
        paymentId: payment.id,
        status: payment.status,
        amount: payment.amount,
        sourceIP
      });

      // Обрабатываем различные события
      switch (event) {
        case 'payment.succeeded':
          console.log('✅ Платеж успешен:', payment.id);
          break;
        
        case 'payment.canceled':
          console.log('❌ Платеж отменен:', payment.id);
          break;
        
        case 'payment.waiting_for_capture':
          console.log('⏳ Ожидание подтверждения платежа:', payment.id);
          break;
        
        case 'refund.succeeded':
          console.log('💸 Возврат выполнен:', payment.id);
          break;
        
        default:
          console.log('ℹ️  Неизвестное событие:', event);
      }

      return {
        event,
        payment: {
          id: payment.id,
          status: payment.status,
          amount: payment.amount,
          paid: payment.paid,
          metadata: payment.metadata,
          createdAt: payment.created_at
        }
      };

    } catch (error) {
      console.error('❌ Ошибка обработки webhook:', error);
      throw error;
    }
  }

  /**
   * Получить список платежей с фильтрами
   * @param {Object} filters - Фильтры (created_at, status, limit и т.д.)
   * @returns {Promise<Object>} - Список платежей
   */
  async getPaymentList(filters = {}) {
    if (!this.isConfigured()) {
      throw new Error('YooKassa not configured');
    }

    try {
      const paymentList = await this.checkout.getPaymentList(filters);
      
      console.log('📋 Получен список платежей:', {
        count: paymentList.items?.length || 0
      });

      return {
        items: paymentList.items || [],
        nextCursor: paymentList.next_cursor
      };

    } catch (error) {
      console.error('❌ Ошибка получения списка платежей:', error);
      throw error;
    }
  }
}

// Экспортируем singleton
module.exports = new YooKassaService();