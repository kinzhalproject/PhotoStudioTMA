import React, { useState, useEffect, useRef } from 'react';
import ModelSelector from './components/ModelSelector';
import KlingElements from './components/KlingElements';
import RealESRGAN from './components/RealESRGAN';
import FluxKontext from './components/FluxKontext';
import AdminStats from './components/AdminStats';
import BroadcastPanel from './components/BroadcastPanel';
import apiService from './services/api.service';

import Balance from './components/Balance';
import Reviews from './components/Reviews';
import Support from './components/Support';
import PersonalOrder from './components/PersonalOrder';
import { Camera } from 'lucide-react';
import './App.css';


function App() {
  const [selectedModel, setSelectedModel] = useState(null);
  const [tg, setTg] = useState(null);
  const [appMode, setAppMode] = useState(process.env.REACT_APP_MODE);
  const [balance, setBalance] = useState(0);
  const [loadingBalance, setLoadingBalance] = useState(true);


  const [promoTimeLeft, setPromoTimeLeft] = useState(0);

  // eslint-disable-next-line no-unused-vars
  const isMountedRef = useRef(true);

  const formatPromoCountdown = (secs) => {
    const d = Math.floor(secs / 86400);
    const h = Math.floor((secs % 86400) / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (d > 0) return `${d}д ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  };
  // Промо-таймер
  useEffect(() => {
    const promoEnd = new Date('2026-03-15T23:59:59').getTime();
    const tick = () => {
      const remaining = Math.max(0, Math.floor((promoEnd - Date.now()) / 1000));
      setPromoTimeLeft(remaining);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Загрузка баланса при монтировании компонента
  useEffect(() => {
    let isMounted = true;

    const loadBalance = async () => {
      try {
        if (isMounted) {
          setLoadingBalance(true);
        }

        const response = await apiService.getBalance();
        if (isMounted) {
          if (response.success && Number.isInteger(response.balance) && response.balance >= 0) {
            setBalance(response.balance);
          } else {
            console.warn('Invalid balance responce: ', response);
            setBalance(0);
          }
        }
      } catch (error) {
        console.warn('Ошибка загрузки баланса:', error);

        if (isMounted) {
          setBalance(0);
        }
      } finally {
        if (isMounted) {
          setLoadingBalance(false);
        }
      }
    };

    loadBalance();
    return () => { isMounted = false; };
  }, []);

  // ✅ Слушаем событие перехода на страницу баланса из компонентов
  useEffect(() => {
    const handleNavigateToBalance = () => {
      setSelectedModel('balance');
    };

    window.addEventListener('navigate-to-balance', handleNavigateToBalance);

    return () => {
      window.removeEventListener('navigate-to-balance', handleNavigateToBalance);
    };
  }, []);

  // Функция для обновления баланса
  const refreshBalance = async (delta, exactBalance) => {
    if (exactBalance !== undefined) {
      setBalance(exactBalance);
      return;
    }

    if (delta !== undefined) {
      setBalance(prev => prev + delta);
      return;
    }

    try {
      const response = await apiService.getBalance();
      if (response.success) {
        setBalance(response.balance);
      }
    } catch (error) {
      console.error('Ошибка обновления баланса:', error);
    }
  };

  useEffect(() => {
    const mode = process.env.REACT_APP_MODE;
    setAppMode(mode);

    const telegram = window.Telegram?.WebApp;

    if (mode === 'telegram' && telegram) {
      telegram.ready();
      telegram.expand();
      setTg(telegram);
      document.body.style.backgroundColor = telegram.backgroundColor || '#ffffff';
      console.log('🤖 Telegram Mini App режим активен');
    } else {
      document.body.style.backgroundColor = '#f5f5f5';
      console.log('💻 Standalone режим - работа как обычный сайт');
    }
  }, []);

  // useEffect(() => {
  //   if (!selectedModel && videoRef.current) {
  //     const video = videoRef.current;
  //
  //     setVideoLoaded(false);
  //     video.currentTime = 0;
  //
  //     const handleLoadedData = () => {
  //       video.play().catch(err => console.log('Autoplay prevented:', err));
  //     };
  //
  //     const handleEnded = () => {
  //       if (canvasRef.current) {
  //         const canvas = canvasRef.current;
  //         const ctx = canvas.getContext('2d');
  //
  //         canvas.width = video.videoWidth;
  //         canvas.height = video.videoHeight;
  //
  //         ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  //
  //         setVideoLoaded(true);
  //       }
  //     };
  //
  //     video.addEventListener('loadeddata', handleLoadedData);
  //     video.addEventListener('ended', handleEnded);
  //
  //     if (video.readyState >= 3) {
  //       video.play().catch(err => console.log('Autoplay prevented:', err));
  //     }
  //
  //     return () => {
  //       video.removeEventListener('loadeddata', handleLoadedData);
  //       video.removeEventListener('ended', handleEnded);
  //     };
  //   }
  // }, [selectedModel]);



  const handleModelSelect = (model) => {
    setSelectedModel(model);
  };

  const handleBack = () => {
    setSelectedModel(null);
    refreshBalance();
  };

  const handleBalanceClick = () => {
    setSelectedModel('balance');
  };

  const renderComponent = () => {
    switch (selectedModel) {
      case 'kling':
        return <KlingElements onBack={handleBack} tg={tg} onBalanceUpdate={refreshBalance} />;
      case 'esrgan':
        return <RealESRGAN onBack={handleBack} tg={tg} onBalanceUpdate={refreshBalance} />;
      case 'personalOrder':
        return <PersonalOrder onBack={handleBack}  />;
      case 'flux':
        return <FluxKontext onBack={handleBack} tg={tg} onBalanceUpdate={refreshBalance} />;
     
      case 'balance':
        return <Balance onBack={handleBack} balance={balance} onBalanceUpdate={refreshBalance} />;
      case 'reviews':
        return <Reviews onBack={handleBack} />;
    
      case 'support':
        return <Support onBack={handleBack} />;
      case 'admin':
        return <AdminStats onBack={handleBack} tg={tg} onSelectBroadcast={() => setSelectedModel('broadcast')} />;
      case 'broadcast':
        return <BroadcastPanel onBack={() => setSelectedModel('admin')} />;
      default:
        return <ModelSelector onSelect={handleModelSelect} appMode={appMode} balance={balance} onBalanceClick={handleBalanceClick} tg={tg} />;
    }
  };

  return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #080b14 0%, #0d0f1e 100%)' }}>
        {/* CSS animations */}
        <style>{`
          @keyframes promoOrb1 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(30px,20px) scale(1.1)} }
          @keyframes promoOrb2 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(-20px,-15px) scale(1.08)} }
          @keyframes promoPulse { 0%,100%{box-shadow:0 0 16px rgba(168,85,247,0.25)} 50%{box-shadow:0 0 32px rgba(168,85,247,0.5)} }
          @keyframes promoShimmer { 0%{background-position:-200% center} 100%{background-position:200% center} }
        `}</style>

        {/* PROMO BANNER */}
        {!selectedModel && (
          <div style={{ height: '280px', position: 'relative', overflow: 'hidden', background: 'linear-gradient(135deg, #04060f 0%, #080b14 40%, #0a0816 100%)' }}>
            {/* Animated glow orbs */}
            <div style={{ position: 'absolute', width: '340px', height: '340px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.28) 0%, transparent 70%)', top: '-110px', left: '-90px', animation: 'promoOrb1 7s ease-in-out infinite' }} />
            <div style={{ position: 'absolute', width: '240px', height: '240px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(236,72,153,0.22) 0%, transparent 70%)', bottom: '-70px', right: '-50px', animation: 'promoOrb2 9s ease-in-out infinite' }} />
            <div style={{ position: 'absolute', width: '180px', height: '180px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,182,212,0.12) 0%, transparent 70%)', top: '20px', right: '20%', animation: 'promoOrb2 11s ease-in-out infinite reverse' }} />

            {/* Content */}
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px', zIndex: 2, padding: '20px', textAlign: 'center' }}>

              {/* Promo badge */}
              <div style={{ background: 'linear-gradient(135deg, rgba(168,85,247,0.18), rgba(236,72,153,0.12))', border: '1px solid rgba(168,85,247,0.5)', borderRadius: '20px', padding: '6px 18px', fontSize: '12px', fontWeight: '800', color: '#e879f9', letterSpacing: '0.08em', textTransform: 'uppercase', animation: 'promoPulse 2.5s ease-in-out infinite', cursor: 'default' }}>
                🎁 &minus;50% на первый заказ
              </div>

              {/* Title */}
              <h2 style={{ fontSize: '26px', fontWeight: '800', margin: '4px 0 0', background: 'linear-gradient(135deg, #e9d5ff 0%, #f5d0fe 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', letterSpacing: '-0.5px' }}>
                📸 AI Фото-студия
              </h2>
              <p style={{ fontSize: '13px', margin: 0, color: 'rgba(200,180,240,0.7)', fontWeight: '500' }}>
                Оживляем воспоминания с помощью искусственного интеллекта
              </p>

              {/* Countdown */}
              {promoTimeLeft > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', fontSize: '11px', color: 'rgba(255,255,255,0.45)' }}>
                  <span>⏳ Предложение истекает:</span>
                  <span style={{ fontWeight: '800', color: '#c4b5fd', fontVariantNumeric: 'tabular-nums', letterSpacing: '0.04em' }}>
                    {formatPromoCountdown(promoTimeLeft)}
                  </span>
                </div>
              )}

              {/* Stats row */}
              <div style={{ display: 'flex', gap: '10px', marginTop: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {[['✨', '1000+ фото оживлено'], ['⭐', '4.9 / 5 оценка'], ['⚡', '< 2 мин генерация']].map(([icon, label]) => (
                  <div key={label} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: '10px', padding: '4px 11px', fontSize: '11px', color: 'rgba(255,255,255,0.55)', whiteSpace: 'nowrap' }}>
                    {icon} {label}
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom gradient */}
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '80px', background: 'linear-gradient(to top, #080b14, transparent)', zIndex: 3 }} />
          </div>
        )}

        {/* HEADER */}
        <header style={{
          background: 'rgba(8,11,20,0.9)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          position: 'sticky',
          top: 0,
          zIndex: 1000,
        }}>
          {/* Top accent line */}
          <div style={{
            position: 'absolute',
            top: 0, left: 0, right: 0,
            height: '2px',
            background: 'linear-gradient(90deg, transparent, rgba(168,85,247,0.6), rgba(236,72,153,0.4), transparent)',
          }} />
          <div style={{ maxWidth: '640px', margin: '0 auto', padding: '12px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div
                  onClick={() => setSelectedModel(null)}
                  style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
              >
                {/* Logo mark */}
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, rgba(168,85,247,0.25), rgba(236,72,153,0.15))',
                  border: '1px solid rgba(168,85,247,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                }}>
                  <Camera style={{ width: '18px', height: '18px', color: '#c4b5fd' }} />
                </div>
                <div>
                  <h1 style={{
                    fontSize: '17px',
                    fontWeight: '800',
                    background: 'linear-gradient(135deg, #c4b5fd 0%, #f0abfc 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    margin: 0,
                    lineHeight: 1.1,
                    letterSpacing: '-0.3px'
                  }}>
                    Живое фото
                  </h1>
                  <p style={{ fontSize: '10px', color: '#475569', margin: 0, fontWeight: 500 }}>AI Photo Studio</p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                    onClick={handleBalanceClick}
                    style={{
                      background: 'rgba(168,85,247,0.12)',
                      border: '1px solid rgba(168,85,247,0.25)',
                      color: '#c4b5fd',
                      padding: '8px 14px',
                      borderRadius: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      fontSize: '14px',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(168,85,247,0.2)';
                      e.currentTarget.style.borderColor = 'rgba(168,85,247,0.5)';
                      e.currentTarget.style.transform = 'scale(1.03)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(168,85,247,0.12)';
                      e.currentTarget.style.borderColor = 'rgba(168,85,247,0.25)';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                >
                  <span style={{ fontSize: '12px' }}>💎</span>
                  {loadingBalance ? '...' : `${balance} ₽`}
                </div>
              </div>
            </div>
          </div>
        </header>
        <div className="container">
          {renderComponent()}
        </div>
      </div>
  );
}

export default App;