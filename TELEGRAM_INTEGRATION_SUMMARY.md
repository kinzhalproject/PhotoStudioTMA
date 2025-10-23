# Сводка изменений - Telegram режим и структура MongoDB

## ✅ Выполненные изменения

### 1. Секция поддержки (ModelSelector.jsx)
- ❌ Удалена форма с email
- ❌ Удалены поля: имя, email, сообщение
- ✅ Оставлена только ссылка на Telegram: `@support_bot`
- ✅ Красивый дизайн с иконкой и кнопкой перехода в Telegram
- ✅ Добавлена информация о времени работы поддержки

### 2. Telegram Authentication Middleware (backend)

**Файл: `backend/src/middleware/telegramAuth.js`**
- ✅ Создана функция `validateTelegramWebAppData()` для проверки подлинности Telegram initData
- ✅ Создан middleware `telegramAuthMiddleware`:
  - В режиме `standalone` - пропускает все запросы
  - В режиме `telegram` - проверяет наличие и валидность Telegram initData
  - Добавляет `req.telegramUser` с данными пользователя

**Файл: `backend/src/routes/ai.routes.js`**
- ✅ Подключен `telegramAuthMiddleware` ко всем AI роутам
- ✅ API endpoints защищены от доступа без Telegram аутентификации

### 3. Редирект на регистрацию через Telegram (backend)

**Файл: `backend/src/app.js`**
- ✅ Добавлен middleware для проверки режима работы
- ✅ При `APP_MODE=telegram`:
  - Если запрос **НЕ из** Mini App → показывается красивая HTML-страница с:
    - Приглашением зарегистрироваться через Telegram
    - Кнопкой перехода в бота `@support_bot`
    - Списком доступных функций
    - Контактами поддержки
  - Если запрос **из** Mini App → нормальная работа приложения
- ✅ API endpoints (`/api/*`) и статика (`/uploads/*`) всегда доступны

### 4. Передача Telegram initData на фронтенде

**Файл: `frontend/src/services/api.service.js`**
- ✅ Добавлен axios interceptor
- ✅ Автоматическая передача `window.Telegram.WebApp.initData` в header `x-telegram-init-data`
- ✅ Работает для всех API запросов

### 5. Переменные окружения

**Файл: `backend/.env`**
```properties
TELEGRAM_SUPPORT_BOT=support_bot
```

### 6. MongoDB структура (готова к использованию)

**Созданные модели:**

#### User (`backend/src/models/User.js`)
- Данные пользователя из Telegram
- Баланс в кредитах
- Статистика использования
- Методы: `updateBalance()`, `hasBalance()`, `updateActivity()`

#### Transaction (`backend/src/models/Transaction.js`)
- История операций с балансом
- Типы: payment, usage, refund, bonus
- Метаданные платежей и использования AI

#### Review (`backend/src/models/Review.js`)
- Отзывы пользователей
- Рейтинг 1-5 звезд
- Модерация и публикация
- Методы: `approve()`, `reject()`

**Документация:** `backend/src/models/README.md`
- Подробное описание структуры
- Примеры использования
- Инструкции по интеграции

---

## 📋 Как это работает

### Режим Standalone (`APP_MODE=standalone`)
1. Приложение работает как обычный веб-сайт
2. Telegram middleware пропускает все запросы
3. Доступен для любого пользователя

### Режим Telegram (`APP_MODE=telegram`)

#### Доступ через браузер:
1. Пользователь открывает сайт в браузере
2. Middleware не находит `x-telegram-init-data`
3. Показывается страница с приглашением открыть через Telegram
4. Кнопка ведет на `https://t.me/support_bot`

#### Доступ через Telegram Mini App:
1. Пользователь открывает Mini App в Telegram
2. Frontend передает `initData` в каждом запросе
3. Backend валидирует подпись через `botToken`
4. Извлекается `telegramId` и данные пользователя
5. Приложение работает нормально

---

## 🔐 Безопасность

✅ **Валидация Telegram данных:**
- Проверка HMAC подписи через bot token
- Невозможно подделать Telegram ID

✅ **Защита API:**
- Все AI endpoints требуют валидный Telegram initData
- Запросы без аутентификации отклоняются

✅ **Приватность:**
- Промпты пользователей НЕ сохраняются
- Только статистика использования

---

## 🚀 Следующие шаги (когда подключите MongoDB)

### 1. Установить mongoose
```bash
cd backend
npm install mongoose
```

### 2. Добавить в `.env`
```properties
MONGODB_URI=mongodb://localhost:27017/tg-miniapp
```

### 3. Подключить в `server.js`
```javascript
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB подключена'))
  .catch(err => console.error('❌ Ошибка MongoDB:', err));
```

### 4. Создать middleware `getUserOrCreate`
```javascript
// backend/src/middleware/userAuth.js
const User = require('../models/User');

async function getUserOrCreate(req, res, next) {
  const telegramUser = req.telegramUser;
  
  let user = await User.findOne({ telegramId: telegramUser.id });
  
  if (!user) {
    user = new User({
      telegramId: telegramUser.id,
      username: telegramUser.username,
      firstName: telegramUser.first_name,
      balance: 100 // Welcome bonus
    });
    await user.save();
  }
  
  req.user = user;
  next();
}

module.exports = { getUserOrCreate };
```

### 5. Использовать в роутах
```javascript
router.use(telegramAuthMiddleware);
router.use(getUserOrCreate);

router.post('/kling-elements', async (req, res) => {
  const user = req.user;
  const cost = 50;
  
  if (!user.hasBalance(cost)) {
    return res.status(402).json({ error: 'Insufficient balance' });
  }
  
  // ... AI обработка ...
  
  await user.updateBalance(-cost);
});
```

---

## 📊 Структура данных MongoDB

### Пользователь (User)
```json
{
  "telegramId": 123456789,
  "username": "john_doe",
  "firstName": "John",
  "balance": 450,
  "stats": {
    "totalRequests": 15,
    "klingElementsUsed": 10,
    "fluxKontextUsed": 5
  }
}
```

### Транзакция (Transaction)
```json
{
  "userId": "64abc...",
  "telegramId": 123456789,
  "type": "usage",
  "amount": -50,
  "balanceAfter": 450,
  "description": "Использование Kling Elements",
  "usageData": {
    "service": "kling-elements",
    "cost": 50
  }
}
```

### Отзыв (Review)
```json
{
  "userId": "64abc...",
  "userName": "John",
  "rating": 5,
  "text": "Отличный сервис!",
  "service": "kling-elements",
  "status": "approved",
  "isPublic": true
}
```

---

## 🎯 Итого

✅ Telegram аутентификация готова  
✅ Редирект на регистрацию готов  
✅ Поддержка только через Telegram  
✅ MongoDB схемы подготовлены  
✅ Документация написана  

🔜 Осталось только подключить MongoDB и использовать модели!
