require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.error('⚠️  TELEGRAM_BOT_TOKEN не найден в .env файле');
  console.log('ℹ️  Telegram бот не будет запущен');
  return;
}

const bot = new TelegramBot(token, { polling: true });
const miniAppUrl = process.env.MINI_APP_URL;

console.log('🤖 Telegram бот запущен!');

// Команда /start
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const firstName = msg.from.first_name;
  
  bot.sendMessage(chatId, 
    `👋 Привет, ${firstName}!\n\n` +
    `Добро пожаловать в AI Mini App!\n\n` +
    `Доступные модели:\n` +
    `🎬 Kling Elements - Генерация видео\n` +
    `✨ Real ESRGAN - Улучшение качества\n` +
    `📸 Photo Restoration - Восстановление фото\n\n` +
    `Нажмите на кнопку ниже, чтобы начать! 👇`,
    {
      reply_markup: {
        inline_keyboard: [[
          {
            text: '🚀 Открыть AI Models',
            web_app: { url: miniAppUrl }
          }
        ]]
      }
    }
  );
});

// Команда /help
bot.onText(/\/help/, (msg) => {
  const chatId = msg.chat.id;
  
  bot.sendMessage(chatId,
    `📚 Справка по AI Mini App\n\n` +
    `🎬 Kling Elements:\n` +
    `- Загрузите до 5 изображений\n` +
    `- Опишите желаемое видео\n` +
    `- Получите видео длительностью 5-10 секунд\n\n` +
    `✨ Real ESRGAN:\n` +
    `- Загрузите изображение\n` +
    `- Выберите масштаб (2x-4x)\n` +
    `- Получите улучшенное изображение\n\n` +
    `📸 Photo Restoration:\n` +
    `- Загрузите старое фото\n` +
    `- AI автоматически восстановит его\n\n` +
    `Для начала работы нажмите /start`
  );
});

// Обработка сообщений с изображениями
bot.on('photo', (msg) => {
  const chatId = msg.chat.id;
  
  bot.sendMessage(chatId,
    `📸 Получил ваше изображение!\n\n` +
    `Для обработки откройте Mini App:`,
    {
      reply_markup: {
        inline_keyboard: [[
          {
            text: '🚀 Открыть AI Models',
            web_app: { url: miniAppUrl }
          }
        ]]
      }
    }
  );
});

// Обработка ошибок
bot.on('polling_error', (error) => {
  console.error('❌ Polling error:', error);
});
