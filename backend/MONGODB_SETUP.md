# 🚀 Инструкция по запуску с MongoDB

## 📋 Предварительные требования

### 1. Установите MongoDB

**Windows:**
- Скачайте [MongoDB Community Edition](https://www.mongodb.com/try/download/community)
- Установите как службу Windows
- MongoDB будет автоматически запускаться при старте системы

**macOS:**
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

**Linux:**
```bash
# Ubuntu/Debian
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
```

### 2. Проверьте подключение к MongoDB

```bash
# Откройте Mongo Shell
mongosh

# Или проверьте, запущен ли сервис
# Windows:
sc query MongoDB

# macOS/Linux:
ps aux | grep mongod
```

---

## ⚙️ Настройка проекта

### 1. Установите зависимости

```bash
cd backend
npm install
```

### 2. Создайте файл `.env`

Скопируйте `.env.example` в `.env`:

```bash
cp .env.example .env
```

**Для локальной разработки (standalone режим):**

```env
# Режим работы
APP_MODE=standalone

# MongoDB
MONGODB_URI=mongodb://localhost:27017/tg_miniapp

# API ключи
GENAPI_KEY=your_genapi_key_here

# Порт
PORT=5000
```

**Для Telegram режима:**

```env
# Режим работы
APP_MODE=telegram

# MongoDB (локальная или облачная)
MONGODB_URI=mongodb://localhost:27017/tg_miniapp

# Telegram
TELEGRAM_BOT_TOKEN=your_bot_token_here
MINI_APP_URL=https://your-domain.com
TELEGRAM_SUPPORT_BOT=your_support_bot_username

# API ключи
GENAPI_KEY=your_genapi_key_here

# Администраторы
ADMIN_TELEGRAM_IDS=123456789,987654321
```

---

## 🎮 Запуск приложения

### Режим разработки (standalone)

```bash
npm run dev:standalone
```

Или с nodemon:
```bash
npm run dev
```

### Telegram режим

```bash
npm run dev:telegram
```

### Production запуск

```bash
npm start
```

---

## 🧪 Проверка работы

### 1. Проверьте логи сервера

При успешном запуске вы должны увидеть:

```
🔌 Подключение к MongoDB...
📍 URI: mongodb://***:***@localhost:27017
✅ MongoDB успешно подключена
📊 База данных: tg_miniapp
🔨 Создание индексов для коллекций...
✅ Индексы успешно созданы
==================================================
🚀 Сервер запущен на порту 5000
📱 Режим работы: STANDALONE
🌐 API доступен: http://localhost:5000/api/ai
💾 База данных: tg_miniapp
💻 Standalone режим - Telegram бот отключен
💰 Тестовый пользователь создан с балансом 1000
==================================================
```

### 2. Проверьте базу данных

```bash
# Откройте MongoDB Shell
mongosh

# Переключитесь на базу данных
use tg_miniapp

# Проверьте коллекции
show collections

# Проверьте тестового пользователя (standalone режим)
db.users.find()
```

### 3. Тестовый запрос к API

```bash
# Используйте Postman, Insomnia или curl
curl http://localhost:5000/api/info
```

---

## 📊 Структура базы данных

База данных состоит из 3 коллекций:

1. **users** - Пользователи Telegram
   - Хранит баланс, статистику, профиль

2. **transactions** - Финансовые транзакции
   - История пополнений и списаний
   - Связь с AI запросами

3. **reviews** - Отзывы пользователей
   - Рейтинги и комментарии о сервисах

📖 Подробная документация: [DATABASE_STRUCTURE.md](./DATABASE_STRUCTURE.md)

---

## 🔧 Устранение неполадок

### MongoDB не запускается

**Windows:**
```powershell
# Запустите службу MongoDB
net start MongoDB

# Или через Services (services.msc)
# Найдите "MongoDB Server" и запустите
```

**macOS:**
```bash
brew services restart mongodb-community
```

**Linux:**
```bash
sudo systemctl restart mongod
sudo systemctl status mongod
```

### Ошибка подключения к MongoDB

1. Проверьте, запущен ли MongoDB:
   ```bash
   mongosh --eval "db.adminCommand('ping')"
   ```

2. Проверьте `MONGODB_URI` в `.env`:
   ```env
   MONGODB_URI=mongodb://localhost:27017/tg_miniapp
   ```

3. Проверьте логи MongoDB:
   - **Windows:** `C:\Program Files\MongoDB\Server\6.0\log\mongod.log`
   - **macOS:** `/usr/local/var/log/mongodb/mongo.log`
   - **Linux:** `/var/log/mongodb/mongod.log`

### Ошибки валидации модели

Если при запросах возникают ошибки валидации:

1. Проверьте версию Mongoose в `package.json` (должна быть 8.x)
2. Очистите базу данных и пересоздайте:
   ```bash
   mongosh
   use tg_miniapp
   db.dropDatabase()
   ```
3. Перезапустите сервер

---

## 🌐 Деплой на сервер

### MongoDB Atlas (рекомендуется)

1. Создайте бесплатный кластер на [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Получите connection string
3. Обновите `.env`:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/tg_miniapp?retryWrites=true&w=majority
   ```

### VPS с MongoDB

1. Установите MongoDB на сервер
2. Настройте авторизацию:
   ```bash
   mongosh
   use admin
   db.createUser({
     user: "your_username",
     pwd: "your_password",
     roles: ["readWrite", "dbAdmin"]
   })
   ```
3. Обновите `.env`:
   ```env
   MONGODB_URI=mongodb://your_username:your_password@your-server-ip:27017/tg_miniapp?authSource=admin
   ```

---

## 📚 Дополнительные команды

### Резервное копирование БД

```bash
# Экспорт
mongodump --uri="mongodb://localhost:27017/tg_miniapp" --out=./backup

# Импорт
mongorestore --uri="mongodb://localhost:27017/tg_miniapp" ./backup
```

### Очистка базы данных

```bash
mongosh
use tg_miniapp
db.dropDatabase()
```

### Просмотр данных

```bash
# Пользователи
db.users.find().pretty()

# Транзакции
db.transactions.find().sort({createdAt: -1}).limit(10).pretty()

# Отзывы
db.reviews.find({isPublic: true}).pretty()
```

---

## 🎯 Что дальше?

1. ✅ MongoDB настроена и работает
2. ✅ Модели с валидацией созданы
3. ✅ API интегрировано с БД
4. ✅ Middleware проверяет баланс и создает пользователей

**Следующие шаги:**
- Настройте фронтенд для отображения баланса
- Добавьте систему пополнения баланса
- Настройте Telegram бот для уведомлений
- Добавьте панель администратора

---

## 🆘 Нужна помощь?

- 📖 [MongoDB Documentation](https://docs.mongodb.com/)
- 📖 [Mongoose Documentation](https://mongoosejs.com/)
- 📖 [DATABASE_STRUCTURE.md](./DATABASE_STRUCTURE.md) - Подробная структура БД
