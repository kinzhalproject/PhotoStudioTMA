# ✅ ЧЕКЛИСТ ПЕРЕД ЗАПУСКОМ В ПРОДАКШН

## 🔴 КРИТИЧЕСКИ ВАЖНО (сделать ОБЯЗАТЕЛЬНО)

- [ ] **Проверьте .env не в git:**
  ```bash
  git status | grep .env
  git ls-files | grep .env
  ```
  Если .env в git - немедленно удалите и смените ВСЕ токены!

- [ ] **Установите новые зависимости:**
  ```bash
  cd backend
  npm install
  ```

- [ ] **Проверьте NODE_ENV=production в .env**

- [ ] **Настройте webhook в YooKassa:**
  - URL: `https://ваш-домен.com/api/payment/webhook`
  - События: `payment.succeeded`, `payment.canceled`

- [ ] **Проверьте домен в CORS_ORIGIN в .env**

- [ ] **Включите HTTPS (Let's Encrypt):**
  ```bash
  sudo certbot --nginx -d ваш-домен.com
  ```

---

## ⚠️ ВАЖНО (настоятельно рекомендуется)

- [ ] **Запустите через PM2:**
  ```bash
  npm install -g pm2
  pm2 start server.js --name tg-miniapp
  pm2 save
  pm2 startup
  ```

- [ ] **Настройте firewall:**
  ```bash
  sudo ufw allow 22
  sudo ufw allow 80
  sudo ufw allow 443
  sudo ufw enable
  ```

- [ ] **Настройте MongoDB авторизацию** (если еще не сделано)

- [ ] **Настройте backup MongoDB:**
  ```bash
  mongodump --db tg_miniapp --out /backup/$(date +%Y%m%d)
  ```

---

## 💡 РЕКОМЕНДУЕТСЯ (улучшит стабильность)

- [ ] Добавьте мониторинг (Sentry, Rollbar)
- [ ] Настройте логирование в файл (Winston)
- [ ] Настройте автоматический backup (cron)
- [ ] Добавьте health check endpoint
- [ ] Настройте nginx reverse proxy

---

## 🧪 ТЕСТИРОВАНИЕ ПЕРЕД ЗАПУСКОМ

- [ ] **Проверьте подключение к MongoDB:**
  ```bash
  npm start
  # Должно быть: "✅ MongoDB подключена"
  ```

- [ ] **Проверьте Telegram бота:**
  ```bash
  npm run test-bot
  ```

- [ ] **Проверьте webhook вручную** (используйте Postman/curl с IP YooKassa)

- [ ] **Сделайте тестовый платеж на 10₽**

---

## 📋 БЫСТРАЯ ПРОВЕРКА БЕЗОПАСНОСТИ

```bash
# 1. .env не в git?
git ls-files | grep "\.env$"
# Должно быть пусто!

# 2. Установлены ли новые пакеты?
npm list helmet express-rate-limit
# Должны быть установлены

# 3. NODE_ENV=production?
grep NODE_ENV backend/.env
# Должно быть: NODE_ENV=production

# 4. Правильный домен в CORS?
grep CORS_ORIGIN backend/.env
# Должен быть ваш продакшн домен
```

---

## 🚀 КОМАНДЫ ЗАПУСКА

### Первый запуск:
```bash
cd backend
npm install
npm start
```

### С PM2 (рекомендуется):
```bash
pm2 start server.js --name tg-miniapp
pm2 logs tg-miniapp
pm2 status
```

### Проверка логов:
```bash
pm2 logs tg-miniapp --lines 100
```

### Перезапуск после изменений:
```bash
pm2 restart tg-miniapp
```

---

## 📞 ЧТО ДЕЛАТЬ ЕСЛИ ЧТО-ТО СЛОМАЛОСЬ

1. **Проверьте логи:**
   ```bash
   pm2 logs tg-miniapp --lines 200
   ```

2. **Проверьте MongoDB:**
   ```bash
   sudo systemctl status mongod
   ```

3. **Проверьте порт:**
   ```bash
   netstat -tulpn | grep 5000
   ```

4. **Перезапустите сервис:**
   ```bash
   pm2 restart tg-miniapp
   ```

---

## ✅ ГОТОВО К ЗАПУСКУ

Когда все пункты выше отмечены - можно запускать в продакшн! 🎉

**Важно:** После запуска следите за логами первые 24 часа.
