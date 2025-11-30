# 📊 Обзор архитектуры админ-панели и рассылок

## 🎯 Общая схема работы

```
┌─────────────────────────────────────────────────────────────────┐
│                      TELEGRAM MINIAPP                           │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │             App.jsx - Главный компонент                │   │
│  │  - Инициализирует Telegram WebApp                       │   │
│  │  - Передает tg объект в ModelSelector                   │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │         ModelSelector.jsx - Главное меню                │   │
│  │  - Проверяет админ-статус по Telegram ID                │   │
│  │  - Показывает карточку "Админ-панель ⚙️" ТОЛЬКО админам│   │
│  │  - Показывает карточку "Рассылка 📢" в админ-панели     │   │
│  └──────────────────────────────────────────────────────────┘   │
│        ↙ Клик на Админ         ↙ Клик на Рассылку               │
│  ┌──────────────────┐    ┌──────────────────┐                   │
│  │  AdminStats.jsx  │    │ BroadcastPanel   │                   │
│  │  - 5 вкладок     │    │ .jsx             │                   │
│  │  - Статистика    │    │ - Отправка       │                   │
│  │  - Пользователи  │    │   сообщений      │                   │
│  │  - Действия      │    │ - Выбор          │                   │
│  │  - Новички       │    │   пользователей  │                   │
│  │  - Рассылка      │    │ - Редактор       │                   │
│  │    (кнопка)      │    │   текста         │                   │
│  └──────────────────┘    └──────────────────┘                   │
│        ↓                           ↓                              │
│     API запросы               API запросы                        │
│     /api/admin/stats          /api/admin/broadcast              │
└─────────────────────────────────────────────────────────────────┘
                                 ↓
┌─────────────────────────────────────────────────────────────────┐
│                      BACKEND (Node.js)                          │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │         admin.routes.js - Роуты админа                  │   │
│  │  - GET  /api/admin/stats       → getStats()             │   │
│  │  - POST /api/admin/broadcast   → broadcast()            │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │    admin.controller.js - Логика админа                 │   │
│  │  1️⃣ getStats()                                          │   │
│  │     - Проверка ADMIN_TELEGRAM_IDS                       │   │
│  │     - Подсчет пользователей, транзакций                │   │
│  │     - Возврат статистики                                │   │
│  │                                                           │   │
│  │  2️⃣ broadcast() (планируется)                           │   │
│  │     - Проверка админ-статуса                            │   │
│  │     - Валидация сообщения                               │   │
│  │     - Отправка через бота/webhook                       │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │          MongoDB - База данных                          │   │
│  │  - User collection                                       │   │
│  │  - Transaction collection                                │   │
│  │  - Generation collection                                 │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              ↓                                     │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │        Telegram Bot - Отправка уведомлений              │   │
│  │  - Чеки об оплате                                        │   │
│  │  - Результаты генераций                                 │   │
│  │  - Сообщения от админа (рассылки)                       │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔐 Проверка админ-статуса

### Frontend - ModelSelector.jsx

```javascript
// 1. Получаем Telegram ID пользователя
const userTelegramId = tg.initDataUnsafe.user.id;  // 5038435363

// 2. Получаем список админов из env
const adminIds = process.env.REACT_APP_ADMIN_IDS
  .split(',')           // "5038435363,234243674"
  .map(id => parseInt(id.trim()))
  .filter(id => !isNaN(id));

// 3. Проверяем, админ ли это
const isAdmin = adminIds.includes(userTelegramId);  // true/false

// 4. Логируем
console.log(`🔐 Admin check: user ID ${userTelegramId} - ${isAdmin ? 'IS ADMIN ✅' : 'NOT ADMIN'}`);
```

### Backend - admin.controller.js

```javascript
async getStats(req, res) {
  // 1. Получаем список админов из env
  const adminIds = (process.env.ADMIN_TELEGRAM_IDS || '')
    .split(',')
    .map(id => parseInt(id.trim()))
    .filter(id => !isNaN(id));

  // 2. Получаем Telegram ID из req.user (установлен middleware)
  const userTelegramId = req.user?.telegramId;

  // 3. Проверяем, админ ли это
  if (!adminIds.includes(userTelegramId)) {
    return res.status(403).json({ success: false, error: 'Access denied' });
  }

  // 4. Если админ - возвращаем статистику
  // ...
}
```

---

## 📱 Как появляется плашка рассылки в ModelSelector

### Сценарий: Админ открывает приложение

#### **Шаг 1: Проверка админ-статуса**
```jsx
// ModelSelector.jsx - useEffect при загрузке
useEffect(() => {
  const checkAdmin = () => {
    if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
      const userTelegramId = tg.initDataUnsafe.user.id;
      const adminIds = (process.env.REACT_APP_ADMIN_IDS || '')
        .split(',')
        .map(id => parseInt(id.trim()))
        .filter(id => !isNaN(id));
      
      const isUserAdmin = adminIds.includes(userTelegramId);
      setIsAdmin(isUserAdmin);
      console.log(`🔐 Admin check: ${isUserAdmin ? 'IS ADMIN ✅' : 'NOT ADMIN'}`);
    }
  };

  checkAdmin();
}, [tg]);
```

#### **Шаг 2: Создание карточки Админ-Панели**
```jsx
// Если админ - добавляем карточку
const adminCard = {
  id: 'admin',
  name: 'Админ-Панель',
  description: '📊 Статистика\n👥 Пользователи\n💳 Действия\n✨ Новые пользователи',
  icon: '⚙️',
  color: '#8b5cf6',
  badge: 'ADMIN'
};

const displayCards = isAdmin ? [...cards, adminCard] : cards;
```

#### **Шаг 3: Рендеринг сетки карточек**
```jsx
// Отображаем все карточки, включая админ
{displayCards.map((card) => (
  <div key={card.id} onClick={() => handleCardClick(card.id)}>
    {/* Карточка */}
  </div>
))}
```

#### **Шаг 4: Клик на Админ-Панель**
```jsx
// handleCardClick -> onSelect('admin')
// App.jsx renderComponent() -> case 'admin': <AdminStats />
```

#### **Шаг 5: Загрузка AdminStats**
```jsx
// AdminStats.jsx - useEffect при загрузке
useEffect(() => {
  loadStats();
}, []);

const loadStats = async () => {
  const response = await apiService.getAdminStats();
  // GET /api/admin/stats
  // Бэкенд проверяет админ-статус и возвращает данные
};
```

#### **Шаг 6: Отображение вкладок**
```jsx
{['overview', 'users', 'transactions', 'new_users', 'broadcast'].map(tab => (
  <button
    key={tab}
    onClick={() => setActiveTab(tab)}
  >
    {tab === 'broadcast' && '📢 Рассылка'}
  </button>
))}
```

#### **Шаг 7: Кнопка "Открыть рассылку"**
```jsx
// Вкладка broadcast показывает кнопку
{activeTab === 'broadcast' && onSelectBroadcast && (
  <button onClick={onSelectBroadcast}>
    🚀 Открыть рассылку
  </button>
)}
```

#### **Шаг 8: BroadcastPanel**
```jsx
// App.jsx - case 'broadcast'
case 'broadcast':
  return <BroadcastPanel onBack={() => setSelectedModel('admin')} />;
```

---

## 📢 Как работает рассылка

### BroadcastPanel.jsx - Интерфейс

```
┌─────────────────────────────────────────────────┐
│  ← 📢 Рассылка сообщений                        │
├─────────────────────────────────────────────────┤
│  Выберите тип рассылки                          │
│  ◯ 📢 Всем пользователям                        │
│  ◯ 👤 Конкретным пользователям                  │
├─────────────────────────────────────────────────┤
│  Telegram ID пользователей (через запятую)      │
│  ┌─────────────────────────────────────────┐   │
│  │ 123456789, 987654321, 555555555         │   │
│  └─────────────────────────────────────────┘   │
├─────────────────────────────────────────────────┤
│  Сообщение                                      │
│  ┌─────────────────────────────────────────┐   │
│  │ Привет, пользователи! 👋                │   │
│  │ Это сообщение от администратора         │   │
│  │ 120 / 4096 символов                     │   │
│  └─────────────────────────────────────────┘   │
│                                                 │
│  📝 Поддерживается HTML: <b>жирный</b>, ...    │
├─────────────────────────────────────────────────┤
│  [🚀 Отправить]                                │
└─────────────────────────────────────────────────┘
```

### Типы рассылок

#### **1️⃣ Рассылка всем пользователям**

```javascript
// Frontend
const response = await apiService.sendBroadcast({
  type: 'all',
  message: 'Привет всем! 🎉'
});

// POST /api/admin/broadcast
{
  type: 'all',
  message: 'Привет всем! 🎉'
}
```

**Результат:**
- Отправляется сообщение всем пользователям в БД
- Каждый пользователь получает сообщение в Telegram
- Логируется в статистике

#### **2️⃣ Рассылка конкретным пользователям**

```javascript
// Frontend
const response = await apiService.sendBroadcast({
  type: 'users',
  userIds: [5038435363, 234243674, 123456789],
  message: 'Привет, друзья! 👋'
});

// POST /api/admin/broadcast
{
  type: 'users',
  userIds: [5038435363, 234243674, 123456789],
  message: 'Привет, друзья! 👋'
}
```

**Результат:**
- Отправляется сообщение только указанным пользователям
- Остальные пользователи не получают сообщение
- Логируется попытка и результат отправки

---

## 🔍 Текущее состояние

### ✅ ЧТО РАБОТАЕТ

1. **Админ-панель (AdminStats)**
   - ✅ Отображение статистики
   - ✅ 5 вкладок: Обзор, Пользователи, Действия, Новые, Рассылка
   - ✅ Проверка админ-статуса на бэкенде (403 если не админ)
   - ✅ Правильное отображение данных

2. **Проверка админ-статуса**
   - ✅ Frontend проверяет REACT_APP_ADMIN_IDS
   - ✅ Backend проверяет ADMIN_TELEGRAM_IDS
   - ✅ Карточка админ-панели видна только админам
   - ✅ Endpoint /api/admin/stats защищен

3. **BroadcastPanel компонент**
   - ✅ Интерфейс создан
   - ✅ Две опции: всем / конкретным
   - ✅ Валидация сообщения
   - ✅ Интеграция в AdminStats

### ⚠️ ЧТО НУЖНО ДОБАВИТЬ

1. **Backend endpoint /api/admin/broadcast**
   - Не существует в admin.controller.js
   - Нужно добавить метод `broadcast()`
   - Нужно подключить в admin.routes.js

2. **Telegram бот рассылки**
   - Нужен метод для отправки сообщений
   - Обработка ошибок (заблокированные пользователи)
   - Логирование результатов

3. **API service method**
   - Нужно добавить `apiService.sendBroadcast()`
   - Переводит запрос на бэкенд

### 📋 Env переменные

**Frontend** (`.env`):
```env
REACT_APP_ADMIN_IDS=5038435363,234243674
```

**Backend** (`.env`):
```env
ADMIN_TELEGRAM_IDS=5038435363,234243674
```

---

## 🚀 Полный флоу: От клика до отправки сообщения

```
1. Админ нажимает на карточку "Админ-Панель" в ModelSelector
   ↓
2. ModelSelector.jsx вызывает onSelect('admin')
   ↓
3. App.jsx переходит в case 'admin' и показывает AdminStats
   ↓
4. AdminStats загружает статистику через API
   ↓
5. Админ кликает на вкладку "📢 Рассылка"
   ↓
6. AdminStats показывает кнопку "🚀 Открыть рассылку"
   ↓
7. Админ кликает кнопку, App.jsx переходит в case 'broadcast'
   ↓
8. Показывается BroadcastPanel с формой отправки
   ↓
9. Админ выбирает:
   - Тип: "Всем пользователям" или "Конкретным"
   - Если конкретным: вводит Telegram ID через запятую
   ↓
10. Админ вводит сообщение (макс 4096 символов)
   ↓
11. Админ кликает "🚀 Отправить"
   ↓
12. BroadcastPanel.jsx вызывает:
    apiService.sendBroadcast({type, message, userIds})
   ↓
13. apiService отправляет POST /api/admin/broadcast
   ↓
14. Backend admin.controller.broadcast():
    - Проверяет админ-статус
    - Валидирует данные
    - Отправляет сообщения через Telegram бота
   ↓
15. Бот отправляет сообщения всем/выбранным пользователям
   ↓
16. Backend возвращает результат (успешно/ошибка)
   ↓
17. Frontend показывает результат админу:
    "✅ Отправлено 150 пользователям"
    или
    "❌ Ошибка при отправке: ..."
```

---

## 🛡️ Безопасность

### Уровни защиты

1. **Frontend**
   - Проверка REACT_APP_ADMIN_IDS
   - Карточка видна только админам

2. **Backend (Middleware)**
   - `telegramAuthMiddleware` - проверка Telegram initData
   - `ensureUser` - создание/загрузка пользователя

3. **Backend (Controller)**
   - Повторная проверка админ-статуса
   - Валидация входных данных
   - Лимиты на количество пользователей

4. **Telegram Bot**
   - Правильная отправка сообщений
   - Обработка ошибок

---

## 📝 Содержание файлов

### Frontend
- `components/ModelSelector.jsx` - Главное меню (проверка админ-статуса)
- `components/AdminStats.jsx` - Админ-панель (5 вкладок)
- `components/BroadcastPanel.jsx` - Форма отправки рассылки
- `services/api.service.js` - API клиент

### Backend
- `routes/admin.routes.js` - Роуты
- `controllers/admin.controller.js` - Логика (getStats, broadcast)
- `models/User.js` - Модель пользователя
- `models/Transaction.js` - Модель транзакции
- `src/telegram-bot.js` - Telegram бот

---

## 🔧 Следующие шаги для полной интеграции

1. Добавить метод `broadcast()` в `admin.controller.js`
2. Подключить `/api/admin/broadcast` в `admin.routes.js`
3. Добавить `sendBroadcast()` в `api.service.js`
4. Протестировать рассылку
5. Добавить логирование рассылок в БД
6. Добавить статистику по рассылкам (отправлено/ошибки/блокированы)
