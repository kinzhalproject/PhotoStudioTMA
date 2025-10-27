// DNS fix - ВАЖНО: ДО всех require
const dns = require('dns');
dns.setServers([
  '8.8.8.8',      // Google DNS
  '8.8.4.4',      // Google DNS
  '1.1.1.1',      // Cloudflare DNS
  '1.0.0.1'       // Cloudflare DNS
]);

require('dotenv').config();
const app = require('./src/app');
const database = require('./src/config/database');

const PORT = process.env.PORT;
const APP_MODE = process.env.APP_MODE;

// Запуск сервера с подключением к MongoDB
async function startServer() {
  try {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 Запуск сервера...');
    console.log('='.repeat(60));
    
    // Подключаемся к MongoDB
    console.log('\n📊 Подключение к MongoDB...');
    await database.connect();
    console.log('✅ MongoDB подключена');
    
    // Создаем индексы для оптимизации
    console.log('📑 Создание индексов...');
    await database.createIndexes();
    console.log('✅ Индексы созданы');
    console.log("🧩 Loaded .env from:", process.cwd());

    // Запускаем Express сервер
    const server = app.listen(PORT, () => {
      console.log('\n' + '='.repeat(60));
      console.log(`✅ Сервер запущен на порту ${PORT}`);
      console.log(`📱 Режим работы: ${APP_MODE.toUpperCase()}`);
      console.log(`🌐 API доступен: http://localhost:${PORT}/api`);
      console.log(`💾 База данных: ${database.getStatus().name}`);
      console.log('='.repeat(60) + '\n');
      
      // Запускаем Telegram бота ПОСЛЕ старта сервера
      if (APP_MODE === 'telegram') {
        console.log('🤖 Инициализация Telegram бота...\n');
        try {
          const bot = require('./src/telegram-bot');
          console.log('✅ Telegram бот инициализирован\n');
        } catch (error) {
          console.error('❌ Ошибка инициализации Telegram бота:');
          console.error(error.message);
          console.error('\n⚠️  Сервер продолжит работу без бота\n');
        }
      } else {
        console.log('💻 Standalone режим - Telegram бот отключен');
        console.log('💰 Тестовый пользователь создан с балансом 1000\n');
      }
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      console.log(`\n🛑 Получен сигнал ${signal}, завершение работы...`);
      
      server.close(async () => {
        console.log('✅ HTTP сервер остановлен');
        
        try {
          await database.disconnect();
          console.log('✅ MongoDB отключена');
        } catch (error) {
          console.error('❌ Ошибка отключения MongoDB:', error.message);
        }
        
        process.exit(0);
      });

      // Принудительное завершение через 10 секунд
      setTimeout(() => {
        console.error('⚠️  Принудительное завершение...');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    console.error('\n❌ Ошибка запуска сервера:', error.message);
    console.error('\n💡 Проверьте:');
    console.error('   1. Запущена ли MongoDB локально (mongodb://localhost:27017)');
    console.error('   2. Правильность MONGODB_URI в .env файле');
    console.error('   3. Доступность MongoDB сервера');
    console.error('   4. Правильность TELEGRAM_BOT_TOKEN\n');
    process.exit(1);
  }
}

// Запускаем сервер
startServer();