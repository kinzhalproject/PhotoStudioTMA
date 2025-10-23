import React from 'react';
import { ArrowLeft, Play } from 'lucide-react';

const HowItWorks = ({ onBack }) => {
  const steps = [
    { 
      step: 1, 
      title: 'Выберите режим', 
      desc: 'Определитесь с задачей: оживить фото или восстановить изображение. Каждый режим оптимизирован для конкретных целей.', 
      icon: '🎯',
      color: '#3b82f6'
    },
    { 
      step: 2, 
      title: 'Загрузите фото', 
      desc: 'Выберите изображение с вашего устройства в формате JPG или PNG. Максимальный размер файла 10 МБ.', 
      icon: '📤',
      color: '#10b981'
    },
    { 
      step: 3, 
      title: 'AI обработка', 
      desc: 'Наш искусственный интеллект обработает ваше фото за 30-120 секунд используя передовые нейронные сети.', 
      icon: '🤖',
      color: '#8b5cf6'
    },
    { 
      step: 4, 
      title: 'Получите результат', 
      desc: 'Скачайте готовое видео или улучшенное изображение в высоком качестве на ваше устройство.', 
      icon: '✅',
      color: '#eab308'
    }
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 50%, #fce7f3 100%)', padding: '20px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <button
          onClick={onBack}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'white',
            border: '2px solid #e5e7eb',
            borderRadius: '12px',
            padding: '12px 24px',
            fontSize: '16px',
            fontWeight: '600',
            color: '#374151',
            cursor: 'pointer',
            transition: 'all 0.3s',
            marginBottom: '32px'
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#f9fafb';
            e.target.style.borderColor = '#d1d5db';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = 'white';
            e.target.style.borderColor = '#e5e7eb';
          }}
        >
          <ArrowLeft style={{ width: '20px', height: '20px' }} />
          Назад
        </button>

        {/* Видеоинструкция */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '32px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
          marginBottom: '60px'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{ fontSize: '56px', lineHeight: '1' }}>📹</div>
            <h2 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
              Как Это Работает? 
            </h2>
            <p style={{ color: '#6b7280', fontSize: '16px' }}>
              Видеоинструкция
              <br />
              Посмотрите короткое видео о том, как обрабатывать фото
            </p>
          </div>
          
          <div style={{ 
            position: 'relative', 
            width: '100%', 
            maxWidth: '800px', 
            margin: '0 auto',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
          }}>
            <video 
              controls
              style={{ 
                width: '100%', 
                height: 'auto',
                display: 'block'
              }}
              poster="https://i.imgur.com/nouphrW.mp4"
            >
              <source src="https://i.imgur.com/nouphrW.mp4" type="video/mp4" />
              Ваш браузер не поддерживает видео.
            </video>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '32px', marginBottom: '60px' }}>
          {steps
          .map((item) => (
            <div
              key={item.step}
              style={{
                backgroundColor: 'white',
                borderRadius: '20px',
                padding: '40px',
                borderLeft: `6px solid ${item.color}`,
                boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                transition: 'transform 0.3s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-8px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                <div style={{ fontSize: '56px', lineHeight: '1' }}>{item.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '16px', fontWeight: 'bold', color: item.color, marginBottom: '8px' }}>
                    Шаг {item.step}
                  </div>
                  <h3 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937', marginBottom: '12px' }}>
                    {item.title}
                  </h3>
                  <p style={{ color: '#6b7280', lineHeight: '1.6', fontSize: '16px' }}>{item.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        
      </div>
    </div>
  );
};

export default HowItWorks;