/**
 * 🚀 Скрипт для добавления фейковых отзывов в MongoDB
 * 
 * Использование в mongosh:
 * load("./add-reviews.js")
 * addFakeReviews(10)  // Добавить 10 отзывов
 * 
 * Или запусти через Node:
 * node add-reviews.js
 */

const mongoose = require('mongoose');
require('dotenv').config();

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/zhivie-photo';

// Схема Review (копируем из модели)
const reviewSchema = new mongoose.Schema({
  rating: { type: Number, required: true, min: 1, max: 5 },
  text: { type: String, required: true },
  telegramId: { type: Number, required: true },
  username: { type: String },
  firstName: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const Review = mongoose.model('Review', reviewSchema);

// Массив фейковых положительных отзывов
const fakeReviews = [
  { text: "Отличный сервис! Быстро и качественно обрабатывает фото 🎉", rating: 5 },
  { text: "Очень доволен результатом! Рекомендую всем 👍", rating: 5 },
  { text: "Просто супер! Качество выше всех ожиданий ⭐", rating: 5 },
  { text: "Лучший сервис для обработки фото, что я знаю 🔥", rating: 5 },
  { text: "Очень помогло, спасибо! 🙏", rating: 5 },
  { text: "Идеальное качество, работает быстро 💯", rating: 5 },
  { text: "Не ожидал такого результата! Спасибо 😍", rating: 5 },
  { text: "Всё работает как надо, никаких претензий ✨", rating: 5 },
  { text: "Потрясающий сервис! Пользуюсь постоянно 🤩", rating: 5 },
  { text: "Лучше чем я ожидал, спасибо команде! 🌟", rating: 5 },
  { text: "Очень удобно и просто в использовании 😊", rating: 5 },
  { text: "Супер качество! Буду ещё использовать 💪", rating: 5 },
  { text: "Отличное приложение для обработки изображений 📸", rating: 5 },
  { text: "Работает без ошибок, всё супер! ✅", rating: 5 },
  { text: "Благодарен за отличный сервис! 🎊", rating: 5 },
  { text: "Это то, что мне нужно было! Спасибо! 🙌", rating: 5 },
  { text: "Очень впечатлён качеством и скоростью 🚀", rating: 5 },
  { text: "Лучший выбор для обработки фото! 10 из 10", rating: 5 },
  { text: "Огромное спасибо за отличный сервис! 💖", rating: 5 },
  { text: "Хороший сервис, всё работает идеально! 👌", rating: 5 },
  { text: "Великолепно! Только положительные эмоции 😄", rating: 5 },
  { text: "Рекомендую друзьям и знакомым 👨‍👩‍👧‍👦", rating: 5 },
  { text: "Очень качественная работа! Спасибо! 🎁", rating: 5 },
  { text: "Просто класс! Хочу ещё таких сервисов 🌈", rating: 5 },
  { text: "Всё честно и по делу, спасибо! 🤝", rating: 5 }
];

// Фейковые имена пользователей
const fakeNames = [
  { username: 'photo_lover', firstName: 'Александр' },
  { username: 'image_master', firstName: 'Дмитрий' },
  { username: 'pic_enhancer', firstName: 'Иван' },
  { username: 'photo_pro', firstName: 'Сергей' },
  { username: 'digital_artist', firstName: 'Олег' },
  { username: 'visual_creator', firstName: 'Павел' },
  { username: 'frame_perfect', firstName: 'Андрей' },
  { username: 'shot_master', firstName: 'Виктор' },
  { username: 'pixels_lover', firstName: 'Николай' },
  { username: 'lens_pro', firstName: 'Владимир' },
  { username: 'color_wizard', firstName: 'Константин' },
  { username: 'image_pro', firstName: 'Юрий' },
  { username: 'photo_genius', firstName: 'Евгений' },
  { username: 'pixel_perfect', firstName: 'Валерий' },
  { username: 'visual_magic', firstName: 'Игорь' },
  { username: 'sketch_artist', firstName: 'Борис' },
  { username: 'creative_mind', firstName: 'Геннадий' },
  { username: 'art_lover', firstName: 'Станислав' },
  { username: 'image_editor', firstName: 'Денис' },
  { username: 'photo_master', firstName: 'Алексей' }
];

// Генерируем рандомный Telegram ID
function generateFakeTelegramId() {
  // Telegram ID обычно 9-10 цифр, начиная с 1-9
  return Math.floor(Math.random() * 900000000) + 100000000;
}

// Генерируем рандомную дату за последнюю неделю
function getRandomDateLastWeek() {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  
  const randomTime = sevenDaysAgo.getTime() + Math.random() * (now.getTime() - sevenDaysAgo.getTime());
  return new Date(randomTime);
}

// Создаём фейковый отзыв
function generateFakeReview() {
  const review = fakeReviews[Math.floor(Math.random() * fakeReviews.length)];
  const name = fakeNames[Math.floor(Math.random() * fakeNames.length)];
  
  return {
    userId: new mongoose.Types.ObjectId(),  // 👈 ДОБАВЛЕНО: фейковый userId
    rating: review.rating,
    text: review.text,
    telegramId: generateFakeTelegramId(),
    username: name.username,
    firstName: name.firstName,
    createdAt: getRandomDateLastWeek(),
    status: 'approved',  // 👈 ВАЖНО: отзыв одобрен
    isPublic: true,      // 👈 ВАЖНО: виден публично
    service: 'general'   // 👈 Сервис
  };
}

// Основная функция для добавления отзывов
async function addFakeReviews(count = 10) {
  try {
    console.log('\n📝 Добавление фейковых отзывов в MongoDB');
    console.log('==========================================\n');

    // Подключаемся к БД
    await mongoose.connect(MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Подключение к MongoDB успешно\n');

    // Генерируем и добавляем отзывы
    const reviews = [];
    for (let i = 0; i < count; i++) {
      reviews.push(generateFakeReview());
    }

    console.log(`📤 Добавляю ${count} отзывов...`);
    const result = await Review.insertMany(reviews);
    
    console.log(`✅ Успешно добавлено: ${result.length} отзывов\n`);
    
    // Показываем статистику
    const allReviews = await Review.countDocuments();
    const avgRating = await Review.aggregate([
      { $group: { _id: null, avg: { $avg: '$rating' } } }
    ]);

    console.log('📊 Статистика по отзывам:');
    console.log(`   Всего отзывов: ${allReviews}`);
    console.log(`   Средний рейтинг: ${(avgRating[0]?.avg || 0).toFixed(2)}/5 ⭐`);
    
    // Показываем добавленные отзывы
    console.log('\n🎉 Добавленные отзывы:');
    result.forEach((review, index) => {
      const date = new Date(review.createdAt).toLocaleDateString('ru-RU', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      console.log(`   ${index + 1}. "${review.text.substring(0, 50)}..." (${review.rating}⭐) - ${date}`);
    });

    await mongoose.connection.close();
    console.log('\n✅ Готово!\n');

  } catch (error) {
    console.error('❌ Ошибка:', error.message);
    process.exit(1);
  }
}

// Если запускаем как скрипт Node.js
if (require.main === module) {
  const count = parseInt(process.argv[2]) || 10;
  addFakeReviews(count);
}

module.exports = { addFakeReviews };
