/**
 * 🚀 Скрипт для добавления фейковых отзывов (без зависимостей)
 * 
 * Использование:
 * node add-reviews-simple.js 50
 */

const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config();

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/zhivie-photo';
const count = parseInt(process.argv[2]) || 10;

// Фейковые отзывы
const fakeReviews = [
  "Отличный сервис! Быстро и качественно обрабатывает фото 🎉",
  "Очень доволен результатом! Рекомендую всем 👍",
  "Просто супер! Качество выше всех ожиданий ⭐",
  "Лучший сервис для обработки фото, что я знаю 🔥",
  "Очень помогло, спасибо! 🙏",
  "Идеальное качество, работает быстро 💯",
  "Не ожидал такого результата! Спасибо 😍",
  "Всё работает как надо, никаких претензий ✨",
  "Потрясающий сервис! Пользуюсь постоянно 🤩",
  "Лучше чем я ожидал, спасибо команде! 🌟",
  "Очень удобно и просто в использовании 😊",
  "Супер качество! Буду ещё использовать 💪",
  "Отличное приложение для обработки изображений 📸",
  "Работает без ошибок, всё супер! ✅",
  "Благодарен за отличный сервис! 🎊",
  "Это то, что мне нужно было! Спасибо! 🙌",
  "Очень впечатлён качеством и скоростью 🚀",
  "Лучший выбор для обработки фото! 10 из 10",
  "Огромное спасибо за отличный сервис! 💖",
  "Хороший сервис, всё работает идеально! 👌",
  "Великолепно! Только положительные эмоции 😄",
  "Рекомендую друзьям и знакомым 👨‍👩‍👧‍👦",
  "Очень качественная работа! Спасибо! 🎁",
  "Просто класс! Хочу ещё таких сервисов 🌈",
  "Всё честно и по делу, спасибо! 🤝"
];

// Фейковые имена
const fakeNames = [
  'Михаил Астахов',
  'Екатерина Лосева',
  'Сергей Панин',
  'Наталья Борисова',
  'Виталий Круглов',
  'Ольга Светлова',
  'Дмитрий Лысенко',
  'Анна Жданова',
  'Павел Морозов',
  'Юлия Климова',
  'Валерий Кучеров',
  'Маргарита Гончарова',
  'Игорь Козлов',
  'Татьяна Смирнова',
  'Кирилл Петров',
  'Виктория Федорова',
  'Дарья Волкова',
  'Максим Сергеев',
  'Светлана Петрова',
  'Антон Новиков',
  'Лариса Сорокина',
  'Николай Орлов',
  'Алиса Краснова',
  'Вячеслав Егоров',
  'Наталия Соколова'
];

// Генерируем рандомный ID
function generateFakeTelegramId() {
  return Math.floor(Math.random() * 900000) + 100000;  // 100000 - 999999
}

// Рандомная дата за неделю
function getRandomDateLastWeek() {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const randomTime = sevenDaysAgo.getTime() + Math.random() * (now.getTime() - sevenDaysAgo.getTime());
  return new Date(randomTime);
}

// Создаём отзыв
function generateFakeReview() {
  const review = fakeReviews[Math.floor(Math.random() * fakeReviews.length)];
  const userName = fakeNames[Math.floor(Math.random() * fakeNames.length)];
  const services = ['general', 'flux-kontext', 'kling-elements'];
  const service = services[Math.floor(Math.random() * services.length)];
  
  return {
    userId: new ObjectId(),  // 👈 ДОБАВЛЕНО: фейковый userId
    rating: 5,
    text: review,
    telegramId: generateFakeTelegramId(),
    userName: userName,
    service: service,
    status: 'approved',
    isPublic: true,
    createdAt: getRandomDateLastWeek(),
    updatedAt: getRandomDateLastWeek()
  };
}

// Основная функция
async function addReviews() {
  const client = new MongoClient(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });

  try {
    console.log('\n📝 Добавление фейковых отзывов в MongoDB');
    console.log('==========================================\n');

    // Подключаемся
    await client.connect();
    console.log('✅ Подключение к MongoDB успешно\n');

    const db = client.db();
    const reviewsCollection = db.collection('reviews');

    // Генерируем
    const reviews = [];
    for (let i = 0; i < count; i++) {
      reviews.push(generateFakeReview());
    }

    // Добавляем
    console.log(`📤 Добавляю ${count} отзывов...`);
    const result = await reviewsCollection.insertMany(reviews);
    console.log(`✅ Успешно добавлено: ${result.insertedIds.length} отзывов\n`);

    // Статистика
    const totalCount = await reviewsCollection.countDocuments();
    const avgResult = await reviewsCollection.aggregate([
      { $group: { _id: null, avg: { $avg: '$rating' } } }
    ]).toArray();

    console.log('📊 Статистика по отзывам:');
    console.log(`   Всего отзывов: ${totalCount}`);
    console.log(`   Средний рейтинг: ${(avgResult[0]?.avg || 0).toFixed(2)}/5 ⭐\n`);

    // Показываем добавленные
    console.log('🎉 Добавленные отзывы:\n');
    const lastReviews = await reviewsCollection.find().sort({ createdAt: -1 }).limit(Math.min(5, count)).toArray();
    
    lastReviews.forEach((review, idx) => {
      const date = new Date(review.createdAt).toLocaleDateString('ru-RU', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      console.log(`${idx + 1}. "${review.text.substring(0, 50)}..." (${review.rating}⭐)`);
      console.log(`   ${review.userName} (ID: ${review.telegramId}) - ${review.service}`);
      console.log(`   ${date}\n`);
    });

    console.log('✅ Готово!\n');

  } catch (error) {
    console.error('❌ Ошибка:', error.message);
    process.exit(1);
  } finally {
    await client.close();
  }
}

// Запускаем
addReviews();
