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

// ============= ФУНКЦИЯ ОТПРАВКИ ЧЕКА =============
/**
 * Отправить чек об оплате пользователю в Telegram
 * @param {number} telegramId - ID пользователя в Telegram
 * @param {Object} payment - Данные платежа от YooKassa
 * @param {Object} transaction - Транзакция из БД
 */
async function sendPaymentReceipt(telegramId, payment, transaction) {
  try {
    const amount = parseFloat(payment.amount.value);
    const createdAt = new Date(payment.createdAt);
    const paidAt = transaction.paymentData?.paidAt || new Date();

    // Форматируем дату
    const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const receiptMessage = 
      `🧾 <b>Чек об оплате</b>\n\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `💳 <b>Платеж успешно завершен!</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
      `<b>📋 Детали платежа:</b>\n` +
      `• Сумма: <b>${amount} ₽</b>\n` +
      `• ID платежа: <code>${payment.id}</code>\n` +
      `• Описание: ${transaction.description}\n\n` +
      `<b>🕐 Время:</b>\n` +
      `• Создан: ${dateFormatter.format(createdAt)}\n` +
      `• Оплачен: ${dateFormatter.format(paidAt)}\n\n` +
      `<b>💰 Баланс пополнен на ${amount} ₽</b>\n\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `<i>Спасибо за использование нашего сервиса! 🎉</i>`;

    await bot.sendMessage(telegramId, receiptMessage, {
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
    });

    console.log(`✅ Чек отправлен пользователю: ${telegramId} на сумму ${amount}₽`);

  } catch (error) {
    console.error('❌ Ошибка отправки чека в Telegram:', error.message);
  }
}

// Экспортируем бота и функцию отправки чека
bot.sendPaymentReceipt = sendPaymentReceipt;

/**
 * 🔥 НОВАЯ ФУНКЦИЯ: Отправка результатов генерации в Telegram
 * Используется как fallback при network errors
 */
async function sendGenerationResult(generationHistory) {
  try {
    const { telegramId, service, prompt, result, _id } = generationHistory;
    
    if (!result?.url) {
      console.warn(`⚠️ Результат для генерации ${_id} не содержит URL`);
      return;
    }

    const serviceNames = {
      'kling-elements': '🎬 Оживить фото',
      'flux-kontext': '🎨 Восстановление фото',
      'real-esrgan': '⚡ Улучшение качества'
    };

    const serviceName = serviceNames[service] || service;

    const message = 
      `✅ <b>${serviceName}</b>\n\n` +
      `🎯 <b>Ваш результат готов!</b>\n\n` +
      `📝 Промпт: <i>${prompt || 'Без описания'}</i>\n\n` +
      `🆔 ID: <code>${_id}</code>`;

    // Определяем тип контента (видео или изображение)
    const isVideo = service === 'kling-elements' || result.url.includes('.mp4');

    if (isVideo) {
      // Отправляем видео
      await bot.sendVideo(telegramId, result.url, {
        caption: message,
        parse_mode: 'HTML',
        supports_streaming: true,
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '🚀 Открыть приложение',
                web_app: { url: miniAppUrl }
              }
            ],
            [
              {
                text: '📜 Посмотреть историю',
                callback_data: `history_${_id}`
              }
            ]
          ]
        }
      });
      console.log(`✅ Видео отправлено пользователю ${telegramId} (генерация ${_id})`);
    } else {
      // Отправляем изображение
      await bot.sendPhoto(telegramId, result.url, {
        caption: message,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '🚀 Открыть приложение',
                web_app: { url: miniAppUrl }
              }
            ],
            [
              {
                text: '📜 Посмотреть историю',
                callback_data: `history_${_id}`
              }
            ]
          ]
        }
      });
      console.log(`✅ Изображение отправлено пользователю ${telegramId} (генерация ${_id})`);
    }

    return true;
  } catch (error) {
    console.error('❌ Ошибка отправки результата в Telegram:', error.message);
    return false;
  }
}

/**
 * 🔥 CRON задача: Проверка неотправленных результатов
 * Запускается периодически для отправки результатов при network errors
 */
async function checkAndSendUnsentResults() {
  try {
    const GenerationHistory = require('./models/GenerationHistory');
    
    // Получаем неотправленные результаты
    const unsentResults = await GenerationHistory.getUnsentResults();
    
    if (unsentResults.length === 0) {
      return;
    }

    console.log(`\n📤 Найдено неотправленных результатов: ${unsentResults.length}`);

    for (const history of unsentResults) {
      try {
        const success = await sendGenerationResult(history);
        
        if (success) {
          // Помечаем как отправленное
          await GenerationHistory.findByIdAndUpdate(history._id, {
            sentToTelegram: true,
            sentToTelegramAt: new Date()
          });
          console.log(`✅ Результат ${history._id} помечен как отправленный`);
        }
        
        // Небольшая задержка между отправками
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`❌ Ошибка обработки результата ${history._id}:`, error.message);
      }
    }
  } catch (error) {
    console.error('❌ Ошибка проверки неотправленных результатов:', error.message);
  }
}

// Экспортируем функции
bot.sendGenerationResult = sendGenerationResult;
bot.checkAndSendUnsentResults = checkAndSendUnsentResults;

// Запускаем проверку каждые 2 минуты
setInterval(checkAndSendUnsentResults, 2 * 60 * 1000);
console.log('⏰ Запущена периодическая проверка неотправленных результатов (каждые 2 мин)');

module.exports = bot;