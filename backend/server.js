require('dotenv').config();
const app = require('./src/app');
const database = require('./src/config/database');

const PORT = process.env.PORT;
const APP_MODE = process.env.APP_MODE ;

// Запуск сервера с подключением к MongoDB
async function startServer() {
  try {
    // Подключаемся к MongoDB
    await database.connect();
    
    // Создаем индексы для оптимизации
    await database.createIndexes();
    
    // Запускаем Express сервер
    app.listen(PORT, () => {
      console.log(`\n${'='.repeat(50)}`);
      console.log(`🚀 Сервер запущен на порту ${PORT}`);
      console.log(`📱 Режим работы: ${APP_MODE.toUpperCase()}`);
      console.log(`🌐 API доступен: http://localhost:${PORT}/api/ai`);
      console.log(`💾 База данных: ${database.getStatus().name}`);
      
      if (APP_MODE === 'telegram') {
        console.log(`🤖 Telegram бот активен`);
        require('./src/telegram-bot');
      } else {
        console.log(`💻 Standalone режим - Telegram бот отключен`);
        console.log(`💰 Тестовый пользователь создан с балансом 1000`);
      }
      
      console.log(`${'='.repeat(50)}\n`);
    });
  } catch (error) {
    console.error('\n❌ Ошибка запуска сервера:', error.message);
    console.error('\n💡 Проверьте:');
    console.error('   1. Запущена ли MongoDB локально (mongodb://localhost:27017)');
    console.error('   2. Правильность MONGODB_URI в .env файле');
    console.error('   3. Доступность MongoDB сервера\n');
    process.exit(1);
  }
}

// Запускаем сервер
startServer();

