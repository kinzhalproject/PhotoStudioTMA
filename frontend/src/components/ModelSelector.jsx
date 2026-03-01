import React, { useState, useEffect } from 'react';

const CARDS = [
  {
    id: 'kling',
    name: 'Оживить фото',
    description: 'Создаёт видео из фотографии за 5 секунд — оживите любой снимок',
    icon: '🎬',
    gradient: 'linear-gradient(135deg, #ef4444, #f97316)',
    badge: '135 ₽',
    badgeColor: '#fca5a5',
    badgeBg: 'rgba(239,68,68,0.12)',
    badgeBorder: 'rgba(239,68,68,0.25)',
  },
  {
    id: 'flux',
    name: 'Реставрация и оцветление',
    description: 'Восстановление старых фото, добавление цвета и улучшение качества',
    icon: '🎨',
    gradient: 'linear-gradient(135deg, #a855f7, #7c3aed)',
    badge: '65 ₽',
    badgeColor: '#c4b5fd',
    badgeBg: 'rgba(168,85,247,0.12)',
    badgeBorder: 'rgba(168,85,247,0.25)',
  },
  {
    id: 'personalOrder',
    name: 'Видео-поздравление',
    description: 'Уникальное видео-поздравление под ключ — пришлите фото, мы сделаем всё',
    icon: '🎂',
    gradient: 'linear-gradient(135deg, #f97316, #f59e0b)',
    badge: 'Быстро',
    badgeColor: '#fcd34d',
    badgeBg: 'rgba(245,158,11,0.12)',
    badgeBorder: 'rgba(245,158,11,0.25)',
  },
  {
    id: 'balance',
    name: 'Пополнить Баланс',
    description: 'Пополните баланс и используйте все возможности AI-студии',
    icon: '💎',
    gradient: 'linear-gradient(135deg, #a855f7, #ec4899)',
    badge: null, // will be injected with balance
    badgeColor: '#c4b5fd',
    badgeBg: 'rgba(168,85,247,0.12)',
    badgeBorder: 'rgba(168,85,247,0.25)',
  },
  {
    id: 'reviews',
    name: 'Отзывы пользователей',
    description: 'Реальные истории клиентов и их впечатления от сервиса',
    icon: '⭐',
    gradient: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
    badge: '4.9 / 5',
    badgeColor: '#fcd34d',
    badgeBg: 'rgba(245,158,11,0.12)',
    badgeBorder: 'rgba(245,158,11,0.25)',
  },
  {
    id: 'support',
    name: 'Служба поддержки',
    description: 'Мы всегда рады помочь. Свяжитесь с нами в Telegram по любому вопросу',
    icon: '💬',
    gradient: 'linear-gradient(135deg, #0088cc, #0066aa)',
    badge: '24/7',
    badgeColor: '#67e8f9',
    badgeBg: 'rgba(0,136,204,0.12)',
    badgeBorder: 'rgba(0,136,204,0.25)',
  },
];

const ADMIN_CARD = {
  id: 'admin',
  name: 'Панель администратора',
  description: 'Статистика пользователей, транзакций и управление сервисом',
  icon: '⚙️',
  gradient: 'linear-gradient(135deg, #6366f1, #4f46e5)',
  badge: 'ADMIN',
  badgeColor: '#a5b4fc',
  badgeBg: 'rgba(99,102,241,0.12)',
  badgeBorder: 'rgba(99,102,241,0.3)',
};

const BTN_LABELS = {
  kling: 'Оживить фото',
  flux: 'Реставрировать',
  personalOrder: 'Заказать',
  balance: 'Пополнить',
  howItWorks: 'Подробнее',
  reviews: 'Читать отзывы',
  about: 'Подробнее',
  support: 'Написать нам',
  admin: 'Открыть панель',
};

const ModelSelector = ({ onSelect, appMode, balance = 0, onBalanceClick, tg }) => {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (tg?.initDataUnsafe?.user) {
      const userId = tg.initDataUnsafe.user.id;
      const adminIds = (process.env.REACT_APP_ADMIN_IDS || '')
        .split(',')
        .map(id => parseInt(id.trim()))
        .filter(id => !isNaN(id));
      setIsAdmin(adminIds.includes(userId));
    }
  }, [tg]);

  const displayCards = isAdmin ? [...CARDS, ADMIN_CARD] : CARDS;

  const handleClick = (cardId) => {
    if (cardId === 'balance' && onBalanceClick) {
      onBalanceClick();
    } else {
      onSelect(cardId);
    }
  };

  return (
    <div style={{ padding: '20px 0 60px' }}>
      {/* Section title */}
      <div style={{ marginBottom: '20px', textAlign: 'center' }}>
        <p style={{
          fontSize: '12px',
          fontWeight: 700,
          color: 'rgba(255,255,255,0.35)',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          margin: 0,
        }}>
          Выберите инструмент
        </p>
      </div>

      {/* Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
        gap: '14px',
      }}>
        {displayCards.map((card) => {
          const badgeText = card.id === 'balance' ? `${balance} ₽` : card.badge;

          return (
            <div
              key={card.id}
              onClick={() => handleClick(card.id)}
              style={{
                background: 'rgba(15, 18, 30, 0.95)',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: '20px',
                padding: '22px',
                cursor: 'pointer',
                transition: 'all 0.25s ease',
                display: 'flex',
                flexDirection: 'column',
                minHeight: '220px',
                position: 'relative',
                overflow: 'hidden',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(168,85,247,0.3)';
                e.currentTarget.style.boxShadow = '0 8px 32px rgba(168,85,247,0.15)';
                e.currentTarget.style.transform = 'translateY(-3px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)';
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
              onTouchStart={(e) => {
                e.currentTarget.style.transform = 'scale(0.98)';
              }}
              onTouchEnd={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              {/* Subtle gradient overlay */}
              <div style={{
                position: 'absolute',
                top: 0, right: 0,
                width: '120px', height: '120px',
                background: card.gradient,
                opacity: 0.05,
                borderRadius: '0 20px 0 100%',
                pointerEvents: 'none',
              }} />

              {/* Header: icon + badge */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '16px',
              }}>
                {/* Icon wrapper */}
                <div style={{
                  width: 52,
                  height: 52,
                  borderRadius: '14px',
                  background: card.gradient,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '24px',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
                  flexShrink: 0,
                }}>
                  {card.icon}
                </div>

                {/* Badge */}
                {badgeText && (
                  <span style={{
                    background: card.badgeBg,
                    border: `1px solid ${card.badgeBorder}`,
                    color: card.badgeColor,
                    padding: '5px 12px',
                    borderRadius: '10px',
                    fontSize: '12px',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    letterSpacing: '0.03em',
                  }}>
                    {badgeText}
                  </span>
                )}
              </div>

              {/* Title */}
              <h4 style={{
                fontSize: '17px',
                fontWeight: 800,
                color: '#f1f5f9',
                margin: '0 0 8px 0',
                lineHeight: 1.25,
                letterSpacing: '-0.02em',
              }}>
                {card.name}
              </h4>

              {/* Description */}
              <p style={{
                color: 'rgba(255,255,255,0.45)',
                fontSize: '13.5px',
                margin: '0 0 18px 0',
                flex: 1,
                lineHeight: 1.55,
              }}>
                {card.description}
              </p>

              {/* CTA Button */}
              <button
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '12px',
                  fontWeight: 700,
                  fontSize: '14px',
                  color: 'white',
                  background: card.gradient,
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'opacity 0.2s ease, transform 0.15s ease',
                  letterSpacing: '0.02em',
                  fontFamily: 'inherit',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.88'; }}
                onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
                onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.97)'; }}
                onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
                onClick={(e) => { e.stopPropagation(); handleClick(card.id); }}
              >
                {BTN_LABELS[card.id] || 'Открыть'} →
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ModelSelector;
