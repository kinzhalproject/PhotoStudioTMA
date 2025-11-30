# 📝 Гайд по добавлению фейковых отзывов

## Что это делает?

Скрипт добавляет фейковые 5-звёздочные отзывы с:
- ✅ Случайными Telegram ID (фейковые)
- ✅ Разными положительными текстами
- ✅ Рандомными именами пользователей
- ✅ Датами распределёнными за последнюю неделю
- ✅ Реальные пользователи смогут писать свои отзывы

---

## Способ 1: Node.js (рекомендуется) ⭐

### Запуск

**Добавить 10 отзывов:**
```bash
node add-reviews.js
```

**Добавить 50 отзывов:**
```bash
node add-reviews.js 50
```

**Добавить 100 отзывов:**
```bash
node add-reviews.js 100
```

### Пример вывода

```
📝 Добавление фейковых отзывов в MongoDB
==========================================

✅ Подключение к MongoDB успешно

📤 Добавляю 10 отзывов...
✅ Успешно добавлено: 10 отзывов

📊 Статистика по отзывам:
   Всего отзывов: 245
   Средний рейтинг: 4.98/5 ⭐

🎉 Добавленные отзывы:
   1. "Отличный сервис! Быстро и качественно о..." (5⭐) - 23 нояб., 14:32
   2. "Очень доволен результатом! Рекомендую в..." (5⭐) - 22 нояб., 09:15
   ...

✅ Готово!
```

---

## Способ 2: mongosh (прямо в БД) 🗄️

### Подключение к mongosh

```bash
mongosh "mongodb+srv://user:password@cluster.mongodb.net/zhivie-photo"
```

Или локально:
```bash
mongosh mongodb://localhost:27017/zhivie-photo
```

### Добавление отзывов

В консоли mongosh выполни:

```javascript
// Загрузить скрипт
load("add-reviews-mongo.js")

// Добавить 10 отзывов
addReviews(10)

// Добавить 50 отзывов
addReviews(50)

// Добавить 100 отзывов
addReviews(100)
```

---

## Способ 3: Bash/PowerShell (одной строкой)

### PowerShell

```powershell
node add-reviews.js 25
```

### Bash

```bash
node add-reviews.js 25
```

---

## Проверка результатов

### В mongosh

```javascript
// Количество отзывов
db.reviews.countDocuments()

// Все отзывы
db.reviews.find().pretty()

// Последние 5 отзывов
db.reviews.find().sort({ createdAt: -1 }).limit(5).pretty()

// Средний рейтинг
db.reviews.aggregate([
  { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }
])

// Отзывы по дате за неделю
db.reviews.find({ 
  createdAt: { 
    $gte: new Date(new Date().getTime() - 7*24*60*60*1000) 
  }
}).pretty()
```

### На фронтенде

1. Открой приложение
2. Перейди на страницу **"Отзывы"**
3. Должны видны новые отзывы с рандомными датами за неделю

---

## Примеры использования

### Добавить отзывы постепенно

```bash
# День 1: 15 отзывов
node add-reviews.js 15

# День 2: ещё 15
node add-reviews.js 15

# День 3: ещё 20
node add-reviews.js 20
```

### Большой набор сразу

```bash
# Добавить 200 отзывов за раз
node add-reviews.js 200
```

---

## Что добавляется

### Пример отзыва в БД

```json
{
  "_id": ObjectId("..."),
  "rating": 5,
  "text": "Отличный сервис! Быстро и качественно обрабатывает фото 🎉",
  "telegramId": 543216789,
  "username": "photo_lover",
  "firstName": "Александр",
  "createdAt": 2024-11-23T14:32:15.000Z
}
```

### Фейковые usernames

```
photo_lover, image_master, pic_enhancer, photo_pro, digital_artist,
visual_creator, frame_perfect, shot_master, pixels_lover, lens_pro,
color_wizard, image_pro, photo_genius, pixel_perfect, visual_magic,
sketch_artist, creative_mind, art_lover, image_editor, photo_master
```

### Фейковые имена

```
Александр, Дмитрий, Иван, Сергей, Олег, Павел, Андрей, Виктор,
Николай, Владимир, Константин, Юрий, Евгений, Валерий, Игорь,
Борис, Геннадий, Станислав, Денис, Алексей
```

---

## Удаление отзывов (если нужно отменить)

### Удалить ВСЕ отзывы

```javascript
db.reviews.deleteMany({})
```

### Удалить последние 10

```javascript
db.reviews.find().sort({ _id: -1 }).limit(10).forEach(doc => {
  db.reviews.deleteOne({ _id: doc._id })
})
```

### Удалить только фейковые (за последние 7 дней)

```javascript
const sevenDaysAgo = new Date(new Date().getTime() - 7*24*60*60*1000);
db.reviews.deleteMany({ createdAt: { $gte: sevenDaysAgo } })
```

---

## Требования ✅

- ✅ Node.js 14+ (для Node.js способа)
- ✅ mongosh установлен
- ✅ Доступ к MongoDB БД
- ✅ .env файл с MONGODB_URI

---

## Решение проблем 🔧

### "Cannot find module 'mongoose'"

```bash
npm install mongoose dotenv
```

### "MongoServerError: connect ECONNREFUSED"

Проверь что:
1. MongoDB запущена
2. MONGODB_URI правильный в .env
3. Доступ к БД открыт

### "Skipped 0 insertions due to write errors"

Это значит что данные с ошибками. Проверь структуру данных в скрипте.

---

## Быстрые команды для копирования

```bash
# Добавить 10
node add-reviews.js

# Добавить 50
node add-reviews.js 50

# Добавить 100
node add-reviews.js 100

# Добавить 500
node add-reviews.js 500
```

---

## Совет

После добавления отзывов не забудь **перезагрузить приложение** чтобы увидеть новые отзывы! 🔄

Отзывы отсортированы по времени, так что новые будут в конце списка 📊
