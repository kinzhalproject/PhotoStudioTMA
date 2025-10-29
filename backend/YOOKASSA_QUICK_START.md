# YooKassa - Быстрый старт

## 1. Настройка (5 минут)

### Получите ключи YooKassa
1. Регистрация: https://yookassa.ru/
2. Создайте магазин в личном кабинете
3. Скопируйте `shopId` и `secretKey` из раздела "Настройки" → "Платежи"

### Добавьте в `.env`
```env
YOOKASSA_SHOP_ID=ваш_shop_id
YOOKASSA_SECRET_KEY=ваш_secret_key
YOOKASSA_RETURN_URL=https://живоефото.shop/payment-success
MIN_TOPUP_AMOUNT=10
```

### Настройте Webhook в YooKassa
URL: `https://ваш-домен.ru/api/payment/webhook`

События:
- ✅ payment.succeeded
- ✅ payment.canceled

## 2. API Endpoints

### Создать платеж
```javascript
POST /api/payment/create
Headers: { "x-telegram-init-data": "..." }
Body: { "amount": 100 }

Response: { 
  "success": true, 
  "payment": { 
    "confirmationUrl": "https://yoomoney.ru/checkout/...",
    "id": "..."
  } 
}
```

### Проверить статус
```javascript
GET /api/payment/status/:paymentId
Headers: { "x-telegram-init-data": "..." }
```

### История платежей
```javascript
GET /api/payment/history?limit=20
Headers: { "x-telegram-init-data": "..." }
```

## 3. Пример фронтенда

```javascript
// Создать платеж
async function createPayment(amount) {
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
    // Перенаправляем на страницу YooKassa
    window.location.href = data.payment.confirmationUrl;
  }
}

// Использование
createPayment(100); // Пополнить на 100₽
```

## 4. Тестирование

**Тестовая карта (успешная оплата):**
- Номер: `5555 5555 5555 4444`
- Срок: любая будущая дата
- CVC: `123`
- 3-D Secure код: `12345`

## 5. Проверка работы

1. Создайте платеж через API
2. Откройте `confirmationUrl`
3. Оплатите тестовой картой
4. Проверьте логи сервера (webhook должен прийти)
5. Проверьте баланс пользователя в БД

---

**Готово!** 🎉

Полная документация: `YOOKASSA_INTEGRATION.md`
