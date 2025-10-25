# 🎯 Telegram Mini App - Backend с MongoDB

## 📋 Обзор

Backend для Telegram Mini App с AI сервисами. Полная интеграция MongoDB для управления пользователями, балансами и транзакциями.

### ✨ Основные возможности

- 🔐 **Авторизация через Telegram** (с поддержкой standalone режима)
- 💰 **Система балансов** (основной + бонусный)
- 💳 **История транзакций** (платежи, списания, возвраты)
- 🤖 **AI сервисы** (Kling Elements, Flux Kontext)
- ⭐ **Система отзывов** с модерацией
- 📊 **Статистика использования** для каждого пользователя
- 🔒 **Защита данных** на всех уровнях

---

## 🚀 Быстрый старт

### 1. Установите MongoDB

**Windows:** https://www.mongodb.com/try/download/community  
**macOS:** `brew install mongodb-community && brew services start mongodb-community`  
**Linux:** См. [MONGODB_SETUP.md](./MONGODB_SETUP.md)

### 2. Установите зависимости

```bash
npm install
```

### 3. Настройте окружение

Создайте `.env` файл (скопируйте из `.env.example`):

```env
APP_MODE=standalone
MONGODB_URI=mongodb://localhost:27017/tg_miniapp
GENAPI_KEY=your_key_here
PORT=5000
```

### 4. Запустите сервер

```bash
# Режим разработки (standalone)
npm run dev:standalone

# Или с Telegram
npm run dev:telegram
```

---

## 📂 Структура проекта

```
backend/
├── src/
│   ├── config/
│   │   ├── database.js          # Подключение к MongoDB
│   │   ├── telegram.js          # Конфиг Telegram бота
│   │   └── api.config.js
│   │
│   ├── models/                  # Mongoose модели
│   │   ├── User.js              # Пользователи (баланс, статистика)
│   │   ├── Transaction.js       # Финансовые транзакции
│   │   └── Review.js            # Отзывы с модерацией
│   │
│   ├── middleware/
│   │   ├── user.middleware.js   # Работа с пользователями и балансом
│   │   ├── telegramAuth.js      # Авторизация Telegram
│   │   └── upload.middleware.js
│   │
│   ├── controllers/
│   │   └── ai.controller.js     # AI операции с списанием баланса
│   │
│   ├── services/
│   │   ├── pricing.service.js   # Управление ценами
│   │   └── genapi.service.js    # Интеграция с GenAPI
│   │
│   ├── routes/
│   │   └── ai.routes.js         # API маршруты
│   │
│   ├── app.js                   # Express приложение
│   └── telegram-bot.js          # Telegram бот
│
├── server.js                    # Точка входа
├── package.json
├── .env.example
│
└── docs/                        # Документация
    ├── QUICK_START.md           # Быстрый старт
    ├── MONGODB_SETUP.md         # Установка MongoDB
    ├── DATABASE_STRUCTURE.md    # Структура БД
    └── DATABASE_INTEGRATION_SUMMARY.md
```

---

## 🔑 Переменные окружения

### Обязательные

```env
APP_MODE=standalone              # или telegram
MONGODB_URI=mongodb://...        # URI подключения к MongoDB
GENAPI_KEY=your_key              # API ключ GenAPI
PORT=5000
```

### Для Telegram режима

```env
TELEGRAM_BOT_TOKEN=...
MINI_APP_URL=https://...
ADMIN_TELEGRAM_IDS=123,456
```

См. полный список в [.env.example](./.env.example)

---

## 🎯 API Endpoints

### AI Сервисы (требуется баланс)

**POST** `/api/ai/kling-elements`
- Генерация видео из изображений
- Body: `images` (files), `prompt`, `duration`, `aspectRatio`
- Стоимость: от 50₽

**POST** `/api/ai/flux-kontext`
- Редактирование изображений с AI
- Body: `images` (files), `prompt`, `model`, `numImages`
- Стоимость: от 30₽

**GET** `/api/ai/status/:requestId`
- Проверка статуса задачи GenAPI

**GET** `/api/info`
- Информация о API

---

## 💰 Система балансов

### Как это работает

1. **Пользователь создается** автоматически при первом входе
2. **Баланс проверяется** перед каждой AI операцией
3. **Средства списываются** после успешной обработки
4. **Транзакция создается** для истории

### Типы транзакций

- `payment` - Пополнение баланса
- `usage` - Использование AI сервиса
- `refund` - Возврат средств
- `bonus` - Бонусы от администрации
- `admin_adjustment` - Ручная корректировка

### Методы работы с балансом

```javascript
const user = await User.findOne({ telegramId: 123456789 });

// Проверить баланс
if (user.hasBalance(50)) {
  // Списать средства
  await user.deductBalance(50);
}

// Пополнить
await user.addBalance(100, false); // false = не бонусный
```

---

## 📊 База данных (MongoDB)

### Коллекции

1. **users** - Пользователи
   - Telegram профиль
   - Основной и бонусный баланс
   - Статистика использования

2. **transactions** - Транзакции
   - История всех операций
   - Данные платежей
   - Связь с AI запросами

3. **reviews** - Отзывы
   - Рейтинги 1-5 звезд
   - Модерация
   - Лайки и ответы администратора

### Связи

```
users (1) ----< (N) transactions
  |
  +-------< (N) reviews
```

Подробнее: [DATABASE_STRUCTURE.md](./DATABASE_STRUCTURE.md)

---

## 🛡️ Безопасность

### Защита данных

✅ **Валидация** на уровне Mongoose схем  
✅ **Уникальные индексы** для предотвращения дубликатов  
✅ **Транзакции MongoDB** для атомарности операций  
✅ **Telegram auth** для проверки подлинности  
✅ **Rate limiting** на уровне пользователя  
✅ **Логирование** всех критичных операций  

### Защита баланса

```javascript
// Все операции с балансом используют транзакции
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

## 🔧 Режимы работы

### Standalone (разработка)

```bash
npm run dev:standalone
```

**Особенности:**
- Автоматически создается тестовый пользователь
- Баланс: 1000₽ + 500₽ бонусов
- Telegram auth отключен
- MongoDB локальная

### Telegram (продакшен)

```bash
npm run dev:telegram
```

**Особенности:**
- Требуется `TELEGRAM_BOT_TOKEN`
- Проверка Telegram initData
- Автоматическое создание пользователей
- MongoDB облачная (рекомендуется)

---

## 📈 Мониторинг

### Логи сервера

```bash
# При запуске
✅ MongoDB успешно подключена
📊 База данных: tg_miniapp
🚀 Сервер запущен на порту 5000

# При операциях
💾 Пользователь сохранен: 123456789 | Баланс: 950
💳 Транзакция: usage | -50 | User: 123456789
```

### Проверка БД

```bash
mongosh
use tg_miniapp

# Пользователи
db.users.find().pretty()

# Транзакции
db.transactions.find().sort({createdAt: -1}).limit(10).pretty()

# Статистика
db.users.aggregate([
  { $group: { _id: null, totalBalance: { $sum: "$balance" } } }
])
```

---

## 🧪 Тестирование

### Тестовый пользователь (standalone)

```javascript
{
  telegramId: 999999999,
  firstName: "Test",
  username: "testuser",
  balance: 1000,
  bonusBalance: 500
}
```

### Тестовый запрос

```bash
# Используйте Postman или curl
curl -X POST http://localhost:5000/api/ai/kling-elements \
  -F "images=@image1.jpg" \
  -F "prompt=Generate video"
```

---

## 📚 Документация

| Файл | Описание |
|------|----------|
| [QUICK_START.md](./QUICK_START.md) | Быстрый старт за 5 минут |
| [MONGODB_SETUP.md](./MONGODB_SETUP.md) | Установка и настройка MongoDB |
| [DATABASE_STRUCTURE.md](./DATABASE_STRUCTURE.md) | Полная структура БД |
| [DATABASE_INTEGRATION_SUMMARY.md](./DATABASE_INTEGRATION_SUMMARY.md) | Итоги интеграции |

---

## 🔥 Основные фичи

### ✅ Уже реализовано

- Автоматическое создание пользователей
- Проверка и списание баланса
- История транзакций
- Система отзывов
- Модерация контента
- Статистика использования
- Telegram auth
- Standalone режим для разработки

### 🚧 Можно добавить

- Панель администратора
- Система пополнения баланса (Stars, YooMoney)
- Email уведомления
- Реферальная программа
- Промокоды
- Подписки
- Аналитика и дашборды

---

## 🆘 Помощь

### Частые проблемы

**MongoDB не подключается**
```bash
# Проверьте статус
mongosh --eval "db.adminCommand('ping')"

# Запустите MongoDB
# Windows: net start MongoDB
# macOS: brew services start mongodb-community
# Linux: sudo systemctl start mongod
```

**Ошибка валидации**
- Проверьте схемы моделей
- Убедитесь, что все required поля присутствуют

**Недостаточно баланса**
- В standalone режиме пересоздайте тестового пользователя
- Проверьте расчет цен в `pricing.service.js`

### Контакты

Подробная документация в папке `backend/` и в коде (комментарии).

---

## 📄 Лицензия

MIT

---

## 🎉 Готово к использованию!

База данных MongoDB полностью интегрирована. Приложение готово:
- ✅ К локальной разработке (standalone)
- ✅ К деплою на сервер (telegram)
- ✅ К работе с реальными пользователями
- ✅ К масштабированию

**Удачи с проектом! 🚀**
