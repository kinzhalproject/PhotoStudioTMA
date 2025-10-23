# 📤 Загрузка проекта на GitHub

Пошаговая инструкция по загрузке проекта на GitHub.

---

## 🚀 Быстрая инструкция

### 1. Создайте репозиторий на GitHub

1. Откройте https://github.com/new
2. Заполните:
   - **Repository name:** `tg-miniapp` (или своё название)
   - **Description:** "Telegram Mini App with AI Models"
   - **Public** или **Private** (на ваш выбор)
   - ❌ **НЕ** ставьте галочку "Add a README file"
   - ❌ **НЕ** добавляйте .gitignore
   - ❌ **НЕ** выбирайте лицензию
3. Нажмите **"Create repository"**

### 2. Инициализируйте Git локально

Откройте PowerShell в папке проекта и выполните:

```powershell
# Перейдите в папку проекта
cd C:\Users\User\Desktop\tg-miniapp

# Инициализируйте Git
git init

# Добавьте все файлы
git add .

# Проверьте что добавилось (должны увидеть зеленые файлы)
git status

# Создайте первый commit
git commit -m "Initial commit: Telegram Mini App with AI Models"
```

### 3. Подключите удалённый репозиторий

```powershell
# Замените YOUR-USERNAME на ваш GitHub username
git remote add origin https://github.com/YOUR-USERNAME/tg-miniapp.git

# Проверьте что remote добавлен
git remote -v
```

### 4. Загрузите код на GitHub

```powershell
# Переименуйте ветку в main (если нужно)
git branch -M main

# Загрузите код
git push -u origin main
```

### 5. Готово! 🎉

Откройте https://github.com/YOUR-USERNAME/tg-miniapp и увидите свой проект!

---

## 📋 Полная инструкция с пояснениями

### Шаг 1: Проверка Git

Убедитесь что Git установлен:

```powershell
git --version
```

Если Git не установлен, скачайте: https://git-scm.com/download/win

### Шаг 2: Настройка Git (первый раз)

Если вы не настраивали Git ранее:

```powershell
# Настройте имя
git config --global user.name "Your Name"

# Настройте email (тот же, что на GitHub)
git config --global user.email "your.email@example.com"

# Проверьте настройки
git config --global --list
```

### Шаг 3: Проверка .gitignore

Убедитесь что созданы файлы:
- ✅ `.gitignore` (корневой)
- ✅ `backend/.gitignore`
- ✅ `frontend/.gitignore`

Эти файлы исключат из репозитория:
- `node_modules/` - библиотеки (будут установлены через npm install)
- `.env` - секретные ключи
- `uploads/` - временные файлы
- `build/`, `dist/` - собранные файлы

### Шаг 4: Создание .env.example

Создайте примеры конфигураций (без настоящих ключей):

**backend/.env.example:**
```env
APP_MODE=standalone
GENAPI_KEY=your_genapi_key_here
VSEGPT_KEY=your_vsegpt_key_here
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
PORT=5000
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development
```

**frontend/.env.example:**
```env
REACT_APP_MODE=standalone
REACT_APP_API_URL=http://localhost:5000
```

### Шаг 5: Инициализация репозитория

```powershell
# Перейдите в папку проекта
cd C:\Users\User\Desktop\tg-miniapp

# Инициализируйте Git
git init
```

### Шаг 6: Добавление файлов

```powershell
# Добавьте все файлы
git add .

# Проверьте статус
git status
```

**Должны увидеть:**
- ✅ `start-all.js`
- ✅ `package.json`
- ✅ `README.md`
- ✅ `COMPLETE_GUIDE.md`
- ✅ `backend/` (все файлы кроме node_modules, .env, uploads/*)
- ✅ `frontend/` (все файлы кроме node_modules, .env, build/)

**НЕ должны видеть:**
- ❌ `node_modules/`
- ❌ `.env` файлы
- ❌ `backend/uploads/*` (кроме .gitkeep)
- ❌ `build/`, `dist/`

### Шаг 7: Создание commit

```powershell
git commit -m "Initial commit: Telegram Mini App with AI Models

- Backend: Express server with GenAPI and VseGPT integration
- Frontend: React 19 with 5 AI models
- Models: Kling Elements, Kling v2.1, Real ESRGAN, Flux Kontext, Photo Restoration
- Features: Standalone and Telegram Mini App modes
- Documentation: Complete guide and README"
```

### Шаг 8: Подключение GitHub

```powershell
# Добавьте remote (замените YOUR-USERNAME)
git remote add origin https://github.com/YOUR-USERNAME/tg-miniapp.git

# Проверьте
git remote -v
```

### Шаг 9: Push на GitHub

```powershell
# Переименуйте ветку в main
git branch -M main

# Загрузите код
git push -u origin main
```

**При первом push** может потребоваться авторизация:
- Введите GitHub username
- Вместо пароля используйте **Personal Access Token**

### Шаг 10: Создание Personal Access Token (если нужно)

Если Git запросит пароль:

1. Откройте https://github.com/settings/tokens
2. Нажмите **"Generate new token"** → **"Classic"**
3. Выберите:
   - **Note:** "Git access from PC"
   - **Expiration:** 90 days (или больше)
   - **Scopes:** ✅ `repo` (full control)
4. Нажмите **"Generate token"**
5. Скопируйте токен (он больше не будет показан!)
6. Используйте токен вместо пароля при push

---

## 🔄 Последующие обновления

После первой загрузки, для обновлений используйте:

```powershell
# Добавьте изменённые файлы
git add .

# Создайте commit
git commit -m "Описание изменений"

# Загрузите на GitHub
git push
```

### Примеры commit сообщений:

```powershell
git commit -m "Add new AI model: Image Upscaler"
git commit -m "Fix: Kling v2.1 duration validation"
git commit -m "Update: Improve UI for mobile devices"
git commit -m "Docs: Add deployment guide"
```

---

## 🌿 Работа с ветками

### Создание новой ветки для фичи:

```powershell
# Создайте и переключитесь на новую ветку
git checkout -b feature/new-model

# Внесите изменения, затем commit
git add .
git commit -m "Add new model"

# Загрузите ветку на GitHub
git push -u origin feature/new-model
```

### Слияние ветки:

```powershell
# Переключитесь на main
git checkout main

# Слейте ветку
git merge feature/new-model

# Загрузите изменения
git push
```

---

## 📁 Что должно быть в репозитории

### ✅ Должно быть:
- `backend/` (код, конфиг, .env.example)
- `frontend/` (код, public, .env.example)
- `start-all.js`
- `package.json` (корневой)
- `README.md`
- `COMPLETE_GUIDE.md`
- `.gitignore` (корневой)
- `backend/.gitignore`
- `frontend/.gitignore`
- `backend/uploads/.gitkeep`

### ❌ НЕ должно быть:
- `node_modules/` (любые)
- `.env` (любые настоящие)
- `backend/uploads/*` (кроме .gitkeep)
- `frontend/build/`
- `*.log` файлы
- `.DS_Store`, `Thumbs.db`
- `.vscode/`, `.idea/`

---

## 🛡️ Безопасность

### ⚠️ НИКОГДА не загружайте на GitHub:

- ❌ `.env` файлы с настоящими API ключами
- ❌ `GENAPI_KEY`, `VSEGPT_KEY`, `TELEGRAM_BOT_TOKEN`
- ❌ Пароли, токены, секретные ключи

### ✅ Если случайно загрузили секреты:

1. **Немедленно** смените все API ключи и токены
2. Удалите файл из истории Git:
```powershell
git filter-branch --force --index-filter "git rm --cached --ignore-unmatch backend/.env" --prune-empty --tag-name-filter cat -- --all
git push origin --force --all
```
3. Пересоздайте все ключи на сайтах провайдеров

---

## 📝 Структура репозитория на GitHub

После загрузки ваш репозиторий будет выглядеть так:

```
tg-miniapp/
├── .gitignore
├── README.md
├── COMPLETE_GUIDE.md
├── GITHUB_SETUP.md (этот файл)
├── package.json
├── start-all.js
├── backend/
│   ├── .gitignore
│   ├── .env.example ⭐
│   ├── package.json
│   ├── server.js
│   ├── src/
│   └── uploads/
│       └── .gitkeep
└── frontend/
    ├── .gitignore
    ├── .env.example ⭐
    ├── package.json
    ├── public/
    └── src/
```

⭐ Пользователи будут копировать `.env.example` → `.env` и вставлять свои ключи

---

## 🎯 После загрузки на GitHub

### 1. Настройте GitHub Pages (опционально)

Для демо frontend:
1. Settings → Pages
2. Source: Deploy from a branch
3. Branch: main, folder: `/frontend/build`
4. Соберите frontend: `cd frontend && npm run build`

### 2. Добавьте badges в README

```markdown
[![Node.js](https://img.shields.io/badge/Node.js-v18+-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
```

### 3. Создайте Issues/Projects

Для отслеживания задач и багов

### 4. Настройте GitHub Actions (опционально)

Для автоматического тестирования и деплоя

---

## 🔍 Проверка репозитория

После загрузки проверьте:

1. ✅ README.md отображается на главной странице
2. ✅ Структура папок видна
3. ✅ Нет папок `node_modules/`
4. ✅ Нет файлов `.env` (только `.env.example`)
5. ✅ .gitignore файлы на месте
6. ✅ Все файлы кода загружены

---

## 💡 Полезные команды Git

```powershell
# Посмотреть статус
git status

# Посмотреть историю
git log --oneline

# Посмотреть изменения
git diff

# Отменить изменения в файле
git checkout -- filename

# Отменить последний commit (локально)
git reset --soft HEAD~1

# Посмотреть remote
git remote -v

# Обновить локальную копию
git pull

# Клонировать репозиторий
git clone https://github.com/YOUR-USERNAME/tg-miniapp.git
```

---

## 🤝 Для других разработчиков

После загрузки на GitHub, другие смогут:

```bash
# 1. Клонировать проект
git clone https://github.com/YOUR-USERNAME/tg-miniapp.git
cd tg-miniapp

# 2. Установить зависимости
npm install

# 3. Настроить .env файлы
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Отредактировать и добавить свои API ключи

# 4. Запустить
npm start
```

---

## 🎉 Готово!

Теперь ваш проект на GitHub! 🚀

**Следующие шаги:**
- Поделитесь ссылкой
- Пригласите коллаборантов
- Создайте Issues для задач
- Настройте CI/CD

---

**Нужна помощь?**
- 📖 [Git документация](https://git-scm.com/doc)
- 📖 [GitHub Guides](https://guides.github.com/)
- 💬 [GitHub Community](https://github.community/)
