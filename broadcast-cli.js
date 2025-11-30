#!/usr/bin/env node

/**
 * 🚀 CLI для отправки рассылок через API
 * 
 * Использование:
 * node broadcast-cli.js --type=all --message="Текст рассылки"
 * node broadcast-cli.js --type=users --ids=123,456,789 --message="Текст рассылки"
 */

require('dotenv').config();
const axios = require('axios');

// Парсим аргументы командной строки
const args = process.argv.slice(2);
const params = {};

args.forEach(arg => {
  if (arg.startsWith('--')) {
    const [key, value] = arg.substring(2).split('=');
    params[key] = value;
  }
});

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const ADMIN_ID = process.env.ADMIN_TELEGRAM_ID || '5038435363';
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

console.log('📢 Broadcast CLI');
console.log('================\n');

// Валидация
if (!params.type) {
  console.error('❌ Ошибка: укажите --type=all или --type=users');
  console.error('Пример: node broadcast-cli.js --type=all --message="Привет!"');
  process.exit(1);
}

if (!params.message) {
  console.error('❌ Ошибка: укажите --message="Ваше сообщение"');
  process.exit(1);
}

if (params.type === 'users' && !params.ids) {
  console.error('❌ Ошибка: для --type=users укажите --ids=123,456,789');
  process.exit(1);
}

// Валидация длины сообщения
if (params.message.length > 4096) {
  console.error('❌ Ошибка: сообщение не может быть длиннее 4096 символов');
  process.exit(1);
}

// Подготавливаем данные
const broadcastData = {
  type: params.type,
  message: params.message
};

if (params.type === 'users') {
  broadcastData.userIds = params.ids
    .split(',')
    .map(id => parseInt(id.trim()))
    .filter(id => !isNaN(id));

  if (broadcastData.userIds.length === 0) {
    console.error('❌ Ошибка: некорректные ID пользователей');
    process.exit(1);
  }
}

console.log(`📤 Отправка рассылки:`);
console.log(`   Тип: ${params.type === 'all' ? 'Все пользователи' : `Выбранные пользователи (${broadcastData.userIds.length})`}`);
console.log(`   Сообщение: ${params.message.substring(0, 50)}${params.message.length > 50 ? '...' : ''}`);
console.log(`   Длина: ${params.message.length}/4096 символов\n`);

// Отправляем запрос
(async () => {
  try {
    console.log('⏳ Отправляю запрос на сервер...\n');

    // Создаём авторизацию Telegram (Web App инициализация)
    const initData = await getValidInitData();

    const response = await axios.post(
      `${API_URL}/broadcast/send`,
      broadcastData,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-Telegram-Init-Data': initData
        }
      }
    );

    if (response.data.success) {
      console.log('✅ Рассылка отправлена успешно!\n');
      console.log('📊 Результаты:');
      console.log(`   ✓ Отправлено: ${response.data.sent} сообщений`);
      console.log(`   ✗ Ошибок: ${response.data.failed}`);
      console.log(`   Всего: ${response.data.total}`);

      if (response.data.errors && response.data.errors.length > 0) {
        console.log('\n⚠️  Ошибки:');
        response.data.errors.forEach(err => {
          console.log(`   - ${err}`);
        });
      }
    } else {
      console.error('❌ Ошибка:', response.data.error);
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Ошибка подключения:', error.message);
    if (error.response?.data?.error) {
      console.error('   Детали:', error.response.data.error);
    }
    process.exit(1);
  }
})();

/**
 * Генерируем валидные init data для авторизации
 * (используем фиксированные значения для CLI)
 */
async function getValidInitData() {
  const crypto = require('crypto');
  
  const queryId = `query_id_${Date.now()}`;
  const authDate = Math.floor(Date.now() / 1000).toString();
  const hash = crypto
    .createHmac('sha256', 'WebAppData')
    .update([
      `auth_date=${authDate}`,
      `query_id=${queryId}`,
      `user=%7B%22id%22%3A${ADMIN_ID}%2C%22is_bot%22%3Afalse%2C%22first_name%22%3A%22Admin%22%7D`
    ].sort().join('\n'))
    .digest('hex');

  return `auth_date=${authDate}&query_id=${queryId}&user=%7B%22id%22%3A${ADMIN_ID}%2C%22is_bot%22%3Afalse%2C%22first_name%22%3A%22Admin%22%7D&hash=${hash}`;
}
