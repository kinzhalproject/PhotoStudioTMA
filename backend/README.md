# Backend - Живое фото AI

Express.js API сервер для Telegram Mini App с интеграцией MongoDB и GenAPI.

## 📋 Описание

Backend обеспечивает:
- ✅ REST API для frontend
- ✅ Telegram Bot интеграция
- ✅ Аутентификация через Telegram WebApp
- ✅ MongoDB для хранения данных
- ✅ Интеграция с GenAPI (AI модели)
- ✅ PM2 для production deployment

## 🏗️ Структура проекта

```
backend/
├── src/
│   ├── routes/           # API маршруты
│   │   ├── ai.routes.js      # /api/ai/*
│   │   ├── user.routes.js    # /api/user/*
│   │   └── review.routes.js  # /api/reviews/*
│   │
│   ├── controllers/      # Бизнес-логика
│   │   └── ai.controller.js
│   │
│   ├── models/          # Mongoose модели
│   │   ├── User.js
│   │   ├── Transaction.js
│   │   └── Review.js
│   │
│   ├── middleware/      # Middleware
│   │   ├── telegramAuth.js   # Telegram аутентификация
│   │   ├── user.middleware.js
│   │   └── upload.middleware.js
│   │
│   ├── services/        # Внешние сервисы
│   │   └── genapi.service.js  # GenAPI клиент
│   │
│   ├── config/          # Конфигурация
│   │   ├── database.js
│   │   └── api.config.js
│   │
│   ├── app.js           # Express приложение
│   └── telegram-bot.js  # Telegram Bot
│
├── server.js            # Точка входа
├── ecosystem.config.js  # PM2 конфигурация
├── package.json
├── .env                 # Переменные окружения (не в Git!)
└── .env.example         # Пример переменных окружения
```

## 🚀 Установка

### 1. Установите зависимости

```bash
cd backend
npm install
```

### 2. Настройте переменные окружения

Скопируйте `.env.example` в `.env` и заполните:

```bash
cp .env.example .env
nano .env
```

**Development `.env`:**
```env
# Режим работы
APP_MODE=standalone
PORT=5000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/tg_miniapp

# Telegram Bot (получите через @BotFather)
TELEGRAM_BOT_TOKEN=123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11
MINI_APP_URL=http://localhost:3000

# GenAPI (https://gen-api.ru/)
GENAPI_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Админы (через запятую, БЕЗ пробелов)
ADMIN_TELEGRAM_IDS=999999999

# Для standalone режима
STANDALONE_USER_ID=999999999  # 999999999=admin, 888888888=user

# CORS
CORS_ORIGIN=http://localhost:3000
```

**Production `.env`:**
```env
APP_MODE=telegram
PORT=5000
NODE_ENV=production

MONGODB_URI=mongodb://localhost:27017/tg_miniapp

TELEGRAM_BOT_TOKEN=your_real_bot_token
MINI_APP_URL=https://yourdomain.com

GENAPI_KEY=sk-real_key

ADMIN_TELEGRAM_IDS=your_telegram_id

CORS_ORIGIN=https://yourdomain.com
```

### 3. Запустите MongoDB

```bash
# Windows
mongod

# Linux/macOS
sudo systemctl start mongodb

# Docker
docker run -d -p 27017:27017 --name mongodb mongo:6
```

### 4. Запустите сервер

**Development:**
```bash
# С nodemon (hot-reload)
npm run dev

# Standalone режим
npm run dev:standalone

# Telegram режим
npm run dev:telegram

# Обычный запуск
npm start
```

**Production (PM2):**
```bash
# Установите PM2 глобально
npm install -g pm2

# Запустите
pm2 start ecosystem.config.js

# Автозапуск при перезагрузке
pm2 startup
pm2 save
```

## 📡 API Endpoints

### AI Routes (`/api/ai`)

#### POST `/api/ai/kling-elements`
Генерация видео из изображений

**Request:**
```javascript
FormData {
  images: File[],           // До 3 изображений
  prompt: string,          // Описание анимации
  duration: number,        // 5 или 10 секунд
  aspectRatio: string,     // '16:9', '9:16', '1:1'
  negativePrompt: string,  // Что НЕ генерировать
  translateInput: boolean  // Переводить промпт
}
```

**Response:**
```json
{
  "success": true,
  "requestId": "abc123",
  "output": "https://...",
  "cost": 135,
  "newBalance": 865
}
```

#### POST `/api/ai/flux-kontext`
Редактирование изображений через AI

**Request:**
```javascript
FormData {
  images: File[],          // До 3 изображений
  prompt: string,          // Описание изменений
  model: string,           // 'pro', 'max', 'ultra'
  guidanceScale: number,   // 1-10
  translateInput: boolean
}
```

**Response:**
```json
{
  "success": true,
  "requestId": "xyz789",
  "output": "https://...",
  "cost": 65,
  "newBalance": 800
}
```

#### GET `/api/ai/status/:requestId`
Проверка статуса задачи

**Response:**
```json
{
  "success": true,
  "status": "success",
  "output": "https://..."
}
```

### User Routes (`/api/user`)

#### GET `/api/user/profile`
Профиль пользователя

**Response:**
```json
{
  "success": true,
  "user": {
    "telegramId": 123456789,
    "username": "johndoe",
    "firstName": "John",
    "balance": 1000,
    "isAdmin": false
  }
}
```

#### GET `/api/user/balance`
Текущий баланс

**Response:**
```json
{
  "success": true,
  "balance": 1000
}
```

#### POST `/api/user/balance/topup`
Пополнение баланса

**Request:**
```json
{
  "amount": 500
}
```

**Response:**
```json
{
  "success": true,
  "newBalance": 1500,
  "transaction": {
    "_id": "...",
    "type": "topup",
    "amount": 500
  }
}
```

#### GET `/api/user/transactions`
История транзакций

**Query Parameters:**
- `limit`: число записей (default: 20)
- `skip`: пропустить записей (default: 0)

**Response:**
```json
{
  "success": true,
  "transactions": [
    {
      "type": "charge",
      "amount": -135,
      "description": "Kling Elements",
      "balance": 865,
      "createdAt": "2025-01-26T10:00:00.000Z"
    }
  ],
  "total": 42
}
```

### Review Routes (`/api/reviews`)

#### GET `/api/reviews/public`
Публичные отзывы

**Query Parameters:**
- `limit`: число отзывов (default: 50)
- `service`: фильтр по сервису

**Response:**
```json
{
  "success": true,
  "reviews": [
    {
      "_id": "...",
      "user": {
        "firstName": "John",
        "username": "johndoe"
      },
      "rating": 5,
      "text": "Отличный сервис!",
      "createdAt": "2025-01-26T10:00:00.000Z"
    }
  ]
}
```

#### POST `/api/reviews`
Создать отзыв

**Request:**
```json
{
  "rating": 5,
  "text": "Отличный сервис!",
  "service": "kling-elements"
}
```

**Response:**
```json
{
  "success": true,
  "review": {
    "_id": "...",
    "rating": 5,
    "isApproved": true
  }
}
```

#### PUT `/api/reviews/:id`
Обновить отзыв (только админ)

#### DELETE `/api/reviews/:id`
Удалить отзыв (только админ)

## 🗄️ База данных (MongoDB)

### User Model
```javascript
{
  telegramId: {
    type: Number,
    required: true,
    unique: true,
    index: true
  },
  username: String,
  firstName: String,
  lastName: String,
  balance: {
    type: Number,
    default: 1000  // Стартовый баланс
  },
  registeredAt: {
    type: Date,
    default: Date.now
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}
```

### Transaction Model
```javascript
{
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['topup', 'charge'],
    required: true
  },
  amount: Number,  // + для пополнения, - для списания
  balance: Number,  // Баланс после транзакции
  service: String,  // 'kling-elements', 'flux-kontext'
  description: String,
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}
```

### Review Model
```javascript
{
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  text: {
    type: String,
    maxlength: 500
  },
  service: String,
  isApproved: {
    type: Boolean,
    default: false  // true если rating >= 4
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}
```

## 🔐 Аутентификация

### Telegram Mode
В Telegram режиме все запросы проходят через `telegramAuthMiddleware`:

1. Frontend отправляет `X-Telegram-Init-Data` заголовок
2. Middleware валидирует подпись через HMAC-SHA256
3. Извлекает данные пользователя
4. Автоматически создает/обновляет запись в БД
5. Прикрепляет `req.telegramUser`

**Пример проверки:**
```javascript
const initData = req.headers['x-telegram-init-data'];
const hash = extractHash(initData);

const secretKey = crypto
  .createHmac('sha256', 'WebAppData')
  .update(BOT_TOKEN)
  .digest();

const computedHash = crypto
  .createHmac('sha256', secretKey)
  .update(dataCheckString)
  .digest('hex');

if (computedHash === hash) {
  // Валидно!
}
```

### Standalone Mode
Для разработки использует тестового пользователя из `STANDALONE_USER_ID`.

## 🚀 PM2 Deployment

### ecosystem.config.js

```javascript
module.exports = {
  apps: [{
    name: 'living-photo-backend',
    script: './server.js',
    cwd: '/var/www/backend',
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    watch: false,  // true для dev
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: '/var/www/backend/logs/pm2-error.log',
    out_file: '/var/www/backend/logs/pm2-out.log',
    log_file: '/var/www/backend/logs/pm2-combined.log',
    time: true
  }]
};
```

### PM2 команды

```bash
# Запуск
pm2 start ecosystem.config.js

# Статус
pm2 status
pm2 list

# Логи
pm2 logs
pm2 logs --lines 100
pm2 logs --err  # Только ошибки

# Мониторинг
pm2 monit

# Перезапуск
pm2 restart living-photo-backend
pm2 restart all

# Остановка
pm2 stop living-photo-backend
pm2 delete living-photo-backend

# Автозапуск при перезагрузке
pm2 startup
pm2 save

# Обновление после git pull
pm2 restart all --update-env
```

## 🔧 Scripts

```json
{
  "start": "node server.js",
  "dev": "nodemon server.js",
  "dev:standalone": "set APP_MODE=standalone&& nodemon server.js",
  "dev:telegram": "set APP_MODE=telegram&& nodemon server.js",
  "test-bot": "node test-bot.js"
}
```

## 📊 Мониторинг и логи

### PM2 Logs
```bash
# Все логи
pm2 logs

# Только ошибки
pm2 logs --err

# Последние 100 строк
pm2 logs --lines 100

# Следить в реальном времени
pm2 logs --raw
```

### Application Logs
Backend логирует:
- ✅ Telegram аутентификацию
- ✅ API запросы
- ✅ GenAPI вызовы
- ✅ Ошибки обработки
- ✅ CORS блокировки

**Пример логов:**
```
🔐 Auth Middleware (Mode: telegram)
📍 Path: POST /api/ai/kling-elements
📥 Получен initData (первые 50 символов): query_id=...
✅ Аутентификация успешна: {id: 123456, username: 'johndoe'}
📤 Отправка в GenAPI Kling Elements...
✅ Ответ от GenAPI: {status: 'starting', request_id: 'abc123'}
⏳ Задача в обработке, используем long-polling...
✅ Генерация завершена успешно!
```

## 🐛 Troubleshooting

### Ошибка: Cannot find module './routes/ai.routes'
```bash
# Проверьте структуру
ls -la src/routes/

# Переустановите зависимости
rm -rf node_modules package-lock.json
npm install
```

### Ошибка: MongoDB connection failed
```bash
# Проверьте MongoDB
sudo systemctl status mongodb
mongosh

# Проверьте MONGODB_URI в .env
echo $MONGODB_URI
```

### Ошибка: Telegram bot not responding
```bash
# Проверьте токен
npm run test-bot

# Проверьте что бот запущен
pm2 logs | grep "Бот успешно подключен"

# Проверьте polling
curl https://api.telegram.org/bot<TOKEN>/getUpdates
```

### Ошибка: 401 Unauthorized в API
```bash
# Проверьте что APP_MODE правильный
echo $APP_MODE

# Проверьте что frontend отправляет initData
# В браузере: DevTools → Network → Headers → Request Headers
# Должен быть: X-Telegram-Init-Data: ...

# Проверьте логи аутентификации
pm2 logs | grep "Auth Middleware"
```

### High memory usage
```bash
# Проверьте использование памяти
pm2 status

# Перезапустите если > 1GB
pm2 restart all

# Увеличьте лимит в ecosystem.config.js
max_memory_restart: '2G'
```

## 📚 Дополнительная документация

- [API Documentation](../docs/API.md)
- [Deployment Guide](../docs/DEPLOYMENT.md)
- [Bot Troubleshooting](../BOT_TROUBLESHOOTING.md)
- [Telegram Setup](../TELEGRAM_MODE_TESTING.md)

## 🔗 Полезные ссылки

- [Express.js](https://expressjs.com/)
- [MongoDB](https://www.mongodb.com/)
- [Mongoose](https://mongoosejs.com/)
- [PM2](https://pm2.keymetrics.io/)
- [Telegram Bot API](https://core.telegram.org/bots/api)
- [GenAPI](https://gen-api.ru/)

---

Made with ❤️ for Telegram
