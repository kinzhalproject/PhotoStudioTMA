#!/bin/bash
# Скрипт для обновления .env и перезапуска PM2

echo "🔄 Обновление переменных окружения..."

# Проверка что файл .env существует
if [ ! -f ".env" ]; then
    echo "❌ .env файл не найден!"
    exit 1
fi

echo "✅ .env файл найден"

# Показываем текущий GENAPI_KEY (первые 20 символов)
CURRENT_KEY=$(grep "^GENAPI_KEY=" .env.example | cut -d'=' -f2 | cut -c1-20)
echo "📝 Текущий ключ: ${CURRENT_KEY}..."

echo ""
echo "🛑 Остановка PM2..."
pm2 stop living-photo-backend

echo ""
echo "🔄 Перезапуск с новыми переменными..."
pm2 start ecosystem.config.js

echo ""
echo "💾 Сохранение конфигурации..."
pm2 save

echo ""
echo "✅ Обновление завершено!"
echo ""
echo "📊 Проверка статуса:"
pm2 status

echo ""
echo "📝 Логи (последние 30 строк):"
pm2 logs living-photo-backend --lines 30 --nostream

echo ""
echo "🔍 Проверьте что новый ключ применился:"
echo "   pm2 env 0 | grep GENAPI_KEY"
