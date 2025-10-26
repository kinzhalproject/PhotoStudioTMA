module.exports = {
  apps: [{
    name: 'living-photo-backend',
    script: './server.js',
    
    // Рабочая директория
    cwd: '/var/www/backend',
    
    // Загружаем переменные из .env файла
    env_file: '.env',
    
    // Переменные окружения (будут перезаписаны значениями из .env)
    env: {
      NODE_ENV: 'production',
      PORT: 5000,
      APP_MODE: 'telegram'
    },
    
    // Автоперезапуск при изменении файлов (для разработки)
    watch: false,
    
    // Количество инстансов - ВАЖНО: только 1 для бота с polling!
    instances: 1,
    exec_mode: 'fork',
    
    // Автоперезапуск при крахе
    autorestart: true,
    
    // Максимальное использование памяти (перезапуск при превышении)
    max_memory_restart: '2G',
    
    // Логи
    error_file: '/var/www/backend/logs/pm2-error.log',
    out_file: '/var/www/backend/logs/pm2-out.log',
    log_file: '/var/www/backend/logs/pm2-combined.log',
    time: true, // Добавлять временные метки в логи
    
    // Задержка между перезапусками
    restart_delay: 4000,
    
    // Минимальное время работы перед считыванием успешным запуском
    min_uptime: '10s',
    
    // Максимум перезапусков за промежуток времени
    max_restarts: 10,
  }]
};