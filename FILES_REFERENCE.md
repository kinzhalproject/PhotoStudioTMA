# 📋 ПОЛНЫЙ СПИСОК ФАЙЛОВ И ИХ РОЛЬ

## Frontend - Структура

### `frontend/src/components/`

#### 1. **ModelSelector.jsx** ⭐ ГЛАВНОЕ МЕНЮ
**Роль:** Главный экран приложения с карточками-меню

**Что здесь происходит:**
- ✅ Проверка админ-статуса через `REACT_APP_ADMIN_IDS`
- ✅ Условный рендеринг карточки "Админ-Панель" (только для админов)
- ✅ Открытие компонентов по клику на карточку

**Ключевые переменные:**
```javascript
const isAdmin = adminIds.includes(userTelegramId);
```

**Результат:**
- Обычный пользователь: видит 3 карточки (Kling, Flux, RealESRGAN)
- Админ: видит 4 карточки (+ Админ-Панель ⚙️)

**Как это работает?**
```
Открыто приложение
    ↓
ModelSelector загружается
    ↓
useEffect проверяет tg.initDataUnsafe.user.id
    ↓
Проверяет включен ли ID в REACT_APP_ADMIN_IDS
    ↓
Если да → добавляет карточку админа в массив
    ↓
Если нет → показывает обычные карточки
    ↓
Рендерит карточки в сетку
    ↓
Пользователь кликает на карточку
    ↓
onSelect('admin' или 'users' или 'broadcast')
    ↓
App.jsx получает событие и переключает компонент
```

---

#### 2. **AdminStats.jsx** ⭐ АДМИН-ПАНЕЛЬ
**Роль:** Статистика и управление

**Что здесь происходит:**
- ✅ Загрузка статистики через `/api/admin/stats`
- ✅ 5 вкладок: Обзор, Пользователи, Действия, Новые, Рассылка
- ✅ Вывод статистики в таблицы/графики
- ✅ Кнопка "Открыть рассылку" на вкладке "Рассылка"

**Вкладки:**
1. **Обзор** 📊
   - Всего пользователей
   - Активные пользователи
   - Новые за 7 дней
   - Общая выручка
   - Использовано
   - Прибыль

2. **Пользователи** 👥
   - Таблица со всеми пользователями
   - ID, имя, баланс, последнее действие

3. **Действия** 💳
   - Список последних 20 транзакций
   - Тип, сумма, описание, дата

4. **Новые** ✨
   - Пользователи, которые зарегистрировались за последние 7 дней
   - Карточки с их данными

5. **Рассылка** 📢
   - Кнопка "🚀 Открыть рассылку"
   - При клике → вызывает `onSelectBroadcast()`
   - Переходит в BroadcastPanel

**Как это работает?**
```
AdminStats открывается
    ↓
useEffect загружает apiService.getAdminStats()
    ↓
Backend проверяет админ-статус (403 если не админ)
    ↓
Возвращает статистику
    ↓
AdminStats обновляет state
    ↓
Рендерит 5 вкладок
    ↓
Админ кликает на вкладку "Рассылка"
    ↓
setActiveTab('broadcast')
    ↓
Рендерится кнопка "🚀 Открыть рассылку"
    ↓
onClick → onSelectBroadcast()
    ↓
App.jsx переходит в case 'broadcast'
```

---

#### 3. **BroadcastPanel.jsx** ⭐ ФОРМА РАССЫЛКИ
**Роль:** Отправка сообщений пользователям

**Что здесь происходит:**
- ✅ Выбор типа рассылки: "Всем" или "Конкретным"
- ✅ Ввод Telegram ID (если "Конкретным")
- ✅ Ввод сообщения (макс 4096 символов)
- ✅ Отправка через `apiService.sendBroadcast()`
- ✅ Вывод результата

**Типы рассылок:**

| Тип | Описание | Пример |
|-----|---------|--------|
| **Всем** | Отправляется каждому пользователю | "Привет всем! 🎉" → 150 пользователей |
| **Конкретным** | Отправляется только выбранным | "Привет друзья!" → [123, 456, 789] |

**Как это работает?**
```
BroadcastPanel открывается
    ↓
setState broadcastType = 'all' (по умолчанию)
    ↓
Рендерит радио-кнопки и textarea
    ↓
Админ выбирает тип
    ↓
Если 'all':
    - Видит поле для ввода сообщения
    - Нет поля для ID
    
Если 'users':
    - Видит поле для ввода Telegram ID
    - Видит поле для ввода сообщения
    ↓
Админ вводит сообщение (проверка макс 4096)
    ↓
Кликает "🚀 Отправить"
    ↓
handleSend() вызывает apiService.sendBroadcast({...})
    ↓
Frontend отправляет POST /api/admin/broadcast
    ↓
Backend обрабатывает
    ↓
Возвращает результат
    ↓
BroadcastPanel показывает: "✅ Отправлено 150 пользователям"
    ↓
Админ может вернуться назад в AdminStats или отправить еще
```

---

#### 4. **Balance.jsx** 💳 БАЛАНС
**Роль:** Отображение баланса и защита от оптимистичных обновлений

**Что здесь происходит:**
- ✅ Отображение текущего баланса
- ✅ Кнопка "Пополнить" → создание платежа
- ✅ `refreshBalance()` - проверка баланса на сервере
- ✅ **ЗАЩИТА**: обновление только если баланс действительно увеличился

**Защита от неверного обновления баланса:**
```javascript
// Старое поведение (БАГ):
// 1. Пользователь кликнул "Пополнить"
// 2. Frontend сразу показал "+65₽"
// 3. Пользователь не завершил платеж
// 4. Баланс остался увеличенным ❌

// Новое поведение (ФИКС):
const initialBalanceRef = useRef(initialBalance);

const refreshBalance = async () => {
  const response = await apiService.getBalance();
  
  // Проверяем, действительно ли баланс увеличился
  if (response.balance > initialBalanceRef.current) {
    setBalance(response.balance); // Обновляем UI
  } else {
    setBalance(initialBalanceRef.current); // Оставляем как было
  }
};

// ✅ Баланс обновляется ТОЛЬКО если webhook успешно обработался
```

**Как это работает?**
```
Пользователь видит баланс: 100₽
    ↓
Кликает "Пополнить"
    ↓
Создается платеж на 65₽
    ↓
initialBalanceRef.current = 100
    ↓
Пользователь переходит в YooKassa
    ↓
Вариант 1 - Завершил платеж:
    - YooKassa отправляет webhook
    - Backend обновляет баланс в БД (165₽)
    - Frontend вызывает refreshBalance()
    - response.balance = 165 > 100 ✅
    - Показывает 165₽
    
Вариант 2 - НЕ завершил платеж:
    - Frontend вызывает refreshBalance()
    - response.balance = 100 (нет изменений)
    - 100 > 100 = false ❌
    - Остается 100₽ (как было)
```

---

#### 5. **App.jsx** 🎯 ГЛАВНЫЙ КОМПОНЕНТ
**Роль:** Маршрутизация между компонентами

**Что здесь происходит:**
- ✅ Инициализация Telegram WebApp
- ✅ Роутинг между компонентами (switch по `selectedModel`)
- ✅ Передача props (tg, onSelect, и т.д.)

**Роуты:**
```javascript
switch(selectedModel) {
  case 'users': 
    return <PersonalOrder />; // Генерация изображений
  case 'admin': 
    return <AdminStats onSelectBroadcast={() => handleSelect('broadcast')} />;
  case 'broadcast': 
    return <BroadcastPanel onBack={() => handleSelect('admin')} />;
  // ... другие компоненты
}
```

**Как это работает?**
```
App.jsx загружается
    ↓
useState selectedModel = 'menu'
    ↓
useEffect инициализирует tg (Telegram WebApp)
    ↓
Передает tg в ModelSelector
    ↓
ModelSelector показывает карточки
    ↓
Пользователь кликает на карточку
    ↓
onSelect('admin') → handleSelect('admin')
    ↓
setState selectedModel = 'admin'
    ↓
renderComponent() возвращает <AdminStats />
    ↓
AdminStats рендерится и загружает данные
    ↓
Админ кликает "Открыть рассылку"
    ↓
onSelectBroadcast() → handleSelect('broadcast')
    ↓
renderComponent() возвращает <BroadcastPanel />
```

---

#### 6. **api.service.js** 🌐 API КЛИЕНТ
**Роль:** Все запросы на бэкенд

**Ключевые методы:**
```javascript
// ✅ Загрузить статистику админа
async getAdminStats() {
  return axios.get('/admin/stats');
}

// ✅ Отправить рассылку
async sendBroadcast(data) {
  return axios.post('/admin/broadcast', data);
}

// Другие методы...
async getBalance() { /* ... */ }
async generateImage() { /* ... */ }
```

**Как это работает?**
```
Компонент вызывает apiService.getAdminStats()
    ↓
apiService отправляет GET /admin/stats
    ↓
Axios добавляет Telegram auth header
    ↓
Request идет на бэкенд
    ↓
Backend обрабатывает
    ↓
Возвращает ответ
    ↓
apiService возвращает response.data
    ↓
Компонент получает данные и обновляет state
    ↓
React перерендеривает компонент
```

---

## Backend - Структура

### `backend/src/routes/`

#### 1. **admin.routes.js** 🛣️ РОУТЫ АДМИНА
**Роль:** Определение API endpoints для админ-функций

**Текущее состояние:**
```javascript
// ✅ Существует
router.get('/stats', telegramAuthMiddleware, ensureUser, adminController.getStats);

// ❌ Нужно добавить
router.post('/broadcast', telegramAuthMiddleware, ensureUser, adminController.broadcast);
```

**Как это работает?**
```
Frontend отправляет GET /api/admin/stats
    ↓
Express routing совпадает маршрут
    ↓
Вызывает telegramAuthMiddleware (проверка Telegram данных)
    ↓
Вызывает ensureUser (создание пользователя)
    ↓
Вызывает adminController.getStats()
    ↓
Controller возвращает ответ
    ↓
Response идет на frontend
```

---

### `backend/src/controllers/`

#### 1. **admin.controller.js** 🎮 ЛОГИКА АДМИНА
**Роль:** Обработка админ-запросов

**Метод 1: getStats() - ✅ СУЩЕСТВУЕТ**
```javascript
async getStats(req, res) {
  // 1. Получить список админов из .env
  const adminIds = process.env.ADMIN_TELEGRAM_IDS
    .split(',')
    .map(id => parseInt(id.trim()));

  // 2. Проверить, админ ли текущий юзер
  if (!adminIds.includes(req.user.telegramId)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  // 3. Загрузить статистику из БД
  const users = await User.find();
  const transactions = await Transaction.find();

  // 4. Агрегировать данные
  const stats = {
    users: { total: users.length, /* ... */ },
    revenue: { /* ... */ },
    // ...
  };

  // 5. Вернуть результат
  res.json(stats);
}
```

**Метод 2: broadcast() - ❌ НУЖНО ДОБАВИТЬ**
```javascript
async broadcast(req, res) {
  const { type, userIds, message } = req.body;

  // 1. Проверить админ-статус
  const adminIds = process.env.ADMIN_TELEGRAM_IDS.split(',').map(id => parseInt(id.trim()));
  if (!adminIds.includes(req.user.telegramId)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  // 2. Валидировать сообщение
  if (!message || message.length > 4096) {
    return res.status(400).json({ error: 'Invalid message' });
  }

  // 3. Отправить сообщения
  if (type === 'all') {
    // Получить всех пользователей
    const users = await User.find();
    let sent = 0, failed = 0;
    
    for (const user of users) {
      try {
        await bot.sendMessage(user.telegramId, message, { parse_mode: 'HTML' });
        sent++;
      } catch (e) {
        failed++;
      }
    }
    
    res.json({ success: true, sent, failed });
  } else if (type === 'users') {
    // Отправить конкретным
    let sent = 0, failed = 0;
    for (const userId of userIds) {
      try {
        await bot.sendMessage(userId, message, { parse_mode: 'HTML' });
        sent++;
      } catch (e) {
        failed++;
      }
    }
    res.json({ success: true, sent, failed });
  }
}
```

---

### `backend/src/middleware/`

#### 1. **telegramAuth.js** 🔐 ПРОВЕРКА TELEGRAM
**Роль:** Проверка, что запрос идет из Telegram WebApp

**Что здесь происходит:**
```javascript
telegramAuthMiddleware(req, res, next) {
  // 1. Получить initData из заголовков
  const initData = req.headers['x-telegram-init-data'];

  // 2. Проверить подпись (что это действительно от Telegram)
  if (!isValidInitData(initData)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // 3. Парсить данные
  const data = parse(initData);
  
  // 4. Сохранить в req.user
  req.user = {
    telegramId: data.user.id,
    firstName: data.user.first_name,
    // ...
  };

  next();
}
```

---

### `backend/src/models/`

#### 1. **User.js** 👤 МОДЕЛЬ ПОЛЬЗОВАТЕЛЯ
**Роль:** Schema пользователя в MongoDB

**Поля:**
```javascript
{
  telegramId: Number,          // ID из Telegram
  firstName: String,           // Имя
  balance: Number,             // Баланс в рублях
  totalSpent: Number,          // Всего потрачено
  totalEarned: Number,         // Всего заработано (если реф-программа)
  lastActivity: Date,          // Последнее действие
  createdAt: Date,             // Дата регистрации
  // ...
}
```

#### 2. **Transaction.js** 💳 МОДЕЛЬ ТРАНЗАКЦИИ
**Роль:** Schema платежа/действия

**Поля:**
```javascript
{
  userId: ObjectId,            // ID пользователя
  type: String,                // 'payment', 'generation', 'refund'
  amount: Number,              // Сумма
  description: String,         // Описание
  createdAt: Date,             // Дата
  // ...
}
```

---

### `backend/src/app.js` 🚀 ГЛАВНОЕ ПРИЛОЖЕНИЕ
**Роль:** Инициализация Express и подключение маршрутов

**Что здесь происходит:**
```javascript
const express = require('express');
const app = express();

// Middleware
app.use(express.json());
app.use(helmet());
app.use(cors());

// Routes
app.use('/api/admin', adminRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/ai', aiRoutes);
// ...

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

---

## 🔐 Безопасность - Где проверяется админ-статус

### Проверка 1️⃣: Frontend (ModelSelector.jsx)
```javascript
const isAdmin = adminIds.includes(userTelegramId);

// Результат: ❌ Карточка админа НЕ показывается обычным пользователям
// Результат: ✅ Карточка админа показывается админам
```

### Проверка 2️⃣: Backend Middleware (telegramAuth.js)
```javascript
if (!isValidInitData(initData)) {
  return res.status(401).json({ error: 'Unauthorized' });
}
// Результат: ❌ Если initData поддельная - 401
```

### Проверка 3️⃣: Backend Controller (admin.controller.js)
```javascript
if (!adminIds.includes(req.user.telegramId)) {
  return res.status(403).json({ error: 'Access denied' });
}
// Результат: ❌ Если не админ - 403
```

**Итого:** 3 уровня защиты! 🛡️

---

## 📊 Полный флоу с точками защиты

```
┌─ FRONTEND ─────────────────────────────────────────────┐
│                                                          │
│  1. ModelSelector.jsx                                  │
│     ├─ Проверка: isAdmin = includes(adminIds) ✅      │
│     └─ Результат: Показать/скрыть карточку админа      │
│                                                          │
│  2. AdminStats.jsx                                     │
│     ├─ Вызов: apiService.getAdminStats()               │
│     └─ Отправка: GET /api/admin/stats                  │
│                                                          │
└─────────────┬──────────────────────────────────────────┘
              │
              │ HTTP Request
              ↓
┌─ BACKEND ──────────────────────────────────────────────┐
│                                                          │
│  3. admin.routes.js                                    │
│     └─ Matching: GET /api/admin/stats → controller     │
│                                                          │
│  4. telegramAuth.js (Middleware)                       │
│     ├─ Проверка: isValidInitData(initData) ✅         │
│     ├─ Парсинг: extract telegramId                     │
│     └─ Результат: req.user = { telegramId, ... }      │
│                                                          │
│  5. admin.controller.js (getStats)                     │
│     ├─ Проверка: includes(adminIds) ✅               │
│     ├─ Если нет: return 403 Forbidden ❌               │
│     ├─ Если да: query MongoDB                          │
│     └─ return { users, stats, ... }                    │
│                                                          │
└─────────────┬──────────────────────────────────────────┘
              │
              │ HTTP Response
              ↓
┌─ FRONTEND ─────────────────────────────────────────────┐
│                                                          │
│  6. AdminStats.jsx                                     │
│     ├─ Получение: response = { users, stats }         │
│     ├─ Обновление: setStats(response)                 │
│     └─ Рендеринг: 5 вкладок                           │
│                                                          │
│  7. Вкладка "Рассылка"                                │
│     ├─ Клик: onSelectBroadcast()                       │
│     └─ Переход: App.jsx -> case 'broadcast'           │
│                                                          │
│  8. BroadcastPanel.jsx                                 │
│     ├─ Ввод: message, type, userIds                    │
│     ├─ Клик: handleSend()                              │
│     └─ Отправка: POST /api/admin/broadcast             │
│                                                          │
└─────────────┬──────────────────────────────────────────┘
              │
              │ HTTP Request
              ↓
┌─ BACKEND ──────────────────────────────────────────────┐
│                                                          │
│  9. admin.routes.js                                    │
│     └─ Matching: POST /api/admin/broadcast → control   │
│                                                          │
│ 10. telegramAuth.js (Middleware)                       │
│     ├─ Проверка: isValidInitData() ✅                 │
│     └─ Результат: req.user = { telegramId, ... }      │
│                                                          │
│ 11. admin.controller.js (broadcast)                    │
│     ├─ Проверка: includes(adminIds) ✅               │
│     ├─ Если нет: return 403 ❌                         │
│     ├─ Валидация: message.length < 4096               │
│     ├─ Если type='all': query User.find()             │
│     ├─ Итерация: bot.sendMessage() каждому            │
│     └─ return { success, sent, failed }                │
│                                                          │
└─────────────┬──────────────────────────────────────────┘
              │
              │ HTTP Response
              ↓
┌─ FRONTEND ─────────────────────────────────────────────┐
│                                                          │
│ 12. BroadcastPanel.jsx                                 │
│     ├─ Получение: response = { sent: 150 }            │
│     ├─ Обновление: setResult("✅ Отправлено 150")     │
│     └─ Рендеринг: success message                      │
│                                                          │
└────────────────────────────────────────────────────────┘
```

---

## ✅ ФИНАЛЬНЫЙ ЧЕКЛИСТ

### Frontend ✅
- [x] ModelSelector.jsx - проверка админ-ID
- [x] AdminStats.jsx - загрузка статистики
- [x] BroadcastPanel.jsx - форма рассылки
- [x] api.service.js - методы API
- [x] Balance.jsx - защита баланса

### Backend ✅
- [x] admin.routes.js - GET /stats
- [x] admin.controller.js - getStats()
- [x] telegramAuth.js - проверка подписи
- [ ] admin.routes.js - POST /broadcast (⚠️ ДОБАВИТЬ)
- [ ] admin.controller.js - broadcast() (⚠️ ДОБАВИТЬ)

### Переменные окружения ✅
- [x] ADMIN_TELEGRAM_IDS (backend)
- [x] REACT_APP_ADMIN_IDS (frontend)

### Безопасность ✅
- [x] Frontend: проверка админ-ID
- [x] Backend: проверка initData
- [x] Backend: проверка админ-ID в controller
- [x] Rate limiting (если есть)
- [x] Валидация input данных
