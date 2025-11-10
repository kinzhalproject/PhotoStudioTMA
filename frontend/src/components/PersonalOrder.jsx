import React from 'react';
import { ArrowLeft, MessageSquare,Cake,  Mail, Phone, Clock } from 'lucide-react';

const PersonalOrder = ({ onBack }) => {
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



                <div style={{
                    backgroundColor: 'white',
                    borderRadius: '20px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                    padding: '60px',
                    textAlign: 'center',
                    marginBottom: '40px'
                }}>
                    <Cake style={{
                        width: '80px',
                        height: '80px',
                        color: '#ff6b9d',
                        margin: '0 auto 32px',
                        strokeWidth: 1.5
                    }} />

                    <h3 style={{
                        fontSize: '28px',
                        fontWeight: 'bold',
                        color: '#1f2937',
                        marginBottom: '16px'
                    }}>
                        Сделаем уникальное поздравление
                    </h3>

                    <p style={{
                        color: '#6b7280',
                        marginBottom: '40px',
                        fontSize: '18px',
                        lineHeight: '1.6'
                    }}>
                         Вы только отправляете фото и пожелания, мы делаем остальное
                    </p>

                    <a
                        href={'https://t.me/Zhivoe_photo_help'}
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
                        onMouseEnter={(e) => {
                            e.target.style.transform = 'translateY(-3px)';
                            e.target.style.boxShadow = '0 12px 32px rgba(0,136,204,0.4)';
                        }}
                        onMouseLeave={(e) => {
                            e.target.style.transform = 'translateY(0)';
                            e.target.style.boxShadow = '0 8px 24px rgba(0,136,204,0.3)';
                        }}
                    >
                        заказать
                    </a>
                </div>


            </div>
        </div>
    );
};

export default PersonalOrder;