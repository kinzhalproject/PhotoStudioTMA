# ✅ YooKassa Integration - Выполнено

## Что было сделано

### Backend

1. **Установлен пакет** `@a2seven/yoo-checkout`
   ```bash
   npm install @a2seven/yoo-checkout
   ```

2. **Создан сервис** `backend/src/services/yookassa.service.js`
   - Создание платежей
   - Проверка статуса платежей
   - Отмена платежей
   - Создание возвратов
   - Обработка webhook уведомлений

3. **Создан контроллер** `backend/src/controllers/payment.controller.js`
   - `POST /api/payment/create` - создать платеж
   - `GET /api/payment/status/:paymentId` - проверить статус
   - `POST /api/payment/cancel/:paymentId` - отменить платеж
   - `GET /api/payment/history` - история платежей
   - `POST /api/payment/webhook` - webhook от YooKassa

4. **Создан роутер** `backend/src/routes/payment.routes.js`
   - Защищенные роуты с Telegram auth
   - Отдельный роут для webhook (без авторизации)

5. **Подключены роуты** в `backend/src/app.js`

6. **Добавлена конфигурация** в `backend/.env`:
   ```env
   YOOKASSA_SHOP_ID=your_shop_id_here
   YOOKASSA_SECRET_KEY=your_secret_key_here
   YOOKASSA_RETURN_URL=https://живоефото.shop/payment-success
   MIN_TOPUP_AMOUNT=10
   ```

7. **Модель Transaction** уже поддерживает YooKassa (provider: 'yoomoney')

### Frontend

1. **Создан компонент** `frontend/src/components/TopUpBalance.jsx`
   - Форма пополнения баланса
   - Быстрый выбор суммы
   - История платежей
   - Проверка статуса после возврата с YooKassa

2. **Обновлен API сервис** `frontend/src/services/api.service.js`
   - `createPayment(amount, description)` - создать платеж
   - `checkPaymentStatus(paymentId)` - проверить статус
   - `cancelPayment(paymentId)` - отменить платеж
   - `getPaymentHistory(limit, skip)` - история платежей

### Документация

1. **Полная документация**: `backend/YOOKASSA_INTEGRATION.md`
   - Настройка и конфигурация
   - API endpoints с примерами
   - Flow пополнения баланса
   - Безопасность
   - Тестирование
   - Troubleshooting

2. **Быстрый старт**: `backend/YOOKASSA_QUICK_START.md`
   - Настройка за 5 минут
   - Примеры использования
   - Тестовые данные

## Что нужно сделать дальше

### 1. Настройка YooKassa (обязательно)

```env
# В backend/.env замените на реальные значения:
YOOKASSA_SHOP_ID=ваш_реальный_shop_id
YOOKASSA_SECRET_KEY=ваш_реальный_secret_key
```

**Где взять ключи:**
1. Зарегистрируйтесь на https://yookassa.ru/
2. Создайте магазин в личном кабинете
3. Скопируйте ключи из раздела "Настройки" → "Платежи"

### 2. Настройка Webhook (обязательно)

1. Зайдите в личный кабинет YooKassa
2. Перейдите в "Настройки" → "Уведомления"
3. Добавьте URL: `https://ваш-домен.ru/api/payment/webhook`
4. Выберите события:
   - ✅ `payment.succeeded`
   - ✅ `payment.canceled`

### 3. Интеграция компонента TopUpBalance

В вашем приложении добавьте компонент:

```javascript
import TopUpBalance from './components/TopUpBalance';

// В нужном месте приложения
<TopUpBalance />
```

Или можете интегрировать в существующий компонент Balance:

```javascript
import { useState } from 'react';
import apiService from '../services/api.service';

const Balance = () => {
  const [balance, setBalance] = useState(0);

  const handleTopUp = async (amount) => {
    try {
      const response = await apiService.createPayment(amount);
      if (response.success) {
        localStorage.setItem('lastPaymentId', response.payment.id);
        window.location.href = response.payment.confirmationUrl;
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Ошибка создания платежа');
    }
  };

  return (
    <div>
      <h2>Баланс: {balance}₽</h2>
      <button onClick={() => handleTopUp(100)}>
        Пополнить на 100₽
      </button>
    </div>
  );
};
```

### 4. Тестирование

**Тестовая карта для успешной оплаты:**
- Номер: `5555 5555 5555 4444`
- Срок действия: любая будущая дата
- CVC: `123`
- 3-D Secure код: `12345`

**Тестовая карта для отклоненного платежа:**
- Номер: `5555 5555 5555 5599`

### 5. Проверка работы

1. Запустите backend: `cd backend && npm start`
2. Создайте платеж через API или компонент
3. Оплатите тестовой картой
4. Проверьте логи сервера (должен прийти webhook)
5. Проверьте обновление баланса в БД

### 6. Production Checklist

- [ ] Заменить тестовые ключи на продакшн ключи
- [ ] Настроить HTTPS для webhook
- [ ] Настроить webhook URL в YooKassa
- [ ] Протестировать полный flow оплаты
- [ ] Настроить мониторинг платежей
- [ ] Добавить логирование ошибок
- [ ] Настроить уведомления при проблемах с webhook

## Примеры использования

### Создать платеж (фронтенд)

```javascript
import apiService from './services/api.service';

async function createPayment(amount) {
  try {
    const response = await apiService.createPayment(amount, `Пополнение на ${amount}₽`);
    
    if (response.success) {
      // Сохраняем ID для проверки после возврата
      localStorage.setItem('lastPaymentId', response.payment.id);
      
      // Перенаправляем на YooKassa
      window.location.href = response.payment.confirmationUrl;
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Ошибка создания платежа');
  }
}

// Использование
createPayment(100); // Пополнить на 100₽
```

### Проверить статус после возврата

```javascript
async function checkLastPayment() {
  const paymentId = localStorage.getItem('lastPaymentId');
  if (!paymentId) return;

  try {
    const response = await apiService.checkPaymentStatus(paymentId);
    
    if (response.success && response.payment.status === 'succeeded') {
      alert('✅ Платеж успешен! Баланс обновлен.');
      localStorage.removeItem('lastPaymentId');
      
      // Обновите баланс на странице
      loadUserBalance();
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

// Вызывать при загрузке страницы
window.addEventListener('load', checkLastPayment);
```

## API Endpoints

### Создать платеж
```
POST /api/payment/create
Headers: { "x-telegram-init-data": "..." }
Body: { "amount": 100, "description": "Пополнение баланса" }
```

### Проверить статус
```
GET /api/payment/status/:paymentId
Headers: { "x-telegram-init-data": "..." }
```

### История платежей
```
GET /api/payment/history?limit=20&skip=0
Headers: { "x-telegram-init-data": "..." }
```

### Отменить платеж
```
POST /api/payment/cancel/:paymentId
Headers: { "x-telegram-init-data": "..." }
```

### Webhook (вызывается YooKassa)
```
POST /api/payment/webhook
Body: { event, object }
```

## Структура файлов

```
backend/
├── src/
│   ├── services/
│   │   └── yookassa.service.js       ✅ Новый файл
│   ├── controllers/
│   │   └── payment.controller.js     ✅ Новый файл
│   ├── routes/
│   │   └── payment.routes.js         ✅ Новый файл
│   └── app.js                         ✏️ Обновлен
├── .env                               ✏️ Обновлен
├── YOOKASSA_INTEGRATION.md            ✅ Новый файл
└── YOOKASSA_QUICK_START.md            ✅ Новый файл

frontend/
├── src/
│   ├── components/
│   │   └── TopUpBalance.jsx           ✅ Новый файл
│   └── services/
│       └── api.service.js             ✏️ Обновлен
```

## Поддержка

Если возникнут вопросы или проблемы:

1. Проверьте документацию: `YOOKASSA_INTEGRATION.md`
2. Проверьте логи сервера
3. Убедитесь, что webhook настроен корректно
4. Проверьте, что используете HTTPS для webhook
5. Проверьте правильность ключей в `.env`

---

**Готово!** 🎉

Интеграция YooKassa полностью завершена. Осталось только добавить реальные ключи и настроить webhook.
