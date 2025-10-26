# 🚀 Production Deployment Guide

Пошаговая инструкция по деплою Living Photo Backend на production сервер.

---

## ✅ Предварительные требования

На сервере должно быть установлено:
- Node.js 16+
- MongoDB 6.0+
- PM2 (глобально): `npm install -g pm2`
- Nginx (для reverse proxy)

---

## 📝 Шаг 1: Подготовка на локальной машине

### 1.1 Тест бота

```bash
cd backend
npm run test-bot
```

**Ожидаемый результат:**
```
✅ Direct API call successful!
✅ node-telegram-bot-api works too!
✅ All checks passed! Bot is ready.
```

Если тест не прошёл - исправьте проблемы перед деплоем!

### 1.2 Проверка .env файла

Убедитесь что `backend/.env` содержит правильные значения для production:

```env
APP_MODE=telegram
PORT=5000
NODE_ENV=production

MONGODB_URI=mongodb://localhost:27017/tg_miniapp

TELEGRAM_BOT_TOKEN=8388539252:AAFyL0oPi3AHubZME5FQm7cnsXAq3pT-Cxs
MINI_APP_URL=https://живоефото.shop

GENAPI_KEY=sk-xxx...

ADMIN_TELEGRAM_IDS=5044857461

CORS_ORIGIN=https://живоефото.shop
```

---

## 📦 Шаг 2: Загрузка на сервер

### Вариант A: Через Git (рекомендуется)

```bash
# На сервере
cd /var/www
git clone https://github.com/Jeenani/tg-miniapp.git backend
cd backend

# Или обновить существующий
cd /var/www/backend
git pull origin main
```

### Вариант B: Через SCP

```bash
# С локальной машины
scp -r backend/* user@server:/var/www/backend/
```

---

## 🔧 Шаг 3: Настройка на сервере

### 3.1 Создать .env файл

```bash
cd /var/www/backend
nano .env
```

Вставьте содержимое из локального .env файла.

### 3.2 Установить зависимости

```bash
npm install --production
```

### 3.3 Создать директорию для логов

```bash
mkdir -p logs
```

---

## 🚀 Шаг 4: Деплой с помощью скрипта

### Автоматический деплой (рекомендуется)

```bash
chmod +x deploy.sh
./deploy.sh
```

Скрипт выполнит:
1. ✅ Проверку файлов
2. ✅ Тест бота
3. ✅ Установку зависимостей
4. ✅ Остановку старых процессов PM2
5. ✅ Запуск с новой конфигурацией
6. ✅ Сохранение конфигурации PM2

### Ручной деплой (если нужен больший контроль)

```bash
# 1. Тест бота
node test-bot.js

# 2. Остановить PM2
pm2 stop living-photo-backend
pm2 delete living-photo-backend

# 3. Запустить
pm2 start ecosystem.config.js

# 4. Сохранить
pm2 save

# 5. Автозапуск при перезагрузке
pm2 startup systemd
```

---

## 📊 Шаг 5: Проверка работы

### 5.1 Проверить статус PM2

```bash
pm2 status
```

**Ожидаемый результат:**
```
┌─────┬──────────────────────┬─────────┬─────────┬──────────┐
│ id  │ name                 │ mode    │ status  │ cpu      │
├─────┼──────────────────────┼─────────┼─────────┼──────────┤
│ 0   │ living-photo-backend │ fork    │ online  │ 0%       │
└─────┴──────────────────────┴─────────┴─────────┴──────────┘
```

### 5.2 Проверить логи

```bash
pm2 logs living-photo-backend --lines 50
```

**Искать в логах:**
```
✅ MongoDB подключена
✅ Сервер запущен на порту 5000
✅ Bot connected successfully!
🤖 Username: @imgcreateaibot
🔄 Polling is active
```

### 5.3 Проверить бота в Telegram

1. Откройте [@imgcreateaibot](https://t.me/imgcreateaibot)
2. Отправьте `/start`
3. Должна появиться кнопка "🚀 Открыть приложение"
4. Нажмите на кнопку - должно открыться приложение

---

## 🔍 Мониторинг

### Просмотр логов в реальном времени

```bash
pm2 logs living-photo-backend
```

### Интерактивный мониторинг

```bash
pm2 monit
```

### Проверка памяти и CPU

```bash
pm2 status
```

### Просмотр логов за последний час

```bash
# Все логи
tail -f /var/www/backend/logs/pm2-combined.log

# Только ошибки
tail -f /var/www/backend/logs/pm2-error.log

# Только вывод
tail -f /var/www/backend/logs/pm2-out.log
```

---

## 🔄 Обновление приложения

### При изменении кода

```bash
cd /var/www/backend

# Получить изменения
git pull origin main

# Установить новые зависимости (если есть)
npm install --production

# Перезапустить
pm2 restart living-photo-backend

# Проверить логи
pm2 logs living-photo-backend --lines 30
```

### При изменении .env файла

```bash
# Отредактировать .env
nano .env

# Перезапустить с новыми переменными
pm2 restart living-photo-backend --update-env

# Проверить что переменные применились
pm2 logs living-photo-backend --lines 20
```

---

## ⚙️ PM2 команды

### Основные команды

```bash
# Запуск
pm2 start ecosystem.config.js

# Перезапуск
pm2 restart living-photo-backend

# Остановка
pm2 stop living-photo-backend

# Удаление из списка
pm2 delete living-photo-backend

# Все процессы
pm2 restart all
pm2 stop all
pm2 delete all
```

### Логи

```bash
# Показать последние 100 строк
pm2 logs living-photo-backend --lines 100

# Только ошибки
pm2 logs living-photo-backend --err

# Без потоковой трансляции
pm2 logs living-photo-backend --nostream

# Очистить логи
pm2 flush
```

### Информация

```bash
# Статус всех процессов
pm2 list

# Детальная информация
pm2 show living-photo-backend

# Переменные окружения
pm2 env 0
```

---

## 🐛 Troubleshooting

### Проблема: PM2 не запускается

```bash
# Проверить синтаксис ecosystem.config.js
node -c ecosystem.config.js

# Проверить что PM2 установлен
pm2 --version

# Переустановить PM2
npm install -g pm2
```

### Проблема: Бот не отвечает

```bash
# 1. Проверить логи
pm2 logs living-photo-backend --lines 100 | grep -i "bot\|error"

# 2. Тест бота
node test-bot.js

# 3. Проверить токен
echo $TELEGRAM_BOT_TOKEN

# 4. Перезапустить
pm2 restart living-photo-backend
```

### Проблема: MongoDB connection error

```bash
# Проверить что MongoDB запущен
sudo systemctl status mongodb

# Запустить MongoDB
sudo systemctl start mongodb

# Проверить подключение
mongosh mongodb://localhost:27017/tg_miniapp
```

### Проблема: Port 5000 already in use

```bash
# Найти процесс на порту 5000
lsof -i :5000
# или
netstat -tulpn | grep :5000

# Убить процесс
kill -9 <PID>

# Или изменить порт в .env
echo "PORT=5001" >> .env
pm2 restart living-photo-backend --update-env
```

### Проблема: High memory usage

```bash
# Проверить использование памяти
pm2 status

# Если > 2GB - перезапустить
pm2 restart living-photo-backend

# Изменить лимит в ecosystem.config.js
max_memory_restart: '3G'
```

---

## 📱 Frontend деплой

После деплоя backend, обновите frontend:

```bash
# На локальной машине
cd frontend
npm run build

# Загрузите на сервер
scp -r build/* user@server:/var/www/frontend/build/

# На сервере перезапустите Nginx
sudo systemctl reload nginx
```

---

## ✅ Финальная проверка

После деплоя убедитесь что всё работает:

- [ ] PM2 статус: `pm2 status` показывает "online"
- [ ] Логи без ошибок: `pm2 logs living-photo-backend --lines 50`
- [ ] Бот отвечает в Telegram: `/start` работает
- [ ] API доступен: `curl http://localhost:5000/health`
- [ ] MongoDB подключена: в логах есть "MongoDB подключена"
- [ ] Frontend открывается: https://живоефото.shop
- [ ] Mini App работает: кнопка в боте открывает приложение

---

## 📚 Дополнительные ресурсы

- [Backend README](./backend/README.md) - детальная документация API
- [Frontend README](./frontend/README.md) - документация React приложения
- [PM2 Documentation](https://pm2.keymetrics.io/docs/usage/quick-start/)
- [Telegram Bot API](https://core.telegram.org/bots/api)

---

**Готово! 🎉 Ваш Living Photo Bot работает в production!**
