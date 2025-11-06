#!/bin/bash
# filepath: c:\Users\User\Desktop\tg-miniapp\backend\clean-cache.sh

set -e

echo "======================================"
echo "🧹 ПОЛНАЯ ОЧИСТКА ВСЕХ КЭШЕЙ"
echo "======================================"
echo ""

# Цвета
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 1. Остановка PM2
echo "🛑 Остановка PM2..."
pm2 stop all 2>/dev/null || true
pm2 delete all 2>/dev/null || true
pm2 kill 2>/dev/null || true
echo -e "${GREEN}✅ PM2 остановлен${NC}"
echo ""

# 2. Очистка node_modules
echo "📦 Удаление node_modules..."
rm -rf node_modules
echo -e "${GREEN}✅ node_modules удалены${NC}"
echo ""

# 3. Очистка npm cache
echo "🗑️ Очистка npm cache..."
npm cache clean --force
echo -e "${GREEN}✅ npm cache очищен${NC}"
echo ""

# 4. Очистка .cache директорий
echo "🗑️ Очистка .cache директорий..."
rm -rf ~/.cache/node 2>/dev/null || true
rm -rf ~/.npm 2>/dev/null || true
rm -rf ~/.cache/npm 2>/dev/null || true
rm -rf .cache 2>/dev/null || true
rm -rf /tmp/npm-* 2>/dev/null || true
echo -e "${GREEN}✅ .cache директории очищены${NC}"
echo ""

# 5. Очистка package-lock.json
echo "🔒 Удаление package-lock.json..."
rm -f package-lock.json
echo -e "${GREEN}✅ package-lock.json удален${NC}"
echo ""

# 6. Очистка логов PM2
echo "📝 Очистка логов PM2..."
rm -rf logs/*.log 2>/dev/null || true
rm -rf ~/.pm2/logs/* 2>/dev/null || true
pm2 flush 2>/dev/null || true
echo -e "${GREEN}✅ Логи PM2 очищены${NC}"
echo ""

# 7. Очистка uploads (опционально)
read -p "🗂️ Удалить временные загруженные файлы? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    rm -rf uploads/* 2>/dev/null || true
    echo -e "${GREEN}✅ Uploads очищены${NC}"
else
    echo -e "${YELLOW}⏭️ Uploads пропущены${NC}"
fi
echo ""

# 8. Пересоздание директорий
echo "📁 Пересоздание необходимых директорий..."
mkdir -p logs
mkdir -p uploads
echo -e "${GREEN}✅ Директории созданы${NC}"
echo ""

# 9. Переустановка зависимостей
echo "📦 Переустановка зависимостей..."
npm install
echo -e "${GREEN}✅ Зависимости установлены${NC}"
echo ""

# 10. Проверка .env
echo "🔐 Проверка переменных окружения..."
if [ ! -f ".env" ]; then
    echo -e "${RED}❌ .env файл не найден!${NC}"
    exit 1
fi

echo "Текущие значения из .env:"
echo ""
echo "APP_MODE=$(grep ^APP_MODE .env.example | cut -d '=' -f2)"
echo "PORT=$(grep ^PORT .env.example | cut -d '=' -f2)"
echo "TELEGRAM_BOT_TOKEN=$(grep ^TELEGRAM_BOT_TOKEN .env.example | cut -d '=' -f2 | cut -c1-20)..."
echo "MINI_APP_URL=$(grep ^MINI_APP_URL .env.example | cut -d '=' -f2)"
echo "GENAPI_KEY=$(grep ^GENAPI_KEY .env.example | grep -v '^#' | cut -d '=' -f2 | cut -c1-20)..."
echo ""
echo -e "${GREEN}✅ .env проверен${NC}"
echo ""

# 11. Тест бота
echo "🤖 Тестирование бота..."
node test-bot.js
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Тест бота не прошел!${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Бот работает${NC}"
echo ""

echo "======================================"
echo -e "${GREEN}✅ ОЧИСТКА ЗАВЕРШЕНА!${NC}"
echo "======================================"
echo ""
echo "Теперь запустите приложение:"
echo "  pm2 start ecosystem.config.js"
echo "  pm2 logs"
echo ""