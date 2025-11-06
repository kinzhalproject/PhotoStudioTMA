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
  const [servicePrice, setServicePrice] = useState(135);
  const [isProcessing, setIsProcessing] = useState(false); // Блокировка повторных запросов
  const [pendingCost, setPendingCost] = useState(0); // Отслеживание ожидающих платежей
  const [options] = useState({
    duration: 5,
    aspectRatio: '16:9',
    negativePrompt: 'blur, distort, and low quality',
    translateInput: true,
    model: 'standard'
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
      if (response.success && response.services && response.services['kling-elements']) {
        setServicePrice(response.services['kling-elements'].price);
        console.log('✅ Цена Kling Elements загружена:', response.services['kling-elements'].price);
      } else {
        console.warn('⚠️ Цена не найдена в ответе, используем fallback: 135₽');
        setServicePrice(135);
      }
    } catch (error) {
      console.error('❌ Ошибка загрузки цен, используем fallback 135₽:', error);
      setServicePrice(135);
    }
  };

  // ✅ ИСПРАВЛЕННАЯ handleFileChange - только валидация и выбор файлов
  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files).slice(0, 1);
    
    console.log('📱 Выбрано файлов:', selectedFiles.length);
    console.log('📱 Файлы:', selectedFiles.map(f => ({ name: f.name, type: f.type, size: f.size })));
    
    if (selectedFiles.length === 0) {
      console.warn('⚠️ Файлы не выбраны');
      return;
    }

    // ✅ БЕЗОПАСНОСТЬ: Валидация файлов на клиенте
    const MAX_FILE_SIZE = 70 * 1024 * 1024; // 70MB
    const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    
    for (const file of selectedFiles) {
      // Проверка размера
      if (file.size > MAX_FILE_SIZE) {
        const errorMsg = `❌ Файл "${file.name}" слишком большой (${(file.size / 1024 / 1024).toFixed(1)} МБ). Максимум: 70 МБ`;
        if (tg && tg.showAlert) {
          tg.showAlert(errorMsg);
        } else {
          alert(errorMsg);
        }
        return;
      }
      
      // Проверка типа
      if (!ALLOWED_TYPES.includes(file.type)) {
        const errorMsg = `❌ Неподдерживаемый формат файла "${file.name}". Разрешены только: JPG, PNG, WEBP`;
        if (tg && tg.showAlert) {
          tg.showAlert(errorMsg);
        } else {
          alert(errorMsg);
        }
        return;
      }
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

  const handleDownload = async (url, filename) => {
    try {
      if (window.Telegram?.WebApp?.downloadFile) {
        console.log('📱 Скачивание через Telegram API');
        
        window.Telegram.WebApp.downloadFile({
          url: url,
          file_name: filename || 'video.mp4'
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
      link.download = filename || 'video.mp4';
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

  const removeImage = (index) => {
    const newFiles = files.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    setFiles(newFiles);
    setPreviews(newPreviews);
  };

  // ✅ ИСПРАВЛЕННЫЙ handleSubmit
  const handleSubmit = async () => {
    if (files.length === 0) {
      setError('Пожалуйста, выберите хотя бы одно изображение');
      return;
    }

    if (!prompt.trim()) {
      setError('Пожалуйста, введите описание для видео');
      return;
    }

    // ✅ КРИТИЧНОЕ: Проверка баланса с учетом ожидающих платежей
    const availableBalance = balance - pendingCost;
    if (availableBalance < servicePrice) {
      setError(`Недостаточно средств. Требуется ${servicePrice}₽, доступно ${availableBalance}₽`);
      return;
    }

    // ✅ КРИТИЧНОЕ: Блокировка повторных запросов
    if (isProcessing) {
      console.warn('⚠️ Запрос уже в обработке, повторные клики игнорируются');
      return;
    }

    // 🔥 НОВОЕ: Умная проверка интернета и предупреждение только при слабом соединении
    const shouldShowWarning = await checkNetworkSpeed();
    
    if (shouldShowWarning && tg && tg.showPopup) {
      tg.showPopup({
        title: '⚠️ Важная информация',
        message: 'Обнаружено слабое интернет-соединение или VPN.\n\nГенерация может занять больше времени. Все результаты сохраняются в "Истории" и будут отправлены в бот Telegram, даже если связь прервется.',
        buttons: [
          { id: 'continue', type: 'default', text: 'Понятно, продолжить' },
          { id: 'cancel', type: 'cancel', text: 'Отмена' }
        ]
      }, (buttonId) => {
        if (buttonId === 'continue') {
          proceedWithGeneration();
        }
      });
    } else {
      proceedWithGeneration();
    }
  };

  // 🔥 Проверка скорости интернета (возвращает true если нужно показать предупреждение)
  const checkNetworkSpeed = async () => {
    try {
      // Проверяем connection API если доступен
      if (navigator.connection) {
        const connection = navigator.connection;
        const effectiveType = connection.effectiveType; // '4g', '3g', '2g', 'slow-2g'
        const downlink = connection.downlink; // Мбит/с
        
        console.log('📡 Тип соединения:', effectiveType, 'Скорость:', downlink, 'Мбит/с');
        
        // Показываем предупреждение если 2g/3g или скорость < 1 Мбит/с
        if (effectiveType === '2g' || effectiveType === 'slow-2g' || effectiveType === '3g' || downlink < 1) {
          return true;
        }
      }
      
      // Дополнительная проверка - ping к серверу
      const startTime = Date.now();
      try {
        await fetch(`${process.env.REACT_APP_API_URL}/api/pricing`, { 
          method: 'HEAD',
          cache: 'no-cache'
        });
        const pingTime = Date.now() - startTime;
        
        console.log('⏱️ Ping до сервера:', pingTime, 'мс');
        
        // Если ping > 2000ms - показываем предупреждение
        if (pingTime > 2000) {
          return true;
        }
      } catch (err) {
        console.warn('⚠️ Не удалось проверить ping:', err);
        // Если не можем проверить - лучше показать предупреждение
        return true;
      }
      
      return false;
    } catch (err) {
      console.error('❌ Ошибка проверки сети:', err);
      return false; // Не показываем предупреждение если проверка не работает
    }
  };

  const proceedWithGeneration = async () => {
    setIsProcessing(true); // ✅ Блокируем обработку
    setLoading(true);
    setError(null);
    setResult(null);
    
    // ✅ Добавляем стоимость в очередь ожидающих платежей
    const newPendingCost = pendingCost + servicePrice;
    setPendingCost(newPendingCost);
    
    const previousBalance = balance;
    setBalance(prev => prev - servicePrice);
    
    if (onBalanceUpdate) {
      onBalanceUpdate(-servicePrice);
    }
    
    try {
      tg?.MainButton.showProgress();
      const response = await apiService.klingElements(files, prompt, options);
      
      if (response.success && response.output) {
        setResult(response.output);
        
        // ✅ КРИТИЧНОЕ: Обновляем баланс из ответа сервера (точное значение)
        if (response.balance !== undefined) {
          setBalance(response.balance);
          setPendingCost(0); // ✅ Очищаем очередь ожидающих платежей
          if (onBalanceUpdate) {
            onBalanceUpdate(0, response.balance);
          }
        }
        tg?.showAlert('✅ Видео успешно сгенерировано!\n\n📥 Не забудьте скачать результат.\n📜 Доступно в разделе "История".');
      } else {
        // Возвращаем баланс обратно при ошибке
        setBalance(previousBalance);
        setPendingCost(Math.max(0, newPendingCost - servicePrice)); // ✅ Уменьшаем очередь
        if (onBalanceUpdate) {
          onBalanceUpdate(servicePrice);
        }
        setError('Ошибка генерации видео');
      }
    } catch (err) {
      console.error('❌ Ошибка:', err);
      
      setBalance(previousBalance);
      setPendingCost(Math.max(0, newPendingCost - servicePrice)); // ✅ Уменьшаем очередь
      
      if (onBalanceUpdate) {
        onBalanceUpdate(servicePrice);
      }
      
      const errorMsg = err.response?.data?.error || err.message || 'Произошла ошибка при генерации';
      setError(errorMsg);
      
      if (err.response?.status === 402) {
        loadBalance();
        setPendingCost(0); // ✅ Очищаем очередь при ошибке баланса
        if (onBalanceUpdate) {
          onBalanceUpdate();
        }
      }
      
      // 🔥 НОВОЕ: При ошибке генерации предлагаем проверить историю
      const isNetworkError = err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT' || 
                            err.message.includes('timeout') || err.message.includes('network') ||
                            err.message.includes('Network Error');
      
      if (tg && tg.showPopup) {
        tg.showPopup({
          title: isNetworkError ? '⚠️ Проблема с сетью' : '❌ Ошибка генерации',
          message: isNetworkError 
            ? `${errorMsg}\n\nВозможно, результат уже готов! Проверьте раздел "История генераций" или бот Telegram.`
            : `${errorMsg}\n\nПроверьте "Историю генераций" - возможно там есть ваш результат.`,
          buttons: [
            { id: 'history', type: 'default', text: '📜 Открыть историю' },
            { id: 'close', type: 'cancel', text: 'Закрыть' }
          ]
        }, (buttonId) => {
          if (buttonId === 'history') {
            window.dispatchEvent(new CustomEvent('navigate-to-history'));
          }
        });
      } else {
        alert('❌ ' + errorMsg + '\n\nПроверьте раздел "История"');
      }
    } finally {
      setLoading(false);
      setIsProcessing(false); // ✅ Разблокируем обработку
      tg?.MainButton.hideProgress();
    }
  };

  const handleGoToBalance = () => {
    window.dispatchEvent(new CustomEvent('navigate-to-balance'));
  };

  // ✅ Вычисляем доступный баланс
  const availableBalance = balance - pendingCost;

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
              width: '48px',
              height: '48px',
              color: '#A78BFA',
              marginBottom: '12px'
            }} />
            <span style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#1f2937',
              marginBottom: '4px',
              textAlign: 'center'
            }}>
              Выберите изображение
            </span>
            <span style={{
              fontSize: '14px',
              color: '#6b7280',
              textAlign: 'center'
            }}>
              Нажмите для выбора из галереи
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
            background: availableBalance < servicePrice ? '#fef2f2' : '#f0fdf4', // ✅ ИСПРАВЛЕНО
            borderRadius: '12px',
            marginBottom: '16px',
            border: availableBalance < servicePrice ? '2px solid #fca5a5' : '2px solid #86efac' // ✅ ИСПРАВЛЕНО
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wallet style={{ width: '20px', height: '20px', color: availableBalance < servicePrice ? '#dc2626' : '#16a34a' }} />
              <span style={{ fontWeight: '600', color: availableBalance < servicePrice ? '#dc2626' : '#16a34a' }}>
                {loadingBalance ? 'Загрузка...' : `Ваш баланс: ${balance}₽ (доступно: ${availableBalance}₽)`}
              </span>
            </div>
            <div style={{ fontWeight: '700', color: '#1f2937', fontSize: '16px' }}>
              Стоимость: {servicePrice}₽
            </div>
          </div>
        </div>

        {/* ✅ ИСПРАВЛЕННЫЕ КНОПКИ */}
        {availableBalance < servicePrice && !loadingBalance ? (
          <button
            onClick={handleGoToBalance}
            disabled={loading || isProcessing}
            style={{
              width: '100%',
              padding: '18px',
              background: loading || isProcessing
                ? '#d1d5db' 
                : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '18px',
              fontWeight: 'bold',
              cursor: (loading || isProcessing) ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s',
              boxShadow: (loading || isProcessing) ? 'none' : '0 4px 12px rgba(245,158,11,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}
            onMouseEnter={(e) => {
              if (!loading && !isProcessing) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(245,158,11,0.4)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading && !isProcessing) {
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
            disabled={loading || files.length === 0 || !prompt.trim() || loadingBalance || isProcessing}
            style={{
              width: '100%',
              padding: '18px',
              background: (loading || files.length === 0 || !prompt.trim() || loadingBalance || isProcessing)
                ? '#d1d5db'
                : 'linear-gradient(135deg, #A78BFA 0%, #8b5cf6 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '18px',
              fontWeight: 'bold',
              cursor: (loading || files.length === 0 || !prompt.trim() || loadingBalance || isProcessing) ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s',
              boxShadow: (loading || files.length === 0 || !prompt.trim() || loadingBalance || isProcessing)
                ? 'none'
                : '0 4px 12px rgba(167,139,250,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}
            onMouseEnter={(e) => {
              if (!loading && files.length > 0 && prompt.trim() && !loadingBalance && !isProcessing) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(167,139,250,0.4)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading && files.length > 0 && prompt.trim() && !loadingBalance && !isProcessing) {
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

export default KlingElements;