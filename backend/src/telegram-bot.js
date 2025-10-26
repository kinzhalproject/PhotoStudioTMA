// DNS fix - ВАЖНО: ДО всех require
const dns = require('dns');
dns.setServers([
  '8.8.8.8',      // Google DNS
  '8.8.4.4',      // Google DNS
  '1.1.1.1',      // Cloudflare DNS
  '1.0.0.1'       // Cloudflare DNS
]);

require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');

const token = process.env.TELEGRAM_BOT_TOKEN;
const miniAppUrl = process.env.MINI_APP_URL;
const miniAppShortName = process.env.MINI_APP_SHORT_NAME || 'app';

// Validate configuration
if (!token) {
  console.error('❌ TELEGRAM_BOT_TOKEN not found in .env file');
  throw new Error('TELEGRAM_BOT_TOKEN is required');
}

if (!miniAppUrl) {
  console.error('❌ MINI_APP_URL not found in .env file');
  throw new Error('MINI_APP_URL is required');
}

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('🤖 Initializing Telegram Bot...');
console.log(`📱 Mini App URL: ${miniAppUrl}`);
console.log(`📝 Short name: ${miniAppShortName}`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// Create bot instance with DNS and IPv4 fixes
const bot = new TelegramBot(token, { 
  polling: {
    interval: 300,
    autoStart: true,
    params: {
      timeout: 10
    }
  },
  request: {
    agentOptions: {
      keepAlive: true,
      family: 4  // Принудительно IPv4
    }
  }
});

// Test connection
bot.getMe()
  .then((botInfo) => {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ Bot connected successfully!');
    console.log(`🤖 Username: @${botInfo.username}`);
    console.log(`📝 Name: ${botInfo.first_name}`);
    console.log(`🆔 ID: ${botInfo.id}`);
    console.log('🔄 Polling is active');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  })
  .catch((error) => {
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error('❌ Failed to connect to Telegram API');
    console.error('Error:', error.message);
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    throw error;
  });

// Handle /start command
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const firstName = msg.from.first_name || 'Friend';
  const userId = msg.from.id;
  const username = msg.from.username ? `@${msg.from.username}` : 'no username';
  
  console.log(`\n👤 /start from: ${firstName} ${username} (ID: ${userId})`);
  
  const welcomeMessage = 
    `🎬 <b>Живое фото</b>\n\n` +
    `Превратите ваши фотографии в живые видео с помощью искусственного интеллекта!\n\n` +
    `<b>🎨 Что мы умеем:</b>\n` +
    `• Оживление фото — 135₽\n` +
    `• Реставрация фото — 65₽\n` +
    `• Стартовый баланс: 1000₽\n\n` +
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
    console.log('✅ Welcome message sent');
  })
  .catch((error) => {
    console.error('❌ Error sending message:', error.message);
  });
});

// Handle other messages
bot.on('message', (msg) => {
  const text = msg.text;
  
  // Skip /start command
  if (text && text.startsWith('/start')) {
    return;
  }
  
  const chatId = msg.chat.id;
  const firstName = msg.from.first_name || 'Friend';
  
  console.log(`\n💬 Message from ${firstName}: "${text || '[not text]'}"`);
  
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
    console.log('✅ Response sent');
  })
  .catch((error) => {
    console.error('❌ Error sending response:', error.message);
  });
});

// Handle polling errors
bot.on('polling_error', (error) => {
  console.error('\n❌ Polling error:', error.code, error.message);
});

// Handle other errors
bot.on('error', (error) => {
  console.error('\n❌ Bot error:', error.message);
});

// Graceful shutdown
const shutdown = () => {
  console.log('\n🛑 Stopping bot...');
  bot.stopPolling()
    .then(() => {
      console.log('✅ Bot stopped');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Error stopping bot:', error.message);
      process.exit(1);
    });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

module.exports = bot;