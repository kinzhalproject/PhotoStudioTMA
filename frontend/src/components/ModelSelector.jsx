import React, { useState, useEffect } from 'react';

const ModelSelector = ({ onSelect, appMode, balance = 0, onBalanceClick, tg }) => {
  const [isAdmin, setIsAdmin] = useState(false);

  // Проверяем, является ли пользователь админом по Telegram ID
  useEffect(() => {
    const checkAdmin = () => {
      if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
        const userTelegramId = tg.initDataUnsafe.user.id;
        
        // Получаем список админ ID из env переменной
        const adminIds = (process.env.REACT_APP_ADMIN_IDS || '').split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
        
        const isUserAdmin = adminIds.includes(userTelegramId);
        setIsAdmin(isUserAdmin);
        console.log(`🔐 Admin check: user ID ${userTelegramId} - ${isUserAdmin ? 'IS ADMIN ✅' : 'NOT ADMIN'}`);
      }
    };

    checkAdmin();
  }, [tg]);

  const cards = [
    {
      id: 'kling',
      name: 'Оживить фото',
      description: 'Создаёт видео из изображения (5 сек)',
      icon: '🎬',
      color: '#FF6B6B',
      badge: '135 ₽'
    },
    {
      id: 'flux',
      name: 'Восстановление и оцветление фото',
      description: 'Редактирование и улучшение изображений',
      icon: '🎨',
      color: '#A78BFA',
      badge: '65 ₽'
    },
    {
      id: 'personalOrder',
      name: 'Заказать видео поздравление',
      description: '🎬 Видео-подарки под ключ — вы только отправляете фото, мы делаем остальное',
      icon: '🎂',
      color: '#ff8b00',
      badge: 'быстро и оригинально'
    },
    {
      id: 'balance',
      name: 'Пополнить Баланс',
      icon: '💳',
      color: '#a855f7',
      badge: `${balance} ₽`
    },
    {
      id: 'howItWorks',
      name: 'Как Это Работает',
      description: '🎯 Выберите режим\n📤 Загрузите фото\n🤖 AI обработка\n✅ Получите результат',
      icon: '📋',
      color: '#3b82f6',
      badge: '4 шага'
    },
    
    {
      id: 'reviews',
      name: 'Отзывы Пользователей',
      description: '',
      icon: '⭐',
      color: '#eab308',
      badge: '4.9/5'
    },
    {
      id: 'about',
      name: 'О Сервисе',
      description: '⚡ Быстро - за 30-120 секунд\n🛡️ Безопасно - шифрование\n✅ Качественно - лучшие AI модели',
      icon: '🤖',
      color: '#10b981',
      badge: 'AI Tech'
    },
    {
      id: 'support',
      name: 'Служба Поддержки',
      description: 'Мы всегда рады помочь вам. Обращайтесь в наш Telegram бот по любым вопросам',
      icon: '💬',
      color: '#0088cc',
      badge: '24/7'
    }
  ];

  // Добавляем админ-карточку, если пользователь админ
  const adminCard = {
    id: 'admin',
    name: 'Админ-Панель',
    description: '📊 Статистика\n👥 Пользователи\n💳 Транзакции\n✨ Новые пользователи',
    icon: '⚙️',
    color: '#8b5cf6',
    badge: 'ADMIN'
  };

  const displayCards = isAdmin ? [...cards, adminCard] : cards;

  const handleCardClick = (cardId) => {
    if (cardId === 'balance' && onBalanceClick) {
      // Специальная обработка для пополнения баланса
      onBalanceClick();
    } else {
      // Обычная обработка для других карточек
      onSelect(cardId);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 50%, #fce7f3 100%)', padding: '20px 0 40px 0' }}>
      <section style={{ padding: '0 20px', maxWidth: '1400px', margin: '0 auto' }}>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', 
          gap: '24px',
          padding: '0 0 20px 0'
        }}>
          {displayCards.map((card) => (
            <div
              key={card.id}
              onClick={() => handleCardClick(card.id)}
              style={{
                backgroundColor: 'white',
                borderRadius: '20px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                padding: '32px',
                cursor: 'pointer',
                border: `3px solid ${card.color}`,
                transition: 'all 0.3s',
                display: 'flex',
                flexDirection: 'column',
                minHeight: '280px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.02)';
                e.currentTarget.style.boxShadow = '0 16px 48px rgba(0,0,0,0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,0,0,0.12)';
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <span style={{ fontSize: '56px', lineHeight: '1' }}>{card.icon}</span>
                <span style={{ 
                  backgroundColor: card.color === '#FF6B6B' || card.color === '#a855f7' ? '#d1fae5' : 
                                 card.color === '#A78BFA' || card.color === '#8b5cf6' ? '#f3e8ff' : 
                                 card.color === '#3b82f6' || card.color === '#0088cc' ? '#dbeafe' : 
                                 card.color === '#eab308' ? '#fef3c7' :
                                 card.color === '#8b5cf6' ? '#ede9fe' : '#d1fae5',
                  color: card.color === '#FF6B6B' ? '#065f46' : 
                         card.color === '#A78BFA' || card.color === '#8b5cf6' ? '#6b21a8' : 
                         card.color === '#3b82f6' || card.color === '#0088cc' ? '#1e40af' : 
                         card.color === '#eab308' ? '#92400e' : '#065f46',
                  padding: '8px 16px', 
                  borderRadius: '20px', 
                  fontSize: '14px', 
                  fontWeight: '700',
                  whiteSpace: 'nowrap'
                }}>
                  {card.badge}
                </span>
              </div>
              <h4 style={{ fontSize: '22px', fontWeight: 'bold', color: '#1f2937', marginBottom: '12px', lineHeight: '1.3' }}>
                {card.name}
              </h4>
              <p style={{ 
                color: '#6b7280', 
                fontSize: '15px', 
                marginBottom: '20px', 
                flex: 1,
                whiteSpace: 'pre-line',
                lineHeight: '1.5'
              }}>
                {card.description}
              </p>
              <button
                style={{
                  width: '100%',
                  padding: '14px',
                  borderRadius: '12px',
                  fontWeight: '700',
                  fontSize: '16px',
                  color: 'white',
                  backgroundColor: card.color,
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'opacity 0.3s',
                  marginTop: 'auto'
                }}
                onMouseEnter={(e) => e.target.style.opacity = '0.9'}
                onMouseLeave={(e) => e.target.style.opacity = '1'}
              >
                {card.id === 'kling' || card.id === 'flux' ? 'выбрать' : 
                 card.id === 'reviews' ? 'написать отзыв' : 
                 card.id === 'balance' ? 'пополнить' :
                 card.id === 'personalOrder' ? 'заказать' :
                 card.id === 'admin' ? 'открыть' :
                 card.id === 'support' ? 'связаться с нами' : 'подробнее'}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default ModelSelector;