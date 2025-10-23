require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 5000;
const APP_MODE = process.env.APP_MODE || 'standalone';

app.listen(PORT, () => {
  console.log(`\n${'='.repeat(50)}`);
  console.log(`🚀 Сервер запущен на порту ${PORT}`);
  console.log(`📱 Режим работы: ${APP_MODE.toUpperCase()}`);
  console.log(`🌐 API доступен: http://localhost:${PORT}/api/ai`);
  
  
  if (APP_MODE === 'telegram') {
    console.log(`🤖 Telegram бот активен`);
    require('./src/telegram-bot');
  } else {
    console.log(`💻 Standalone режим - Telegram бот отключен`);
  }
  
  console.log(`${'='.repeat(50)}\n`);
});

