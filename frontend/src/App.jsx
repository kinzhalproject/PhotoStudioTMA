import React, { useState, useEffect, useRef } from 'react';
import ModelSelector from './components/ModelSelector';
import KlingElements from './components/KlingElements';
import RealESRGAN from './components/RealESRGAN';
import FluxKontext from './components/FluxKontext';
import HowItWorks from './components/HowItWorks';

import Balance from './components/Balance';
import Reviews from './components/Reviews';
import AboutService from './components/AboutService';
import Support from './components/Support';
import { Camera } from 'lucide-react';
import './App.css';

function App() {
  const [selectedModel, setSelectedModel] = useState(null);
  const [tg, setTg] = useState(null);
  const [appMode, setAppMode] = useState(process.env.REACT_APP_MODE);
  const [balance] = useState(0);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const canvasRef = useRef(null);
  const videoRef = useRef(null);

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

  useEffect(() => {
    if (!selectedModel && videoRef.current) {
      const video = videoRef.current;
      
      // Сбрасываем состояние при возврате на главную
      setVideoLoaded(false);
      video.currentTime = 0;
      
      const handleLoadedData = () => {
        video.play().catch(err => console.log('Autoplay prevented:', err));
      };

      const handleEnded = () => {
        if (canvasRef.current) {
          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d');
          
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          setVideoLoaded(true);
        }
      };

      video.addEventListener('loadeddata', handleLoadedData);
      video.addEventListener('ended', handleEnded);
      
      // Если видео уже загружено, запускаем сразу
      if (video.readyState >= 3) {
        video.play().catch(err => console.log('Autoplay prevented:', err));
      }

      return () => {
        video.removeEventListener('loadeddata', handleLoadedData);
        video.removeEventListener('ended', handleEnded);
      };
    }
  }, [selectedModel]);

  const handleModelSelect = (model) => {
    setSelectedModel(model);
  };

  const handleBack = () => {
    setSelectedModel(null);
  };

  const renderComponent = () => {
    switch (selectedModel) {
      case 'kling':
        return <KlingElements onBack={handleBack} tg={tg} />;
      case 'esrgan':
        return <RealESRGAN onBack={handleBack} tg={tg} />;
      case 'flux':
        return <FluxKontext onBack={handleBack} tg={tg} />;
      case 'howItWorks':
        return <HowItWorks onBack={handleBack} />;
    
      case 'balance':
        return <Balance onBack={handleBack} />;
      case 'reviews':
        return <Reviews onBack={handleBack} />;
      case 'about':
        return <AboutService onBack={handleBack} />;
      case 'support':
        return <Support onBack={handleBack} />;
      default:
        return <ModelSelector onSelect={handleModelSelect} appMode={appMode} />;
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 50%, #fce7f3 100%)' }}>
      {!selectedModel && (
        <div style={{ 
          height: '300px', 
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: '#000'
        }}>
          {/* Видео анимация (показывается пока не загрузится) */}
          <video 
            ref={videoRef}
            src="https://i.imgur.com/YcvS8lK.mp4"
            muted
            playsInline
            preload="auto"
            style={{ 
              width: '100%', 
              height: '100%', 
              objectFit: 'cover',
              display: videoLoaded ? 'none' : 'block'
            }} 
          />
          
          {/* Canvas с последним кадром (показывается после загрузки) */}
          <canvas 
            ref={canvasRef}
            style={{ 
              width: '100%', 
              height: '100%', 
              objectFit: 'cover',
              display: videoLoaded ? 'block' : 'none'
            }} 
          />
          
          {/* Текст поверх */}
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            color: 'white',
            textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
            zIndex: 1
          }}>
            <h2 style={{ fontSize: '28px', fontWeight: 'bold', margin: '0 0 8px 0' }}>
              🚀 Запускай агента!
            </h2>
            <p style={{ fontSize: '16px', margin: 0, opacity: 0.9 }}>
              Сохрани драгоценные моменты по-новому!
            </p>
          </div>
        </div>
      )}

      <header style={{ backgroundColor: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', position: 'sticky', top: 0, zIndex: 1000 }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <a 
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
            </a>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div 
                onClick={() => handleModelSelect('balance')}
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
                {balance} рублей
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