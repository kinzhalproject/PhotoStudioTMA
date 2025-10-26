# ⚡ Быстрые команды для Living Photo Backend

## 🧪 Локальное тестирование

```bash
# Тест бота перед деплоем
cd backend
npm run test-bot
# или
node test-bot.js

# Запуск в standalone режиме
npm run dev:standalone

# Запуск в telegram режиме
npm run dev:telegram
```

---

## 🚀 Production деплой

```bash
# На сервере: автоматический деплой
cd /var/www/backend
chmod +x deploy.sh
./deploy.sh

# Или ручной деплой
node test-bot.js               # Тест
pm2 stop all                   # Остановка
pm2 delete all                 # Удаление
pm2 start ecosystem.config.js  # Запуск
pm2 save                       # Сохранение
```

---

## 📊 PM2 команды

```bash
# Статус
pm2 status
pm2 list

# Логи
pm2 logs living-photo-backend
pm2 logs living-photo-backend --lines 100
pm2 logs living-photo-backend --err

# Управление
pm2 restart living-photo-backend
pm2 stop living-photo-backend
pm2 delete living-photo-backend

# Все процессы
pm2 restart all
pm2 stop all

# Мониторинг
pm2 monit

# Детали
pm2 show living-photo-backend
pm2 env 0
```

---

## 🔄 Обновление

```bash
# Git pull + restart
cd /var/www/backend
git pull origin main
npm install --production
pm2 restart living-photo-backend

# Обновить переменные .env
pm2 restart living-photo-backend --update-env

# Rebuild frontend
cd /var/www/frontend
npm run build
sudo systemctl reload nginx
```

---

## 🐛 Troubleshooting

```bash
# Проверить логи бота
pm2 logs living-photo-backend | grep -i "bot\|error"

# Проверить MongoDB
sudo systemctl status mongodb
mongosh mongodb://localhost:27017/tg_miniapp

# Проверить порт
lsof -i :5000
netstat -tulpn | grep :5000

# Убить процесс на порту
kill -9 <PID>

# Очистить логи PM2
pm2 flush

# Переустановить зависимости
rm -rf node_modules package-lock.json
npm install --production
```

---

## 🔍 Диагностика

```bash
# Проверить что бот работает
curl https://api.telegram.org/bot<TOKEN>/getMe

# Проверить API
curl http://localhost:5000/health

# Проверить Nginx
sudo nginx -t
sudo systemctl status nginx

# Проверить PM2 автозапуск
pm2 startup
pm2 save

# Проверить используемую память
pm2 status
free -h
```

---

## 📱 Frontend

```bash
# Build
cd frontend
npm run build

# Upload
scp -r build/* user@server:/var/www/frontend/build/

# Или через Git на сервере
cd /var/www/frontend
git pull origin main
npm run build

# Reload Nginx
sudo systemctl reload nginx
```

---

## ⚙️ Конфигурация

### Изменить .env на сервере
```bash
nano /var/www/backend/.env
pm2 restart living-photo-backend --update-env
```

### Изменить ecosystem.config.js
```bash
nano /var/www/backend/ecosystem.config.js
pm2 delete living-photo-backend
pm2 start ecosystem.config.js
pm2 save
```

### Изменить лимит памяти
```bash
# В ecosystem.config.js
max_memory_restart: '3G'

# Перезапустить
pm2 restart living-photo-backend
```

---

## 📝 Логи

```bash
# PM2 логи
tail -f /var/www/backend/logs/pm2-combined.log
tail -f /var/www/backend/logs/pm2-error.log
tail -f /var/www/backend/logs/pm2-out.log

# Nginx логи
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log

# MongoDB логи
tail -f /var/log/mongodb/mongod.log
```

---

## 🎯 Быстрая проверка работы

```bash
# 1. PM2 статус
pm2 status

# 2. Логи (последние 30 строк)
pm2 logs living-photo-backend --lines 30 --nostream

# 3. Искать в логах
pm2 logs living-photo-backend --lines 100 | grep "✅ Bot connected"
pm2 logs living-photo-backend --lines 100 | grep "🔄 Polling is active"

# 4. Проверить API
curl http://localhost:5000/health

# 5. Открыть бота
# https://t.me/imgcreateaibot
```

---

## 🚨 Аварийное восстановление

```bash
# 1. Остановить всё
pm2 kill

# 2. Проверить что порт свободен
lsof -i :5000
kill -9 <PID>  # если нужно

# 3. Проверить MongoDB
sudo systemctl restart mongodb

# 4. Заново запустить
cd /var/www/backend
pm2 start ecosystem.config.js
pm2 save

# 5. Проверить логи
pm2 logs living-photo-backend --lines 50
```

---

## 📞 Контакты и ресурсы

- **Документация:** [PRODUCTION_DEPLOY.md](./PRODUCTION_DEPLOY.md)
- **Backend API:** [backend/README.md](./backend/README.md)
- **Frontend:** [frontend/README.md](./frontend/README.md)
- **Telegram Bot:** [@imgcreateaibot](https://t.me/imgcreateaibot)
- **Domain:** https://живоефото.shop
