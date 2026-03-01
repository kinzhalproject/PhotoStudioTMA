import React from 'react';
import { ArrowLeft, MessageSquare, Phone, Clock } from 'lucide-react';

const BG = '#080b14';
const CARD = 'rgba(255,255,255,0.05)';
const BORDER = '1px solid rgba(255,255,255,0.08)';
const TEXT = '#f1f5f9';
const MUTED = 'rgba(255,255,255,0.45)';

const Support = ({ onBack }) => {
  return (
    <div style={{ minHeight: '100vh', background: BG, padding: '20px' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: CARD, border: BORDER, borderRadius: '12px', padding: '10px 20px', fontSize: '15px', fontWeight: '600', color: TEXT, cursor: 'pointer', marginBottom: '32px' }}>
          <ArrowLeft style={{ width: '18px', height: '18px' }} />
          Назад
        </button>

        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: '800', color: TEXT, marginBottom: '12px' }}>Служба Поддержки</h1>
          <p style={{ color: MUTED, fontSize: '16px' }}>Мы всегда рады помочь вам</p>
        </div>

        <div style={{ background: CARD, border: BORDER, borderRadius: '20px', padding: '48px 32px', textAlign: 'center', marginBottom: '32px' }}>
          <MessageSquare style={{ width: '64px', height: '64px', color: '#38bdf8', margin: '0 auto 24px', strokeWidth: 1.5 }} />
          <h3 style={{ fontSize: '22px', fontWeight: '700', color: TEXT, marginBottom: '12px' }}>Свяжитесь с нами в Telegram</h3>
          <p style={{ color: MUTED, marginBottom: '32px', fontSize: '16px', lineHeight: '1.6' }}>
            По всем вопросам, предложениям и техподдержке обращайтесь в наш Telegram аккаунт.
          </p>
          
          {/* eslint-disable-next-line jsx-a11y/anchor-is-valid */}
          <a 
            href="#"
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
            onMouseEnter={(e) => { e.target.style.opacity = '0.85'; e.target.style.transform = 'translateY(-2px)'; }}
            onMouseLeave={(e) => { e.target.style.opacity = '1'; e.target.style.transform = 'translateY(0)'; }}
          >
            Написать в поддержку
          </a>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '16px' }}>
          <div style={{ background: CARD, border: BORDER, borderRadius: '16px', padding: '28px', textAlign: 'center' }}>
            <Clock style={{ width: '40px', height: '40px', color: '#34d399', margin: '0 auto 12px' }} />
            <h4 style={{ fontSize: '16px', fontWeight: '700', color: TEXT, marginBottom: '6px' }}>Время работы</h4>
            <p style={{ color: MUTED, fontSize: '14px' }}>24/7 без выходных</p>
          </div>
          <div style={{ background: CARD, border: BORDER, borderRadius: '16px', padding: '28px', textAlign: 'center' }}>
            <Phone style={{ width: '40px', height: '40px', color: '#a78bfa', margin: '0 auto 12px' }} />
            <h4 style={{ fontSize: '16px', fontWeight: '700', color: TEXT, marginBottom: '6px' }}>Среднее время ответа</h4>
            <p style={{ color: MUTED, fontSize: '14px' }}>До 30 минут</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Support;