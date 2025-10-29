# YooKassa Payment Integration - Документация

## Настройка

### 1. Получение ключей YooKassa

1. Зарегистрируйтесь на [yookassa.ru](https://yookassa.ru/)
2. Создайте магазин в личном кабинете
3. Получите `shopId` и `secretKey` в разделе "Настройки" → "Платежи"

### 2. Конфигурация .env

Добавьте в файл `backend/.env`:

```env
# YooKassa
YOOKASSA_SHOP_ID=your_shop_id_here
YOOKASSA_SECRET_KEY=your_secret_key_here
YOOKASSA_RETURN_URL=https://живоефото.shop/payment-success
MIN_TOPUP_AMOUNT=10
```

**Важно:**
- Для тестирования используйте тестовый магазин и тестовые ключи из личного кабинета
- `YOOKASSA_RETURN_URL` - URL на который вернется пользователь после оплаты
- `MIN_TOPUP_AMOUNT` - минимальная сумма пополнения в рублях

### 3. Настройка Webhook в YooKassa

1. Зайдите в личный кабинет YooKassa
2. Перейдите в раздел "Настройки" → "Уведомления"
3. Добавьте URL вашего webhook: `https://ваш-домен.ru/api/payment/webhook`
4. Выберите события для уведомлений:
   - `payment.succeeded` - успешная оплата
   - `payment.canceled` - отмена платежа

## API Endpoints

### 1. Создать платеж
**POST** `/api/payment/create`

Создает платеж и возвращает URL для перенаправления на страницу оплаты YooKassa.

**Headers:**
```
x-telegram-init-data: <telegram_init_data>
Content-Type: application/json
```

**Request Body:**
```json
{
  "amount": 100,
  "description": "Пополнение баланса" // опционально
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "payment": {
    "id": "2c5ae04f-000f-5000-8000-1d64e863e7e1",
    "amount": 100,
    "confirmationUrl": "https://yoomoney.ru/checkout/payments/v2/contract?orderId=...",
    "status": "pending"
  }
}
```

**Пример использования на фронтенде:**
```javascript
// Создание платежа
const response = await fetch('/api/payment/create', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-telegram-init-data': window.Telegram.WebApp.initData
  },
  body: JSON.stringify({
    amount: 100,
    description: 'Пополнение баланса на 100₽'
  })
});

const data = await response.json();

if (data.success) {
  // Перенаправляем на страницу оплаты YooKassa
  window.location.href = data.payment.confirmationUrl;
}
```

---

### 2. Проверить статус платежа
**GET** `/api/payment/status/:paymentId`

Проверяет текущий статус платежа.

**Headers:**
```
x-telegram-init-data: <telegram_init_data>
```

**Response (200 OK):**
```json
{
  "success": true,
  "payment": {
    "id": "2c5ae04f-000f-5000-8000-1d64e863e7e1",
    "status": "succeeded",
    "paid": true,
    "amount": {
      "value": "100.00",
      "currency": "RUB"
    },
    "metadata": {
      "userId": "...",
      "telegramId": 123456789
    }
  }
}
```

**Возможные статусы:**
- `pending` - ожидает оплаты
- `waiting_for_capture` - ожидает подтверждения
- `succeeded` - успешно оплачен
- `canceled` - отменен

---

### 3. Отменить платеж
**POST** `/api/payment/cancel/:paymentId`

Отменяет платеж (если это возможно).

**Headers:**
```
x-telegram-init-data: <telegram_init_data>
```

**Response (200 OK):**
```json
{
  "success": true,
  "payment": {
    "id": "2c5ae04f-000f-5000-8000-1d64e863e7e1",
    "status": "canceled",
    "cancellationDetails": {
      "party": "merchant",
      "reason": "Canceled by merchant"
    }
  }
}
```

---

### 4. История платежей
**GET** `/api/payment/history?limit=20&skip=0`

Получает историю платежей пользователя.

**Headers:**
```
x-telegram-init-data: <telegram_init_data>
```

**Query Parameters:**
- `limit` - количество записей (по умолчанию 20)
- `skip` - смещение для пагинации (по умолчанию 0)

**Response (200 OK):**
```json
{
  "success": true,
  "payments": [
    {
      "_id": "...",
      "type": "payment",
      "amount": 100,
      "status": "completed",
      "paymentData": {
        "provider": "yoomoney",
        "providerPaymentId": "2c5ae04f-000f-5000-8000-1d64e863e7e1",
        "status": "completed"
      },
      "createdAt": "2025-10-28T12:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 5,
    "limit": 20,
    "skip": 0,
    "hasMore": false
  }
}
```

---

### 5. Webhook (используется YooKassa)
**POST** `/api/payment/webhook`

Endpoint для получения уведомлений от YooKassa. Не требует авторизации.

**Важно:** Этот endpoint вызывается автоматически YooKassa при изменении статуса платежа.

**Request Body (пример от YooKassa):**
```json
{
  "type": "notification",
  "event": "payment.succeeded",
  "object": {
    "id": "2c5ae04f-000f-5000-8000-1d64e863e7e1",
    "status": "succeeded",
    "paid": true,
    "amount": {
      "value": "100.00",
      "currency": "RUB"
    },
    "metadata": {
      "userId": "...",
      "telegramId": 123456789
    },
    "created_at": "2025-10-28T12:00:00.000Z"
  }
}
```

**Response (200 OK):**
```json
{
  "success": true
}
```

## Полный flow пополнения баланса

### Frontend (Telegram Mini App)

```javascript
// 1. Пользователь нажимает "Пополнить баланс"
async function topUpBalance(amount) {
  try {
    // Создаем платеж
    const response = await fetch('/api/payment/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-telegram-init-data': window.Telegram.WebApp.initData
      },
      body: JSON.stringify({ amount })
    });

    const data = await response.json();

    if (data.success) {
      // Сохраняем paymentId для проверки статуса
      localStorage.setItem('lastPaymentId', data.payment.id);
      
      // Перенаправляем на страницу YooKassa
      window.location.href = data.payment.confirmationUrl;
    } else {
      alert('Ошибка создания платежа');
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Ошибка создания платежа');
  }
}

// 2. После возврата с YooKassa проверяем статус платежа
async function checkLastPayment() {
  const paymentId = localStorage.getItem('lastPaymentId');
  if (!paymentId) return;

  try {
    const response = await fetch(`/api/payment/status/${paymentId}`, {
      headers: {
        'x-telegram-init-data': window.Telegram.WebApp.initData
      }
    });

    const data = await response.json();

    if (data.success && data.payment.status === 'succeeded') {
      alert('✅ Платеж успешен! Баланс обновлен.');
      localStorage.removeItem('lastPaymentId');
      
      // Обновляем баланс на странице
      loadUserBalance();
    }
  } catch (error) {
    console.error('Error checking payment:', error);
  }
}

// 3. Вызываем проверку при загрузке страницы
window.addEventListener('load', checkLastPayment);
```

### Backend Flow

1. **Создание платежа:**
   - Пользователь отправляет запрос на `/api/payment/create`
   - Создается платеж в YooKassa
   - Создается транзакция в БД со статусом `pending`
   - Возвращается URL для оплаты

2. **Оплата:**
   - Пользователь переходит на страницу YooKassa
   - Вводит данные карты и оплачивает
   - YooKassa обрабатывает платеж

3. **Webhook уведомление:**
   - YooKassa отправляет уведомление на `/api/payment/webhook`
   - Backend обрабатывает уведомление
   - Если платеж успешен (`payment.succeeded`):
     - Обновляется баланс пользователя
     - Транзакция помечается как `completed`

4. **Проверка статуса:**
   - Пользователь возвращается на сайт
   - Frontend проверяет статус платежа через `/api/payment/status/:paymentId`
   - Показывает результат пользователю

## Безопасность

1. **Webhook должен быть доступен по HTTPS** (требование YooKassa)
2. **Никогда не передавайте `secretKey` на фронтенд**
3. **Всегда проверяйте статус платежа через API**, не доверяйте данным от клиента
4. **IP адреса YooKassa** (можно добавить проверку):
   - 185.71.76.0/27
   - 185.71.77.0/27
   - 77.75.153.0/25
   - 77.75.156.11
   - 77.75.156.35
   - 77.75.154.128/25
   - 2a02:5180::/32

## Тестирование

### Тестовые данные YooKassa

**Тестовая карта (успешная оплата):**
- Номер: `5555 5555 5555 4444`
- Срок действия: любая будущая дата
- CVC: любые 3 цифры
- 3-D Secure: код `12345`

**Тестовая карта (отклоненный платеж):**
- Номер: `5555 5555 5555 5599`

### Проверка интеграции

1. Создайте тестовый платеж через API
2. Откройте полученный `confirmationUrl`
3. Используйте тестовую карту для оплаты
4. Проверьте, что webhook был получен (логи сервера)
5. Проверьте обновление баланса в БД

## Troubleshooting

### Ошибка: "YooKassa not configured"
- Проверьте наличие `YOOKASSA_SHOP_ID` и `YOOKASSA_SECRET_KEY` в `.env`
- Перезапустите сервер после изменения `.env`

### Webhook не приходит
- Убедитесь, что URL доступен по HTTPS
- Проверьте настройки webhook в личном кабинете YooKassa
- Проверьте логи сервера на наличие ошибок

### Баланс не обновляется после оплаты
- Проверьте логи webhook обработчика
- Убедитесь, что транзакция найдена по `providerPaymentId`
- Проверьте статус транзакции в БД

### Минимальная сумма пополнения
- По умолчанию: 10₽ (настройка `MIN_TOPUP_AMOUNT` в `.env`)
- Можно изменить в зависимости от требований вашего магазина

## Дополнительные возможности

### Возврат средств

```javascript
const yookassaService = require('./services/yookassa.service');

// Создать возврат
const refund = await yookassaService.createRefund(paymentId, amount);
```

### Получить список всех платежей

```javascript
const yookassaService = require('./services/yookassa.service');

// Получить платежи с фильтрами
const payments = await yookassaService.getPaymentList({
  created_at: { 
    value: '2025-01-01T00:00:00.000Z', 
    mode: 'gte' 
  },
  limit: 20
});
```
