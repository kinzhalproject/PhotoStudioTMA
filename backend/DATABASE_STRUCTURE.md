# 📊 Структура База Данных - Telegram Mini App

## Обзор

База данных построена на **MongoDB** с полной нормализацией и соблюдением всех правил проектирования БД.

### Коллекции (Collections)

1. **users** - Пользователи Telegram
2. **transactions** - Финансовые транзакции
3. **reviews** - Отзывы пользователей

---

## 1. 👤 Коллекция `users`

### Описание
Хранит информацию о пользователях Telegram, их баланс и статистику использования.

### Структура

```javascript
{
  _id: ObjectId,                    // Первичный ключ MongoDB
  telegramId: Number,               // Telegram ID (уникальный)
  firstName: String,                // Имя
  lastName: String,                 // Фамилия
  username: String,                 // Username в Telegram
  languageCode: String,             // Язык ('ru', 'en', 'uk')
  
  // Финансы
  balance: Number,                  // Основной баланс (₽)
  bonusBalance: Number,             // Бонусный баланс (₽)
  
  // Статистика
  stats: {
    totalRequests: Number,          // Всего запросов
    klingElementsUsed: Number,      // Использований Kling Elements
    fluxKontextUsed: Number,        // Использований Flux Kontext
    totalSpent: Number              // Всего потрачено (₽)
  },
  
  // Активность и статус
  lastActivity: Date,               // Последняя активность
  isActive: Boolean,                // Активен ли аккаунт
  isBlocked: Boolean,               // Заблокирован ли
  blockedReason: String,            // Причина блокировки
  blockedAt: Date,                  // Дата блокировки
  
  // Временные метки
  createdAt: Date,                  // Дата создания
  updatedAt: Date                   // Дата обновления
}
```

### Индексы

```javascript
{ telegramId: 1 }          // Уникальный индекс
{ createdAt: -1 }          // Сортировка по дате
{ balance: -1 }            // Поиск по балансу
{ isActive: 1, isBlocked: 1 }  // Фильтрация активных
{ lastActivity: -1 }       // Последняя активность
```

### Методы модели

**Методы экземпляра:**
- `updateActivity()` - Обновить последнюю активность
- `hasBalance(amount)` - Проверить достаточность баланса
- `deductBalance(amount)` - Списать средства (с транзакцией)
- `addBalance(amount, isBonus)` - Пополнить баланс
- `block(reason)` - Заблокировать пользователя
- `unblock()` - Разблокировать
- `incrementStats(service)` - Увеличить счетчик использования

**Статические методы:**
- `findOrCreateByTelegramId(telegramData)` - Найти или создать пользователя
- `getTopByBalance(limit)` - Топ пользователей по балансу

### Виртуальные поля
- `fullName` - Полное имя (firstName + lastName)
- `totalBalance` - Общий баланс (balance + bonusBalance)
- `transactions` - Связь с транзакциями
- `reviews` - Связь с отзывами

---

## 2. 💳 Коллекция `transactions`

### Описание
Хранит историю всех финансовых операций пользователей.

### Структура

```javascript
{
  _id: ObjectId,                    // Первичный ключ
  userId: ObjectId,                 // Внешний ключ -> users._id
  telegramId: Number,               // Telegram ID (денормализация)
  
  // Тип и сумма
  type: String,                     // 'payment', 'usage', 'refund', 'bonus', 'admin_adjustment'
  amount: Number,                   // Сумма (+/-)
  balanceBefore: Number,            // Баланс до операции
  balanceAfter: Number,             // Баланс после операции
  description: String,              // Описание операции
  
  // Платежные данные (для type='payment')
  paymentData: {
    provider: String,               // 'stars', 'yoomoney', 'cryptomus', 'manual'
    providerPaymentId: String,      // ID платежа у провайдера
    currency: String,               // 'RUB', 'USD', etc.
    status: String,                 // 'pending', 'completed', 'failed', 'refunded'
    invoiceId: String,              // ID инвойса
    receiptUrl: String,             // Ссылка на чек
    paidAt: Date                    // Дата оплаты
  },
  
  // Данные использования AI (для type='usage')
  usageData: {
    service: String,                // 'kling-elements', 'flux-kontext', 'real-esrgan'
    requestId: String,              // ID запроса к AI API
    cost: Number,                   // Стоимость
    duration: Number,               // Длительность обработки (сек)
    inputFiles: Number,             // Количество входных файлов
    outputFiles: Number,            // Количество выходных файлов
    status: String                  // 'processing', 'completed', 'failed'
  },
  
  // Дополнительно
  ipAddress: String,                // IP адрес
  originalTransactionId: ObjectId,  // Для refund - ссылка на оригинал
  status: String,                   // 'pending', 'completed', 'failed', 'cancelled'
  adminNote: String,                // Примечание администратора
  
  // Временные метки
  createdAt: Date,
  updatedAt: Date
}
```

### Индексы

```javascript
{ userId: 1, createdAt: -1 }              // История пользователя
{ telegramId: 1, createdAt: -1 }          // Быстрый поиск по Telegram ID
{ type: 1, status: 1, createdAt: -1 }    // Фильтрация по типу
{ 'paymentData.providerPaymentId': 1 }   // Поиск платежа
{ 'usageData.requestId': 1 }             // Поиск по AI запросу
{ status: 1, createdAt: -1 }             // Фильтрация по статусу
```

### Методы модели

**Методы экземпляра:**
- `complete()` - Завершить транзакцию
- `cancel(reason)` - Отменить
- `fail(reason)` - Пометить как неудачную

**Статические методы:**
- `createPayment(userId, telegramId, amount, ...)` - Создать платеж
- `createUsage(userId, telegramId, amount, ...)` - Создать списание за AI
- `createRefund(userId, telegramId, amount, ...)` - Создать возврат
- `createBonus(userId, telegramId, amount, ...)` - Создать бонус
- `getUserHistory(userId, options)` - История транзакций
- `getUserStats(userId)` - Статистика по транзакциям

### Виртуальные поля
- `direction` - Направление ('income' или 'expense')
- `absoluteAmount` - Абсолютная величина суммы

---

## 3. ⭐ Коллекция `reviews`

### Описание
Хранит отзывы пользователей о сервисах.

### Структура

```javascript
{
  _id: ObjectId,                    // Первичный ключ
  userId: ObjectId,                 // Внешний ключ -> users._id
  telegramId: Number,               // Telegram ID (денормализация)
  userName: String,                 // Имя пользователя (для отображения)
  
  // Содержимое отзыва
  rating: Number,                   // Рейтинг 1-5 звезд
  text: String,                     // Текст отзыва
  service: String,                  // 'general', 'kling-elements', 'flux-kontext', 'real-esrgan'
  
  // Модерация
  status: String,                   // 'pending', 'approved', 'rejected'
  isPublic: Boolean,                // Виден ли отзыв публично
  rejectionReason: String,          // Причина отклонения
  
  // Взаимодействие
  helpfulCount: Number,             // Количество лайков
  helpfulBy: [ObjectId],            // Массив userId, кто поставил лайк
  
  // Ответ администратора
  adminResponse: {
    text: String,                   // Текст ответа
    respondedAt: Date,              // Дата ответа
    respondedBy: String             // Кто ответил
  },
  
  // Метаданные
  metadata: {
    ipAddress: String,              // IP адрес
    platform: String,               // Платформа
    appVersion: String              // Версия приложения
  },
  
  // Временные метки
  createdAt: Date,
  updatedAt: Date
}
```

### Индексы

```javascript
{ userId: 1, createdAt: -1 }                      // Отзывы пользователя
{ status: 1, isPublic: 1, rating: -1 }           // Публичные отзывы
{ service: 1, isPublic: 1, createdAt: -1 }       // Отзывы по сервису
{ rating: -1, helpfulCount: -1 }                 // Топ отзывов
{ telegramId: 1, service: 1 }                    // Проверка дубликатов
{ text: 'text', userName: 'text' }               // Текстовый поиск
```

### Методы модели

**Методы экземпляра:**
- `approve()` - Одобрить отзыв
- `reject(reason)` - Отклонить отзыв
- `addAdminResponse(text, adminName)` - Добавить ответ администратора
- `toggleHelpful(userId)` - Добавить/убрать лайк
- `isHelpfulBy(userId)` - Проверить, поставил ли лайк

**Статические методы:**
- `getPublicReviews(options)` - Получить публичные отзывы
- `getAverageRating(service)` - Средний рейтинг сервиса
- `getPendingReviews(limit)` - Отзывы на модерацию
- `hasUserReviewed(userId, service)` - Проверка наличия отзыва
- `getTopReviews(limit)` - Топ отзывов (по лайкам)

### Виртуальные поля
- `isApproved` - Одобрен ли отзыв
- `ratingPercent` - Рейтинг в процентах (0-100)

---

## 🔗 Связи между коллекциями

### Схема связей

```
users (1) ----< (N) transactions
  |
  |
  +-------< (N) reviews
```

### Правила целостности

1. **Ссылочная целостность:**
   - `transactions.userId` → `users._id`
   - `reviews.userId` → `users._id`
   - `transactions.originalTransactionId` → `transactions._id`

2. **Каскадное удаление:**
   - При удалении пользователя НЕ удаляются транзакции (для аудита)
   - При удалении пользователя отзывы можно анонимизировать

3. **Денормализация (для производительности):**
   - `transactions.telegramId` - дубль из `users.telegramId`
   - `reviews.telegramId` - дубль из `users.telegramId`
   - `reviews.userName` - дубль из `users.firstName/lastName`

---

## 🔒 Безопасность

### 1. Валидация на уровне схемы

```javascript
// Пример валидации в User
telegramId: {
  type: Number,
  required: [true, 'Telegram ID обязателен'],
  unique: true,
  validate: {
    validator: v => v > 0,
    message: 'Telegram ID должен быть положительным'
  }
}
```

### 2. Middleware защита

- Pre-save hooks для валидации
- Post-save hooks для логирования
- Обработка ошибок дубликатов

### 3. Транзакции MongoDB

```javascript
// Пример атомарной операции
const session = await mongoose.startSession();
session.startTransaction();
try {
  await user.deductBalance(amount, { session });
  await Transaction.create([...], { session });
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
  throw error;
}
```

---

## 📈 Оптимизация запросов

### 1. Использование индексов

Все часто используемые поля проиндексированы:
- Поиск по `telegramId`
- Сортировка по `createdAt`
- Фильтрация по `status`, `type`, `service`

### 2. Lean запросы

```javascript
// Быстрые запросы без методов
User.find({}).lean();
```

### 3. Пагинация

```javascript
Transaction.find({userId})
  .sort({ createdAt: -1 })
  .limit(20)
  .skip(page * 20);
```

---

## 🚀 Миграции и обслуживание

### Создание индексов

```javascript
await database.createIndexes();
```

### Резервное копирование

```bash
# Экспорт базы данных
mongodump --uri="mongodb://localhost:27017/tg_miniapp" --out=./backup

# Импорт
mongorestore --uri="mongodb://localhost:27017/tg_miniapp" ./backup
```

### Мониторинг

```javascript
// Проверка статуса
const status = database.getStatus();
console.log('Подключение:', status.isConnected);
console.log('База:', status.name);
```

---

## 📝 Примеры использования

### Создание пользователя

```javascript
const user = await User.findOrCreateByTelegramId({
  id: 123456789,
  first_name: 'John',
  last_name: 'Doe',
  username: 'johndoe',
  language_code: 'en'
});
```

### Списание средств

```javascript
const user = await User.findOne({ telegramId: 123456789 });
await user.deductBalance(50); // Списать 50₽
```

### Создание транзакции

```javascript
await Transaction.createUsage(
  user._id,
  user.telegramId,
  50,
  user.totalBalance - 50,
  user.totalBalance,
  {
    service: 'kling-elements',
    requestId: 'req_123',
    cost: 50
  }
);
```

### Работа с отзывами

```javascript
// Создать отзыв
const review = await Review.create({
  userId: user._id,
  telegramId: user.telegramId,
  userName: user.fullName,
  rating: 5,
  text: 'Отличный сервис!',
  service: 'kling-elements'
});

// Одобрить
await review.approve();

// Получить средний рейтинг
const stats = await Review.getAverageRating('kling-elements');
console.log(`Средний рейтинг: ${stats.averageRating}/5`);
```

---

## 🎯 Нормализация БД

### Соблюдение нормальных форм

✅ **1НФ (Первая нормальная форма):**
- Все атрибуты атомарны
- Нет повторяющихся групп

✅ **2НФ (Вторая нормальная форма):**
- Соблюдена 1НФ
- Все неключевые атрибуты зависят от первичного ключа

✅ **3НФ (Третья нормальная форма):**
- Соблюдена 2НФ
- Нет транзитивных зависимостей

✅ **BCNF (Нормальная форма Бойса-Кодда):**
- Все детерминанты являются потенциальными ключами

### Денормализация (обоснованная)

Для оптимизации производительности:
- `transactions.telegramId` - избегаем JOIN при частых запросах
- `reviews.userName` - отображение без JOIN
- `user.stats` - встроенный документ для быстрого доступа

---

## 📚 Дополнительные материалы

- [MongoDB Docs](https://docs.mongodb.com/)
- [Mongoose Docs](https://mongoosejs.com/)
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
