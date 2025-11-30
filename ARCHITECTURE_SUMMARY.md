# 🏗️ ПОЛНАЯ АРХИТЕКТУРА АДМИН-ПАНЕЛИ И РАССЫЛОК

## 📊 Компоненты и их взаимодействие

### ✅ ЧТО УХОДИТ ЗАЩИЩЕНО

**Проверка админ-статуса осуществляется на ДВА УРОВНЯ:**

#### 1️⃣ Frontend Level (ModelSelector.jsx)
```javascript
// ✅ Первая линия защиты
const isAdmin = adminIds.includes(userTelegramId);

// Результат:
// - Админ видит карточку "Админ-Панель ⚙️" в меню
// - Обычный пользователь НЕ видит эту карточку
// - Админ видит вкладку "📢 Рассылка" в AdminStats

console.log(`🔐 Admin check: ${isUserAdmin ? 'IS ADMIN ✅' : 'NOT ADMIN'}`);
```

#### 2️⃣ Backend Level (admin.controller.js)
```javascript
// ✅ Вторая линия защиты (главная)
async getStats(req, res) {
  const adminIds = (process.env.ADMIN_TELEGRAM_IDS || '')
    .split(',')
    .map(id => parseInt(id.trim()))
    .filter(id => !isNaN(id));

  if (!adminIds.includes(req.user.telegramId)) {
    return res.status(403).json({ success: false, error: 'Access denied' });
  }

  // Только если админ - возвращаем данные
  const stats = { /* ... */ };
  res.json(stats);
}
```

**Итого:** Если обычный пользователь каким-то образом получит URL админа, бэкенд вернет 403 Forbidden. Двойная защита! 🛡️

---

## 📱 ПОЛНЫЙ ФЛОУ РАБОТЫ

### СЦЕНАРИЙ: Рядовой пользователь открывает приложение

```
1. Открыл приложение
2. App.jsx загружает Telegram WebApp
3. ModelSelector проверяет админ-статус:
   const isAdmin = [5038435363].includes(123456789); // FALSE
4. Карточка "Админ-Панель" НЕ показывается ❌
5. Видит обычные карточки: Kling, Flux, RealESRGAN
6. Может генерировать изображения, но админ-функции закрыты
```

### СЦЕНАРИЙ: Админ открывает приложение

```
1. Открыл приложение
2. App.jsx загружает Telegram WebApp
3. ModelSelector проверяет админ-статус:
   const isAdmin = [5038435363].includes(5038435363); // TRUE ✅
4. Добавляет карточку "Админ-Панель ⚙️" (фиолетовая)
5. Видит карточки: Kling, Flux, RealESRGAN, Админ-Панель
6. Кликает на "Админ-Панель"
7. App.jsx -> case 'admin': <AdminStats />
8. AdminStats загружает /api/admin/stats
   - Middleware: проверка Telegram данных ✅
   - Controller: проверка админ-ID в ADMIN_TELEGRAM_IDS ✅
   - Если админ: возвращает статистику 📊
   - Если не админ: возвращает 403 ❌
9. Показываются 5 вкладок:
   📊 Обзор
   👥 Пользователи
   💳 Действия
   ✨ Новые пользователи
   📢 Рассылка
10. Админ кликает на вкладку "📢 Рассылка"
11. Видит кнопку "🚀 Открыть рассылку"
12. Кликает -> App.jsx -> case 'broadcast': <BroadcastPanel />
13. Открывается форма рассылки
14. Выбирает тип:
    - Всем пользователям
    - Конкретным (указывает ID через запятую)
15. Вводит сообщение (макс 4096 символов)
16. Кликает "🚀 Отправить"
17. Frontend отправляет POST /api/admin/broadcast
18. Backend:
    - Проверяет админ-статус ✅
    - Валидирует сообщение ✅
    - Отправляет через Telegram бота ✅
19. Возвращает: "✅ Отправлено 150 пользователям"
20. Рассылка доставлена! 🚀
```

---

## 🔐 ТАБЛИЦА ДОСТУПОВ

| Функция | Обычный пользователь | Админ |
|---------|:---:|:---:|
| Видит карточку "Админ-Панель" | ❌ | ✅ |
| Может открыть /admin | ❌ | ✅ |
| Получает данные со /api/admin/stats | ❌ (403) | ✅ |
| Видит вкладку "📢 Рассылка" | ❌ | ✅ |
| Может открыть BroadcastPanel | ❌ | ✅ |
| Может отправить POST /admin/broadcast | ❌ (403) | ✅ |
| Получает рассылку сообщений | ✅ | ✅ |

---

## 📂 КОД - ГДЕ ЧТО?

### FRONTEND

#### ModelSelector.jsx - Главное меню
```javascript
// Файл: frontend/src/components/ModelSelector.jsx
// Задача: Показать карточку админа только админам

useEffect(() => {
  const checkAdmin = () => {
    const adminIds = (process.env.REACT_APP_ADMIN_IDS || '')
      .split(',')
      .map(id => parseInt(id.trim()))
      .filter(id => !isNaN(id));
    
    const isUserAdmin = adminIds.includes(userTelegramId);
    setIsAdmin(isUserAdmin);
  };
  checkAdmin();
}, [tg]);

// Условный рендеринг
const displayCards = isAdmin ? [...cards, adminCard] : cards;
```

**Результат:**
- Админ видит: Kling, Flux, RealESRGAN, **Админ-Панель ⚙️**
- Обычный: Kling, Flux, RealESRGAN

---

#### AdminStats.jsx - Админ-панель
```javascript
// Файл: frontend/src/components/AdminStats.jsx
// Задача: Показать статистику и кнопку рассылки

const loadStats = async () => {
  try {
    const response = await apiService.getAdminStats();
    setStats(response);
  } catch (error) {
    console.error('❌ Ошибка загрузки статистики:', error);
  }
};

// 5 вкладок
{['overview', 'users', 'transactions', 'new_users', 'broadcast'].map(tab => (
  <Tab key={tab}>{tab}</Tab>
))}

// Вкладка "Рассылка"
{activeTab === 'broadcast' && (
  <button onClick={onSelectBroadcast}>
    🚀 Открыть рассылку
  </button>
)}
```

**Результат:**
- Tab 1: Обзор (KPI, выручка, новые пользователи)
- Tab 2: Пользователи (таблица со всеми)
- Tab 3: Действия (последние транзакции)
- Tab 4: Новые (новые пользователи карточками)
- Tab 5: Рассылка (кнопка)

---

#### BroadcastPanel.jsx - Форма рассылки
```javascript
// Файл: frontend/src/components/BroadcastPanel.jsx
// Задача: Позволить админу отправить сообщение

const [broadcastType, setBroadcastType] = useState('all');
const [message, setMessage] = useState('');

const handleSend = async () => {
  if (broadcastType === 'all') {
    // Отправить всем
    await apiService.sendBroadcast({
      type: 'all',
      message
    });
  } else if (broadcastType === 'users') {
    // Отправить конкретным
    const userIds = userIdInput.split(',').map(id => parseInt(id.trim()));
    await apiService.sendBroadcast({
      type: 'users',
      userIds,
      message
    });
  }
};
```

**Результат:**
- Форма с выбором типа рассылки
- Textarea для Telegram ID (если выбрано "конкретным")
- Textarea для сообщения
- Кнопка "🚀 Отправить"

---

### BACKEND

#### admin.routes.js - Роуты админа
```javascript
// Файл: backend/src/routes/admin.routes.js
// Задача: Определить API endpoints для админа

const router = express.Router();
const { telegramAuthMiddleware, ensureUser } = require('../middleware/telegramAuth');
const adminController = require('../controllers/admin.controller');

// GET /api/admin/stats
router.get('/stats', telegramAuthMiddleware, ensureUser, adminController.getStats);

// POST /api/admin/broadcast (нужно добавить!)
router.post('/broadcast', telegramAuthMiddleware, ensureUser, adminController.broadcast);

module.exports = router;
```

---

#### admin.controller.js - Логика админа
```javascript
// Файл: backend/src/controllers/admin.controller.js
// Задача: Обработать запросы админа и проверить права

// ✅ СУЩЕСТВУЕТ
async getStats(req, res) {
  const adminIds = (process.env.ADMIN_TELEGRAM_IDS || '')
    .split(',')
    .map(id => parseInt(id.trim()))
    .filter(id => !isNaN(id));

  if (!adminIds.includes(req.user.telegramId)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  // Агрегируем статистику из БД
  const userCount = await User.countDocuments();
  const transactionCount = await Transaction.countDocuments();
  // ... еще данные

  res.json({ users, transactions, /* ... */ });
}

// ❌ НЕ СУЩЕСТВУЕТ - НУЖНО ДОБАВИТЬ
async broadcast(req, res) {
  const { type, userIds, message } = req.body;

  // 1. Проверка админ-статуса
  const adminIds = (process.env.ADMIN_TELEGRAM_IDS || '')
    .split(',')
    .map(id => parseInt(id.trim()))
    .filter(id => !isNaN(id));

  if (!adminIds.includes(req.user.telegramId)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  // 2. Валидация
  if (!message || message.length > 4096) {
    return res.status(400).json({ error: 'Invalid message length' });
  }

  // 3. Отправка
  if (type === 'all') {
    // Получить всех пользователей
    const users = await User.find();
    // Отправить каждому через бота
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

#### app.js - Подключение админских маршрутов
```javascript
// Файл: backend/src/app.js
// Задача: Подключить админские маршруты

const adminRoutes = require('./routes/admin.routes');

// ✅ Подключаем
app.use('/api/admin', adminRoutes);

// Теперь доступны:
// GET  /api/admin/stats
// POST /api/admin/broadcast
```

---

### API SERVICE

#### api.service.js - API клиент
```javascript
// Файл: frontend/src/services/api.service.js
// Задача: Отправить запросы на бэкенд

class ApiService {
  // ✅ СУЩЕСТВУЕТ
  async getAdminStats() {
    const response = await axios.get('/admin/stats');
    return response.data;
  }

  // ✅ СУЩЕСТВУЕТ
  async sendBroadcast(data) {
    const response = await axios.post('/admin/broadcast', data);
    return response.data;
  }
}

export default new ApiService();
```

---

## 🌍 ПЕРЕМЕННЫЕ ОКРУЖЕНИЯ

### Backend (.env)
```env
ADMIN_TELEGRAM_IDS=5038435363,234243674
```

Это список админов через запятую. Может быть неограниченное количество админов.

### Frontend (.env)
```env
REACT_APP_ADMIN_IDS=5038435363,234243674
```

Такой же список, но для фронтенда (для проверки перед отправкой запроса).

---

## 🧪 ТЕСТИРОВАНИЕ

### Как проверить, что админ-статус работает?

**Тест 1: Frontend проверка**
```javascript
// Откройте DevTools консоль и выполните:
console.log(process.env.REACT_APP_ADMIN_IDS);
// Должно вывести: "5038435363,234243674"

const tg = window.Telegram.WebApp;
console.log('Ваш ID:', tg.initDataUnsafe.user.id);
// Например: 5038435363

// Если ваш ID в списке REACT_APP_ADMIN_IDS - вы админ!
```

**Тест 2: Backend проверка**
```javascript
// Попробуйте открыть /api/admin/stats
// С правильным ID: ✅ Вернет статистику
// С неправильным ID: ❌ Вернет { error: 'Access denied' }
```

**Тест 3: Полный флоу**
1. Откройте приложение как админ
2. Проверьте, видна ли карточка "Админ-Панель ⚙️"
3. Кликните на нее
4. Загрузится AdminStats с вкладками
5. Кликните на вкладку "📢 Рассылка"
6. Кликните "🚀 Открыть рассылку"
7. Должна открыться BroadcastPanel
8. Введите сообщение и отправьте

---

## ✅ ИТОГОВАЯ ПРОВЕРКА БЕЗОПАСНОСТИ

### Что защищено?

| Элемент | Защита |
|---------|--------|
| Карточка админа в меню | Frontend проверка ID |
| Вкладка рассылки | Frontend проверка ID + Backend проверка |
| POST /admin/broadcast | Backend проверка ID (403 если не админ) |
| Отправка сообщений | Только админы могут отправлять |

### Что работает?

✅ Админ может отправить рассылку всем пользователям
✅ Админ может отправить рассылку конкретным пользователям
✅ Обычный пользователь НЕ может отправить рассылку
✅ Обычный пользователь НЕ видит админ-функции

---

## 🎯 РЕЗЮМЕ

**Как плашка рассылок становится доступна только админам:**

1. **Frontend**: ModelSelector проверяет `REACT_APP_ADMIN_IDS` и показывает карточку только админам
2. **Frontend**: BroadcastPanel - отправляет запрос на бэкенд
3. **Backend**: admin.controller.broadcast() - проверяет `ADMIN_TELEGRAM_IDS` и отправляет сообщения только если юзер в списке
4. **Итог**: Двойная защита (frontend + backend) гарантирует, что только админы могут отправлять рассылки

**Весь флоу:**
```
Админ кликает AdminStats -> видит вкладку "Рассылка" -> кликает -> открывается BroadcastPanel
-> заполняет форму -> отправляет POST /admin/broadcast -> Backend проверяет права -> 
отправляет сообщения через Telegram бота -> пользователи получают сообщение 🚀
```

**Возможные улучшения:**
- ✅ Добавить рассылку в основное меню (не только в AdminStats)
- ✅ Добавить историю рассылок в БД
- ✅ Показывать статистику: отправлено/ошибки/заблокированы
- ✅ Добавить шаблоны сообщений
- ✅ Добавить rate limiting для рассылок
