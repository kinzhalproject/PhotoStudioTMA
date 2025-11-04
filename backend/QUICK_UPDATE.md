# 🚀 БЫСТРАЯ УСТАНОВКА ОБНОВЛЕНИЙ БЕЗОПАСНОСТИ

## Что было исправлено:
- ✅ Webhook YooKassa - защита от поддельных платежей
- ✅ Telegram Auth - защита от replay-атак (срок действия 24 часа)
- ✅ Rate Limiting - защита от DDoS
- ✅ Helmet - защита HTTP заголовков
- ✅ Уменьшен лимит JSON с 50MB до 10MB

## Шаг 1: Установите новые зависимости

```bash
cd backend
npm install
```

Будут установлены:
- `helmet@^8.0.0`
- `express-rate-limit@^7.1.5`

## Шаг 2: Проверьте что .env не в git

```bash
git status | grep .env
```

Если показывает .env - СРОЧНО:
```bash
git rm --cached .env
git commit -m "Remove .env from git"
# СМЕНИТЕ ВСЕ ТОКЕНЫ В .env!
```

## Шаг 3: Перезапустите сервер

```bash
npm start
```

Или с PM2:
```bash
pm2 restart tg-miniapp
```

## Готово! ✅

Смотрите полный отчет в:
- `SECURITY_AUDIT.md` - подробный отчет по безопасности
- `DEPLOYMENT_CHECKLIST.md` - чеклист перед продакшн

---

## Измененные файлы:

1. `backend/src/middleware/telegramAuth.js` - добавлена проверка срока токена
2. `backend/src/services/yookassa.service.js` - проверка IP webhook
3. `backend/src/controllers/payment.controller.js` - валидация суммы
4. `backend/src/app.js` - helmet + rate limiting
5. `backend/package.json` - новые зависимости

**Все изменения обратно совместимы!** Ничего не сломается.
