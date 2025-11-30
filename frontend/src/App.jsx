import React, { useState, useEffect, useRef } from 'react';
import ModelSelector from './components/ModelSelector';
import KlingElements from './components/KlingElements';
import RealESRGAN from './components/RealESRGAN';
import FluxKontext from './components/FluxKontext';
import HowItWorks from './components/HowItWorks';
import AdminStats from './components/AdminStats';
import BroadcastPanel from './components/BroadcastPanel';
import apiService from './services/api.service';

import Balance from './components/Balance';
import Reviews from './components/Reviews';
import AboutService from './components/AboutService';
import Support from './components/Support';
import PersonalOrder from './components/PersonalOrder';
import { Camera } from 'lucide-react';
import './App.css';
import headerVideo from './content/appHeaderVideo.mp4';

const CONFIG = {
  VIDEO_TIMEOUT: 6000, // 6 сек
  MAX_CANVAS_WIDTH: 1920,
  MAX_CANVAS_HEIGHT: 1080
};


function App() {
  const [selectedModel, setSelectedModel] = useState(null);
  const [tg, setTg] = useState(null);
  const [appMode, setAppMode] = useState(process.env.REACT_APP_MODE);
  const [balance, setBalance] = useState(0);
  const [loadingBalance, setLoadingBalance] = useState(true);


  const [videoLoaded, setVideoLoaded] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const isMountedRef = useRef(true);
  const videoTimeoutRef = useRef(null);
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

  // Оптимизированная загрузка видео
  useEffect(() => {
    if (selectedModel || !videoRef.current) return;

    const video = videoRef.current;
    let isProcessing = true;

    // Очистка таймаута
    if (videoTimeoutRef.current) {
      clearTimeout(videoTimeoutRef.current);
    }

    // Сброс состояния
    if (isMountedRef.current) {
      setVideoLoaded(false);
      setVideoError(false);
    }

    // Паузируем видео и сбрасываем
    video.pause();
    video.currentTime = 0;

    // Таймаут для видео
    videoTimeoutRef.current = setTimeout(() => {
      if (isProcessing && isMountedRef.current) {
        console.warn('Video loading timeout - showing canvas');
        video.style.display = 'none';
        if (canvasRef.current) {
          canvasRef.current.style.display = 'block';
          if (isMountedRef.current) {
            setVideoLoaded(true);
          }
        }
      }
    }, CONFIG.VIDEO_TIMEOUT);

    const handleCanPlay = () => {
      if (!isProcessing || !isMountedRef.current) return;

      console.log('Video is ready to play');
      isProcessing = false;

      if (videoTimeoutRef.current) {
        clearTimeout(videoTimeoutRef.current);
      }

      video.play().catch(err => {
        console.log('Autoplay prevented:', err);
        // Попробуем показать canvas
        if (isMountedRef.current && canvasRef.current) {
          video.style.display = 'none';
          canvasRef.current.style.display = 'block';
          setVideoLoaded(true);
        }
      });
    };

    const handleEnded = () => {
      if (!isProcessing && isMountedRef.current && canvasRef.current) {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        const width = Math.min(video.videoWidth || 640, CONFIG.MAX_CANVAS_WIDTH);
        const height = Math.min(video.videoHeight || 480, CONFIG.MAX_CANVAS_HEIGHT);

        if (width > 0 && height > 0) {
          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(video, 0, 0, width, height);

          video.style.display = 'none';
          canvas.style.display = 'block';

          if (isMountedRef.current) {
            setVideoLoaded(true);
          }
        }
      }
    };

    const handleError = (e) => {
      console.error('Video loading error:', e);
      isProcessing = false;
      if (videoTimeoutRef.current) {
        clearTimeout(videoTimeoutRef.current);
      }
      if (isMountedRef.current) {
        setVideoError(true);
        setVideoLoaded(true);
      }
    };

    // Используем canplay для быстрого отклика
    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleError);

    // Если видео уже готово
    if (video.readyState >= 3) {
      handleCanPlay();
    } else {
      // Иначе попробуем загрузить
      video.load();
    }

    return () => {
      isProcessing = false;
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('error', handleError);

      if (videoTimeoutRef.current) {
        clearTimeout(videoTimeoutRef.current);
      }
    };
  }, [selectedModel]);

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
      case 'howItWorks':
        return <HowItWorks onBack={handleBack} />;
      case 'balance':
        return <Balance onBack={handleBack} balance={balance} onBalanceUpdate={refreshBalance} />;
      case 'reviews':
        return <Reviews onBack={handleBack} />;
      case 'about':
        return <AboutService onBack={handleBack} />;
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
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 50%, #fce7f3 100%)' }}>
        {!selectedModel && (
            <div style={{
              height: '300px',
              display: 'flex',
              zIndex: 2,
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden',
              backgroundColor: '#000'
            }}>
              {/*<video*/}
              {/*  ref={videoRef}*/}
              {/*  src="/content/appHeaderVideo.mp4"*/}
              {/*  muted*/}
              {/*  playsInline*/}
              {/*  preload="auto"*/}
              {/*  style={{*/}
              {/*    width: '100%',*/}
              {/*    height: '100%',*/}
              {/*    objectFit: 'cover',*/}
              {/*    display: videoLoaded ? 'none' : 'block'*/}
              {/*  }}*/}
              {/*/>*/}
              {!videoError ? (
                  <video
                      ref={videoRef}
                      src={headerVideo}
                      muted
                      playsInline
                      preload="auto"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: videoLoaded ? 'none' : 'block'
                      }}
                      onError={(e) => {
                        console.error('Video error event:', e);
                        setVideoError(true);
                        setVideoLoaded(true);
                      }}
                  />
              ) : null}

              <canvas
                  ref={canvasRef}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: videoLoaded ? 'block' : 'none'
                  }}
              />
              <div style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: '120px',
                background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)',
                zIndex: 0
              }} />
              <div style={{
                position: 'absolute',
                bottom: '20px',
                left: '50%',
                transform: 'translateX(-50%)',
                whiteSpace: 'nowrap',
                color: 'white',
                textShadow: '2px 2px 6px rgba(0,0,0,0.8)',
                zIndex: 1,
                maxWidth: '90vw',
                padding: '0 10px',
                boxSizing: 'border-box'
              }}>
                <h2 style={{ fontSize: '28px', fontWeight: 'bold', margin: '0 0 8px 0' }}>
                  📸 Оживи фото!
                </h2>
                <p style={{ fontSize: '16px', margin: 0, opacity: 0.9, textAlign: 'center' }}>
                  Сохрани драгоценные моменты по-новому!
                </p>
              </div>
            </div>
        )}

        <header style={{ backgroundColor: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', position: 'sticky', top: 0, zIndex: 1000 }}>
          <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '16px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div
                  onClick={() => setSelectedModel(null)}
                  style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
              >
                <Camera style={{ width: '32px', height: '32px', color: '#a855f7' }} />
                <h1
                    style={{
                      fontSize: '24px',
                      fontWeight: 'bold',
                      background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                >
                  Живое фото
                </h1>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div
                    onClick={handleBalanceClick}
                    style={{
                      backgroundColor: '#f3e8ff',
                      color: '#6b21a8',
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.3s'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.backgroundColor = '#e9d5ff';
                      e.target.style.transform = 'scale(1.05)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.backgroundColor = '#f3e8ff';
                      e.target.style.transform = 'scale(1)';
                    }}
                >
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