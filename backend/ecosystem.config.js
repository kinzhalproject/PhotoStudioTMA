module.exports = {
  apps: [{
    name: 'living-photo-backend',
    script: './server.js', // или './index.js' - ваш главный файл
    
    // Рабочая директория
    cwd: '/var/www/backend',
    
    // Переменные окружения
    env: {
      NODE_ENV: process.env.NODE_ENV,
      PORT: process.env.PORT
    },
    
    // Автоперезапуск при изменении файлов (для разработки)
    watch: true,
    
    // Количество инстансов (cluster mode)
    instances: 'max', // Или 'max' для использования всех CPU
    exec_mode: 'fork', // Или 'cluster' для нескольких инстансов
    
    // Автоперезапуск при крахе
    autorestart: true,
    
    // Максимальное использование памяти (перезапуск при превышении)
    max_memory_restart: '3000M',
    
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