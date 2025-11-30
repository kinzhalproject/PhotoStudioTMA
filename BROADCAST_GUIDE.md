# 📢 Гайд по отправке рассылок без фронтенда

## Вариант 1: PowerShell (рекомендуется для Windows) ⭐

### Установка
Если PowerShell скрипты выключены, выполни в PowerShell (администратор):
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Использование

**Отправить всем:**
```powershell
.\broadcast.ps1 -Message "Привет всем! 🎉"
```

**Отправить выбранным пользователям:**
```powershell
.\broadcast.ps1 -Message "Только для вас!" -Type users -UserIds "5038435363,234243674"
```

**Пример с HTML форматированием:**
```powershell
.\broadcast.ps1 -Message "<b>Новое обновление!</b>`n`nПроверьте новые возможности <u>прямо сейчас</u>" -Type all
```

---

## Вариант 2: Command Prompt (batch) 🐢

**Отправить всем:**
```cmd
broadcast.bat "Привет всем! 🎉"
```

**Отправить выбранным:**
```cmd
broadcast.bat "Только для вас!" "5038435363,234243674"
```

---

## Вариант 3: Node.js CLI

### Требования
```bash
npm install axios dotenv
```

### Использование

**Отправить всем:**
```bash
node broadcast-cli.js --type=all --message="Привет!"
```

**Отправить выбранным:**
```bash
node broadcast-cli.js --type=users --ids=5038435363,234243674 --message="Только для вас!"
```

---

## Вариант 4: curl (универсальный) 🌐

**Отправить всем:**
```bash
curl -X POST https://xn--b1agbi5aba5aq.shop/api/broadcast/send \
  -H "Content-Type: application/json" \
  -H "X-Telegram-Admin-Id: 5038435363" \
  -d '{"type":"all","message":"Привет всем! 🎉"}'
```

**Отправить выбранным:**
```bash
curl -X POST https://xn--b1agbi5aba5aq.shop/api/broadcast/send \
  -H "Content-Type: application/json" \
  -H "X-Telegram-Admin-Id: 5038435363" \
  -d '{"type":"users","userIds":[5038435363,234243674],"message":"Только для вас!"}'
```

---

## Локальный тестинг 🏠

Если тестируешь локально, измени URL в скриптах:
```
API_URL = "http://localhost:5000/api"
```

---

## Требования ✅

- ✅ Админ доступ (в ADMIN_TELEGRAM_IDS)
- ✅ Сообщение 1-4096 символов
- ✅ Для типа "users" - валидные Telegram ID

---

## Форматирование сообщений 🎨

Поддерживаются HTML теги:
- `<b>жирный текст</b>`
- `<i>курсив</i>`
- `<u>подчеркнуто</u>`
- `<code>код</code>`
- `<a href="https://example.com">ссылка</a>`
- Переводы строк: `\n`

Пример:
```
<b>Заголовок</b>

Это основной текст с <i>форматированием</i>.

<a href="https://t.me/yourbot">Открыть бота</a>
```

---

## Примеры команд

### Новое обновление
```powershell
.\broadcast.ps1 -Message "<b>🎉 Новое обновление!</b>`n`nПроверьте все новые возможности в приложении" -Type all
```

### Техническое обслуживание
```powershell
.\broadcast.ps1 -Message "<b>⚠️ Техническое обслуживание</b>`n`nСервис будет недоступен 30 мин. Приносим извинения!" -Type all
```

### Персональное предложение
```powershell
.\broadcast.ps1 -Message "Специальное предложение только для вас! Скидка 50% 🎁" -Type users -UserIds "5038435363,234243674"
```

---

## Устранение неполадок 🔧

### "Access denied"
- Проверь, что твой Telegram ID в ADMIN_TELEGRAM_IDS на сервере
- Перезагрузи бэкенд после изменения .env

### "Сообщение не может быть пустым"
- Проверь что ты передал -Message параметр

### "Некорректные ID пользователей"
- Проверь формат: должны быть числа разделённые запятой

### PowerShell: "cannot be loaded because running scripts is disabled"
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

---

## Быстрые команды для копирования

**Отправить тестовую рассылку всем:**
```powershell
.\broadcast.ps1 -Message "Тестовая рассылка ✅"
```

**Отправить тебе:**
```powershell
.\broadcast.ps1 -Message "Привет! 👋" -Type users -UserIds "5038435363"
```
