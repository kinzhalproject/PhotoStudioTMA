require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');

const token = process.env.TELEGRAM_BOT_TOKEN;
const miniAppUrl = process.env.MINI_APP_URL;

if (!token) {
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.error('⚠️  TELEGRAM_BOT_TOKEN не найден в .env файле');
  console.error('ℹ️  Telegram бот не будет запущен.');
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  return;
}

if (!miniAppUrl) {
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.error('⚠️  MINI_APP_URL не найден в .env файле');
  console.error('ℹ️  Telegram бот не будет запущен.');
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  return;
}

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('🤖 Запуск Telegram бота...');
console.log(`📱 Mini App URL: ${miniAppUrl}`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// Создаем бота с обработкой ошибок
const bot = new TelegramBot(token, { 
  polling: {
    interval: 300,
    autoStart: true,
    params: {
      timeout: 10
    }
  }
});

// Проверяем подключение
bot.getMe()
  .then((botInfo) => {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ Бот успешно подключен!');
    console.log(`🤖 Username: @${botInfo.username}`);
    console.log(`📝 Name: ${botInfo.first_name}`);
    console.log(`🆔 ID: ${botInfo.id}`);
    console.log('🔄 Polling активен');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  })
  .catch((error) => {
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error('❌ Ошибка подключения к Telegram API:');
    console.error(error.message);
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error('\n💡 Возможные причины:');
    console.error('   1. Неверный TELEGRAM_BOT_TOKEN');
    console.error('   2. Токен был отозван через @BotFather');
    console.error('   3. Проблемы с сетью/файрволом на сервере');
    console.error('   4. Telegram API временно недоступен\n');
    // НЕ убиваем процесс, просто логируем ошибку
  });

// ===== КОМАНДА /start =====
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const firstName = msg.from.first_name || 'Друг';
  const userId = msg.from.id;
  const username = msg.from.username ? `@${msg.from.username}` : 'без username';
  
  console.log(`\n👤 /start от: ${firstName} ${username} (ID: ${userId})`);
  
  const welcomeMessage = 
    `🎬 <b>Живое фото</b>\n\n` +
    `Превратите ваши фотографии в живые видео с помощью искусственного интеллекта!\n\n` +
    `<b>🎨 Что мы умеем:</b>\n` +
    `• Оживление фото — 135₽\n` +
    `• Реставрация фото — 65₽\n` + `• ID пользователя — ${userId}\n` +
    `⚡ Результат готов за 2-5 минут!`;
  
  bot.sendMessage(chatId, welcomeMessage, {
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: '🚀 Открыть приложение',
            web_app: { url: miniAppUrl }
          }
        ]
      ]
    }
  })
  .then(() => {
    console.log('✅ Приветственное сообщение отправлено');
  })
  .catch((error) => {
    console.error('❌ Ошибка отправки сообщения:', error.message);
  });
});

// ===== ОБРАБОТКА ЛЮБЫХ ДРУГИХ СООБЩЕНИЙ =====
bot.on('message', (msg) => {
  const text = msg.text;
  
  // Пропускаем команду /start
  if (text && text.startsWith('/start')) {
    return;
  }
  
  const chatId = msg.chat.id;
  const firstName = msg.from.first_name || 'Друг';
  
  console.log(`\n💬 Сообщение от ${firstName}: "${text || '[не текст]'}"`);
  
  bot.sendMessage(chatId,
    `👋 ${firstName}, для работы с AI нажмите кнопку ниже:`,
    {
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: '🚀 Открыть приложение',
              web_app: { url: miniAppUrl }
            }
          ]
        ]
      }
    }
  )
  .then(() => {
    console.log('✅ Ответ отправлен');
  })
  .catch((error) => {
    console.error('❌ Ошибка отправки ответа:', error.message);
  });
});

// ===== ОБРАБОТКА ОШИБОК POLLING =====
bot.on('polling_error', (error) => {
  console.error('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.error('❌ Polling error:');
  console.error(`Code: ${error.code}`);
  console.error(`Message: ${error.message}`);
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
});

// ===== ОБРАБОТКА ДРУГИХ ОШИБОК =====
bot.on('error', (error) => {
  console.error('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.error('❌ Bot error:');
  console.error(error);
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
});

// ===== GRACEFUL SHUTDOWN =====
process.on('SIGINT', () => {
  console.log('\n🛑 Получен сигнал SIGINT, останавливаем бота...');
  bot.stopPolling()
    .then(() => {
      console.log('✅ Бот остановлен');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Ошибка остановки:', error.message);
      process.exit(1);
    });
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Получен сигнал SIGTERM, останавливаем бота...');
  bot.stopPolling()
    .then(() => {
      console.log('✅ Бот остановлен');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Ошибка остановки:', error.message);
      process.exit(1);
    });
});

module.exports = bot;