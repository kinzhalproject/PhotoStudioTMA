# Диагностика и исправление проблем с Telegram ботом

## Быстрая проверка

### Шаг 1: Тест подключения бота

```bash
cd backend
npm run test-bot
```

**Что должно произойти:**
- ✅ Показывается информация о боте (@username, ID, имя)
- ✅ Ссылка на бота в Telegram
- ✅ "Все проверки пройдены успешно!"

**Если ошибка:**
- ❌ "TELEGRAM_BOT_TOKEN не найден" → Добавьте токен в `.env`
- ❌ "401 Unauthorized" → Неверный токен, получите новый через @BotFather
- ❌ "ENOTFOUND" → Проблемы с сетью/файрволом

## Основные проблемы и решения

### 1. Бот не запускается на сервере

**Симптомы:**
- Сервер запускается, но бот не отвечает
- В логах нет сообщения "✅ Бот успешно подключен"
- Команда `/start` не работает

**Проверка:**

```bash
# На сервере проверьте .env файл
cat backend/.env | grep TELEGRAM
```

**Должно быть:**
```env
TELEGRAM_BOT_TOKEN=ваш_токен_без_пробелов
MINI_APP_URL=https://ваш-домен.com
APP_MODE=telegram
```

**Решение:**

1. **Проверьте токен через curl:**
```bash
curl https://api.telegram.org/bot<ВАШ_ТОКЕН>/getMe
```

Если ответ `{"ok":true,"result":{...}}` → токен правильный
Если `{"ok":false,"error_code":401}` → токен неверный

2. **Получите новый токен:**
- Откройте @BotFather в Telegram
- Отправьте `/token`
- Выберите вашего бота
- Скопируйте новый токен
- Обновите `TELEGRAM_BOT_TOKEN` в `.env`

3. **Перезапустите сервер:**
```bash
pm2 restart all
# или
npm run start
```

### 2. Polling конфликт (409 Conflict)

**Симптомы:**
- Ошибка: `409 Conflict: terminated by other getUpdates request`
- Бот запускается, но не отвечает

**Причина:**
- Бот запущен в двух местах одновременно (локально + на сервере)
- Webhook установлен, но используется polling

**Решение:**

1. **Остановите все экземпляры бота:**
```bash
# На сервере
pm2 stop all

# Локально
# Ctrl+C в терминале где запущен npm run dev
```

2. **Удалите webhook (если был установлен):**
```bash
curl https://api.telegram.org/bot<ВАШ_ТОКЕН>/deleteWebhook
```

3. **Запустите бота только в одном месте:**
```bash
# ЛИБО на сервере
pm2 start npm --name "tg-bot" -- start

# ЛИБО локально (для разработки)
npm run dev:telegram
```

### 3. MINI_APP_URL неправильный

**Симптомы:**
- Бот отвечает на `/start`
- Кнопка "Открыть приложение" не работает
- Ошибка "Failed to open Web App"

**Проверка:**
```bash
echo $MINI_APP_URL  # Linux/Mac
echo %MINI_APP_URL%  # Windows
```

**Требования к URL:**
- ✅ Должен начинаться с `https://` (НЕ `http://`)
- ✅ Должен быть доступен из интернета
- ❌ `http://localhost:3000` НЕ работает в продакшене

**Решение для production:**

1. **Укажите реальный домен:**
```env
MINI_APP_URL=https://yourdomain.com
```

2. **Настройте Mini App через @BotFather:**
```
/newapp
[Выберите вашего бота]
Название: Живое фото AI
Описание: AI обработка фото и видео
Фото: [загрузите 640x360]
Web App URL: https://yourdomain.com
Short name: aiapp
```

3. **Перезапустите бота:**
```bash
pm2 restart all
```

### 4. Сервер не видит .env файл

**Симптомы:**
- Ошибка "TELEGRAM_BOT_TOKEN не найден"
- Но файл `.env` существует

**Проверка:**
```bash
cd backend
ls -la .env  # Linux/Mac
dir .env     # Windows
```

**Решение:**

1. **Убедитесь что файл в правильной директории:**
```
backend/
  .env          ← ЗДЕСЬ
  server.js
  package.json
  src/
    telegram-bot.js
```

2. **Проверьте содержимое:**
```bash
cat backend/.env  # Linux/Mac
type backend\.env  # Windows
```

3. **Проверьте права доступа (Linux):**
```bash
chmod 600 backend/.env
```

4. **Для PM2 укажите путь явно:**
```bash
pm2 start server.js --env-file .env
```

### 5. Файрвол блокирует Telegram API

**Симптомы:**
- Ошибка `ETIMEDOUT` или `ENOTFOUND`
- Долгая попытка подключения

**Проверка:**
```bash
# Проверьте доступность Telegram API
curl https://api.telegram.org/bot<ВАШ_ТОКЕН>/getMe
```

**Решение:**

1. **Добавьте Telegram в whitelist файрвола:**
```bash
# UFW (Ubuntu)
sudo ufw allow out 443/tcp comment 'Telegram API'

# iptables
sudo iptables -A OUTPUT -p tcp --dport 443 -d 149.154.160.0/20 -j ACCEPT
```

2. **Проверьте proxy настройки:**
```env
# Если нужен proxy
HTTP_PROXY=http://proxy.example.com:8080
HTTPS_PROXY=http://proxy.example.com:8080
```

### 6. Бот работает локально, но не на сервере

**Чеклист для production:**

```bash
# 1. Проверьте Node.js версию (должен быть >= 16)
node --version

# 2. Установите зависимости
cd backend
npm install

# 3. Проверьте .env
cat .env | grep -E "TELEGRAM|MINI_APP|APP_MODE"

# 4. Проверьте MongoDB
mongosh --eval "db.version()"

# 5. Тест подключения бота
npm run test-bot

# 6. Запустите сервер с логами
npm start 2>&1 | tee bot.log
```

## Правильная настройка с нуля

### На локальной машине (разработка):

```env
# backend/.env
APP_MODE=standalone  # или telegram для тестов
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
MINI_APP_URL=http://localhost:3000
PORT=5000
MONGODB_URI=mongodb://localhost:27017/tg_miniapp
```

```bash
npm run dev
```

### На production сервере:

```env
# backend/.env
APP_MODE=telegram
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
MINI_APP_URL=https://yourdomain.com
PORT=5000
MONGODB_URI=mongodb://localhost:27017/tg_miniapp
```

```bash
# Установка PM2
npm install -g pm2

# Запуск
pm2 start server.js --name "tg-miniapp"

# Автозапуск при перезагрузке
pm2 startup
pm2 save

# Проверка логов
pm2 logs tg-miniapp
```

## Команды для отладки

```bash
# Проверка статуса бота
npm run test-bot

# Просмотр логов (PM2)
pm2 logs --lines 100

# Перезапуск
pm2 restart all

# Остановка
pm2 stop all

# Удаление webhook (если есть)
curl -X POST https://api.telegram.org/bot<TOKEN>/deleteWebhook

# Проверка текущего webhook
curl https://api.telegram.org/bot<TOKEN>/getWebhookInfo

# Получить обновления вручную
curl https://api.telegram.org/bot<TOKEN>/getUpdates
```

## Чек-лист перед запуском на production

- [ ] Токен бота правильный и работает (`npm run test-bot`)
- [ ] `MINI_APP_URL` указывает на HTTPS домен
- [ ] `APP_MODE=telegram` в `.env`
- [ ] MongoDB запущена и доступна
- [ ] Файрвол разрешает исходящие соединения на порт 443
- [ ] Нет webhook установлен (если используется polling)
- [ ] Бот настроен через @BotFather (команды + Mini App)
- [ ] SSL сертификат установлен и валиден
- [ ] PM2 настроен для автозапуска
- [ ] Логи доступны (`pm2 logs`)

## Полезные ссылки

- 📚 Telegram Bot API: https://core.telegram.org/bots/api
- 🤖 @BotFather - создание и настройка ботов
- 📰 @BotNews - новости и статус Telegram Bot API
- 💬 @BotSupport - техническая поддержка

## Частые ошибки

### ❌ "Cannot find module 'node-telegram-bot-api'"
```bash
cd backend
npm install node-telegram-bot-api
```

### ❌ "Module not found: Error: Can't resolve './telegram-bot'"
Проверьте путь в `server.js`:
```javascript
require('./src/telegram-bot');  // Правильно
require('./telegram-bot');      // Неправильно
```

### ❌ "getaddrinfo ENOTFOUND api.telegram.org"
Проблема с DNS. Решение:
```bash
# Добавьте Google DNS
echo "nameserver 8.8.8.8" | sudo tee -a /etc/resolv.conf
```

### ❌ Бот отправляет сообщения дважды
Остановите все дубликаты:
```bash
pm2 list  # Покажет все процессы
pm2 delete all
pm2 start server.js --name "tg-bot" -i 1  # Только 1 инстанс
```

---

**Если ничего не помогло:**

1. Создайте нового тестового бота через @BotFather
2. Используйте его токен для теста
3. Если работает - проблема в настройках старого бота
4. Если не работает - проблема в коде/сервере
