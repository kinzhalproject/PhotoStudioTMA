# 🤖 Telegram Mini App - AI Models

Полное руководство по установке, настройке и использованию Telegram Mini App с AI моделями.

---

## 📑 Содержание

1. [Описание проекта](#описание-проекта)
2. [Требования](#требования)
3. [Установка](#установка)
4. [Настройка](#настройка)
5. [Запуск](#запуск)
6. [Использование](#использование)
7. [API Модели](#api-модели)
8. [Решение проблем](#решение-проблем)
9. [FAQ](#faq)

---

## 📖 Описание проекта

Telegram Mini App для работы с AI моделями генерации и обработки изображений/видео.

### Доступные модели:

1. **🎬 Kling Elements** - Генерация видео из изображений (5 или 10 сек, несколько изображений)
2. **🎥 Kling v2.1** - Генерация видео из изображений (5 или 10 сек, одно изображение, CFG Scale)
3. **✨ Real ESRGAN** - Улучшение качества и разрешения изображений
4. **🎨 Flux Kontext** - Редактирование изображений с AI
5. **📸 Photo Restoration** - Восстановление старых фотографий

### Режимы работы:

- **Standalone** - обычный веб-сайт (для разработки и тестирования)
- **Telegram** - Telegram Mini App (для продакшена)

---

## ⚙️ Требования

### Обязательно:

- **Node.js** v18+ ([скачать](https://nodejs.org/))
- **npm** v9+ (идёт с Node.js)
- **Git** ([скачать](https://git-scm.com/))

### API ключи:

1. **GenAPI** - для Kling Elements, Kling v2.1, Real ESRGAN, Flux Kontext
   - Регистрация: https://gen-api.ru/
   - Пополните баланс (от 100₽)

2. **VseGPT** - для Photo Restoration
   - Регистрация: https://vsegpt.ru/
   - Получите API ключ

3. **Telegram Bot Token** (только для Telegram режима)
   - Создайте бота через [@BotFather](https://t.me/BotFather)

---

## 📥 Установка

### 1. Клонирование репозитория

```bash
git clone <your-repo-url>
cd tg-miniapp
```

### 2. Установка зависимостей

#### Вариант 1: Установка всего (рекомендуется)
```bash
npm install
```

#### Вариант 2: Установка по отдельности
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Проверка установки

```bash
# Проверка версии Node.js
node --version
# Должно быть v18.0.0 или выше

# Проверка версии npm
npm --version
# Должно быть 9.0.0 или выше
```

---

## 🔧 Настройка

### 1. Backend Environment Variables

Создайте файл `backend/.env`:

```env
# Режим работы: standalone или telegram
APP_MODE=standalone

# API ключи
GENAPI_KEY=your_genapi_key_here
VSEGPT_KEY=your_vsegpt_key_here

# Telegram Bot (только для APP_MODE=telegram)
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here

# Server settings
PORT=5000
CORS_ORIGIN=http://localhost:3000,http://localhost:3001

# Node environment
NODE_ENV=development
```

### 2. Frontend Environment Variables

Создайте файл `frontend/.env`:

```env
# Режим работы: standalone или telegram
REACT_APP_MODE=standalone

# Backend API URL
REACT_APP_API_URL=http://localhost:5000
```

### 3. Получение API ключей

#### GenAPI:
1. Зарегистрируйтесь на https://gen-api.ru/
2. Пополните баланс (от 100₽)
3. Скопируйте API ключ из личного кабинета
4. Вставьте в `backend/.env` как `GENAPI_KEY`

#### VseGPT:
1. Зарегистрируйтесь на https://vsegpt.ru/
2. Создайте API ключ
3. Вставьте в `backend/.env` как `VSEGPT_KEY`

#### Telegram Bot (опционально):
1. Откройте [@BotFather](https://t.me/BotFather)
2. Отправьте `/newbot`
3. Следуйте инструкциям
4. Скопируйте токен
5. Вставьте в `backend/.env` как `TELEGRAM_BOT_TOKEN`

---

## 🚀 Запуск

### Способ 1: Запуск всего одной командой (рекомендуется)

#### Standalone режим (веб-сайт):
```bash
npm start
```

#### Telegram режим:
```bash
npm run start:telegram
```

### Способ 2: Запуск через batch файлы (Windows)

#### Standalone:
```cmd
start-standalone.bat
```

#### Telegram:
```cmd
start-telegram.bat
```

### Способ 3: Запуск по отдельности

#### Backend:
```bash
cd backend
npm start
```

#### Frontend:
```bash
cd frontend
npm start
```

### После запуска:

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000
- **API Docs:** http://localhost:5000/api/ai

---

## 🎯 Использование

### Standalone режим (веб-сайт)

1. Откройте http://localhost:3000
2. Увидите 5 карточек моделей
3. Выберите нужную модель
4. Загрузите изображение(я)
5. Настройте параметры
6. Нажмите кнопку генерации
7. Дождитесь результата (2-5 минут для видео)

### Telegram режим

1. Настройте `.env` файлы с `APP_MODE=telegram` и `REACT_APP_MODE=telegram`
2. Добавьте `TELEGRAM_BOT_TOKEN`
3. Запустите сервер
4. Откройте бота в Telegram
5. Запустите Mini App

---

## 🤖 API Модели

### 1. Kling Elements

**Описание:** Генерация видео из нескольких изображений

**Endpoint:** `POST /api/ai/kling-elements`

**Параметры:**
```javascript
{
  images: File[],           // 1-5 изображений
  prompt: string,           // Описание видео
  duration: 5 | 10,        // Длительность (секунды)
  aspectRatio: string,     // '16:9', '9:16', '1:1'
  negativePrompt: string,  // Негативный промпт
  translateInput: boolean, // Автоперевод
  model: 'standard' | 'pro' // Модель
}
```

**Цена:** Standard: 45₽, Pro: 95₽

**Время:** 2-5 минут

### 2. Kling v2.1

**Описание:** Генерация видео из одного изображения с CFG Scale

**Endpoint:** `POST /api/ai/kling-v2`

**Параметры:**
```javascript
{
  images: File,             // Одно изображение
  prompt: string,           // Описание видео
  duration: 5 | 10,        // Только 5 или 10!
  aspectRatio: string,     // '16:9', '9:16', '1:1'
  negativePrompt: string,  // Негативный промпт
  translateInput: boolean, // Автоперевод
  model: 'standard' | 'pro' | 'master', // Модель
  cfgScale: number         // 0-2 (влияние промпта)
}
```

**Цена:** Standard: ~45₽, Pro: ~95₽

**Время:** 2-5 минут

**⚠️ ВАЖНО:** Duration должен быть **строго 5 или 10 секунд**!

### 3. Real ESRGAN

**Описание:** Улучшение качества и разрешения изображений

**Endpoint:** `POST /api/ai/real-esrgan`

**Параметры:**
```javascript
{
  image: File,              // Изображение
  scale: 2 | 4,            // Масштаб увеличения
  face: boolean,           // Улучшение лиц
  model: string            // Модель ESRGAN
}
```

**Цена:** ~2₽

**Время:** 5-15 секунд

### 4. Flux Kontext

**Описание:** Редактирование изображений с AI

**Endpoint:** `POST /api/ai/flux-kontext`

**Параметры:**
```javascript
{
  images: File[],           // 1-5 изображений
  prompt: string,           // Что изменить
  model: 'max' | 'standard', // Модель
  guidanceScale: number,   // 0-10 (точность)
  numImages: 1-4,          // Количество результатов
  outputFormat: string,    // 'jpeg', 'png', 'webp'
  safetyTolerance: 0-6,    // Уровень безопасности
  translateInput: boolean  // Автоперевод
}
```

**Цена:** Зависит от параметров

**Время:** 30-60 секунд

### 5. Photo Restoration

**Описание:** Восстановление старых фотографий

**Endpoint:** `POST /api/ai/photo-restoration`

**Параметры:**
```javascript
{
  image: File,              // Изображение
  prompt: string            // Промпт (опционально)
}
```

**Цена:** ~VseGPT API

**Время:** 10-30 секунд

---

## 🛠️ Решение проблем

### 1. Ошибка: "Cannot find module"

**Причина:** Не установлены зависимости

**Решение:**
```bash
# Удалите node_modules
rm -rf node_modules backend/node_modules frontend/node_modules

# Удалите lock файлы
rm package-lock.json backend/package-lock.json frontend/package-lock.json

# Переустановите
npm install
cd backend && npm install
cd ../frontend && npm install
```

### 2. Ошибка: "Port 3000 is already in use"

**Причина:** Порт занят другим процессом

**Решение (Windows):**
```cmd
# Найти процесс
netstat -ano | findstr :3000

# Убить процесс (замените PID на номер из предыдущей команды)
taskkill /PID <PID> /F
```

**Решение (Linux/Mac):**
```bash
# Найти и убить процесс
lsof -ti:3000 | xargs kill -9
```

### 3. Ошибка: "CORS policy blocked"

**Причина:** Неправильные настройки CORS

**Решение:**
1. Проверьте `backend/.env`:
   ```env
   CORS_ORIGIN=http://localhost:3000,http://localhost:3001
   ```
2. Перезапустите backend

### 4. Ошибка: "Invalid API key"

**Причина:** Неправильный API ключ

**Решение:**
1. Проверьте ключ в `backend/.env`
2. Убедитесь что нет пробелов
3. Проверьте баланс на сайте API провайдера

### 5. Ошибка: "Duration validation failed" (Kling v2.1)

**Причина:** GenAPI Kling v2.1 принимает только 5 или 10 секунд

**Решение:**
- Используйте **только 5 или 10 секунд**
- Backend автоматически округляет, но лучше выбрать правильно

### 6. Ошибка: "Request timeout"

**Причина:** Генерация занимает слишком много времени

**Решение:**
- Это нормально для видео (2-5 минут)
- Не закрывайте страницу
- Проверьте результат на сайте GenAPI: https://gen-api.ru/account/requests

### 7. Ошибка: "File too large"

**Причина:** Файл превышает лимит (10MB)

**Решение:**
- Сожмите изображение
- Используйте формат JPEG вместо PNG
- Максимальный размер: 10MB

### 8. Ошибка: "Insufficient balance"

**Причина:** Недостаточно средств на балансе API

**Решение:**
1. Проверьте баланс: https://gen-api.ru/account
2. Пополните баланс
3. Попробуйте снова

### 9. Backend не запускается

**Причина:** Отсутствует файл `.env`

**Решение:**
```bash
cd backend
cp .env.example .env
# Отредактируйте .env и добавьте API ключи
```

### 10. Frontend показывает белый экран

**Причина:** Ошибка JavaScript

**Решение:**
1. Откройте консоль браузера (F12)
2. Посмотрите ошибки
3. Проверьте что backend запущен
4. Проверьте `REACT_APP_API_URL` в `frontend/.env`

---

## ❓ FAQ

### Q: Можно ли использовать без Telegram?
**A:** Да! Используйте standalone режим - это обычный веб-сайт.

### Q: Сколько стоит генерация?
**A:** 
- Kling Elements Standard: 45₽
- Kling Elements Pro: 95₽
- Kling v2.1 Standard: ~45₽
- Real ESRGAN: ~2₽
- Flux Kontext: зависит от параметров
- Photo Restoration: VseGPT тарифы

### Q: Как долго генерируется видео?
**A:** 2-5 минут для Kling моделей, 10-60 секунд для изображений.

### Q: Можно ли отменить генерацию?
**A:** Нет, после отправки запроса деньги списываются. Но можно закрыть страницу - результат появится на сайте GenAPI.

### Q: Поддерживаются ли другие форматы?
**A:** 
- Изображения: JPEG, PNG, WebP
- Видео: MP4 (результат)

### Q: Как проверить статус генерации?
**A:** 
1. Дождитесь завершения (long-polling)
2. Или проверьте на https://gen-api.ru/account/requests

### Q: Почему Kling v2.1 не принимает 7 секунд?
**A:** GenAPI Kling v2.1 поддерживает только 5 или 10 секунд. Выбирайте из этих двух значений.

### Q: Можно ли использовать свой домен?
**A:** Да! Измените `CORS_ORIGIN` в `backend/.env` и `REACT_APP_API_URL` в `frontend/.env`.

### Q: Как деплоить в продакшн?
**A:**
1. Измените `.env` файлы на production значения
2. Соберите frontend: `cd frontend && npm run build`
3. Разместите на хостинге (Heroku, Vercel, DigitalOcean)
4. Настройте домен и SSL

### Q: Есть ли лимиты на количество запросов?
**A:** Лимиты устанавливаются API провайдерами (GenAPI, VseGPT). Проверьте их документацию.

---

## 📚 Дополнительные ресурсы

### Документация API:
- GenAPI: https://gen-api.ru/docs
- VseGPT: https://vsegpt.ru/docs
- Telegram Bot API: https://core.telegram.org/bots/api

### Полезные ссылки:
- Node.js: https://nodejs.org/
- React: https://react.dev/
- Express: https://expressjs.com/
- Axios: https://axios-http.com/

---

## 📝 Структура проекта

```
tg-miniapp/
├── backend/                    # Backend сервер
│   ├── src/
│   │   ├── config/            # Конфигурация
│   │   ├── controllers/       # Контроллеры API
│   │   ├── middleware/        # Middleware (upload, etc)
│   │   ├── routes/           # API роуты
│   │   ├── services/         # Сервисы (GenAPI, VseGPT)
│   │   ├── app.js            # Express app
│   │   └── telegram-bot.js   # Telegram bot
│   ├── uploads/              # Временные файлы
│   ├── .env                  # Environment variables
│   ├── package.json
│   └── server.js             # Entry point
│
├── frontend/                  # Frontend React app
│   ├── public/
│   ├── src/
│   │   ├── components/       # React компоненты
│   │   │   ├── KlingElements.jsx
│   │   │   ├── KlingV2.jsx
│   │   │   ├── RealESRGAN.jsx
│   │   │   ├── FluxKontext.jsx
│   │   │   ├── PhotoRestoration.jsx
│   │   │   └── ModelSelector.jsx
│   │   ├── services/         # API сервисы
│   │   ├── App.jsx           # Main app
│   │   ├── App.css           # Styles
│   │   └── index.js          # Entry point
│   ├── .env                  # Environment variables
│   └── package.json
│
├── start-all.js              # Launcher script
├── start-standalone.bat      # Windows launcher (standalone)
├── start-telegram.bat        # Windows launcher (telegram)
├── package.json              # Root package.json
└── README.md                 # Эта документация
```

---

## 🤝 Поддержка

Если у вас возникли проблемы:

1. Проверьте раздел [Решение проблем](#решение-проблем)
2. Посмотрите [FAQ](#faq)
3. Проверьте логи в консоли браузера (F12) и терминале
4. Создайте Issue в репозитории

---

## 📄 Лицензия

MIT License - свободно используйте в своих проектах!

---

## 🎉 Готово!

Теперь у вас есть полное руководство по работе с проектом!

**Быстрый старт:**
```bash
npm install
npm start
```

**Откройте:** http://localhost:3000

**Наслаждайтесь AI моделями!** 🚀
