import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, CreditCard, Zap, RefreshCw, X, Clock, ExternalLink } from 'lucide-react';
import apiService from '../services/api.service';

const Balance = ({ onBack, balance: initialBalance, onBalanceUpdate }) => {
  const [balance, setBalance] = useState(initialBalance || 0);
  const [processing, setProcessing] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loadingPackages, setLoadingPackages] = useState(true);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [currentPaymentId, setCurrentPaymentId] = useState(null);
  const [paymentTimeLeft, setPaymentTimeLeft] = useState(null);
  const [paymentUrl, setPaymentUrl] = useState(null);
  const [paymentConfirmedByServer, setPaymentConfirmedByServer] = useState(false);
  const pollingIntervalRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const initialBalanceRef = useRef(initialBalance || 0);

  // Загружаем пакеты из бэкенда
  useEffect(() => {
    loadPackages();
    loadPaymentHistory();
  }, []);

  // ✅ Polling для проверки последнего платежа
  useEffect(() => {
    const lastPaymentId = localStorage.getItem('lastPaymentId');
    const paymentCreatedAt = localStorage.getItem('paymentCreatedAt');
    const savedPaymentUrl = localStorage.getItem('paymentUrl');
    
    if (lastPaymentId && paymentCreatedAt) {
      const createdTime = parseInt(paymentCreatedAt);
      const currentTime = Date.now();
      const elapsed = Math.floor((currentTime - createdTime) / 1000);
      const remaining = 600 - elapsed; // 600 секунд = 10 минут

      if (remaining > 0) {
        setCurrentPaymentId(lastPaymentId);
        setPaymentTimeLeft(remaining);
        setPaymentUrl(savedPaymentUrl);
        startPaymentPolling(lastPaymentId);
        startPaymentTimer(remaining);
      } else {
        // Платеж истек
        localStorage.removeItem('lastPaymentId');
        localStorage.removeItem('paymentCreatedAt');
        localStorage.removeItem('paymentUrl');
      }
    }

    // Cleanup при размонтировании
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, []);

  /**
   * ✅ Таймер обратного отсчета (10 минут)
   */
  const startPaymentTimer = (initialSeconds) => {
    setPaymentTimeLeft(initialSeconds);

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    timerIntervalRef.current = setInterval(() => {
      setPaymentTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerIntervalRef.current);
          handlePaymentTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  /**
   * ✅ Обработка истечения времени платежа
   */
  const handlePaymentTimeout = () => {
    console.log('⏰ Время платежа истекло');
    
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    const paymentId = localStorage.getItem('lastPaymentId');
    if (paymentId) {
      // Отменяем платеж автоматически
      apiService.cancelPayment(paymentId).catch(err => {
        console.error('Ошибка автоматической отмены:', err);
      });
    }

    localStorage.removeItem('lastPaymentId');
    localStorage.removeItem('paymentCreatedAt');
    localStorage.removeItem('paymentUrl');
    setCheckingPayment(false);
    setCurrentPaymentId(null);
    setPaymentTimeLeft(null);
    setPaymentUrl(null);

    const tg = window.Telegram?.WebApp;
    if (tg && tg.showAlert) {
      tg.showAlert('⏰ Время оплаты истекло. Платеж отменен.');
    } else {
      alert('⏰ Время оплаты истекло. Платеж отменен.');
    }

    loadPaymentHistory();
  };

  /**
   * ✅ Форматирование времени (мм:сс)
   */
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  /**
   * ✅ Открыть ссылку на оплату
   */
  const handleOpenPayment = () => {
    if (!paymentUrl) return;

    const tg = window.Telegram?.WebApp;
    if (tg && tg.openLink) {
      tg.openLink(paymentUrl);
    } else {
      window.open(paymentUrl, '_blank');
    }
  };

  const loadPackages = async () => {
  try {
    setLoadingPackages(true);
    console.log('📦 Загрузка пакетов с /api/payment/packages...');
    
    const response = await apiService.get('/payment/packages');
    
    console.log('📦 Ответ сервера:', response);
    
    if (response.success && response.packages && response.packages.length > 0) {
      setPackages(response.packages);
      console.log('✅ Пакеты успешно загружены:', response.packages);
    } else {
      console.error('❌ Некорректный ответ от сервера:', response);
      throw new Error('Пустой или некорректный ответ');
    }
  } catch (error) {
    console.error('❌ ОШИБКА загрузки пакетов:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      isNetworkError: error.isNetworkError
    });
    
    // ✅ Показываем ошибку пользователю
    const tg = window.Telegram?.WebApp;
    const errorMsg = error.isNetworkError 
      ? '❌ Проблема с интернет-соединением. Проверьте подключение.'
      : `❌ Не удалось загрузить пакеты: ${error.message}`;
    
    if (tg && tg.showAlert) {
      tg.showAlert(errorMsg);
    }
    
    // ✅ Устанавливаем пустой массив - НЕ fallback
    setPackages([]);
  } finally {
    setLoadingPackages(false);
  }
};

  /**
   * ✅ Polling для проверки статуса платежа каждые 3 секунды
   */
  const startPaymentPolling = async (paymentId) => {
    let attempts = 0;
    const maxAttempts = 200; // 200 * 3 сек = 10 минут

    setCheckingPayment(true);
    setCurrentPaymentId(paymentId);

    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    pollingIntervalRef.current = setInterval(async () => {
      attempts++;
      console.log(`🔄 Проверка платежа ${paymentId} (попытка ${attempts}/${maxAttempts})`);

      try {
        const response = await apiService.checkPaymentStatus(paymentId);
        
        if (response.success && response.payment.status === 'succeeded') {
          console.log('✅ Платеж подтвержден СЕРВЕРОМ!');
          clearInterval(pollingIntervalRef.current);
          if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
          }
          
          localStorage.removeItem('lastPaymentId');
          localStorage.removeItem('paymentCreatedAt');
          localStorage.removeItem('paymentUrl');
          setCheckingPayment(false);
          setCurrentPaymentId(null);
          setPaymentTimeLeft(null);
          setPaymentUrl(null);
          setPaymentConfirmedByServer(true); // ✅ Только теперь!

          // Показываем уведомление
          const tg = window.Telegram?.WebApp;
          if (tg && tg.showAlert) {
            tg.showAlert('✅ Платеж успешен! Баланс обновлен.');
          } else {
            alert('✅ Платеж успешен! Баланс обновлен.');
          }

          // Обновляем баланс (и только теперь он должен измениться)
          await refreshBalance();
          await loadPaymentHistory();
        } else if (response.payment && response.payment.status === 'canceled') {
          console.log('❌ Платеж отменен');
          clearInterval(pollingIntervalRef.current);
          if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
          }
          
          localStorage.removeItem('lastPaymentId');
          localStorage.removeItem('paymentCreatedAt');
          localStorage.removeItem('paymentUrl');
          setCheckingPayment(false);
          setCurrentPaymentId(null);
          setPaymentTimeLeft(null);
          setPaymentUrl(null);

          const tg = window.Telegram?.WebApp;
          if (tg && tg.showAlert) {
            tg.showAlert('❌ Платеж был отменен.');
          } else {
            alert('❌ Платеж был отменен.');
          }
        }

        // Останавливаем после maxAttempts (не должно дойти из-за таймера)
        if (attempts >= maxAttempts) {
          console.log('⏰ Превышено время ожидания');
          clearInterval(pollingIntervalRef.current);
          setCheckingPayment(false);
        }
      } catch (error) {
        console.error('Ошибка проверки платежа:', error);
      }
    }, 3000); // Проверяем каждые 3 секунды
  };

  /**
   * ✅ Обновить баланс с сервера (НЕ ТРОГАТЬ ДО WEBHOOK!)
   */
  const refreshBalance = async () => {
    try {
      const response = await apiService.getBalance();
      if (response.success) {
        console.log('📊 Баланс с сервера:', response.balance, 'Начальный баланс:', initialBalanceRef.current);
        
        // ✅ ЗАЩИТА: Показываем баланс ТОЛЬКО если он изменился (webhook обновил)
        if (response.balance > initialBalanceRef.current) {
          console.log('✅ Баланс увеличился! Обновляем UI');
          setBalance(response.balance);
          initialBalanceRef.current = response.balance;
          setPaymentConfirmedByServer(true);
          
          if (onBalanceUpdate) {
            onBalanceUpdate(undefined, response.balance);
          }
        } else {
          console.log('⚠️ Баланс не изменился. Webhook еще не обработался.');
          setBalance(initialBalanceRef.current);
        }
      }
    } catch (error) {
      console.error('Ошибка обновления баланса:', error);
    }
  };

  /**
   * Загрузить историю платежей
   */
  const loadPaymentHistory = async () => {
    try {
      const response = await apiService.getPaymentHistory(10);
      if (response.success) {
        setPaymentHistory(response.payments || []);
      }
    } catch (error) {
      console.error('Error loading payment history:', error);
    }
  };

  /**
   * Создать платеж
   */
  const handleTopUp = async (amount) => {
    if (processing) return;

    const tg = window.Telegram?.WebApp;
    
    // ✅ Добавляем подтверждение перед пополнением
    const confirmed = tg?.showConfirm 
      ? await new Promise(resolve => {
          tg.showConfirm(`Вы уверены, что хотите пополнить баланс на ${amount}₽?`, resolve);
        })
      : window.confirm(`Вы уверены, что хотите пополнить баланс на ${amount}₽?`);

    if (!confirmed) return;

    setProcessing(true);
    setPaymentConfirmedByServer(false); // ✅ Сбрасываем флаг подтверждения

    try {
      console.log('💳 Создание платежа на сумму:', amount);
      console.log('📊 Текущий баланс:', balance);

      const response = await apiService.createPayment(
        amount,
        `Пополнение баланса на ${amount}₽`
      );

      if (response.success && response.payment) {
        const createdAt = Date.now();
        localStorage.setItem('lastPaymentId', response.payment.id);
        localStorage.setItem('paymentCreatedAt', createdAt.toString());
        localStorage.setItem('paymentUrl', response.payment.confirmationUrl);
        setPaymentUrl(response.payment.confirmationUrl);
        
        console.log('🔗 Платеж создан, ID:', response.payment.id);
        console.log('⏳ Баланс НЕ ОБНОВЛЯЕТСЯ ДО WEBHOOK!');
        console.log('📋 Ожидаем подтверждение от YooKassa...');

        if (tg && tg.showAlert) {
          tg.showAlert('💳 Сейчас откроется страница оплаты. У вас есть 10 минут для завершения оплаты.');
        }

        setTimeout(() => {
          if (tg && tg.openLink) {
            tg.openLink(response.payment.confirmationUrl);
          } else {
            window.open(response.payment.confirmationUrl, '_blank');
          }
          
          // Начинаем polling и таймер
          startPaymentPolling(response.payment.id);
          startPaymentTimer(600); // 10 минут = 600 секунд
        }, 500);
      } else {
        if (tg && tg.showAlert) {
          tg.showAlert('❌ Ошибка создания платежа');
        } else {
          alert('❌ Ошибка создания платежа');
        }
      }
    } catch (error) {
      console.error('Ошибка пополнения:', error);
      if (tg && tg.showAlert) {
        tg.showAlert('❌ Ошибка создания платежа. Попробуйте позже.');
      } else {
        alert('❌ Ошибка создания платежа. Попробуйте позже.');
      }
    } finally {
      setProcessing(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusText = (status) => {
    const statusMap = {
      pending: '⏳ Ожидает оплаты',
      succeeded: '✅ Завершен',
      completed: '✅ Завершен',
      canceled: '❌ Отменен',
      failed: '⚠️ Ошибка'
    };
    return statusMap[status] || status;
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <div
              style={{
                display: 'inline-block',
                background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
                color: 'white',
                padding: '24px 48px',
                borderRadius: '20px',
                fontSize: '32px',
                fontWeight: 'bold',
                boxShadow: '0 12px 24px rgba(0,0,0,0.2)'
              }}
            >
              {balance} ₽
            </div>
            <button
              onClick={refreshBalance}
              disabled={checkingPayment}
              style={{
                background: 'white',
                border: '2px solid #a855f7',
                borderRadius: '12px',
                padding: '12px',
                cursor: checkingPayment ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s'
              }}
              title="Обновить баланс"
            >
              <RefreshCw 
                style={{ 
                  width: '24px', 
                  height: '24px', 
                  color: '#a855f7',
                  animation: checkingPayment ? 'spin 1s linear infinite' : 'none'
                }} 
              />
            </button>
          </div>
          
          {/* ✅ Таймер и кнопка перехода к оплате */}
          {checkingPayment && currentPaymentId && (
            <div style={{ 
              marginTop: '30px', 
              padding: '24px',
              background: 'white',
              borderRadius: '16px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
              border: '2px solid #fbbf24'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '16px' }}>
                <Clock style={{ width: '24px', height: '24px', color: '#f59e0b' }} />
                <span style={{ fontSize: '20px', fontWeight: 'bold', color: '#f59e0b' }}>
                  Ожидание оплаты: {paymentTimeLeft !== null ? formatTime(paymentTimeLeft) : '10:00'}
                </span>
              </div>
              <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '16px' }}>
                🔄 Автоматическая проверка статуса платежа...
              </p>
              {paymentUrl && (
                <button
                  onClick={handleOpenPayment}
                  style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: 'white',
                    padding: '12px 24px',
                    borderRadius: '12px',
                    border: 'none',
                    fontSize: '16px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    margin: '0 auto'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.opacity = '0.9';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.opacity = '1';
                  }}
                >
                  <ExternalLink style={{ width: '18px', height: '18px' }} />
                  Перейти к оплате
                </button>
              )}
              <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '12px', textAlign: 'center' }}>
                Платеж будет автоматически отменен после истечения времени
              </p>
            </div>
          )}

          <p style={{ color: '#6b7280', fontSize: '18px', marginTop: '20px' }}>
            {checkingPayment ? '🔄 Проверяем статус платежа...' : 'Выберите удобный пакет для пополнения'}
          </p>
        </div>

        {loadingPackages ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p style={{ fontSize: '18px', color: '#6b7280' }}>Загружаем пакеты...</p>
          </div>
        ) : (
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
                <button
                  onClick={() => handleTopUp(pack.amount)}
                  disabled={processing || checkingPayment}
                  style={{
                    width: '100%',
                    background: (processing || checkingPayment) ? '#9ca3af' : 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
                    color: 'white',
                    padding: '14px',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '16px',
                    border: 'none',
                    cursor: (processing || checkingPayment) ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                  onMouseEnter={(e) => {
                    if (!processing && !checkingPayment) e.target.style.opacity = '0.9';
                  }}
                  onMouseLeave={(e) => {
                    if (!processing && !checkingPayment) e.target.style.opacity = '1';
                  }}
                >
                  <CreditCard style={{ width: '18px', height: '18px' }} />
                  {processing ? 'Обработка...' : checkingPayment ? 'Ожидание...' : 'Пополнить'}
                </button>
              </div>
            ))}
          </div>
        )}

        {paymentHistory.length > 0 && (
          <div style={{ marginBottom: '40px' }}>
            <h3 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937', marginBottom: '20px', textAlign: 'center' }}>
              📜 История пополнений
            </h3>
            <div style={{ background: 'white', borderRadius: '20px', boxShadow: '0 8px 32px rgba(0,0,0,0.12)', overflow: 'hidden' }}>
              {paymentHistory.map((payment) => (
                <div
                  key={payment._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '20px 24px',
                    borderBottom: '1px solid #e5e7eb'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <span style={{ fontSize: '18px', fontWeight: '600', color: '#28a745' }}>
                      +{payment.amount}₽
                    </span>
                    <span style={{ fontSize: '14px', color: '#6b7280' }}>
                      {formatDate(payment.createdAt)}
                    </span>
                  </div>
                  <span style={{ fontSize: '14px', padding: '5px 10px', borderRadius: '5px', background: '#f3f4f6' }}>
                    {getStatusText(payment.status)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{
          background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
          color: 'white',
          borderRadius: '20px',
          padding: '50px',
          textAlign: 'center'
        }}>
          <Zap style={{ width: '64px', height: '64px', margin: '0 auto 20px' }} />
          <h3 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '16px' }}>Безопасная оплата через YooKassa</h3>
          <p style={{ fontSize: '18px', opacity: 0.9 }}>
            Все пакеты и цены защищены на сервере. После оплаты баланс обновится автоматически.
          </p>
        </div>
      </div>

      <style>
        {`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default Balance;