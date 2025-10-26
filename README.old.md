# 🎬 Живое фото AI - Telegram Mini App

Telegram Mini App для создания живых фото и видео из изображений с помощью искусственного интеллекта.

[![Telegram](https://img.shields.io/badge/Telegram-Mini%20App-blue?logo=telegram)](https://t.me/imgcreateaibot)
[![Node.js](https://img.shields.io/badge/Node.js-16+-green?logo=node.js)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-6.0+-green?logo=mongodb)](https://www.mongodb.com/)
[![React](https://img.shields.io/badge/React-18+-blue?logo=react)](https://reactjs.org/)
[![PM2](https://img.shields.io/badge/PM2-Runtime-purple?logo=pm2)](https://pm2.keymetrics.io/)

---

## 📋 Описание

Приложение для превращения статичных фотографий в живые видео и редактирования изображений через AI. Работает как Telegram Mini App с интеграцией GenAPI.

**� Функции:**
- 🎬 Генерация видео из фото (Kling Elements) — 135₽
- 🖼️ AI редактирование изображений (Flux Kontext) — 65₽
- 💰 Система балансов и транзакций
- ⭐ Отзывы и рейтинги
- � История операций

**🔧 Технологии:**
- **Backend:** Express.js, MongoDB, Mongoose, Telegram Bot API
- **Frontend:** React 18, Axios, Telegram WebApp SDK
- **AI:** GenAPI (Kling Elements, Flux Kontext)
- **Production:** PM2, Nginx, SSL

---

## 🏗️ Архитектура

```
tg-miniapp/
├── backend/              # Express API сервер
│   ├── src/
│   │   ├── routes/       # API маршруты
│   │   ├── controllers/  # Бизнес-логика
│   │   ├── models/       # MongoDB модели
│   │   ├── middleware/   # Telegram auth, upload
│   │   ├── services/     # GenAPI интеграция
│   │   ├── config/       # Конфигурация
│   │   ├── app.js        # Express приложение
│   │   └── telegram-bot.js  # Telegram Bot
│   ├── server.js         # Точка входа
│   ├── ecosystem.config.js  # PM2 конфигурация
│   └── test-bot.js       # Тест бота
│
├── frontend/             # React приложение
│   ├── src/
│   │   ├── components/   # React компоненты
│   │   ├── services/     # API клиенты
│   │   ├── App.jsx       # Главный компонент
│   │   └── index.js      # Точка входа
│   ├── build/            # Production build
│   └── public/           # Статика
│
└── README.md            # Эта документация
```

---

## 🚀 Быстрый старт

### Требования
- Node.js 16+
- MongoDB 6.0+
- npm или yarn
- PM2 (для production)

```bash

**Backend** (`backend/.env`):# Вариант 1: через npm

```envnpm run start:telegram

APP_MODE=standalone

GENAPI_KEY=your_genapi_key_here# Вариант 2: через bat файл

VSEGPT_KEY=your_vsegpt_key_herestart-telegram.bat

PORT=5000

CORS_ORIGIN=http://localhost:3000# Вариант 3: напрямую

NODE_ENV=developmentnode start-all.js telegram

``````



**Frontend** (`frontend/.env`):**Важно:** Для Telegram режима необходимо:

```env1. Создать бота через @BotFather

REACT_APP_MODE=standalone2. Добавить токен в `backend/.env`:

REACT_APP_API_URL=http://localhost:5000   ```

```   TELEGRAM_BOT_TOKEN=your_bot_token_here

   ```

### 3. Запуск3. Изменить `APP_MODE=telegram` в `.env` файлах



```bash## ⚙️ Конфигурация

# Запустить в standalone режиме

npm start### Backend (.env)



# Или для Telegram режима```env

npm run start:telegramPORT=5000

```GENAPI_KEY=your_genapi_key

VSEGPT_KEY=your_vsegpt_key

Откройте http://localhost:3000NODE_ENV=development



---# Режим работы

APP_MODE=standalone  # или telegram

## 📖 Документация

# Только для Telegram режима

📚 **[Полное руководство](COMPLETE_GUIDE.md)** - установка, настройка, использование, решение проблемTELEGRAM_BOT_TOKEN=your_bot_token

MINI_APP_URL=http://localhost:3000

### Основные разделы:```



- [Требования и установка](COMPLETE_GUIDE.md#требования)### Frontend (.env)

- [Настройка API ключей](COMPLETE_GUIDE.md#настройка)

- [Запуск проекта](COMPLETE_GUIDE.md#запуск)```env

- [Использование моделей](COMPLETE_GUIDE.md#api-модели)REACT_APP_API_URL=http://localhost:5000

- [Решение проблем](COMPLETE_GUIDE.md#решение-проблем)REACT_APP_TELEGRAM_BOT_NAME=your_bot_name

- [FAQ](COMPLETE_GUIDE.md#faq)

# Режим работы

---REACT_APP_MODE=standalone  # или telegram

```

## 🏗️ Структура проекта

## 🔧 Разработка

```

tg-miniapp/### Запуск отдельно

├── backend/                 # Node.js + Express сервер

│   ├── src/```bash

│   │   ├── config/         # Конфигурация# Только backend

│   │   ├── controllers/    # API контроллерыnpm run backend

│   │   ├── middleware/     # Middleware (upload)

│   │   ├── routes/         # API роуты# Только frontend

│   │   ├── services/       # GenAPI, VseGPT сервисыnpm run frontend

│   │   ├── app.js```

│   │   └── telegram-bot.js

│   ├── uploads/            # Временные файлы### Структура проекта

│   ├── .env.example

│   └── package.json```

│tg-miniapp/

├── frontend/               # React 19 приложение├── backend/              # Express API сервер

│   ├── src/│   ├── src/

│   │   ├── components/    # React компоненты моделей│   │   ├── controllers/  # AI контроллеры

│   │   ├── services/      # API клиент│   │   ├── services/     # GenAPI и VseGPT сервисы

│   │   ├── App.jsx│   │   ├── routes/       # API маршруты

│   │   └── index.js│   │   └── middleware/   # Multer загрузка

│   ├── .env.example│   └── .env

│   └── package.json├── frontend/            # React приложение

││   ├── src/

├── start-all.js           # Launcher скрипт│   │   ├── components/  # UI компоненты

├── COMPLETE_GUIDE.md      # Полная документация│   │   └── services/    # API клиент

└── README.md              # Этот файл│   └── .env

```└── start-all.js        # Главный запускающий скрипт

```

---

## 📝 API Endpoints

## 🔑 API ключи

- `POST /api/ai/real-esrgan` - Улучшение качества изображений

Для работы приложения необходимы API ключи:- `POST /api/ai/kling-elements` - Генерация видео

- `POST /api/ai/photo-restoration` - Восстановление фотографий

1. **GenAPI** (Kling, Real ESRGAN, Flux Kontext)- `GET /api/ai/status/:requestId` - Проверка статуса задачи

   - Регистрация: https://gen-api.ru/- `GET /health` - Health check

   - Минимальный баланс: 100₽- `GET /api/info` - Информация о приложении



2. **VseGPT** (Photo Restoration)## 🎨 Технологии

   - Регистрация: https://vsegpt.ru/

   - Получите API ключ в личном кабинете**Frontend:**

- React 19

3. **Telegram Bot Token** (только для Telegram режима)- Telegram Web App SDK (для Telegram режима)

   - Создайте бота: [@BotFather](https://t.me/BotFather)- Axios



---**Backend:**

- Node.js

## 💰 Стоимость генерации- Express 5

- Multer (загрузка файлов)

| Модель | Стоимость | Время |- GenAPI (Real ESRGAN, Kling Elements)

|--------|-----------|-------|- VseGPT (Photo Restoration)

| Kling Elements Standard | 45₽ | 2-5 мин |

| Kling Elements Pro | 95₽ | 2-5 мин |## 📱 Telegram Mini App

| Kling v2.1 Standard | ~45₽ | 2-5 мин |

| Kling v2.1 Pro | ~95₽ | 2-5 мин |Для использования в Telegram:

| Real ESRGAN | ~2₽ | 5-15 сек |

| Flux Kontext | Зависит от параметров | 30-60 сек |1. Создайте бота через @BotFather

| Photo Restoration | VseGPT тарифы | 10-30 сек |2. Получите токен

3. Добавьте токен в `.env`

---4. Запустите в Telegram режиме

5. Откройте бота и используйте команду `/start`

## ⚠️ Важные замечания

## 🔐 Безопасность

### Kling v2.1 Duration:

⚠️ **GenAPI Kling v2.1 поддерживает только 5 или 10 секунд!**- Ограничение размера файлов: 10MB

- Поддерживаемые форматы: JPG, PNG, WEBP

Не пытайтесь использовать другие значения (1, 2, 3, 7, 8, 9) - API вернёт ошибку валидации.- CORS настроен для локальной разработки



### Загрузка файлов:## 📄 Лицензия

- Максимальный размер: **10 MB**

- Поддерживаемые форматы: **JPEG, PNG, WebP**ISC

- Kling Elements: до 5 изображений

- Flux Kontext: до 5 изображений## 🤝 Поддержка

- Остальные модели: 1 изображение

Если возникли вопросы или проблемы, создайте Issue в репозитории.

---

## 🛠️ Технологии

**Backend:**
- Node.js 18+
- Express 5
- Multer (загрузка файлов)
- Axios (HTTP клиент)
- Node-Telegram-Bot-API

**Frontend:**
- React 19
- Axios
- CSS3 (современный UI)

**APIs:**
- GenAPI (Kling, ESRGAN, Flux)
- VseGPT (Photo Restoration)
- Telegram Bot API

---

## 🐛 Решение проблем

### "Cannot find module"
```bash
rm -rf node_modules backend/node_modules frontend/node_modules
npm install
```

### "Port already in use"
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill -9
```

### "Invalid API key"
- Проверьте `.env` файлы
- Убедитесь что ключ без пробелов
- Проверьте баланс на сайте провайдера

📚 Больше решений в [COMPLETE_GUIDE.md](COMPLETE_GUIDE.md#решение-проблем)

---

## 📝 Режимы работы

### Standalone (веб-сайт)
```bash
npm start
```
Обычный веб-сайт для разработки и тестирования

### Telegram Mini App
```bash
npm run start:telegram
```
Интеграция с Telegram ботом

---

## 🤝 Участие в разработке

1. Fork репозитория
2. Создайте feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit изменения (`git commit -m 'Add some AmazingFeature'`)
4. Push в branch (`git push origin feature/AmazingFeature`)
5. Откройте Pull Request

---

## 📄 Лицензия

Этот проект распространяется под лицензией MIT. Смотрите файл `LICENSE` для деталей.

---

## 📞 Поддержка

- 📖 [Полная документация](COMPLETE_GUIDE.md)
- 🐛 [Создать Issue](https://github.com/your-username/tg-miniapp/issues)
- 💬 [Discussions](https://github.com/your-username/tg-miniapp/discussions)

---

## 🌟 Roadmap

- [ ] Добавить больше AI моделей
- [ ] Поддержка batch обработки
- [ ] История генераций
- [ ] Улучшенный UI/UX
- [ ] Мобильная оптимизация
- [ ] Система уведомлений
- [ ] Интеграция с другими мессенджерами

---

## 🙏 Благодарности

- [GenAPI](https://gen-api.ru/) - AI модели
- [VseGPT](https://vsegpt.ru/) - Photo Restoration
- [Telegram](https://telegram.org/) - Платформа Mini Apps
- [React](https://react.dev/) - UI фреймворк

---

<div align="center">

**Сделано с ❤️ для AI энтузиастов**

[⭐ Star на GitHub](https://github.com/your-username/tg-miniapp) | [🐛 Сообщить об ошибке](https://github.com/your-username/tg-miniapp/issues) | [💡 Предложить идею](https://github.com/your-username/tg-miniapp/discussions)

</div>
