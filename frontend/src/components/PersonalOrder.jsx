import React from 'react';
import { ArrowLeft, Cake } from 'lucide-react';

const BG = '#080b14';
const CARD = 'rgba(255,255,255,0.05)';
const BORDER = '1px solid rgba(255,255,255,0.08)';
const TEXT = '#f1f5f9';
const MUTED = 'rgba(255,255,255,0.45)';

const PersonalOrder = ({ onBack }) => {
    return (
        <div style={{ minHeight: '100vh', background: BG, padding: '20px' }}>
            <div style={{ maxWidth: '680px', margin: '0 auto' }}>
                <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: CARD, border: BORDER, borderRadius: '12px', padding: '10px 20px', fontSize: '15px', fontWeight: '600', color: TEXT, cursor: 'pointer', marginBottom: '32px' }}>
                    <ArrowLeft style={{ width: '18px', height: '18px' }} />
                    Назад
                </button>

                <div style={{ background: CARD, border: BORDER, borderRadius: '20px', padding: '48px 32px', textAlign: 'center', marginBottom: '32px' }}>
                    <Cake style={{ width: '64px', height: '64px', color: '#f472b6', margin: '0 auto 24px', strokeWidth: 1.5 }} />

                    <h3 style={{ fontSize: '24px', fontWeight: '800', color: TEXT, marginBottom: '12px' }}>
                        Сделаем уникальное поздравление
                    </h3>

                    <p style={{ color: MUTED, marginBottom: '32px', fontSize: '16px', lineHeight: '1.7' }}>
                        Вы только отправляете фото и пожелания — мы делаем остальное
                    </p>

                    {/* eslint-disable-next-line jsx-a11y/anchor-is-valid */}
                    <a
                        href="#"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                            display: 'inline-block',
                            background: 'linear-gradient(135deg, #FF6B35 0%, #FF8C42 50%, #FF69B4 100%)',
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
                        Заказать поздравление
                    </a>

                    <div style={{ marginTop: '32px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%,180px),1fr))', gap: '12px' }}>
                        {[['🎬', 'Видео за 24 часа'], ['🎨', 'Уникальный стиль'], ['💌', 'Персональный текст']].map(([icon, label]) => (
                            <div key={label} style={{ background: 'rgba(255,255,255,0.04)', border: BORDER, borderRadius: '12px', padding: '14px', fontSize: '13px', color: MUTED }}>
                                <div style={{ fontSize: '24px', marginBottom: '6px' }}>{icon}</div>
                                {label}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PersonalOrder;