import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Upload,
  Image as ImageIcon,
  Download,
  AlertCircle,
  CheckCircle,
  Loader,
  X,
  Lightbulb,
  Wand2,
  Wallet,
} from 'lucide-react';
import apiService from '../services/api.service';
import generationGuard from '../utils/generationGuard'; // NEW (fixed path)
import { useInterval } from '../hooks/useInterval';

const FluxKontext = ({ onBack, tg, onBalanceUpdate }) => {
  // === СОСТОЯНИЯ ===
  const [ui, setUi] = useState({
    loading: false,
    error: null,
    result: null,
  });

  const [payment, setPayment] = useState({
    balance: 0,
    loadingBalance: true,
    servicePrice: 65,
    isProcessing: false,
    // pendingCost: 0,
    hasActiveGeneration: false,
    activeGenerationId: null,
  });

  const [form, setForm] = useState({
    files: [],
    previews: [],
    prompt: '',
  });

  const [options] = useState({
    model: 'pro',
    guidanceScale: 3.5,
    numImages: 1,
    outputFormat: 'jpeg',
    safetyTolerance: 6,
    aspectRatio: '',
    translateInput: true,
    isSync: false,
  });

  const [banner, setBanner] = useState(null);
  const SERVICE = 'flux-kontext';

  // === ВЫЧИСЛЯЕМЫЕ ЗНАЧЕНИЯ ===
  const availableBalance = payment.balance;
  const paymentRef = useRef(payment);
  const hasRestoredRef = useRef(false);
  const userId = useMemo(() => window.Telegram?.WebApp?.initDataUnsafe?.user?.id, []);

  // === ВОССТАНОВЛЕНИЕ ПРИ МОНТИРОВАНИИ ===
  useEffect(() => {
    if (hasRestoredRef.current) return;
    // Try restore from generationGuard (owns namespaced key)
    const active = generationGuard.getActiveGeneration(SERVICE);
    if (active && active.id && String(active.userId) === String(userId)) {
      setPayment(prev => ({ ...prev, activeGenerationId: active.id, hasActiveGeneration: true }));
      setBanner({ type: 'info', text: 'Генерация в процессе. Результат придёт в боте.' });
      hasRestoredRef.current = true;
      return;
    }
    // Fallback to server-side last generation
    (async () => {
      try {
        const resp = await apiService.get('/ai/my-generation');
        if (resp?.success && resp.generation) {
          const gen = resp.generation;
          if (gen.active) {
            generationGuard.acquireActiveGeneration(SERVICE, gen.requestId);
            setPayment(prev => ({ ...prev, activeGenerationId: gen.requestId, hasActiveGeneration: true }));
            setBanner({ type: 'info', text: 'У вас есть активная генерация — результат придёт в боте.' });
          } else if (gen.status === 'success' && !gen.notified) {
            setPayment(prev => ({ ...prev, activeGenerationId: gen.requestId, hasActiveGeneration: false }));
            setBanner({ type: 'info', text: 'Результат готов — посмотрите его в боте.' });
          }
        }
      } catch (e) {
        // ignore
      } finally {
        hasRestoredRef.current = true;
      }
    })();
  }, [userId]);

  // === ОЧИСТКА ПРИ РАЗМОНТИРОВАНИИ ===
  useEffect(() => {
    return () => {
      if (!payment.hasActiveGeneration && !payment.activeGenerationId) {
        generationGuard.clearActiveGeneration(SERVICE);
      }
    };
  }, [payment.hasActiveGeneration, payment.activeGenerationId]);

  // === СИНХРОНИЗАЦИЯ REF ===
  useEffect(() => {
    paymentRef.current = payment;
  }, [payment]);

  // === ЗАГРУЗКА ДАННЫХ ===
  useEffect(() => {
    loadBalance();
    loadServicePrice();
  }, []);

  // === ОНЛАЙН/ОФФЛАЙН ===
  const reconnectProcessingRef = useRef(false);
  useEffect(() => {
    const handleOnline = async () => {
      if (reconnectProcessingRef.current) return;
      reconnectProcessingRef.current = true;

      try {
        await loadBalance();

        if (paymentRef.current.activeGenerationId) {
          const status = await apiService.checkStatus(paymentRef.current.activeGenerationId);
          if (status.success && status.output) {
            setUi(prev => ({ ...prev, result: status.output }));
            setPayment(prev => ({
              ...prev,
              balance: status.balance ?? prev.balance,
              pendingCost: 0,
              hasActiveGeneration: false,
              activeGenerationId: null,
            }));
            generationGuard.clearActiveGeneration(SERVICE);
            onBalanceUpdate?.(0, status.balance);
            tg?.showAlert('Результат восстановлен!');
          } else if (status.status === 'failed') {
            setUi(prev => ({ ...prev, error: 'Генерация не удалась' }));
            setPayment(prev => ({ ...prev, activeGenerationId: null, hasActiveGeneration: false }));
            generationGuard.clearActiveGeneration(SERVICE);
          }
        }
      } catch (err) {
        console.warn('Ошибка при reconnect:', err);
      } finally {
        setTimeout(() => {
          reconnectProcessingRef.current = false;
        }, 3000);
      }
    };

    const handleOffline = () => {
      if (paymentRef.current.hasActiveGeneration && tg?.showAlert) {
        tg.showAlert('Интернет соединение потеряно');
      }
    };

    if (!navigator.onLine) {
      // navigator.onLine (правильное имя)
      setPayment(prev => ({ ...prev, hasActiveGeneration: false }));
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [onBalanceUpdate, tg]);

  // === POLLING ===
  useInterval(() => {
    if (payment.activeGenerationId && !ui.result && !ui.loading) {
      apiService.checkStatus(payment.activeGenerationId)
          .then(status => {
            if (status.success && status.output) {
              setUi(prev => ({ ...prev, result: status.output }));
              setPayment(prev => ({
                ...prev,
                balance: status.balance ?? prev.balance,
                pendingCost: 0,
                hasActiveGeneration: false,
                activeGenerationId: null,
              }));
              generationGuard.clearActiveGeneration(SERVICE);
              onBalanceUpdate?.(0, status.balance);
              tg?.showAlert('Результат восстановлен через polling!');
            } else if (status.status === 'failed') {
              setUi(prev => ({ ...prev, error: 'Генерация не удалась' }));
              setPayment(prev => ({ ...prev, activeGenerationId: null, hasActiveGeneration: false }));
              generationGuard.clearActiveGeneration(SERVICE);
            }
          })
          .catch(err => console.warn('Polling ошибка:', err));
    }
  }, 7000);

  // === ЗАГРУЗКА БАЛАНСА И ЦЕНЫ ===
  const loadBalance = async () => {
    try {
      setPayment(prev => ({ ...prev, loadingBalance: true }));
      const response = await apiService.getBalance();
      if (response.success) {
        setPayment(prev => ({ ...prev, balance: response.balance }));
      }
    } catch (error) {
      console.error('Ошибка загрузки баланса:', error);
    } finally {
      setPayment(prev => ({ ...prev, loadingBalance: false }));
    }
  };

  const loadServicePrice = async () => {
    try {
      const response = await apiService.getPriceList();
      if (response.success && response.services?.['flux-kontext']) {
        setPayment(prev => ({
          ...prev,
          servicePrice: response.services['flux-kontext'].price,
        }));
      }
    } catch (error) {
      console.error('Ошибка загрузки цен, используем fallback 65₽:', error);
    }
  };

  // === ВАЛИДАЦИЯ ФАЙЛОВ ===
  const validateFile = (file) => {
    const MAX_FILE_SIZE = 70 * 1024 * 1024;
    const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    if (file.size > MAX_FILE_SIZE) {
      return {
        valid: false,
        error: `Файл "${file.name}" слишком большой (${(file.size / 1024 / 1024).toFixed(1)} МБ). Максимум: 70 МБ`,
      };
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return {
        valid: false,
        error: `Неподдерживаемый формат файла "${file.name}". Разрешены только: JPG, PNG, WEBP`,
      };
    }

    return { valid: true };
  };

  // === ОБРАБОТКА ФАЙЛОВ ===
  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files).slice(0, 1);

    if (selectedFiles.length === 0) return;

    for (const file of selectedFiles) {
      const validation = validateFile(file);
      if (!validation.valid) {
        tg?.showAlert ? tg.showAlert(validation.error) : alert(validation.error);
        return;
      }
    }

    setForm(prev => ({ ...prev, files: selectedFiles }));
    const newPreviews = selectedFiles.map(file => URL.createObjectURL(file));
    setForm(prev => ({ ...prev, previews: newPreviews }));
    setUi(prev => ({ ...prev, result: null, error: null }));
  };

  const removeImage = (index) => {
    setForm(prev => ({
      ...prev,
      files: prev.files.filter((_, i) => i !== index),
      previews: prev.previews.filter((_, i) => i !== index),
    }));
  };

  // === СКАЧИВАНИЕ ===
  const handleDownload = async (url, filename) => {
    try {
      if (window.Telegram?.WebApp?.downloadFile) {
        window.Telegram.WebApp.downloadFile(
            { url, file_name: filename || 'result.jpg' },
            (accepted) => {
              if (accepted) {
                tg?.showAlert?.('Файл скачивается!');
              }
            }
        );
        return;
      }

      const response = await fetch(
          `${process.env.REACT_APP_API_URL}/ai/download-proxy?url=${encodeURIComponent(url)}`,
          {
            headers: { 'x-telegram-init-data': window.Telegram?.WebApp?.initData || '' },
          }
      );

      if (!response.ok) throw new Error('Ошибка скачивания через прокси');

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename || 'result.jpg';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Ошибка скачивания:', error);
      tg?.showAlert?.('Не удалось скачать файл. Попробуем открыть в новой вкладке...');
      setTimeout(() => {
        try {
          window.open(url, '_blank');
        } catch (e) {
          tg?.showAlert?.('Скачивание недоступно. Скопируйте ссылку вручную.');
        }
      }, 1000);
    }
  };

  // === ПРОВЕРКА СЕТИ ===
  const checkNetworkSpeed = async () => {
    try {
      if (navigator.connection) {
        const { effectiveType, downlink } = navigator.connection;
        if (['2g', 'slow-2g', '3g'].includes(effectiveType) || downlink < 1) return true;
      }

      const startTime = Date.now();
      await fetch(`${process.env.REACT_APP_API_URL}/api/pricing`, {
        method: 'HEAD',
        cache: 'no-cache',
      });
      const pingTime = Date.now() - startTime;

      return pingTime > 2000;
    } catch {
      return true;
    }
  };

  // === ГЕНЕРАЦИЯ ===
  const proceedWithGeneration = async () => {
    setPayment(prev => ({ ...prev, isProcessing: true, hasActiveGeneration: true }));
    setUi(prev => ({ ...prev, loading: true, error: null, result: null }));

    const previousBalance = payment.balance;
    // optimistic update
    setPayment(prev => ({
      ...prev,
      balance: prev.balance - payment.servicePrice
    }))
    onBalanceUpdate?.(-payment.servicePrice);

    let generationStarted = false; // NEW: флаг как в Kling

    const timeoutId = setTimeout(() => {
      if (paymentRef.current.isProcessing || paymentRef.current.hasActiveGeneration) {
        setPayment(prev => ({ ...prev, isProcessing: false, hasActiveGeneration: false }));
        setUi(prev => ({ ...prev, loading: false, error: 'Время ожидания истекло' }));
      }
    }, 300000);

    try {
      tg?.MainButton.showProgress();

      // use safeStart wrapper
      const response = await generationGuard.safeStartFluxKontext(apiService, form.files, form.prompt, options);

      if (response && response.success) {
        // if server returned requestId — mark that generation was accepted
        if (response.requestId) {
          generationGuard.acquireActiveGeneration(SERVICE, response.requestId);
          const requestId = response.requestId;
          setPayment(prev => ({ ...prev, activeGenerationId: requestId }));
          generationStarted = true;
        }

        if (response.output) {
          setUi(prev => ({ ...prev, result: response.output }));
          if (response.balance !== undefined) {
            setPayment(prev => ({
              ...prev,
              balance: response.balance,
              pendingCost: 0,
              hasActiveGeneration: false,
              activeGenerationId: null,
            }));
            generationGuard.clearActiveGeneration(SERVICE, true);
            onBalanceUpdate?.(0, response.balance);
          }
          tg?.showAlert?.('Изображение успешно обработано!');
        }
      } else {
        throw new Error(response?.error || response?.message || 'Ошибка обработки изображения');
      }
    } catch (err) {
      const userMessage = err.response?.data?.error || err.message || 'Произошла ошибка при обработке';
      setUi(prev => ({ ...prev, error: userMessage }));

      if (generationStarted) {
        // Сервер принял задачу — не откатываем баланс
        setPayment(prev => ({
          ...prev,
          hasActiveGeneration: true,
        }));
        if (tg?.showPopup) {
          tg.showPopup({
            title: 'Генерация запущена',
            message: 'Запрос обработан сервером.\nРезультат придёт в Истории и бот, даже если вы закроете приложение.',
            buttons: [{ id: 'ok', type: 'default', text: 'Понятно' }],
          });
        }
      } else {
        // Генерация не стартовала — попробуем откатить / восстановить баланс
        try {
          await loadBalance();
          const serverBalanceChanged = paymentRef.current.balance < previousBalance;
          if (serverBalanceChanged) {
            // неожиданный случай — сервер списал деньги
            setPayment(prev => ({ ...prev, hasActiveGeneration: true }));
            if (tg?.showPopup) {
              tg.showPopup({
                title: 'Генерация запущена',
                message: 'Запрос, обработан сервером. Проверьте Историю и бот.',
                buttons: [{ id: 'ok', type: 'default', text: 'Понятно' }],
              });
            }
          } else {
            // баланс не изменился — откатываем локальный optimistic update
            setPayment(prev => ({
              ...prev,
              balance: previousBalance,
              hasActiveGeneration: false,
              activeGenerationId: null,
            }));
            onBalanceUpdate?.(payment.servicePrice);
            generationGuard.clearActiveGeneration(SERVICE);
            if (tg?.showPopup) {
              tg.showPopup({
                title: 'Ошибка',
                message: userMessage,
                buttons: [{ id: 'close', type: 'cancel', text: 'Закрыть' }],
              });
            }
          }
        } catch (balanceErr) {
          // если не удалось проверить баланс — пометить как возможную стартованную задачу
          setPayment(prev => ({ ...prev, hasActiveGeneration: true }));
          if (tg?.showPopup) {
            tg.showPopup({
              title: 'Нет соединения',
              message: 'Не удалось проверить баланс. Если генерация была принята — результат придёт в бот.',
              buttons: [{ id: 'ok', type: 'default', text: 'Понятно' }],
            });
          }
        }
      }
    } finally {
      clearTimeout(timeoutId);
      setUi(prev => ({ ...prev, loading: false }));
      setPayment(prev => ({ ...prev, isProcessing: false }));
      tg?.MainButton.hideProgress();
    }
  };

  const handleSubmit = async () => {
    if (payment.hasActiveGeneration) {
      tg?.showAlert?.('Дождитесь завершения генерации');
      return;
    }

    if (form.files.length === 0) {
      setUi(prev => ({ ...prev, error: 'Пожалуйста, выберите хотя бы одно изображение' }));
      return;
    }

    if (!form.prompt.trim()) {
      setUi(prev => ({ ...prev, error: 'Пожалуйста, введите промпт' }));
      return;
    }

    if (availableBalance < payment.servicePrice) {
      setUi(prev => ({
        ...prev,
        error: `Недостаточно средств. Требуется ${payment.servicePrice}₽, доступно ${availableBalance}₽`,
      }));
      return;
    }

    if (payment.isProcessing) return;

    const shouldShowWarning = await checkNetworkSpeed();
    if (shouldShowWarning && tg?.showPopup) {
      tg.showPopup({
        title: 'Важная информация',
        message: 'Обнаружено слабое интернет-соединение или VPN.\n\nГенерация может занять больше времени. Все результаты сохраняются в "Истории" и будут отправлены в бот Telegram, даже если связь прервется.',
        buttons: [
          { id: 'continue', type: 'default', text: 'Понятно, продолжить' },
          { id: 'cancel', type: 'cancel', text: 'Отмена' },
        ],
      }, (buttonId) => {
        if (buttonId === 'continue') proceedWithGeneration();
      });
      return;
    }

    proceedWithGeneration();
  };

  const handleGoToBalance = () => {
    window.dispatchEvent(new CustomEvent('navigate-to-balance'));
  };

  // === JSX ===
  return (
      <div style={{ minHeight: '100vh', background: '#080b14', paddingBottom: '100px' }}>
        {/* HEADER */}
        <div style={{ background: 'rgba(8,11,20,0.95)', borderBottom: '1px solid rgba(255,255,255,0.08)', padding: '16px 20px', position: 'sticky', top: 0, zIndex: 100, backdropFilter: 'blur(8px)' }}>
          <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button onClick={onBack} style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', color: '#f1f5f9', fontSize: '20px', cursor: 'pointer', padding: '6px 12px', borderRadius: '10px', lineHeight: 1 }}>←</button>
            <div>
              <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#f1f5f9', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Wand2 style={{ width: '26px', height: '26px', color: '#A78BFA' }} />
                Реставрация фото
              </h2>
              <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', margin: '3px 0 0 34px' }}>
                Восстановление и улучшение фотографий
              </p>
            </div>
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 20px' }}>
          {/* UPLOAD */}
          <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '28px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <ImageIcon style={{ width: '24px', height: '24px', color: '#A78BFA' }} />
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#f1f5f9', margin: 0 }}>Загрузите изображение</h3>
            </div>

            <label
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  border: '2px dashed rgba(255,255,255,0.12)', borderRadius: '12px', padding: '24px 12px',
                  cursor: ui.loading ? 'not-allowed' : 'pointer', transition: 'all 0.3s',
                  background: ui.loading ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.05)', opacity: ui.loading ? 0.6 : 1,
                }}
                onMouseEnter={e => { if (!ui.loading) { e.currentTarget.style.borderColor = '#A78BFA'; e.currentTarget.style.background = 'rgba(167,139,250,0.08)'; } }}
                onMouseLeave={e => { if (!ui.loading) { e.currentTarget.style.borderColor = '#d1d5db'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; } }}
            >
              <input type="file" accept="image/*" onChange={handleFileChange} disabled={ui.loading} style={{ display: 'none' }} />
              <Upload style={{ width: '48px', height: '48px', color: '#A78BFA', marginBottom: '12px' }} />
              <span style={{ fontSize: '15px', fontWeight: '600', color: '#f1f5f9', marginBottom: '4px', textAlign: 'center' }}>Выберите изображение</span>
              <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', textAlign: 'center' }}>Нажмите для выбора из галереи</span>
            </label>

            {form.previews.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '16px', marginTop: '24px' }}>
                  {form.previews.map((preview, index) => (
                      <div key={index} style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', aspectRatio: '1' }}>
                        <img src={preview} alt={`Preview ${index + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <button
                            onClick={() => removeImage(index)}
                            disabled={ui.loading}
                            style={{
                              position: 'absolute', top: '8px', right: '8px', background: 'rgba(0,0,0,0.7)', border: 'none',
                              borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center',
                              justifyContent: 'center', cursor: ui.loading ? 'not-allowed' : 'pointer', transition: 'all 0.2s', opacity: ui.loading ? 0.5 : 1,
                            }}
                            onMouseEnter={e => { if (!ui.loading) e.currentTarget.style.background = 'rgba(0,0,0,0.9)'; }}
                            onMouseLeave={e => { if (!ui.loading) e.currentTarget.style.background = 'rgba(0,0,0,0.7)'; }}
                        >
                          <X style={{ width: '16px', height: '16px', color: 'white' }} />
                        </button>
                      </div>
                  ))}
                </div>
            )}
          </div>

          {/* PROMPT */}
          <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '28px', marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '15px', fontWeight: '700', color: '#f1f5f9', marginBottom: '12px' }}>
              Описание (что изменить/добавить)
            </label>
            <textarea
                value={form.prompt}
                onChange={e => setForm(prev => ({ ...prev, prompt: e.target.value }))}
                placeholder="Например: Восстановить детали, добавить яркости, убрать царапины"
                disabled={ui.loading}
                rows={4}
                style={{
                  width: '100%', padding: '14px 16px', fontSize: '15px', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px',
                  resize: 'vertical', fontFamily: 'inherit', outline: 'none',
                  background: ui.loading ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)', color: '#f1f5f9', boxSizing: 'border-box',
                }}
                onFocus={e => e.target.style.borderColor = 'rgba(167,139,250,0.6)'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
            />
          </div>

          {/* TIPS */}
          <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '20px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <Lightbulb style={{ width: '22px', height: '22px', color: '#f59e0b' }} />
              <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9', margin: 0 }}>Советы для лучшего результата</h4>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ padding: '12px 14px', background: 'rgba(245,158,11,0.1)', borderLeft: '3px solid #f59e0b', borderRadius: '8px' }}>
                <p style={{ fontSize: '13px', color: 'rgba(253,230,138,0.9)', margin: 0, lineHeight: '1.6' }}>
                  Опишите, что нужно исправить или улучшить. Например: «восстановить поврежденные участки», «сделать цвета ярче»
                </p>
              </div>
              <div style={{ padding: '12px 14px', background: 'rgba(16,185,129,0.1)', borderLeft: '3px solid #10b981', borderRadius: '8px' }}>
                <p style={{ fontSize: '13px', color: 'rgba(110,231,183,0.9)', margin: 0, lineHeight: '1.6' }}>
                  Обработка занимает 30-60 секунд. Результат появится автоматически
                </p>
              </div>
              <div style={{ padding: '12px 14px', background: 'rgba(239,68,68,0.1)', borderLeft: '3px solid #ef4444', borderRadius: '8px' }}>
                <p style={{ fontSize: '13px', color: 'rgba(252,165,165,0.9)', margin: 0, lineHeight: '1.6' }}>
                  Перед генерацией обязательно выключите VPN
                </p>
              </div>
            </div>
          </div>

          {/* ERROR */}
          {ui.error && (
              <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '12px', padding: '16px 20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <AlertCircle style={{ width: '20px', height: '20px', color: '#dc2626', flexShrink: 0 }} />
                <span style={{ color: '#dc2626', fontSize: '15px' }}>{ui.error}</span>
              </div>
          )}

          {/* RESULT */}
          {ui.result && (
              <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '28px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                  <CheckCircle style={{ width: '24px', height: '24px', color: '#10b981' }} />
                  <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#f1f5f9', margin: 0 }}>Готово!</h3>
                </div>

                {Array.isArray(ui.result) ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                      {ui.result.map((img, index) => (
                          <div key={index} style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '16px', border: '1px solid rgba(255,255,255,0.08)' }}>
                            <div style={{ width: '100%', maxHeight: '400px', overflow: 'hidden', borderRadius: '8px', marginBottom: '12px', backgroundColor: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <img src={img} alt={`Result ${index + 1}`} style={{ width: '100%', height: 'auto', maxHeight: '400px', objectFit: 'contain' }} />
                            </div>
                            <button
                                onClick={() => handleDownload(img, `flux-result-${index + 1}.${options.outputFormat}`)}
                                style={{
                                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white',
                                  padding: '12px 20px', borderRadius: '8px', border: 'none', fontWeight: '600',
                                  fontSize: '14px', cursor: 'pointer', transition: 'all 0.3s', width: '100%',
                                  boxShadow: '0 2px 8px rgba(16,185,129,0.3)',
                                }}
                                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(16,185,129,0.4)'; }}
                                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(16,185,129,0.3)'; }}
                            >
                              <Download style={{ width: '16px', height: '16px' }} />
                              Скачать #{index + 1}
                            </button>
                          </div>
                      ))}
                    </div>
                ) : (
                    <>
                      <div style={{ width: '100%', maxHeight: '600px', overflow: 'hidden', borderRadius: '12px', marginBottom: '20px', backgroundColor: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.4)' }}>
                        <img src={ui.result} alt="Result" style={{ width: '100%', height: 'auto', maxHeight: '600px', objectFit: 'contain' }} />
                      </div>
                      <button
                          onClick={() => handleDownload(ui.result, `flux-result.${options.outputFormat}`)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: '8px',
                            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white',
                            padding: '14px 28px', borderRadius: '10px', border: 'none', fontWeight: '600',
                            fontSize: '16px', cursor: 'pointer', transition: 'all 0.3s',
                            boxShadow: '0 4px 12px rgba(16,185,129,0.3)',
                          }}
                          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 16px rgba(16,185,129,0.4)'; }}
                          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(16,185,129,0.3)'; }}
                      >
                        <Download style={{ width: '20px', height: '20px' }} />
                        Скачать изображение
                      </button>
                    </>
                )}
              </div>
          )}

          {/* ACTIVE GENERATION INFO */}
          {payment.hasActiveGeneration && !ui.loading && (
              <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '12px', padding: '16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Loader style={{ width: '18px', height: '18px', animation: 'spin 1s linear infinite', color: '#fbbf24' }} />
                <div>
                  <strong style={{ color: '#f1f5f9' }}>Генерация на сервере...</strong><br />
                  <span style={{ fontSize: '13px', color: 'rgba(253,230,138,0.75)' }}>
                Результат придёт в бот, даже если вы закроете приложение
              </span>
                </div>
              </div>
          )}

          {/* LOADING INFO */}
          {ui.loading && (
              <div style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(167,139,250,0.3)', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                  <Loader style={{ width: '24px', height: '24px', color: '#A78BFA', animation: 'spin 1s linear infinite' }} />
                  <h4 style={{ fontSize: '17px', fontWeight: '700', color: '#c4b5fd', margin: 0 }}>Обработка изображения...</h4>
                </div>
                <p style={{ fontSize: '14px', color: 'rgba(196,181,253,0.8)', margin: 0, lineHeight: '1.6' }}>
                  Пожалуйста, подождите. Обработка может занять до минуты.
                </p>
                  <div style={{ marginTop: '16px', height: '6px', background: 'rgba(167,139,250,0.2)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', width: '100%',
                    background: 'linear-gradient(90deg, #A78BFA, #8b5cf6, #A78BFA)',
                    backgroundSize: '200% 100%', animation: 'progress 2s linear infinite',
                  }} />
                </div>
              </div>
          )}

          {/* BALANCE */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '16px', background: availableBalance < payment.servicePrice ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
              borderRadius: '12px', marginBottom: '16px',
              border: availableBalance < payment.servicePrice ? '1px solid rgba(239,68,68,0.35)' : '1px solid rgba(16,185,129,0.35)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Wallet style={{ width: '20px', height: '20px', color: availableBalance < payment.servicePrice ? '#fca5a5' : '#6ee7b7' }} />
                <span style={{ fontWeight: '600', color: availableBalance < payment.servicePrice ? '#fca5a5' : '#6ee7b7' }}>
                {payment.loadingBalance ? 'Загрузка...' : `Ваш баланс: ${payment.balance}₽ (доступно: ${availableBalance}₽)`}
              </span>
              </div>
              <div style={{ fontWeight: '700', color: 'rgba(255,255,255,0.7)', fontSize: '15px' }}>
                Стоимость: {payment.servicePrice}₽
              </div>
            </div>
          </div>

          {/* BUTTONS */}
          {availableBalance < payment.servicePrice && !payment.loadingBalance ? (
              <button
                  onClick={handleGoToBalance}
                  disabled={ui.loading || payment.isProcessing}
                  style={{
                    width: '100%', padding: '18px',
                    background: ui.loading || payment.isProcessing ? '#d1d5db' : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: 'white', border: 'none', borderRadius: '12px', fontSize: '18px', fontWeight: 'bold',
                    cursor: (ui.loading || payment.isProcessing) ? 'not-allowed' : 'pointer', transition: 'all 0.3s',
                    boxShadow: (ui.loading || payment.isProcessing) ? 'none' : '0 4px 12px rgba(245,158,11,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                  }}
                  onMouseEnter={e => { if (!ui.loading && !payment.isProcessing) { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 16px rgba(245,158,11,0.4)'; } }}
                  onMouseLeave={e => { if (!ui.loading && !payment.isProcessing) { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(245,158,11,0.3)'; } }}
              >
                <Wallet style={{ width: '20px', height: '20px' }} />
                Пополнить баланс
              </button>
          ) : (
              <button
                  onClick={handleSubmit}
                  disabled={ui.loading || form.files.length === 0 || !form.prompt.trim() || payment.loadingBalance || payment.isProcessing || payment.hasActiveGeneration}
                  style={{
                    width: '100%', padding: '18px',
                    background: (ui.loading || form.files.length === 0 || !form.prompt.trim() || payment.loadingBalance || payment.isProcessing || payment.hasActiveGeneration)
                        ? '#d1d5db' : 'linear-gradient(135deg, #A78BFA 0%, #8b5cf6 100%)',
                    color: 'white', border: 'none', borderRadius: '12px', fontSize: '18px', fontWeight: 'bold',
                    cursor: (ui.loading || form.files.length === 0 || !form.prompt.trim() || payment.loadingBalance || payment.isProcessing) ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s',
                    boxShadow: (ui.loading || form.files.length === 0 || !form.prompt.trim() || payment.loadingBalance || payment.isProcessing)
                        ? 'none' : '0 4px 12px rgba(167,139,250,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                  }}
                  onMouseEnter={e => {
                    if (!ui.loading && form.files.length > 0 && form.prompt.trim() && !payment.loadingBalance && !payment.isProcessing) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 16px rgba(167,139,250,0.4)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (!ui.loading && form.files.length > 0 && form.prompt.trim() && !payment.loadingBalance && !payment.isProcessing) {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(167,139,250,0.3)';
                    }
                  }}
              >
                {ui.loading ? (
                    <>
                      <Loader style={{ width: '20px', height: '20px', animation: 'spin 1s linear infinite' }} />
                      Обработка...
                    </>
                ) : (
                    <>
                      Обработать изображение
                    </>
                )}
              </button>
          )}
        </div>

        {banner && (
            <div className={`banner banner-${banner.type}`} style={{ position: 'fixed', top: '0', left: '0', right: '0', zIndex: '2000', padding: '12px 20px', borderRadius: '0 0 12px 12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: banner.type === 'error' ? '#fee2e2' : '#e0f2fe', border: banner.type === 'error' ? '1px solid #f44336' : '1px solid #2196F3' }}>
              <span style={{ color: banner.type === 'error' ? '#d32f2f' : '#0d47a1', fontSize: '15px', fontWeight: '500' }}>{banner.text}</span>
              <button onClick={() => setBanner(null)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: '0 8px' }}>
                <X style={{ width: '16px', height: '16px' }} />
              </button>
            </div>
        )}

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