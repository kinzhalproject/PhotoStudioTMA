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
const axios = require('axios');

console.log('='.repeat(60));
console.log('🔍 Testing Telegram Bot Configuration');
console.log('='.repeat(60));

const token = process.env.TELEGRAM_BOT_TOKEN;
const miniAppUrl = process.env.MINI_APP_URL;

console.log('\n1. Environment Variables:');
console.log(`   TELEGRAM_BOT_TOKEN: ${token ? '✅ Found (' + token.substring(0, 15) + '...)' : '❌ Missing'}`);
console.log(`   Token length: ${token ? token.length : 0} characters`);
console.log(`   MINI_APP_URL: ${miniAppUrl || '❌ Missing'}`);
console.log(`   APP_MODE: ${process.env.APP_MODE || 'standalone'}`);
console.log(`   Node.js version: ${process.version}`);

if (!token) {
  console.error('\n❌ TELEGRAM_BOT_TOKEN is missing!');
  process.exit(1);
}

if (!miniAppUrl) {
  console.error('\n❌ MINI_APP_URL is missing!');
  process.exit(1);
}

console.log('\n2. Testing bot connection...');

// Метод 1: Прямой API вызов через axios (самый надежный)
console.log('\n   Method 1: Direct API call with axios...');
const apiUrl = `https://api.telegram.org/bot${token}/getMe`;

axios.get(apiUrl, {
  timeout: 10000,
  family: 4  // Принудительно IPv4
}) 
  .then(response => {
    console.log('   ✅ Direct API call successful!\n');
    const botInfo = response.data.result;
    
    console.log('3. Bot Information:');
    console.log(`   Username: @${botInfo.username}`);
    console.log(`   Name: ${botInfo.first_name}`);
    console.log(`   ID: ${botInfo.id}`);
    console.log(`   Can join groups: ${botInfo.can_join_groups}`);
    console.log(`   Bot URL: https://t.me/${botInfo.username}`);
    
    // Метод 2: Тестируем node-telegram-bot-api
    console.log('\n   Method 2: Testing node-telegram-bot-api...');
    
    const bot = new TelegramBot(token, {
      polling: false,
      request: {
        agentOptions: {
          keepAlive: true,
          family: 4  // Принудительно IPv4
        }
      }
    });
    
    return bot.getMe();
  })
  .then((botInfo) => {
    console.log('   ✅ node-telegram-bot-api works too!\n');
    
    console.log('='.repeat(60));
    console.log('✅ All checks passed! Bot is ready.');
    console.log('='.repeat(60));
    console.log('\n📝 Commands to start:');
    console.log('   pm2 start ecosystem.config.js');
    console.log('   pm2 logs living-photo-backend\n');
    
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Bot connection failed!');
    console.error('\nError details:');
    console.error(`   Name: ${error.name}`);
    console.error(`   Message: ${error.message}`);
    console.error(`   Code: ${error.code || 'N/A'}`);
    
    if (error.response) {
      console.error(`   HTTP Status: ${error.response.statusCode || error.response.status}`);
      console.error(`   Response: ${JSON.stringify(error.response.data || error.response.body, null, 2)}`);
    }
    
    console.error('\n💡 Possible causes:');
    console.error('   1. Invalid bot token');
    console.error('   2. Token revoked in @BotFather');
    console.error('   3. Network/firewall blocking');
    console.error('   4. DNS issues (try changing DNS)');
    
    console.error('\n📝 Quick fixes:');
    console.error('   1. Verify token in @BotFather');
    console.error('   2. Test: curl https://api.telegram.org/bot<TOKEN>/getMe');
    console.error('   3. Update: npm install node-telegram-bot-api@latest');
    
    process.exit(1);
  });