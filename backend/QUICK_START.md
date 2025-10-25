# 🚀 БЫСТРЫЙ СТАРТ

## 1️⃣ Установите MongoDB

### Windows
Скачайте и установите: https://www.mongodb.com/try/download/community

### macOS
```bash
brew install mongodb-community
brew services start mongodb-community
```

### Linux (Ubuntu)
```bash
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt-get update && sudo apt-get install -y mongodb-org
sudo systemctl start mongod
```

---

## 2️⃣ Настройте проект

```bash
cd backend
npm install
```

Создайте файл `.env`:
```env
APP_MODE=standalone
MONGODB_URI=mongodb://localhost:27017/tg_miniapp
GENAPI_KEY=your_genapi_key_here
PORT=5000
```

---

## 3️⃣ Запустите сервер

```bash
npm run dev:standalone
```

При успешном запуске вы увидите:
```
✅ MongoDB успешно подключена
🚀 Сервер запущен на порту 5000
💰 Тестовый пользователь создан с балансом 1000
```

---

## 4️⃣ Проверьте работу

Откройте браузер: http://localhost:5000/api/info

Или используйте Postman для тестирования API.

---

## 📊 Структура БД

```
backend/
├── src/
│   ├── config/
│   │   ├── database.js      ← MongoDB подключение
│   │   └── telegram.js
│   ├── models/
│   │   ├── User.js          ← Пользователи (баланс, статистика)
│   │   ├── Transaction.js   ← Транзакции (история платежей)
│   │   └── Review.js        ← Отзывы
│   ├── middleware/
│   │   ├── user.middleware.js    ← Создание пользователей, проверка баланса
│   │   ├── telegramAuth.js
│   │   └── upload.middleware.js
│   ├── services/
│   │   ├── pricing.service.js    ← Управление ценами
│   │   └── genapi.service.js
│   ├── controllers/
│   │   └── ai.controller.js      ← Списание баланса при использовании AI
│   └── routes/
│       └── ai.routes.js
├── .env.example
├── DATABASE_STRUCTURE.md        ← Полная документация БД
├── MONGODB_SETUP.md             ← Инструкции по установке
└── DATABASE_INTEGRATION_SUMMARY.md  ← Что было сделано
```

---

## ✅ Что работает сейчас

- ✅ MongoDB подключена (локально или облако)
- ✅ Автоматическое создание пользователей
- ✅ Проверка баланса перед AI запросами
- ✅ Списание средств при использовании
- ✅ История всех транзакций
- ✅ Система отзывов с модерацией
- ✅ Standalone режим (тестовый пользователь с балансом 1000)
- ✅ Telegram режим (реальные пользователи)

---

## 🎯 API Endpoints

### AI Генерация (с списанием баланса)

**POST** `/api/ai/kling-elements`
- Генерация видео из изображений
- Стоимость: 50₽ + 10₽ за каждое доп. изображение

**POST** `/api/ai/flux-kontext`
- Редактирование изображений
- Стоимость: 30₽ + 5₽ за изображение + 10₽ за выходное изображение

**GET** `/api/ai/status/:requestId`
- Проверка статуса задачи

---

## 💰 Цены (настраиваются в pricing.service.js)

### Kling Elements
- Базовая цена: 50₽
- За каждое изображение (после первого): +10₽
- Длительность 10 сек: +20₽

### Flux Kontext
- Базовая цена: 30₽
- За каждое изображение (после первого): +5₽
- За выходное изображение: +10₽

---

## 🔧 Режимы работы

### Standalone (для разработки)
```bash
npm run dev:standalone
```
- Тестовый пользователь (ID: 999999999)
- Баланс: 1000₽ + 500₽ бонусов
- Telegram auth отключен

### Telegram (для продакшена)
```bash
npm run dev:telegram
```
- Реальные пользователи из Telegram
- Проверка Telegram initData
- Автоматическое создание аккаунтов

---

## 📖 Документация

1. **DATABASE_STRUCTURE.md** - Полная структура БД
2. **MONGODB_SETUP.md** - Установка и настройка
3. **DATABASE_INTEGRATION_SUMMARY.md** - Итоги интеграции

---

## 🆘 Проблемы?

### MongoDB не запускается
```bash
# Windows
net start MongoDB

# macOS
brew services restart mongodb-community

# Linux
sudo systemctl restart mongod
```

### Ошибка подключения
Проверьте `.env`:
```env
MONGODB_URI=mongodb://localhost:27017/tg_miniapp
```

Проверьте MongoDB:
```bash
mongosh --eval "db.adminCommand('ping')"
```

---

## 🎓 Готово!

База данных настроена и готова к использованию. Теперь при каждом AI запросе:

1. Проверяется баланс пользователя
2. Рассчитывается стоимость операции
3. Списываются средства
4. Создается запись в транзакциях
5. Обновляется статистика

**Удачи! 🚀**
