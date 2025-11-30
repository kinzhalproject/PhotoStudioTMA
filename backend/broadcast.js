#!/usr/bin/env node

/**
 * CLI скрипт для рассылок через Telegram бота
 * 
 * Примеры использования:
 * 
 * 1. Отправить сообщение всем пользователям:
 *    node broadcast.js --all --message "Важное объявление!"
 * 
 * 2. Отправить сообщение конкретным пользователям:
 *    node broadcast.js --users 123456789,987654321 --message "Привет!"
 * 
 * 3. Отправить сообщение только активным пользователям:
 *    node broadcast.js --all --active-only --message "Спец. предложение"
 * 
 * 4. Отправить сообщение из файла:
 *    node broadcast.js --all --file message.txt
 * 
 * 5. Интерактивный режим:
 *    node broadcast.js --interactive
 */

require('dotenv').config();
const readline = require('readline');
const fs = require('fs');
const path = require('path');

// Подключаем mongoose для работы с БД
const mongoose = require('mongoose');
const broadcastService = require('./src/services/broadcast.service');

// Парсим аргументы командной строки
const args = process.argv.slice(2);
const options = parseArgs(args);

// Функция для парса аргументов
function parseArgs(args) {
  const result = {
    all: false,
    users: [],
    message: '',
    file: null,
    activeOnly: false,
    interactive: false,
    includeInactive: false,
    includeBlo: false
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--all') {
      result.all = true;
    } else if (arg === '--users') {
      // Следующий аргумент - список ID через запятую
      if (i + 1 < args.length) {
        result.users = args[i + 1].split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
        i++;
      }
    } else if (arg === '--message') {
      // Следующий аргумент - сообщение
      if (i + 1 < args.length) {
        result.message = args[i + 1];
        i++;
      }
    } else if (arg === '--file') {
      // Следующий аргумент - путь к файлу
      if (i + 1 < args.length) {
        result.file = args[i + 1];
        i++;
      }
    } else if (arg === '--active-only') {
      result.activeOnly = true;
    } else if (arg === '--include-inactive') {
      result.includeInactive = true;
    } else if (arg === '--include-blocked') {
      result.includeBlo = true;
    } else if (arg === '--interactive' || arg === '-i') {
      result.interactive = true;
    } else if (arg === '--help' || arg === '-h') {
      showHelp();
      process.exit(0);
    }
  }

  return result;
}

// Функция для вывода справки
function showHelp() {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║         Telegram Broadcast CLI - Справка                  ║
╚════════════════════════════════════════════════════════════╝

ИСПОЛЬЗОВАНИЕ:
  node broadcast.js [опции]

ОПЦИИ:
  --all                  Отправить всем пользователям
  --users ID1,ID2,...    Отправить конкретным пользователям
  --message "текст"      Текст сообщения (max 4096 символов)
  --file path/to/file    Прочитать сообщение из файла
  --active-only          Отправить только активным пользователям
  --include-inactive     Включить неактивных пользователей
  --include-blocked      Включить заблокированных пользователей
  --interactive, -i      Интерактивный режим (вопросы в консоли)
  --help, -h             Показать эту справку

ПРИМЕРЫ:

  1️⃣  Все пользователи (активные):
      node broadcast.js --all --message "Важное объявление!"

  2️⃣  Конкретные пользователи:
      node broadcast.js --users 123456789,987654321 --message "Привет!"

  3️⃣  Из файла:
      node broadcast.js --all --file ./message.txt

  4️⃣  Интерактивный режим:
      node broadcast.js --interactive

ФАЙЛ message.txt может содержать HTML:
  <b>Жирный текст</b>
  <i>Курсив</i>
  <a href="https://example.com">Ссылка</a>

  `);
}

// Функция для подключения к БД
async function connectDB() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/tg_miniapp';
    await mongoose.connect(mongoUri);
    console.log('✅ MongoDB подключена');
  } catch (error) {
    console.error('❌ Ошибка подключения к MongoDB:', error.message);
    process.exit(1);
  }
}

// Функция для интерактивного режима
async function interactiveMode() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const question = (prompt) => new Promise(resolve => rl.question(prompt, resolve));

  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║          Telegram Broadcast - Интерактивный режим         ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  // Выбираем тип рассылки
  console.log('Выберите тип рассылки:');
  console.log('1️⃣  Всем пользователям');
  console.log('2️⃣  Конкретным пользователям');

  const typeChoice = await question('\nВаш выбор (1 или 2): ');

  let broadcastType = typeChoice.trim() === '1' ? 'all' : 'users';
  let userIds = [];

  if (broadcastType === 'users') {
    const userInput = await question('Введите Telegram ID через запятую (123,456,789): ');
    userIds = userInput.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));

    if (userIds.length === 0) {
      console.log('❌ Неверный ввод ID пользователей');
      rl.close();
      process.exit(1);
    }

    console.log(`✅ Выбрано ${userIds.length} пользователей`);
  } else {
    // Для типа 'all' проверяем фильтры
    const includeInactiveChoice = await question('\n📊 Включить неактивных пользователей? (y/n): ');
    const includeBlockedChoice = await question('🚫 Включить заблокированных пользователей? (y/n): ');

    options.includeInactive = includeInactiveChoice.toLowerCase() === 'y';
    options.includeBlo = includeBlockedChoice.toLowerCase() === 'y';
  }

  // Вводим сообщение
  console.log('\n✍️  Введите сообщение (максимум 4096 символов):');
  console.log('(Поддерживает HTML: <b>жирный</b>, <i>курсив</i>, <a href="url">ссылка</a>)');
  console.log('(Введите пустую строку для завершения ввода)\n');

  let message = '';
  let line;

  while ((line = await question('')) !== '') {
    message += (message ? '\n' : '') + line;
  }

  if (message.length === 0) {
    console.log('❌ Сообщение не может быть пустым');
    rl.close();
    process.exit(1);
  }

  if (message.length > 4096) {
    console.log('❌ Сообщение слишком длинное (максимум 4096 символов)');
    rl.close();
    process.exit(1);
  }

  // Подтверждение
  console.log('\n📋 Предпросмотр рассылки:');
  console.log('─'.repeat(60));
  console.log(`Тип: ${broadcastType === 'all' ? 'ВСЕ пользователи' : `${userIds.length} пользователей`}`);
  if (broadcastType === 'all') {
    console.log(`Фильтры: активные=${!options.includeInactive}, неблокированные=${!options.includeBlo}`);
  }
  console.log('Сообщение:');
  console.log(message);
  console.log('─'.repeat(60));

  const confirm = await question('\n✅ Начать рассылку? (yes/no): ');

  rl.close();

  if (confirm.toLowerCase() !== 'yes') {
    console.log('❌ Рассылка отменена');
    process.exit(0);
  }

  // Выполняем рассылку
  options.all = broadcastType === 'all';
  options.users = userIds;
  options.message = message;

  await executeBroadcast(options);
}

// Функция для выполнения рассылки
async function executeBroadcast(opts) {
  console.log('\n🚀 Начинаем рассылку...\n');

  try {
    // Определяем тип
    let broadcastType = 'all';
    let userIds = [];

    if (opts.users && opts.users.length > 0) {
      broadcastType = 'users';
      userIds = opts.users;
    }

    // Читаем сообщение из файла, если указан
    let message = opts.message;

    if (opts.file) {
      try {
        const filePath = path.resolve(opts.file);
        message = fs.readFileSync(filePath, 'utf-8').trim();
        console.log(`📄 Сообщение прочитано из файла: ${opts.file}`);
      } catch (error) {
        console.error(`❌ Ошибка чтения файла: ${error.message}`);
        process.exit(1);
      }
    }

    if (!message) {
      console.error('❌ Сообщение не указано. Используйте --message или --file');
      showHelp();
      process.exit(1);
    }

    // Выполняем рассылку
    const result = await broadcastService.executeBroadcast({
      type: broadcastType,
      userIds: broadcastType === 'users' ? userIds : undefined,
      message,
      options: {
        parse_mode: 'HTML',
        includeInactive: opts.includeInactive || false,
        includeBlo: opts.includeBlo || false,
        filter: broadcastType === 'all' && opts.activeOnly ? { isActive: true, isBlocked: false } : undefined
      }
    });

    // Выводим результаты
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║                    РЕЗУЛЬТАТЫ РАССЫЛКИ                     ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    console.log(`📊 Всего:       ${result.total}`);
    console.log(`✅ Отправлено:  ${result.sent}`);
    console.log(`❌ Ошибок:      ${result.failed}`);
    console.log(`🚫 Заблокировано: ${result.blocked || 0}`);
    console.log(`⏱️  Время:       ${result.duration}`);

    if (result.details && result.details.length > 0 && result.details.some(d => !d.success)) {
      console.log('\n⚠️  Детали ошибок:');
      result.details.filter(d => !d.success).slice(0, 5).forEach(d => {
        console.log(`  - ${d.telegramId}: ${d.error}`);
      });
      if (result.details.filter(d => !d.success).length > 5) {
        console.log(`  ... и ещё ${result.details.filter(d => !d.success).length - 5} ошибок`);
      }
    }

    console.log('\n✨ Рассылка завершена!\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Ошибка при выполнении рассылки:', error);
    process.exit(1);
  }
}

// Главная функция
async function main() {
  // Проверяем переменные окружения
  if (!process.env.MONGODB_URI && !process.env.MONGODB_HOST) {
    console.error('❌ MONGODB_URI или MONGODB_HOST не установлены в .env');
    process.exit(1);
  }

  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.error('❌ TELEGRAM_BOT_TOKEN не установлен в .env');
    process.exit(1);
  }

  // Подключаемся к БД
  await connectDB();

  // Проверяем, включен ли интерактивный режим или нет аргументов
  if (options.interactive || args.length === 0) {
    await interactiveMode();
  } else {
    // Валидируем аргументы
    if (!options.all && options.users.length === 0) {
      console.error('❌ Укажите либо --all, либо --users');
      showHelp();
      process.exit(1);
    }

    if (!options.message && !options.file) {
      console.error('❌ Укажите сообщение через --message или --file');
      showHelp();
      process.exit(1);
    }

    await executeBroadcast(options);
  }
}

// Запускаем главную функцию
main().catch(error => {
  console.error('❌ Критическая ошибка:', error);
  process.exit(1);
});

// Обработка сигналов завершения
process.on('SIGINT', () => {
  console.log('\n\n⏹️  Рассылка прервана пользователем');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n⏹️  Процесс завершён');
  process.exit(0);
});
