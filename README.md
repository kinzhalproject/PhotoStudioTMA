<div align="center">

# 🎬 ЖивыеФото — AI Photo & Video Generator

### Telegram Mini App для генерации живых фотографий и видео с помощью нейросетей

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://mongodb.com)
[![Telegram](https://img.shields.io/badge/Telegram-Mini_App-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://core.telegram.org/bots/webapps)
[![YooKassa](https://img.shields.io/badge/YooKassa-Payments-8B5CF6?style=for-the-badge&logo=yandex&logoColor=white)](https://yookassa.ru)

![separator](https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=6,11,20&height=120&section=header&text=живые%20фото&fontSize=40&fontColor=fff&animation=twinkling&fontAlignY=35)

</div>

---

## 🌟 О проекте

**ЖивыеФото** — полноценная AI-платформа внутри Telegram. Пользователь открывает Mini App прямо в мессенджере, загружает фото, вводит промпт — и получает профессионально обработанное изображение или видео. Всё это без выхода из Telegram, с оплатой через ЮKassa и защитой от двойной генерации.

```
Пользователь открывает бот → Mini App → загружает фото → платит балансом → AI генерирует → получает результат
```

---

## 💡 Ключевые решения и уникальность

### 🎭 Telegram Mini App — специфика и сложности

Работа внутри Telegram накладывает жёсткие ограничения, которые делают разработку принципиально сложнее обычного веб-приложения:

| Ограничение | Проблема | Решение |
|---|---|---|
| **Контекст окна** | Нет стандартных браузерных API, `window.open()` просто закрывает приложение | Используем `tg.openLink()` и `tg.openTelegramLink()` из SDK |
| **Back Button** | Нельзя использовать `history.back()` — TG перехватывает навигацию | Компонентная навигация через state, `tg.BackButton.onClick()` |
| **Скачивание файлов** | Стандартный `<a download>` не работает в WebView TG | Шеринг через `tg.showPopup()` + fallback на копирование ссылки |
| **Инициализация** | `initData` и `initDataUnsafe` доступны только после `tg.ready()` | DNS prefetch + `tg.expand()` + грacija деградация |
| **Главная кнопка** | `MainButton` перекрывает контент на iOS/Android по-разному | Динамический `padding-bottom` через `tg.viewportHeight` |
| **Тема** | Цвет фона зависит от темы пользователя в TG | CSS переменные `--tg-theme-bg-color` + принудительный dark mode |
| **Viewport** | На мобильных адрес-бар и клавиатура меняют высоту | `tg.onEvent('viewportChanged', ...)` для пересчёта layout |

### 🛡️ Generation Guard — защита от двойной генерации

Одна из главных технических задач — пользователь не должен случайно запустить две генерации одновременно или потерять деньги при перезагрузке страницы:

```javascript
// utils/generationGuard.js — единый реестр активных генераций
const generationGuard = {
  acquireActiveGeneration(userId, service, generationId) {
    // Атомарно блокирует слот: один пользователь = одна генерация
  },
  getActiveGeneration(userId, service) {
    // При перезагрузке восстанавливает состояние из localStorage
  },
  clearActiveGeneration(userId, service, withRefund) {
    // Освобождает слот + опционально возвращает баланс
  }
}
```

**Логика восстановления:** При перезагрузке Mini App компонент проверяет `localStorage` → если есть активная генерация → продолжает polling статуса. Пользователь не теряет прогресс.

### ⚡ Polling с экспоненциальной задержкой

```javascript
// hooks/useInterval.js — умный polling
useInterval(() => {
  if (!payment.activeGenerationId || ui.result || ui.loading) return;
  apiService.checkStatus(payment.activeGenerationId)
    .then(status => { /* обновляем UI */ });
}, POLL_INTERVAL_MS);  // 3000ms → до завершения
```

---

## 🤖 AI Модели

### 🖼️ Flux Kontext
> Генерация и редактирование изображений по тексту

- Принимает: до **5 изображений** + текстовый промпт
- Выход: профессионально отредактированное фото
- Авто-перевод промптов RU→EN через встроенный сервис
- Поддержка нескольких референс-изображений одновременно

### 🎬 Kling Elements  
> Анимация фотографий — создание коротких видео из фото

- Принимает: фото + промпт движения
- Выход: **MP4 видео 5–10 секунд**
- Параметры: aspect ratio, длительность, negative prompt
- Самый дорогой сервис — специальная защита от потери средств

### 🔍 Real-ESRGAN
> Апскейлинг и реставрация фотографий нейросетью

- Масштабирование **×2, ×4**
- Режим улучшения лиц (`face enhancement`)
- Выбор модели: `RealESRGAN_x4plus`, `RealESRGAN_x4plus_anime_6B`
- Синхронный режим для быстрых запросов

---

## 💳 Платёжная система

```
Пользователь выбирает пакет → YooKassa создаёт платёж → редирект в банк
→ Webhook на бэкенд → пополнение баланса → Telegram уведомление
```

### Особенности реализации

- **Polling платежа** — 10-минутный таймер с проверкой каждые 15 секунд
- **Восстановление платежа** — при перезагрузке приложения незавершённый платёж восстанавливается
- **История транзакций** — полная история пополнений и списаний
- **Пакеты из БД** — администратор управляет ценами через MongoDB без деплоя

```javascript
// Webhook YooKassa → автоматическое зачисление баланса
router.post('/webhook', async (req, res) => {
  const { event, object } = req.body;
  if (event === 'payment.succeeded') {
    await User.findByIdAndUpdate(userId, { $inc: { balance: credits } });
    await bot.sendMessage(telegramId, `✅ Баланс пополнен на ${credits} кредитов`);
  }
});
```

---

## 🏗️ Архитектура

```
┌─────────────────────────────────────────────────────┐
│                   TELEGRAM                          │
│  ┌──────────────┐    ┌────────────────────────┐    │
│  │  Telegram    │    │    Mini App (React)     │    │
│  │     Bot      │◄──►│  ┌──────────────────┐  │    │
│  │  /start →    │    │  │  ModelSelector   │  │    │
│  │  открывает   │    │  │  FluxKontext     │  │    │
│  │  Mini App    │    │  │  KlingElements   │  │    │
│  └──────────────┘    │  │  RealESRGAN      │  │    │
│                      │  │  Balance         │  │    │
│                      │  │  Reviews         │  │    │
│                      │  │  AdminStats      │  │    │
│                      │  └──────────────────┘  │    │
│                      └────────────────────────┘    │
└─────────────────────────────────────────────────────┘
              │ REST API + File Upload │
              ▼
┌─────────────────────────────────────────────────────┐
│              BACKEND (Node.js + Express)            │
│  ┌────────────┐  ┌────────────┐  ┌──────────────┐  │
│  │ generation │  │  yookassa  │  │   telegram   │  │
│  │  service   │  │  service   │  │   service    │  │
│  └────────────┘  └────────────┘  └──────────────┘  │
│  ┌────────────┐  ┌────────────┐  ┌──────────────┐  │
│  │   genapi   │  │  pricing   │  │  broadcast   │  │
│  │  service   │  │  service   │  │  service     │  │
│  └────────────┘  └────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────┘
              │              │
     ┌────────┘              └────────┐
     ▼                               ▼
┌─────────┐                   ┌────────────┐
│ MongoDB │                   │  GenAPI.ru │
│  Atlas  │                   │  (AI APIs) │
│ Users   │                   │ FluxKontext│
│ Gener.  │                   │ KlingElems │
│ Reviews │                   │ RealESRGAN │
│ Transact│                   └────────────┘
└─────────┘
```

---

## 📁 Структура проекта

```
ZhivotPhotoBotTMA/
├── 📂 backend/
│   ├── src/
│   │   ├── app.js                 # Express приложение
│   │   ├── telegram-bot.js        # Бот + DNS fix для production
│   │   ├── config/
│   │   │   └── database.js        # MongoDB connection
│   │   ├── controllers/
│   │   │   ├── generation.controller.js   # Запуск генераций
│   │   │   ├── payment.controller.js      # YooKassa webhook
│   │   │   └── user.controller.js         # Регистрация TG пользователей
│   │   ├── models/
│   │   │   ├── User.js            # Баланс, telegramId, роль
│   │   │   ├── Generation.js      # История генераций
│   │   │   ├── Transaction.js     # Финансовые транзакции
│   │   │   └── Review.js          # Отзывы пользователей
│   │   ├── services/
│   │   │   ├── genapi.service.js  # Клиент GenAPI (ESRGAN, Kling, Flux)
│   │   │   ├── generation.service.js  # Оркестрация генераций
│   │   │   ├── yookassa.service.js    # Платёжный шлюз
│   │   │   ├── pricing.service.js     # Динамические цены из БД
│   │   │   ├── broadcast.service.js   # Рассылка всем пользователям
│   │   │   └── telegram.service.js    # Отправка TG уведомлений
│   │   └── routes/
│   │       ├── generation.routes.js
│   │       ├── payment.routes.js
│   │       ├── user.routes.js
│   │       └── admin.routes.js
│   └── ecosystem.config.js        # PM2 production config
│
└── 📂 frontend/
    └── src/
        ├── App.jsx                 # Роутер + TG инициализация + промо-баннер
        ├── components/
        │   ├── ModelSelector.jsx   # Главный экран выбора модели
        │   ├── FluxKontext.jsx     # Редактирование фото
        │   ├── KlingElements.jsx   # Генерация видео
        │   ├── RealESRGAN.jsx      # Апскейлинг
        │   ├── Balance.jsx         # Кошелёк + история платежей
        │   ├── Reviews.jsx         # Отзывы с CRUD
        │   ├── PersonalOrder.jsx   # Ручные заказы
        │   ├── Support.jsx         # Поддержка
        │   ├── AdminStats.jsx      # Админ-панель
        │   └── BroadcastPanel.jsx  # Рассылка сообщений
        ├── hooks/
        │   └── useInterval.js      # Умный polling хук
        ├── services/
        │   └── api.service.js      # Единый HTTP клиент
        └── utils/
            └── generationGuard.js  # Защита от двойной генерации 🛡️
```

---

## 🚀 Технологический стек

### Frontend
| Технология | Применение |
|---|---|
| **React 19** | UI с хуками, без class-компонентов |
| **Telegram WebApp SDK** | Нативные TG кнопки, темы, навигация |
| **Lucide React** | Иконки |
| **CSS-in-JS** | Inline styles для максимальной совместимости с TG WebView |

### Backend
| Технология | Применение |
|---|---|
| **Node.js + Express** | REST API сервер |
| **MongoDB + Mongoose** | Хранение пользователей, генераций, транзакций |
| **node-telegram-bot-api** | Telegram Bot + webhook |
| **Multer** | Загрузка файлов от пользователей |
| **PM2** | Process manager на production |
| **YooKassa SDK** | Приём платежей |
| **Axios** | HTTP клиент для GenAPI |

### AI / Внешние API
| Сервис | Что делает |
|---|---|
| **GenAPI.ru** | Роутинг к AI моделям |
| **Flux Kontext** | Редактирование изображений по тексту |
| **Kling v1.6** | Анимация фото → MP4 видео |
| **Real-ESRGAN** | Нейросетевой апскейлинг |

---

## 🔒 Безопасность

- **initData верификация** — каждый запрос к API проверяет подпись Telegram `initData` через HMAC-SHA256
- **Rate limiting** — защита от брутфорса на платёжных эндпоинтах  
- **Generation Guard** — атомарная блокировка генераций на уровне клиента
- **Webhook signature** — проверка подписи YooKassa на каждый платёж
- **File cleanup** — загруженные файлы удаляются сразу после отправки в GenAPI

---

## 📊 Админ-панель

Доступна пользователям с ролью `admin` прямо внутри Mini App:

- 📈 **Статистика** — DAU, новые пользователи, выручка, кол-во генераций
- 📣 **Broadcast** — отправить сообщение всем пользователям бота
- 💰 **Управление ценами** — изменить стоимость генераций без деплоя
- 👤 **Пользователи** — поиск, просмотр баланса и истории

---

## 🎬 Промо-баннер

При первом открытии показывается анимированный промо-баннер с:
- ⏱️ Таймер обратного отсчёта до конца акции
- 💫 Floating орбы (CSS анимации)
- 🏷️ Бейдж скидки −50%
- 📊 Live-статистика (кол-во пользователей, генераций)

---

## ⚙️ Запуск локально

```bash
# Backend
cd backend
cp .env.example .env   # заполнить TELEGRAM_BOT_TOKEN, MONGODB_URI, YOOKASSA_*
npm install
npm run dev

# Frontend
cd frontend
npm install
npm start              # → http://localhost:3000
```

### Переменные окружения (backend)

```env
TELEGRAM_BOT_TOKEN=     # токен от @BotFather
MONGODB_URI=            # MongoDB Atlas connection string
YOOKASSA_SHOP_ID=       # ID магазина в ЮKassa
YOOKASSA_SECRET_KEY=    # секретный ключ ЮKassa
GENAPI_KEY=             # ключ GenAPI.ru
MINI_APP_URL=           # URL задеплоенного фронтенда
JWT_SECRET=             # секрет для подписи токенов
```

---

## 🌐 Деплой

```
Frontend → Netlify  (Base: frontend/, Build: npm run build, Publish: build/)
Backend  → VPS/Railway с PM2 (ecosystem.config.js)
DB       → MongoDB Atlas
Bot      → Webhook через ngrok (dev) / домен (prod)
```

---

<div align="center">

![footer](https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=6,11,20&height=100&section=footer&animation=twinkling)

**Made with 🤖 AI × 💜 для Telegram**

</div>
