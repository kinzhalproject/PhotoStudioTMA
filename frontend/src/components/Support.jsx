import React from 'react';
import { ArrowLeft, MessageSquare, Mail, Phone, Clock } from 'lucide-react';

const Support = ({ onBack }) => {
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 50%, #fce7f3 100%)', padding: '20px' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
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

        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <h1 style={{ fontSize: '42px', fontWeight: 'bold', color: '#1f2937', marginBottom: '16px' }}>
            Служба Поддержки
          </h1>
          <p style={{ color: '#6b7280', fontSize: '20px' }}>Мы всегда рады помочь вам</p>
        </div>

        <div style={{ 
          backgroundColor: 'white', 
          borderRadius: '20px', 
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)', 
          padding: '60px', 
          textAlign: 'center',
          marginBottom: '40px'
        }}>
          <MessageSquare style={{ 
            width: '80px', 
            height: '80px', 
            color: '#0088cc', 
            margin: '0 auto 32px',
            strokeWidth: 1.5
          }} />
          
          <h3 style={{ 
            fontSize: '28px', 
            fontWeight: 'bold', 
            color: '#1f2937', 
            marginBottom: '16px' 
          }}>
            Свяжитесь с нами в Telegram
          </h3>
          
          <p style={{ 
            color: '#6b7280', 
            marginBottom: '40px', 
            fontSize: '18px',
            lineHeight: '1.6'
          }}>
            По всем вопросам, предложениям и техподдержке обращайтесь в наш Telegram бот
          </p>
          
          <a 
            href={process.env.REACT_APP_TELEGRAM_BOT_NAME}
            target="_blank" 
            rel="noopener noreferrer"
            style={{
              display: 'inline-block',
              background: 'linear-gradient(135deg, #0088cc 0%, #0077b5 100%)',
              color: 'white',
              padding: '20px 60px',
              borderRadius: '15px',
              textDecoration: 'none',
              fontWeight: '700',
              fontSize: '20px',
              transition: 'all 0.3s',
              boxShadow: '0 8px 24px rgba(0,136,204,0.3)'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-3px)';
              e.target.style.boxShadow = '0 12px 32px rgba(0,136,204,0.4)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 8px 24px rgba(0,136,204,0.3)';
            }}
          >
            связаться
          </a>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '24px' }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
            padding: '32px',
            textAlign: 'center'
          }}>
            <Clock style={{ width: '48px', height: '48px', color: '#10b981', margin: '0 auto 16px' }} />
            <h4 style={{ fontSize: '20px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
              Время работы
            </h4>
            <p style={{ color: '#6b7280', fontSize: '16px' }}>24/7 без выходных</p>
          </div>

          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
            padding: '32px',
            textAlign: 'center'
          }}>
            <Phone style={{ width: '48px', height: '48px', color: '#8b5cf6', margin: '0 auto 16px' }} />
            <h4 style={{ fontSize: '20px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
              Среднее время ответа
            </h4>
            <p style={{ color: '#6b7280', fontSize: '16px' }}>До 30 минут</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Support;