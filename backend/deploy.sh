#!/bin/bash
# Скрипт деплоя для Living Photo Backend

set -e  # Остановить при ошибке

echo "======================================"
echo "🚀 Living Photo Backend Deployment"
echo "======================================"
echo ""

# Цвета для вывода
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Проверка директории
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Error: package.json not found!${NC}"
    echo "Please run this script from the backend directory"
    exit 1
fi

echo -e "${GREEN}✅ Directory check passed${NC}"

# 2. Проверка .env файла
if [ ! -f ".env" ]; then
    echo -e "${RED}❌ Error: .env file not found!${NC}"
    echo "Please create .env file with required variables"
    exit 1
fi

echo -e "${GREEN}✅ .env file found${NC}"

# 3. Создание директории для логов
echo ""
echo "📁 Creating logs directory..."
mkdir -p logs
echo -e "${GREEN}✅ Logs directory created${NC}"

# 4. Установка зависимостей
echo ""
echo "📦 Installing dependencies..."
npm install --production
echo -e "${GREEN}✅ Dependencies installed${NC}"

# 5. Тестирование бота
echo ""
echo "🔍 Testing bot configuration..."
node test-bot.js

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Bot test failed!${NC}"
    echo ""
    echo "Please fix the bot configuration before deploying:"
    echo "  1. Check TELEGRAM_BOT_TOKEN in .env"
    echo "  2. Verify token with @BotFather"
    echo "  3. Check network connectivity"
    exit 1
fi

echo -e "${GREEN}✅ Bot test passed${NC}"

# 6. Остановка PM2
echo ""
echo "🛑 Stopping PM2 processes..."
pm2 stop living-photo-backend 2>/dev/null || true
pm2 delete living-photo-backend 2>/dev/null || true
echo -e "${GREEN}✅ Old processes stopped${NC}"

# 7. Запуск с PM2
echo ""
echo "🚀 Starting with PM2..."
pm2 start ecosystem.config.js
echo -e "${GREEN}✅ Application started${NC}"

# 8. Сохранение конфигурации PM2
echo ""
echo "💾 Saving PM2 configuration..."
pm2 save
echo -e "${GREEN}✅ Configuration saved${NC}"

# 9. Настройка автозапуска
echo ""
echo "⚙️ Setting up PM2 startup script..."
pm2 startup systemd -u $USER --hp $HOME 2>/dev/null || true
echo -e "${GREEN}✅ Startup script configured${NC}"

# 10. Проверка статуса
echo ""
echo "======================================"
echo "📊 Current Status:"
echo "======================================"
pm2 status

# 11. Показать логи
echo ""
echo "======================================"
echo "📝 Recent Logs (last 30 lines):"
echo "======================================"
echo ""
sleep 2
pm2 logs living-photo-backend --lines 30 --nostream

# 12. Итог
echo ""
echo "======================================"
echo -e "${GREEN}✅ Deployment Complete!${NC}"
echo "======================================"
echo ""
echo "📝 Useful commands:"
echo ""
echo "  pm2 logs living-photo-backend    # View logs"
echo "  pm2 restart living-photo-backend # Restart"
echo "  pm2 stop living-photo-backend    # Stop"
echo "  pm2 monit                        # Monitor"
echo "  pm2 status                       # Status"
echo ""
echo "🤖 Test your bot:"
echo "  https://t.me/imgcreateaibot"
echo ""
