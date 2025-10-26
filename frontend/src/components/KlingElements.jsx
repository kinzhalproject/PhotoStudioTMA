import React, { useState, useEffect } from 'react';
import { Upload, Video, Download, AlertCircle, CheckCircle, Loader, X, Image as ImageIcon, Lightbulb, Info, Wallet } from 'lucide-react';
import apiService from '../services/api.service';

const KlingElements = ({ onBack, tg, onBalanceUpdate }) => {
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [balance, setBalance] = useState(0);
  const [loadingBalance, setLoadingBalance] = useState(true);
  const [options] = useState({
    duration: 5,
    aspectRatio: '16:9',
    negativePrompt: 'blur, distort, and low quality',
    translateInput: true,
    model: 'standard'
  });

  const KLING_PRICE = 135; // Цена генерации видео

  // Загрузка баланса при монтировании
  useEffect(() => {
    loadBalance();
  }, []);

  const loadBalance = async () => {
    try {
      setLoadingBalance(true);
      const response = await apiService.getBalance();
      if (response.success) {
        setBalance(response.balance);
      }
    } catch (error) {
      console.error('Ошибка загрузки баланса:', error);
    } finally {
      setLoadingBalance(false);
    }
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files).slice(0, 5);
    setFiles(selectedFiles);
    
    const newPreviews = selectedFiles.map(file => URL.createObjectURL(file));
    setPreviews(newPreviews);
    setResult(null);
    setError(null);
  };
    const handleDownload = async (url, filename) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Освобождаем память
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Ошибка скачивания:', error);
      // Fallback - открываем в новой вкладке
      window.open(url, '_blank');
    }
  };
  const removeImage = (index) => {
    const newFiles = files.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    setFiles(newFiles);
    setPreviews(newPreviews);
  };

  const handleSubmit = async () => {
    if (files.length === 0) {
      setError('Пожалуйста, выберите хотя бы одно изображение');
      return;
    }

    if (!prompt.trim()) {
      setError('Пожалуйста, введите описание для видео');
      return;
    }

    // Проверка баланса на фронтенде
    if (balance < KLING_PRICE) {
      setError(`Недостаточно средств. Требуется ${KLING_PRICE}₽, у вас ${balance}₽`);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    
    // Мгновенно уменьшаем баланс на UI (локально и в App.jsx)
    const previousBalance = balance;
    setBalance(prev => prev - KLING_PRICE);
    
    // Обновляем баланс в родительском компоненте МГНОВЕННО
    if (onBalanceUpdate) {
      onBalanceUpdate(-KLING_PRICE); // Передаем изменение, а не вызываем загрузку
    }
    
    try {
      tg?.MainButton.showProgress();
      const response = await apiService.klingElements(files, prompt, options);
      
      if (response.success && response.output) {
        setResult(response.output);
        // Обновляем баланс из ответа сервера (точное значение)
        if (response.balance !== undefined) {
          setBalance(response.balance);
          // Синхронизируем с родителем
          if (onBalanceUpdate) {
            onBalanceUpdate(0, response.balance); // Передаем точное значение
          }
        }
        tg?.showAlert('✅ Видео успешно сгенерировано!');
      } else {
        // Возвращаем баланс обратно при ошибке
        setBalance(previousBalance);
        if (onBalanceUpdate) {
          onBalanceUpdate(KLING_PRICE); // Возвращаем обратно
        }
        setError('Ошибка генерации видео');
      }
    } catch (err) {
      console.error('❌ Ошибка:', err);
      // Возвращаем баланс обратно при ошибке
      setBalance(previousBalance);
      if (onBalanceUpdate) {
        onBalanceUpdate(KLING_PRICE); // Возвращаем обратно
      }
      
      const errorMsg = err.response?.data?.error || err.message || 'Произошла ошибка при генерации';
      setError(errorMsg);
      
      // Если это ошибка недостаточного баланса, обновляем баланс с сервера
      if (err.response?.status === 402) {
        loadBalance();
        if (onBalanceUpdate) {
          onBalanceUpdate(); // Перезагружаем с сервера
        }
      }
      
      tg?.showAlert('❌ ' + errorMsg);
    } finally {
      setLoading(false);
      tg?.MainButton.hideProgress();
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 100%)',
      paddingBottom: '100px'
    }}>
      {/* Header */}
      <div style={{
        background: 'white',
        borderBottom: '1px solid #e5e7eb',
        padding: '16px 20px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
      }}>
        <div style={{
          maxWidth: '900px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          gap: '16px'
        }}>
          <button
            onClick={onBack}
            style={{
              background: 'none',
              border: 'none',
              color: '#6b7280',
              fontSize: '24px',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              transition: 'color 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.color = '#1f2937'}
            onMouseLeave={(e) => e.target.style.color = '#6b7280'}
          >
            ←
          </button>
          <div>
            <h2 style={{
              fontSize: '24px',
              fontWeight: 'bold',
              color: '#1f2937',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Video style={{ width: '28px', height: '28px', color: '#FF6B6B' }} />
              Оживить фото
            </h2>
            <p style={{
              fontSize: '14px',
              color: '#6b7280',
              margin: '4px 0 0 36px'
            }}>
              Превратите фото в живое видео
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{
        maxWidth: '900px',
        margin: '0 auto',
        padding: '32px 20px'
      }}>
        {/* Upload Section */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '32px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
          marginBottom: '24px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '20px'
          }}>
            <ImageIcon style={{ width: '24px', height: '24px', color: '#FF6B6B' }} />
            <h3 style={{
              fontSize: '20px',
              fontWeight: 'bold',
              color: '#1f2937',
              margin: 0
            }}>
              Загрузите изображение
            </h3>
          </div>

          <label style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px dashed #d1d5db',
            borderRadius: '12px',
            padding: '40px 20px',
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 0.3s',
            background: loading ? '#f9fafb' : '#fafafa',
            opacity: loading ? 0.6 : 1
          }}
          onMouseEnter={(e) => {
            if (!loading) {
              e.currentTarget.style.borderColor = '#FF6B6B';
              e.currentTarget.style.background = '#fff5f5';
            }
          }}
          onMouseLeave={(e) => {
            if (!loading) {
              e.currentTarget.style.borderColor = '#d1d5db';
              e.currentTarget.style.background = '#fafafa';
            }
          }}>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileChange}
              disabled={loading}
              style={{ display: 'none' }}
            />
            <Upload style={{
              width: '48px',
              height: '48px',
              color: '#FF6B6B',
              marginBottom: '12px'
            }} />
            <span style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#1f2937',
              marginBottom: '4px'
            }}>
              Выберите изображение
            </span>
            <span style={{
              fontSize: '14px',
              color: '#6b7280'
            }}>
              JPG, PNG
            </span>
          </label>

          {/* Preview Grid */}
          {previews.length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: '16px',
              marginTop: '24px'
            }}>
              {previews.map((preview, index) => (
                <div key={index} style={{
                  position: 'relative',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  aspectRatio: '1'
                }}>
                  <img
                    src={preview}
                    alt={`Preview ${index + 1}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                  <button
                    onClick={() => removeImage(index)}
                    disabled={loading}
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      background: 'rgba(0,0,0,0.7)',
                      border: 'none',
                      borderRadius: '50%',
                      width: '28px',
                      height: '28px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      transition: 'all 0.2s',
                      opacity: loading ? 0.5 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!loading) e.currentTarget.style.background = 'rgba(0,0,0,0.9)';
                    }}
                    onMouseLeave={(e) => {
                      if (!loading) e.currentTarget.style.background = 'rgba(0,0,0,0.7)';
                    }}
                  >
                    <X style={{ width: '16px', height: '16px', color: 'white' }} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Prompt Section */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '32px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
          marginBottom: '24px'
        }}>
          <label style={{
            display: 'block',
            fontSize: '16px',
            fontWeight: '600',
            color: '#1f2937',
            marginBottom: '12px'
          }}>
            Описание видео
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Например: Родственники улыбаются и машут руками"
            disabled={loading}
            rows={4}
            style={{
              width: '100%',
              padding: '16px',
              fontSize: '15px',
              border: '2px solid #e5e7eb',
              borderRadius: '12px',
              resize: 'vertical',
              fontFamily: 'inherit',
              transition: 'border-color 0.2s',
              background: loading ? '#f9fafb' : 'white',
              boxSizing: 'border-box'
            }}
            onFocus={(e) => e.target.style.borderColor = '#FF6B6B'}
            onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
          />
        </div>

        {/* Tips Section */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
          marginBottom: '24px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '16px'
          }}>
            <Lightbulb style={{ width: '22px', height: '22px', color: '#f59e0b' }} />
            <h4 style={{
              fontSize: '18px',
              fontWeight: 'bold',
              color: '#1f2937',
              margin: 0
            }}>
              Советы для лучшего результата
            </h4>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{
              padding: '14px 16px',
              background: '#fef3c7',
              borderLeft: '4px solid #f59e0b',
              borderRadius: '8px'
            }}>
              <p style={{
                fontSize: '14px',
                color: '#78350f',
                margin: 0,
                lineHeight: '1.6'
              }}>
                💡 <strong>Описание к фото:</strong> Опишите желаемое движение или действие. Например: "человек улыбается", "листья развеваются на ветру"
              </p>
            </div>

            <div style={{
              padding: '14px 16px',
              background: '#eff6ff',
              borderLeft: '4px solid #3b82f6',
              borderRadius: '8px'
            }}>
              <p style={{
                fontSize: '14px',
                color: '#1e40af',
                margin: 0,
                lineHeight: '1.6'
              }}>
                📷 <strong>Качество фото:</strong> Используйте изображения лиц с хорошим освещением и разрешением не менее 512x512 пикселей
              </p>
            </div>

            <div style={{
              padding: '14px 16px',
              background: '#f0fdf4',
              borderLeft: '4px solid #10b981',
              borderRadius: '8px'
            }}>
              <p style={{
                fontSize: '14px',
                color: '#065f46',
                margin: 0,
                lineHeight: '1.6'
              }}>
                ⏱️ <strong>Время обработки:</strong> Генерация видео занимает 2-5 минут. Не закрывайте страницу во время обработки
              </p>
            </div>

            <div style={{
              padding: '14px 16px',
              background: '#fef2f2',
              borderLeft: '4px solid #ef4444',
              borderRadius: '8px'
            }}>
              <p style={{
                fontSize: '14px',
                color: '#991b1b',
                margin: 0,
                lineHeight: '1.6'
              }}>
                ⚠️ <strong>Избегайте:</strong> Размытых или темных изображений
              </p>
            </div>
             <div style={{
              padding: '14px 16px',
              background: '#fef2f2',
              borderLeft: '4px solid #ef4444',
              borderRadius: '8px'
            }}>
              <p style={{
                fontSize: '14px',
                color: '#991b1b',
                margin: 0,
                lineHeight: '1.6'
              }}>
                ⚠️ <strong>Перед генерацией обязательно выключите VPN</strong> 
              </p>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div style={{
            background: '#fee',
            border: '1px solid #fcc',
            borderRadius: '12px',
            padding: '16px 20px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <AlertCircle style={{ width: '20px', height: '20px', color: '#dc2626', flexShrink: 0 }} />
            <span style={{ color: '#dc2626', fontSize: '15px' }}>{error}</span>
          </div>
        )}

        {/* Result Section */}
        {result && (
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
            marginBottom: '24px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '20px'
            }}>
              <CheckCircle style={{ width: '24px', height: '24px', color: '#10b981' }} />
              <h3 style={{
                fontSize: '20px',
                fontWeight: 'bold',
                color: '#1f2937',
                margin: 0
              }}>
                Готово!
              </h3>
            </div>
            
            <div style={{
              width: '100%',
              maxHeight: '600px',
              overflow: 'hidden',
              borderRadius: '12px',
              marginBottom: '20px',
              backgroundColor: '#000',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
            }}>
              <video
                src={result}
                controls
                playsInline
                preload="metadata"
                style={{
                  width: '100%',
                  height: 'auto',
                  maxHeight: '600px',
                  objectFit: 'contain',
                  display: 'block'
                }}
              />
            </div>
            
            <button
              onClick={() => handleDownload(result, 'generated-video.mp4')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: 'white',
                padding: '14px 28px',
                borderRadius: '10px',
                border: 'none',
                fontWeight: '600',
                fontSize: '16px',
                cursor: 'pointer',
                transition: 'all 0.3s',
                boxShadow: '0 4px 12px rgba(16,185,129,0.3)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(16,185,129,0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(16,185,129,0.3)';
              }}
            >
              <Download style={{ width: '20px', height: '20px' }} />
              Скачать видео
            </button>
          </div>
        )}

        {/* Loading Info */}
        {loading && (
          <div style={{
            background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
            border: '2px solid #93c5fd',
            borderRadius: '16px',
            padding: '24px',
            marginBottom: '24px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '16px'
            }}>
              <Loader style={{
                width: '24px',
                height: '24px',
                color: '#3b82f6',
                animation: 'spin 1s linear infinite'
              }} />
              <h4 style={{
                fontSize: '18px',
                fontWeight: 'bold',
                color: '#1e40af',
                margin: 0
              }}>
                Генерация видео...
              </h4>
            </div>
            <p style={{
              fontSize: '15px',
              color: '#1e40af',
              margin: '8px 0',
              lineHeight: '1.6'
            }}>
              <strong>Процесс занимает 2-5 минут.</strong><br />
              Пожалуйста, не закрывайте страницу. Результат появится автоматически.
            </p>
            <div style={{
              marginTop: '16px',
              height: '6px',
              background: '#bfdbfe',
              borderRadius: '3px',
              overflow: 'hidden'
            }}>
              <div style={{
                height: '100%',
                width: '100%',
                background: 'linear-gradient(90deg, #3b82f6, #8b5cf6, #3b82f6)',
                backgroundSize: '200% 100%',
                animation: 'progress 2s linear infinite'
              }} />
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div style={{ marginBottom: '16px' }}>
          {/* Баланс и цена */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px',
            background: balance < KLING_PRICE ? '#fef2f2' : '#f0fdf4',
            borderRadius: '12px',
            marginBottom: '16px',
            border: balance < KLING_PRICE ? '2px solid #fca5a5' : '2px solid #86efac'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wallet style={{ width: '20px', height: '20px', color: balance < KLING_PRICE ? '#dc2626' : '#16a34a' }} />
              <span style={{ fontWeight: '600', color: balance < KLING_PRICE ? '#dc2626' : '#16a34a' }}>
                {loadingBalance ? 'Загрузка...' : `Ваш баланс: ${balance}₽`}
              </span>
            </div>
            <div style={{ fontWeight: '700', color: '#1f2937', fontSize: '16px' }}>
              Стоимость: {KLING_PRICE}₽
            </div>
          </div>
          
          {/* Предупреждение о недостаточном балансе */}
          {balance < KLING_PRICE && !loadingBalance && (
            <div style={{
              padding: '12px 16px',
              background: '#fee2e2',
              borderRadius: '8px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              border: '1px solid #fca5a5'
            }}>
              <AlertCircle style={{ width: '18px', height: '18px', color: '#dc2626', flexShrink: 0 }} />
              <span style={{ color: '#dc2626', fontSize: '14px', fontWeight: '500' }}>
                Недостаточно средств. Пополните баланс на {KLING_PRICE - balance}₽
              </span>
            </div>
          )}
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading || files.length === 0 || !prompt.trim() || balance < KLING_PRICE || loadingBalance}
          style={{
            width: '100%',
            padding: '18px',
            background: (loading || files.length === 0 || !prompt.trim() || balance < KLING_PRICE || loadingBalance)
              ? '#d1d5db'
              : 'linear-gradient(135deg, #FF6B6B 0%, #ee5a6f 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '12px',
            fontSize: '18px',
            fontWeight: 'bold',
            cursor: (loading || files.length === 0 || !prompt.trim() || balance < KLING_PRICE || loadingBalance) ? 'not-allowed' : 'pointer',
            transition: 'all 0.3s',
            boxShadow: (loading || files.length === 0 || !prompt.trim() || balance < KLING_PRICE || loadingBalance)
              ? 'none'
              : '0 4px 12px rgba(255,107,107,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px'
          }}
          onMouseEnter={(e) => {
            if (!loading && files.length > 0 && prompt.trim() && balance >= KLING_PRICE && !loadingBalance) {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(255,107,107,0.4)';
            }
          }}
          onMouseLeave={(e) => {
            if (!loading && files.length > 0 && prompt.trim() && balance >= KLING_PRICE && !loadingBalance) {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(255,107,107,0.3)';
            }
          }}
        >
          {loading ? (
            <>
              <Loader style={{ width: '20px', height: '20px', animation: 'spin 1s linear infinite' }} />
              Генерация видео...
            </>
          ) : balance < KLING_PRICE && !loadingBalance ? (
            <>
              <Wallet style={{ width: '20px', height: '20px' }} />
              Пополните баланс
            </>
          ) : (
            <>
              🚀 Создать видео
            </>
          )}
        </button>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes progress {
          0% { background-position: 0% 0%; }
          100% { background-position: 200% 0%; }
        }
      `}</style>
    </div>
  );
};

export default KlingElements;