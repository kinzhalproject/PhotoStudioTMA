#!/bin/bash
# filepath: c:\Users\User\Desktop\tg-miniapp\backend\deploy.sh

set -e

echo "======================================"
echo "🚀 Living Photo Backend Deployment"
echo "======================================"
echo ""

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 0. ПОЛНАЯ ОЧИСТКА КЭШЕЙ
echo -e "${YELLOW}🧹 ВНИМАНИЕ: Будет выполнена полная очистка кэшей!${NC}"
read -p "Продолжить? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "🗑️ Очистка всех кэшей..."
    
    # Останавливаем PM2
    pm2 stop all 2>/dev/null || true
    pm2 delete all 2>/dev/null || true
    pm2 kill 2>/dev/null || true
    
    # Удаляем node_modules
    rm -rf node_modules
    
    # Очистка npm кэша
    npm cache clean --force
    
    # Очистка системного кэша
    rm -rf ~/.cache/node 2>/dev/null || true
    rm -rf ~/.npm 2>/dev/null || true
    rm -rf ~/.cache/npm 2>/dev/null || true
    rm -rf .cache 2>/dev/null || true
    rm -rf /tmp/npm-* 2>/dev/null || true
    
    # Удаляем package-lock
    rm -f package-lock.json
    
    # Очистка PM2 логов
    rm -rf logs/*.log 2>/dev/null || true
    rm -rf ~/.pm2/logs/* 2>/dev/null || true
    pm2 flush 2>/dev/null || true
    
    echo -e "${GREEN}✅ Кэш полностью очищен${NC}"
else
    echo -e "${YELLOW}⏭️ Пропуск очистки кэша${NC}"
fi

# 1. Проверка директории
echo ""
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Error: package.json not found!${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Directory check passed${NC}"

# 2. Проверка .env
echo ""
if [ ! -f ".env" ]; then
    echo -e "${RED}❌ Error: .env file not found!${NC}"
    exit 1
fi

# Показываем текущие значения из .env
echo ""
echo "📋 Текущая конфигурация из .env:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "APP_MODE: $(grep ^APP_MODE .env.example | cut -d '=' -f2)"
echo "PORT: $(grep ^PORT .env.example | cut -d '=' -f2)"
echo "TELEGRAM_BOT_TOKEN: $(grep ^TELEGRAM_BOT_TOKEN .env.example | cut -d '=' -f2 | cut -c1-15)..."
echo "MINI_APP_URL: $(grep ^MINI_APP_URL .env.example | cut -d '=' -f2)"
echo "GENAPI_KEY: $(grep ^GENAPI_KEY .env.example | grep -v '^#' | cut -d '=' -f2 | cut -c1-15)..."
echo "MONGODB_URI: $(grep ^MONGODB_URI .env.example | cut -d '=' -f2)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

read -p "Продолжить с этой конфигурацией? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}Деплой отменен. Проверьте .env файл.${NC}"
    exit 0
fi

echo -e "${GREEN}✅ .env file verified${NC}"

# 3. Создание директорий
echo ""
echo "📁 Creating directories..."
mkdir -p logs
mkdir -p uploads
echo -e "${GREEN}✅ Directories created${NC}"

# 4. Установка зависимостей
echo ""
echo "📦 Installing dependencies..."
npm install --production
echo -e "${GREEN}✅ Dependencies installed${NC}"

# 5. Тест бота
echo ""
echo "🔍 Testing bot configuration..."
node test-bot.js

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Bot test failed!${NC}"
    echo ""
    echo "Проблема с настройкой бота:"
    echo "  1. Проверьте TELEGRAM_BOT_TOKEN в .env"
    echo "  2. Убедитесь что токен активен в @BotFather"
    echo "  3. Проверьте сетевое подключение"
    exit 1
fi

echo -e "${GREEN}✅ Bot test passed${NC}"

# 6. Запуск с PM2
echo ""
echo "🚀 Starting with PM2..."
pm2 start ecosystem.config.js
echo -e "${GREEN}✅ Application started${NC}"

# 7. Сохранение PM2
echo ""
echo "💾 Saving PM2 configuration..."
pm2 save
echo -e "${GREEN}✅ Configuration saved${NC}"

# 8. Автозапуск
echo ""
echo "⚙️ Setting up PM2 startup..."
pm2 startup systemd -u $USER --hp $HOME 2>/dev/null || true
echo -e "${GREEN}✅ Startup configured${NC}"

# 9. Статус
echo ""
echo "======================================"
echo "📊 Current Status:"
echo "======================================"
pm2 status

# 10. Логи
echo ""
echo "======================================"
echo "📝 Recent Logs (last 50 lines):"
echo "======================================"
echo ""
sleep 3
pm2 logs living-photo-backend --lines 50 --nostream

# 11. Итог
echo ""
echo "======================================"
echo -e "${GREEN}✅ DEPLOYMENT COMPLETE!${NC}"
echo "======================================"
echo ""
echo "📝 Useful commands:"
echo ""
echo "  pm2 logs living-photo-backend    # View logs"
echo "  pm2 restart living-photo-backend # Restart"
echo "  pm2 stop living-photo-backend    # Stop"
echo "  pm2 monit                        # Monitor real-time"
echo "  pm2 status                       # Status"
echo "  pm2 env 0                        # Show env variables"
echo ""
echo "🤖 Test your bot:"
echo "  https://t.me/imgcreateaibot"
echo ""
echo "🔧 If issues persist:"
echo "  bash clean-cache.sh              # Full cache cleanup"
echo "  pm2 logs --err                   # Error logs only"
echo ""