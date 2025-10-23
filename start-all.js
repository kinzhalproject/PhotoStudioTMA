const { spawn } = require('child_process');
const path = require('path');

// Получаем режим из аргументов командной строки
const mode = process.argv[2] || 'standalone';

console.log('\n' + '='.repeat(60));
console.log(`🚀 Запуск AI Telegram Mini App в режиме: ${mode.toUpperCase()}`);
console.log('='.repeat(60) + '\n');

if (mode === 'telegram') {
  console.log('🤖 Telegram Bot режим:');
  console.log('   - Бот будет запущен');
  console.log('   - Требуется TELEGRAM_BOT_TOKEN в .env\n');
} else {
  console.log('💻 Standalone режим:');
  console.log('   - Работа как обычный сайт');
  console.log('   - Telegram бот отключен\n');
}

// Устанавливаем переменные окружения для Windows
const env = Object.assign({}, process.env, {
  APP_MODE: mode,
  REACT_APP_MODE: mode
});

// Запуск backend
console.log('📦 Запуск Backend...');
const backend = spawn('npm', ['run', 'dev'], {
  cwd: path.join(__dirname, 'backend'),
  shell: true,
  stdio: 'inherit',
  env: env
});

backend.on('error', (error) => {
  console.error('❌ Ошибка запуска backend:', error);
});

// Задержка перед запуском frontend
setTimeout(() => {
  console.log('🎨 Запуск Frontend...\n');
  
  // Запуск frontend
  const frontend = spawn('npm', ['start'], {
    cwd: path.join(__dirname, 'frontend'),
    shell: true,
    stdio: 'inherit',
    env: env
  });

  frontend.on('error', (error) => {
    console.error('❌ Ошибка запуска frontend:', error);
  });
}, 3000);

// Обработка завершения
process.on('SIGINT', () => {
  console.log('\n👋 Остановка серверов...');
  backend.kill();
  process.exit();
});
