import React, { useState } from 'react';
import { ArrowLeft, CreditCard, Zap } from 'lucide-react';
import apiService from '../services/api.service';

const Balance = ({ onBack, balance: initialBalance, onBalanceUpdate }) => {
  const [balance, setBalance] = useState(initialBalance || 0);
  const [processing, setProcessing] = useState(false);

  const packages = [
    { amount: 65, description: '1 реставрация или 0 оживлений' },
    { amount: 135, description: '2 реставрации или 1 оживление', popular: true },
    { amount: 270, description: '4 реставрации или 2 оживление' },
    { amount: 405, description: '6 реставрации или 3 оживление' }
  ];

  const handleTopUp = async (amount) => {
    if (processing) return;

    try {
      setProcessing(true);
      
      // Мгновенно увеличиваем баланс на UI
      const previousBalance = balance;
      setBalance(prev => prev + amount);
      
      // Обновляем баланс в родительском компоненте МГНОВЕННО
      if (onBalanceUpdate) {
        onBalanceUpdate(amount); // Передаем изменение
      }
      
      const response = await apiService.topUpBalance(amount);
      
      if (response.success) {
        // Обновляем локальный баланс точным значением с сервера
        if (response.balance !== undefined) {
          setBalance(response.balance);
          // Уведомляем родительский компонент о точном значении
          if (onBalanceUpdate) {
            onBalanceUpdate(0, response.balance); // Передаем точное значение
          }
        }

        // Показываем уведомление
        alert(`✅ Баланс пополнен на ${amount}₽\nТекущий баланс: ${response.balance}₽`);
      } else {
        // Возвращаем баланс обратно при ошибке
        setBalance(previousBalance);
        if (onBalanceUpdate) {
          onBalanceUpdate(-amount); // Откатываем
        }
        alert('❌ Ошибка пополнения баланса');
      }
    } catch (error) {
      console.error('Ошибка пополнения:', error);
      // Откатываем баланс при ошибке
      if (onBalanceUpdate) {
        onBalanceUpdate(-amount); // Откатываем
      }
      alert('❌ Ошибка пополнения баланса. Попробуйте позже.');
    } finally {
      setProcessing(false);
    }
  };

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

        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <h1 style={{ fontSize: '42px', fontWeight: 'bold', color: '#1f2937', marginBottom: '16px' }}>
            Пополнить Баланс
          </h1>
          <div
            style={{
              display: 'inline-block',
              background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
              color: 'white',
              padding: '24px 48px',
              borderRadius: '20px',
              fontSize: '32px',
              fontWeight: 'bold',
              boxShadow: '0 12px 24px rgba(0,0,0,0.2)',
              marginBottom: '20px'
            }}
          >
            {balance} ₽
          </div>
          <p style={{ color: '#6b7280', fontSize: '18px' }}>
            Выберите удобный пакет для пополнения вашего баланса
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '24px', marginBottom: '40px' }}>
          {packages.map((pack, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: 'white',
                borderRadius: '20px',
                boxShadow: pack.popular ? '0 16px 48px rgba(168, 85, 247, 0.3)' : '0 8px 32px rgba(0,0,0,0.12)',
                padding: '32px',
                border: pack.popular ? '3px solid #a855f7' : '3px solid #e5e7eb',
                cursor: 'pointer',
                transition: 'all 0.3s',
                position: 'relative',
                transform: pack.popular ? 'scale(1.05)' : 'scale(1)',
                textAlign: 'center'
              }}
              onMouseEnter={(e) => {
                if (!pack.popular) {
                  e.currentTarget.style.borderColor = '#a855f7';
                  e.currentTarget.style.transform = 'scale(1.05)';
                }
              }}
              onMouseLeave={(e) => {
                if (!pack.popular) {
                  e.currentTarget.style.borderColor = '#e5e7eb';
                  e.currentTarget.style.transform = 'scale(1)';
                }
              }}
            >
              {pack.popular && (
                <div
                  style={{
                    position: 'absolute',
                    top: '-12px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
                    color: 'white',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    padding: '6px 20px',
                    borderRadius: '20px'
                  }}
                >
                  ПОПУЛЯРНЫЙ
                </div>
              )}
              
              <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
                {pack.amount} ₽
              </div>
              <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '16px' }}>
                {pack.description}
              </div>
              {/* <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#a855f7', marginBottom: '20px' }}>
                {pack.price} ₽
              </div> */}
              <button
                onClick={() => handleTopUp(pack.amount)}
                disabled={processing}
                style={{
                  width: '100%',
                  background: processing ? '#9ca3af' : 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
                  color: 'white',
                  padding: '14px',
                  borderRadius: '12px',
                  fontWeight: '700',
                  fontSize: '16px',
                  border: 'none',
                  cursor: processing ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
                onMouseEnter={(e) => {
                  if (!processing) e.target.style.opacity = '0.9';
                }}
                onMouseLeave={(e) => {
                  if (!processing) e.target.style.opacity = '1';
                }}
              >
                <CreditCard style={{ width: '18px', height: '18px' }} />
                {processing ? 'Обработка...' : 'Пополнить'}
              </button>
            </div>
          ))}
        </div>

        <div style={{
          background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
          color: 'white',
          borderRadius: '20px',
          padding: '50px',
          textAlign: 'center'
        }}>
          <Zap style={{ width: '64px', height: '64px', margin: '0 auto 20px' }} />
          <h3 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '16px' }}>Мгновенное зачисление</h3>
          <p style={{ fontSize: '18px', opacity: 0.9 }}>
            Средства поступают на ваш баланс сразу после оплаты
          </p>
        </div>
      </div>
    </div>
  );
};

export default Balance;