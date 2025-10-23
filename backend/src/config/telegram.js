require('dotenv').config();

module.exports = {
  botToken: process.env.TELEGRAM_BOT_TOKEN,
  miniAppUrl: process.env.MINI_APP_URL,
  webhookDomain: process.env.WEBHOOK_DOMAIN,
  
  // Конфигурация Mini App
  miniApp: {
    shortName: process.env.MINI_APP_SHORT_NAME || 'ai_models',
    title: 'AI Models',
    description: 'Обработка изображений и генерация видео с помощью AI',
  }
};
