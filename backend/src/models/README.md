# MongoDB Модели для AI Photo Service

## Структура базы данных

### 1. User (Пользователь)

Основная модель пользователя, содержит данные из Telegram и баланс.

**Поля:**
- `telegramId` - уникальный ID из Telegram (обязательно)
- `username` - username из Telegram
- `firstName` / `lastName` - имя пользователя
- `languageCode` - язык интерфейса
- `balance` - текущий баланс в кредитах
- `stats` - статистика использования сервисов
- `createdAt` / `lastActivity` - временные метки

**Методы:**
- `updateActivity()` - обновить время последней активности
- `updateBalance(amount)` - добавить/списать средства
- `hasBalance(amount)` - проверить достаточность баланса

**Индексы:**
- `telegramId` (unique) - быстрый поиск по Telegram ID
- `createdAt` - сортировка по дате регистрации

---

### 2. Transaction (Транзакция)

История всех операций с балансом пользователя.

**Типы транзакций:**
- `payment` - пополнение баланса
- `usage` - использование AI сервиса
- `refund` - возврат средств
- `bonus` - бонусные начисления

**Поля:**
- `userId` - ссылка на User
- `telegramId` - для быстрого поиска
- `type` - тип транзакции
- `amount` - сумма (+ или -)
- `balanceAfter` - баланс после операции
- `description` - описание операции
- `paymentData` - метаданные платежа (провайдер, статус)
- `usageData` - метаданные использования (сервис, стоимость)

**Индексы:**
- `userId + createdAt` - история пользователя
- `telegramId + createdAt` - альтернативный поиск
- `type + createdAt` - фильтрация по типу

---

### 3. Review (Отзыв)

Отзывы пользователей о сервисе.

**Поля:**
- `userId` - ссылка на User
- `userName` - имя для отображения
- `rating` - оценка от 1 до 5
- `text` - текст отзыва (макс. 1000 символов)
- `service` - к какому сервису относится
- `status` - статус модерации (pending/approved/rejected)
- `isPublic` - показывать ли публично
- `helpfulCount` - количество лайков

**Методы:**
- `approve()` - одобрить отзыв
- `reject()` - отклонить отзыв

**Индексы:**
- `status + isPublic + rating` - получение одобренных отзывов
- `service + isPublic + createdAt` - отзывы по сервису

---

## Примеры использования

### Создание нового пользователя

\`\`\`javascript
const User = require('./models/User');

// При первом входе через Telegram
const user = new User({
  telegramId: msg.from.id,
  username: msg.from.username,
  firstName: msg.from.first_name,
  lastName: msg.from.last_name,
  languageCode: msg.from.language_code,
  balance: 100 // Welcome bonus
});

await user.save();
\`\`\`

### Пополнение баланса

\`\`\`javascript
const User = require('./models/User');
const Transaction = require('./models/Transaction');

// Найти пользователя
const user = await User.findOne({ telegramId: telegramId });

// Добавить средства
const amount = 500;
await user.updateBalance(amount);

// Создать транзакцию
const transaction = new Transaction({
  userId: user._id,
  telegramId: user.telegramId,
  type: 'payment',
  amount: amount,
  balanceAfter: user.balance,
  description: 'Пополнение баланса через Telegram Stars',
  paymentData: {
    provider: 'telegram_stars',
    providerPaymentId: 'TXN123456',
    currency: 'XTR',
    status: 'completed'
  }
});

await transaction.save();
\`\`\`

### Списание за использование AI

\`\`\`javascript
const User = require('./models/User');
const Transaction = require('./models/Transaction');

const user = await User.findOne({ telegramId: telegramId });
const cost = 50; // Стоимость Kling Elements

// Проверка баланса
if (!user.hasBalance(cost)) {
  throw new Error('Недостаточно средств');
}

// Списать средства
await user.updateBalance(-cost);

// Обновить статистику
user.stats.totalRequests += 1;
user.stats.klingElementsUsed += 1;
await user.save();

// Создать транзакцию
const transaction = new Transaction({
  userId: user._id,
  telegramId: user.telegramId,
  type: 'usage',
  amount: -cost,
  balanceAfter: user.balance,
  description: 'Использование Kling Elements',
  usageData: {
    service: 'kling-elements',
    requestId: 'REQ123456',
    cost: cost
  }
});

await transaction.save();
\`\`\`

### Добавление отзыва

\`\`\`javascript
const Review = require('./models/Review');

const review = new Review({
  userId: user._id,
  telegramId: user.telegramId,
  userName: user.firstName,
  rating: 5,
  text: 'Отличный сервис! Результат превзошел ожидания.',
  service: 'kling-elements',
  status: 'pending' // Требует модерации
});

await review.save();
\`\`\`

### Получение публичных отзывов

\`\`\`javascript
const Review = require('./models/Review');

const reviews = await Review.find({
  status: 'approved',
  isPublic: true,
  service: 'general'
})
.sort({ createdAt: -1 })
.limit(10);
\`\`\`

---

## Интеграция с существующим кодом

### 1. Подключение MongoDB в server.js

\`\`\`javascript
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB подключена'))
.catch(err => console.error('❌ Ошибка MongoDB:', err));
\`\`\`

### 2. Middleware для получения/создания пользователя

\`\`\`javascript
// backend/src/middleware/userAuth.js
const User = require('../models/User');

async function getUserOrCreate(req, res, next) {
  try {
    const telegramUser = req.telegramUser; // Из telegramAuthMiddleware
    
    let user = await User.findOne({ telegramId: telegramUser.id });
    
    if (!user) {
      // Создаем нового пользователя
      user = new User({
        telegramId: telegramUser.id,
        username: telegramUser.username,
        firstName: telegramUser.first_name,
        lastName: telegramUser.last_name,
        languageCode: telegramUser.language_code,
        balance: 100 // Welcome bonus
      });
      await user.save();
      console.log('✅ Новый пользователь создан:', user.telegramId);
    } else {
      // Обновляем активность
      await user.updateActivity();
    }
    
    req.user = user;
    next();
  } catch (error) {
    console.error('❌ Ошибка getUserOrCreate:', error);
    res.status(500).json({ error: 'Database error' });
  }
}

module.exports = { getUserOrCreate };
\`\`\`

### 3. Использование в роутах

\`\`\`javascript
// backend/src/routes/ai.routes.js
const { telegramAuthMiddleware } = require('../middleware/telegramAuth');
const { getUserOrCreate } = require('../middleware/userAuth');

router.use(telegramAuthMiddleware); // Проверка Telegram
router.use(getUserOrCreate);        // Получение/создание User

router.post('/kling-elements', upload.array('images', 5), async (req, res) => {
  const user = req.user; // Доступен после middleware
  const cost = 50;
  
  // Проверка баланса
  if (!user.hasBalance(cost)) {
    return res.status(402).json({ 
      error: 'Insufficient balance',
      balance: user.balance,
      required: cost
    });
  }
  
  // ... обработка AI запроса ...
  
  // Списание средств
  await user.updateBalance(-cost);
  
  // ... остальной код ...
});
\`\`\`

---

## Что НЕ храним

❌ **Промпты пользователей** - не сохраняем для приватности  
❌ **Сгенерированные изображения/видео** - только ссылки на результаты GenAPI  
❌ **Персональные данные** - только то, что дает Telegram  

---

## Установка зависимостей

\`\`\`bash
cd backend
npm install mongoose
\`\`\`

## Переменные окружения

Добавьте в `backend/.env`:

\`\`\`
MONGODB_URI=mongodb://localhost:27017/tg-miniapp
# Или MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/tg-miniapp
\`\`\`
