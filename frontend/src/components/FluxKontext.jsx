import React, { useState, useEffect } from 'react';
import { Upload, Image, Download, AlertCircle, CheckCircle, Loader, X, ImageIcon, Lightbulb, Info, Wand2, Wallet, Camera } from 'lucide-react';
import apiService from '../services/api.service';

const FluxKontext = ({ onBack, tg, onBalanceUpdate }) => {
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [balance, setBalance] = useState(0);
  const [loadingBalance, setLoadingBalance] = useState(true);
  const [servicePrice, setServicePrice] = useState(65);
  const [options] = useState({
    model: 'pro',
    guidanceScale: 3.5,
    numImages: 1,
    outputFormat: 'jpeg',
    safetyTolerance: 6,
    aspectRatio: '',
    translateInput: true,
    isSync: false
  });

  useEffect(() => {
    loadBalance();
    loadServicePrice();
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

  const loadServicePrice = async () => {
    try {
      const response = await apiService.getPriceList();
      if (response.success && response.services) {
        setServicePrice(response.services['flux-kontext'].price);
        console.log('✅ Цена Flux Kontext загружена:', response.services['flux-kontext'].price);
      }
    } catch (error) {
      console.error('❌ Ошибка загрузки цен:', error);
    }
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files).slice(0, 1);
    
    console.log('📱 Выбрано файлов:', selectedFiles.length);
    console.log('📱 Файлы:', selectedFiles.map(f => ({ name: f.name, type: f.type, size: f.size })));
    
    if (selectedFiles.length === 0) {
      console.warn('⚠️ Файлы не выбраны');
      return;
    }
    
    setFiles(selectedFiles);
    
    const newPreviews = selectedFiles.map(file => {
      const url = URL.createObjectURL(file);
      console.log('✅ Создан preview:', url);
      return url;
    });
    
    setPreviews(newPreviews);
    setResult(null);
    setError(null);
  };

  const removeImage = (index) => {
    const newFiles = files.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    setFiles(newFiles);
    setPreviews(newPreviews);
  };

  const handleDownload = async (url, filename) => {
    try {
      if (window.Telegram?.WebApp?.downloadFile) {
        console.log('📱 Скачивание через Telegram API');
        
        window.Telegram.WebApp.downloadFile({
          url: url,
          file_name: filename || 'result.jpg'
        }, (accepted) => {
          if (accepted) {
            console.log('✅ Скачивание принято пользователем');
            if (tg?.showAlert) {
              tg.showAlert('✅ Файл скачивается!');
            }
          } else {
            console.log('❌ Скачивание отклонено');
          }
        });
        
        return;
      }

      console.log('🌐 Скачивание через прокси (веб-версия)');
      
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/ai/download-proxy?url=${encodeURIComponent(url)}`,
        {
          headers: {
            'x-telegram-init-data': window.Telegram?.WebApp?.initData || ''
          }
        }
      );
      
      if (!response.ok) {
        throw new Error('Ошибка скачивания через прокси');
      }
      
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename || 'result.jpg';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      window.URL.revokeObjectURL(blobUrl);
      
      console.log('✅ Файл успешно скачан через прокси');
      
    } catch (error) {
      console.error('❌ Ошибка скачивания:', error);
      
      if (tg?.showAlert) {
        tg.showAlert('Не удалось скачать файл. Попробуем открыть в новой вкладке...');
      }
      
      setTimeout(() => {
        try {
          window.open(url, '_blank');
        } catch (e) {
          console.error('❌ Не удалось открыть ссылку:', e);
          if (tg?.showAlert) {
            tg.showAlert('❌ Скачивание недоступно. Скопируйте ссылку вручную.');
          }
        }
      }, 1000);
    }
  };

  const handleSubmit = async () => {
    if (files.length === 0) {
      setError('Пожалуйста, выберите хотя бы одно изображение');
      return;
    }

    if (!prompt.trim()) {
      setError('Пожалуйста, введите промпт');
      return;
    }

    if (balance < servicePrice) {
      setError(`Недостаточно средств. Требуется ${servicePrice}₽, у вас ${balance}₽`);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    
    const previousBalance = balance;
    setBalance(prev => prev - servicePrice);
    
    if (onBalanceUpdate) {
      onBalanceUpdate(-servicePrice);
    }
    
    try {
      tg?.MainButton.showProgress();
      const response = await apiService.fluxKontext(files, prompt, options);
      
      if (response.success && response.output) {
        setResult(response.output);
        if (response.balance !== undefined) {
          setBalance(response.balance);
          if (onBalanceUpdate) {
            onBalanceUpdate(0, response.balance);
          }
        }
        tg?.showAlert('✅ Изображение успешно обработано!.\n\n📥 Не забудьте скачать результат, чтобы не потерять его.');
      } else {
        setBalance(previousBalance);
        if (onBalanceUpdate) {
          onBalanceUpdate(servicePrice);
        }
        setError('Ошибка обработки изображения');
      }
    } catch (err) {
      console.error('❌ Ошибка:', err);
      setBalance(previousBalance);
      if (onBalanceUpdate) {
        onBalanceUpdate(servicePrice);
      }
      
      const errorMsg = err.response?.data?.error || err.message || 'Произошла ошибка при обработке';
      setError(errorMsg);
      
      if (err.response?.status === 402) {
        loadBalance();
        if (onBalanceUpdate) {
          onBalanceUpdate();
        }
      }
      
      tg?.showAlert('❌ ' + errorMsg);
    } finally {
      setLoading(false);
      tg?.MainButton.hideProgress();
    }
  };

  // ✅ Обработчик перехода на страницу пополнения
  const handleGoToBalance = () => {
    // Эмулируем событие для App.jsx
    window.dispatchEvent(new CustomEvent('navigate-to-balance'));
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)',
      paddingBottom: '100px'
    }}>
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
              <Wand2 style={{ width: '28px', height: '28px', color: '#A78BFA' }} />
              Измени изображение!
            </h2>
            <p style={{
              fontSize: '14px',
              color: '#6b7280',
              margin: '4px 0 0 36px'
            }}>
              Восстановление и улучшение фотографий
            </p>
          </div>
        </div>
      </div>

      <div style={{
        maxWidth: '900px',
        margin: '0 auto',
        padding: '32px 20px'
      }}>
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
            <ImageIcon style={{ width: '24px', height: '24px', color: '#A78BFA' }} />
            <h3 style={{
              fontSize: '20px',
              fontWeight: 'bold',
              color: '#1f2937',
              margin: 0
            }}>
              Загрузите изображение
            </h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            <label style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px dashed #d1d5db',
              borderRadius: '12px',
              padding: '24px 12px',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s',
              background: loading ? '#f9fafb' : '#fafafa',
              opacity: loading ? 0.6 : 1,
              WebkitTapHighlightColor: 'transparent'
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.borderColor = '#A78BFA';
                e.currentTarget.style.background = '#faf5ff';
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
                accept="image/*"
                onChange={handleFileChange}
                disabled={loading}
                style={{ display: 'none' }}
              />
              <Upload style={{
                width: '36px',
                height: '36px',
                color: '#A78BFA',
                marginBottom: '8px'
              }} />
              <span style={{
                fontSize: '14px',
                fontWeight: '600',
                color: '#1f2937',
                textAlign: 'center'
              }}>
                Из галереи
              </span>
            </label>

            <label style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px dashed #d1d5db',
              borderRadius: '12px',
              padding: '24px 12px',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s',
              background: loading ? '#f9fafb' : '#fafafa',
              opacity: loading ? 0.6 : 1,
              WebkitTapHighlightColor: 'transparent'
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.borderColor = '#ec4899';
                e.currentTarget.style.background = '#fdf2f8';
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
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                disabled={loading}
                style={{ display: 'none' }}
              />
              <Camera style={{
                width: '36px',
                height: '36px',
                color: '#ec4899',
                marginBottom: '8px'
              }} />
              <span style={{
                fontSize: '14px',
                fontWeight: '600',
                color: '#1f2937',
                textAlign: 'center'
              }}>
                Камера
              </span>
            </label>
          </div>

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
            Описание (что изменить/добавить)
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Например: Восстановить детали, добавить яркости, убрать царапины"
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
            onFocus={(e) => e.target.style.borderColor = '#A78BFA'}
            onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
          />
        </div>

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
                💡 <strong>Описание к фото:</strong> Опишите, что нужно исправить или улучшить. Например: "восстановить поврежденные участки", "сделать цвета ярче"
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
                ⚡ <strong>Скорость:</strong> Обработка занимает 30-60 секунд. Результат появится автоматически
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
            
            {Array.isArray(result) ? (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '20px'
              }}>
                {result.map((img, index) => (
                  <div key={index} style={{
                    background: '#f9fafb',
                    borderRadius: '12px',
                    padding: '16px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                  }}>
                    <div style={{
                      width: '100%',
                      maxHeight: '400px',
                      overflow: 'hidden',
                      borderRadius: '8px',
                      marginBottom: '12px',
                      backgroundColor: '#f3f4f6',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <img
                        src={img}
                        alt={`Result ${index + 1}`}
                        style={{
                          width: '100%',
                          height: 'auto',
                          maxHeight: '400px',
                          objectFit: 'contain',
                          display: 'block'
                        }}
                      />
                    </div>
                    <button
                      onClick={() => handleDownload(img, `flux-result-${index + 1}.${options.outputFormat}`)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: 'white',
                        padding: '12px 20px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: '600',
                        fontSize: '14px',
                        cursor: 'pointer',
                        transition: 'all 0.3s',
                        width: '100%',
                        boxShadow: '0 2px 8px rgba(16,185,129,0.3)'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(16,185,129,0.4)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(16,185,129,0.3)';
                      }}
                    >
                      <Download style={{ width: '16px', height: '16px' }} />
                      Скачать #{index + 1}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div style={{
                  width: '100%',
                  maxHeight: '600px',
                  overflow: 'hidden',
                  borderRadius: '12px',
                  marginBottom: '20px',
                  backgroundColor: '#f3f4f6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                }}>
                  <img
                    src={result}
                    alt="Result"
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
                  onClick={() => handleDownload(result, `flux-result.${options.outputFormat}`)}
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
                  Скачать изображение
                </button>
              </>
            )}
          </div>
        )}

        {loading && (
          <div style={{
            background: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)',
            border: '2px solid #d8b4fe',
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
                color: '#A78BFA',
                animation: 'spin 1s linear infinite'
              }} />
              <h4 style={{
                fontSize: '18px',
                fontWeight: 'bold',
                color: '#6b21a8',
                margin: 0
              }}>
                Обработка изображения...
              </h4>
            </div>
            <p style={{
              fontSize: '15px',
              color: '#6b21a8',
              margin: 0,
              lineHeight: '1.6'
            }}>
              Пожалуйста, подождите. Обработка может занять до минуты.
            </p>
            <div style={{
              marginTop: '16px',
              height: '6px',
              background: '#e9d5ff',
              borderRadius: '3px',
              overflow: 'hidden'
            }}>
              <div style={{
                height: '100%',
                width: '100%',
                background: 'linear-gradient(90deg, #A78BFA, #8b5cf6, #A78BFA)',
                backgroundSize: '200% 100%',
                animation: 'progress 2s linear infinite'
              }} />
            </div>
          </div>
        )}

        <div style={{ marginBottom: '16px' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px',
            background: balance < servicePrice ? '#fef2f2' : '#f0fdf4',
            borderRadius: '12px',
            marginBottom: '16px',
            border: balance < servicePrice ? '2px solid #fca5a5' : '2px solid #86efac'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wallet style={{ width: '20px', height: '20px', color: balance < servicePrice ? '#dc2626' : '#16a34a' }} />
              <span style={{ fontWeight: '600', color: balance < servicePrice ? '#dc2626' : '#16a34a' }}>
                {loadingBalance ? 'Загрузка...' : `Ваш баланс: ${balance}₽`}
              </span>
            </div>
            <div style={{ fontWeight: '700', color: '#1f2937', fontSize: '16px' }}>
              Стоимость: {servicePrice}₽
            </div>
          </div>
        </div>

        {/* ✅ ИСПРАВЛЕНО: Две разные кнопки в зависимости от баланса */}
        {balance < servicePrice && !loadingBalance ? (
          <button
            onClick={handleGoToBalance}
            disabled={loading}
            style={{
              width: '100%',
              padding: '18px',
              background: loading 
                ? '#d1d5db' 
                : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '18px',
              fontWeight: 'bold',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s',
              boxShadow: loading ? 'none' : '0 4px 12px rgba(245,158,11,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(245,158,11,0.4)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading) {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(245,158,11,0.3)';
              }
            }}
          >
            <Wallet style={{ width: '20px', height: '20px' }} />
            Пополнить баланс
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={loading || files.length === 0 || !prompt.trim() || loadingBalance}
            style={{
              width: '100%',
              padding: '18px',
              background: (loading || files.length === 0 || !prompt.trim() || loadingBalance)
                ? '#d1d5db'
                : 'linear-gradient(135deg, #A78BFA 0%, #8b5cf6 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '18px',
              fontWeight: 'bold',
              cursor: (loading || files.length === 0 || !prompt.trim() || loadingBalance) ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s',
              boxShadow: (loading || files.length === 0 || !prompt.trim() || loadingBalance)
                ? 'none'
                : '0 4px 12px rgba(167,139,250,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}
            onMouseEnter={(e) => {
              if (!loading && files.length > 0 && prompt.trim() && !loadingBalance) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(167,139,250,0.4)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading && files.length > 0 && prompt.trim() && !loadingBalance) {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(167,139,250,0.3)';
              }
            }}
          >
            {loading ? (
              <>
                <Loader style={{ width: '20px', height: '20px', animation: 'spin 1s linear infinite' }} />
                Обработка...
              </>
            ) : (
              <>
                🚀 Обработать изображение
              </>
            )}
          </button>
        )}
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

export default FluxKontext;