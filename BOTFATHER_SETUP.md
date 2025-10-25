# ✅ Настройка Mini App для бота @imgcreateaibot

## Текущий статус

✅ Бот подключен: @imgcreateaibot (ID: 8388539252)
✅ MINI_APP_URL: https://живоефото.shop
✅ Токен работает корректно

## Что нужно сделать в @BotFather

### 1. Создать Mini App

Откройте @BotFather в Telegram и выполните:

```
/newapp
```

**Выберите:** @imgcreateaibot

**Заполните данные:**

1. **Title (Название):**
   ```
   Живое фото AI
   ```

2. **Description (Описание):**
   ```
   Превращайте фотографии в живые видео с помощью ИИ. Оживление фото, реставрация, улучшение качества.
   ```

3. **Photo (Картинка 640x360):**
   - Загрузите квадратное изображение вашего приложения
   - Размер: 640x360 пикселей
   - Формат: JPG или PNG

4. **Demo GIF/Video (Опционально):**
   - Можно пропустить или загрузить демо

5. **Web App URL:**
   ```
   https://живоефото.shop
   ```
   ⚠️ ВАЖНО: URL должен быть HTTPS и доступен из интернета

6. **Short name (короткое имя):**
   ```
   aiapp
   ```
   или
   ```
   ai_models
   ```
   
   ℹ️ Это имя будет в URL: `https://t.me/imgcreateaibot/aiapp`

### 2. Настроить команды бота

```
/setcommands
```

**Выберите:** @imgcreateaibot

**Отправьте список команд:**
```
start - Запустить приложение
```

### 3. Настроить описание

```
/setdescription
```

**Выберите:** @imgcreateaibot

**Отправьте:**
```
🎬 Превращайте фотографии в живые видео!

• Оживление фото (Kling Elements)
• Реставрация и улучшение (Flux Kontext)
• Результат за 2-5 минут

Начните прямо сейчас - нажмите /start
```

### 4. Настроить короткое описание

```
/setabouttext
```

**Выберите:** @imgcreateaibot

**Отправьте:**
```
AI сервис для обработки фото и создания живых видео
```

### 5. Установить кнопку меню (опционально)

```
/setmenubutton
```

**Выберите:** @imgcreateaibot

**Тип:** Web App

**Текст кнопки:**
```
🚀 Открыть приложение
```

**URL:**
```
https://живоефото.shop
```

## Проверка настроек

После настройки проверьте:

1. **Откройте бота:** https://t.me/imgcreateaibot

2. **Проверьте описание:** Должно показываться при первом открытии

3. **Нажмите /start:** Должна появиться кнопка "🚀 Открыть приложение"

4. **Нажмите на кнопку:** Должно открыться ваше приложение

5. **Проверьте URL в браузере:** https://t.me/imgcreateaibot/aiapp

## Обновление frontend/.env

Убедитесь что в frontend есть правильное имя бота:

```env
# frontend/.env
REACT_APP_TELEGRAM_BOT_NAME=imgcreateaibot
REACT_APP_MODE=telegram
```

## Обновление ссылки в index.html

В `frontend/public/index.html` проверьте что используется правильный short name:

```javascript
var botUsername = 'imgcreateaibot';
var miniAppShortName = 'aiapp';  // или 'ai_models' - то что указали в @BotFather
```

Ссылка будет: `https://t.me/imgcreateaibot/aiapp`

## Тестирование

### На локальной машине:

```bash
# Backend
cd backend
npm run dev:telegram

# Frontend (в другом терминале)
cd frontend
npm start
```

Откройте: https://t.me/imgcreateaibot

### На production сервере:

```bash
# Убедитесь что APP_MODE=telegram в .env
cd backend
pm2 start server.js --name "tg-bot"
pm2 logs tg-bot

# Откройте в Telegram
# https://t.me/imgcreateaibot
```

## Если Mini App не открывается

### Проблема 1: "Failed to open Web App"

**Причина:** URL недоступен или не HTTPS

**Решение:**
1. Проверьте что https://живоефото.shop открывается в браузере
2. Проверьте SSL сертификат (должен быть валидным)
3. Убедитесь что нет редиректов HTTP → HTTPS

### Проблема 2: "This bot does not have a Web App"

**Причина:** Mini App не создан через @BotFather

**Решение:**
1. Выполните `/newapp` в @BotFather
2. Укажите правильный URL
3. Дождитесь подтверждения от BotFather

### Проблема 3: Кнопка "Открыть приложение" не появляется

**Причина:** Проблема в коде бота

**Решение:**
1. Проверьте что `MINI_APP_URL` правильный в `.env`
2. Перезапустите сервер
3. Отправьте `/start` боту заново

## Проверка через curl

```bash
# Получить информацию о Mini App
curl "https://api.telegram.org/bot<ВАШ_ТОКЕН>/getWebAppInfo?web_app_short_name=aiapp"

# Отправить сообщение с кнопкой (тест)
curl -X POST "https://api.telegram.org/bot<ВАШ_ТОКЕН>/sendMessage" \
  -H "Content-Type: application/json" \
  -d '{
    "chat_id": "<ВАШ_TELEGRAM_ID>",
    "text": "Тест Mini App",
    "reply_markup": {
      "inline_keyboard": [[{
        "text": "Открыть",
        "web_app": {"url": "https://живоефото.shop"}
      }]]
    }
  }'
```

## Финальный чеклист

- [ ] Mini App создан через @BotFather (`/newapp`)
- [ ] Указан правильный `https://живоефото.shop`
- [ ] Short name установлен (например: `aiapp`)
- [ ] Команда `/start` настроена через `/setcommands`
- [ ] Описание установлено через `/setdescription`
- [ ] `MINI_APP_URL` в `.env` совпадает с URL в @BotFather
- [ ] SSL сертификат валиден на домене
- [ ] Бот запущен на сервере (`pm2 list`)
- [ ] `/start` в Telegram показывает кнопку
- [ ] Кнопка открывает приложение
- [ ] Frontend работает в режиме `telegram`

---

**Готово!** Теперь бот должен работать правильно. Пользователи смогут открыть Mini App через кнопку при нажатии `/start`.
