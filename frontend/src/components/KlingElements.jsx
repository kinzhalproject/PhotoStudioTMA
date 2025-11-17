import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Upload,
  Video,
  Download,
  AlertCircle,
  CheckCircle,
  Loader,
  X,
  ImageIcon,
  Lightbulb,
  Wallet,
  RefreshCw,
} from 'lucide-react';
import apiService from '../services/api.service';
import generationGuard from '../utils/generationGuard'; // NEW (fixed path)
import { useInterval } from '../hooks/useInterval';

const KlingElements = ({ onBack, tg, onBalanceUpdate }) => {
  // === СОСТОЯНИЯ ===
  const [ui, setUi] = useState({ loading: false, error: null, result: null });
  const [payment, setPayment] = useState({
    balance: 0,
    loadingBalance: true,
    servicePrice: 135,
    isProcessing: false,
    pendingCost: 0,
    hasActiveGeneration: false,
    activeGenerationId: null,
  });
  const [form, setForm] = useState({ files: [], previews: [], prompt: '' });
  const [options] = useState({
    duration: 5,
    aspectRatio: '16:9',
    negativePrompt: 'blur, distort, and low quality',
    translateInput: true,
    model: 'standard',
  });

  // add UI banner state
  const [banner, setBanner] = useState(null); // null | { type:'info'|'warning', text: string }

  // === REFS + ВЫЧИСЛЯЕМЫЕ ===
  const availableBalance = payment.balance - payment.pendingCost;
  const paymentRef = useRef(payment);
  const reconnectProcessingRef = useRef(false);
  const hasRestoredRef = useRef(false);
  const userId = useMemo(() => window.Telegram?.WebApp?.initDataUnsafe?.user?.id, []);
  const SERVICE = 'kling-elements';

  // === ВОССТАНОВЛЕНИЕ ПРИ МОНТИРОВАНИИ ===
  useEffect(() => {
    if (hasRestoredRef.current) return;

    const active = generationGuard.getActiveGeneration(SERVICE);
    if (active && active.id && String(active.userId) === String(userId)) {
      setPayment(prev => ({ ...prev, activeGenerationId: active.id, hasActiveGeneration: true }));
      setBanner({ type: 'info', text: 'Генерация в процессе. Результат придёт в боте.' });
      hasRestoredRef.current = true;
      return;
    }

    // fallback: server-side
    (async () => {
      try {
        const resp = await apiService.get('/ai/my-generation');
        if (resp?.success && resp.generation) {
          const gen = resp.generation;
          if (gen.active) {
            generationGuard.acquireActiveGeneration(SERVICE, gen.requestId);
            setPayment(prev => ({ ...prev, hasActiveGeneration: true, activeGenerationId: gen.requestId }));
            setBanner({ type: 'info', text: 'У вас есть активная генерация — результат придёт в боте.' });
          } else if (gen.status === 'success' && !gen.notified) {
            setUi(u => ({ ...u, result: gen.output }));
            setPayment(prev => ({ ...prev, hasActiveGeneration: false, activeGenerationId: gen.requestId }));
            setBanner({ type: 'info', text: 'Результат готов — проверьте бот.' });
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
  useEffect(() => {
    const handleOnline = async () => {
      if (reconnectProcessingRef.current) return;
      reconnectProcessingRef.current = true;

      try {
        // ВСЕГДА загружаем актуальный баланс при восстановлении соединения
        await loadBalance();

        // Если есть активная генерация - проверяем её статус
        if (paymentRef.current.activeGenerationId) {
          try {
            const status = await apiService.checkStatus(paymentRef.current.activeGenerationId);

            if (status.success && status.output) {
              // Генерация завершена успешно
              setUi(prev => ({ ...prev, result: status.output, error: null }));
              setPayment(prev => ({
                ...prev,
                balance: status.balance ?? prev.balance,
                pendingCost: 0,
                hasActiveGeneration: false,
                activeGenerationId: null,
              }));
              generationGuard.clearActiveGeneration(SERVICE);
              onBalanceUpdate?.(0, status.balance);
              tg?.showAlert?.('Результат восстановлен!');
            } else if (status.status === 'failed') {
              // Генерация провалилась
              setUi(prev => ({ ...prev, error: 'Генерация не удалась', result: null }));
              setPayment(prev => ({
                ...prev,
                pendingCost: 0,
                activeGenerationId: null,
                hasActiveGeneration: false
              }));
              generationGuard.clearActiveGeneration(SERVICE);

              // Загружаем актуальный баланс (возможен возврат средств)
              await loadBalance();
            } else if (status.status === 'processing' || status.status === 'pending') {
              // Генерация всё ещё идёт
              tg?.showAlert?.('Генерация продолжается. Ожидайте результат.');
            }
          } catch (statusErr) {
            console.warn('Ошибка проверки статуса:', statusErr);
            // Оставляем состояние как есть, поллинг продолжит проверять
          }
        } else if (paymentRef.current.hasActiveGeneration) {
          // Есть флаг активной генерации, но нет ID - аномалия
          console.warn('Обнаружена активная генерация без ID - сброс состояния');
          setPayment(prev => ({
            ...prev,
            hasActiveGeneration: false,
            pendingCost: 0,
          }));
        }
      } catch (err) {
        console.warn('Reconnect ошибка:', err);
      } finally {
        setTimeout(() => {
          reconnectProcessingRef.current = false;
        }, 3000);
      }
    };

    const handleOffline = () => {
      if (paymentRef.current.hasActiveGeneration && tg?.showAlert) {
        tg.showAlert('Интернет соединение потеряно.\n\nГенерация продолжится на сервере.');
      }
    };

    // Initial online check — если монтируются в оффлайне, синхронизируем состояние сразу
    if (!navigator.onLine) {
      // помечаем, что у клиента нет активного локального подключения (UI не будет пытаться немедленно стартовать новый процесс)
      setPayment(prev => ({ ...prev, hasActiveGeneration: false }));
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // === POLLING ===
  useInterval(() => {
    if (!payment.activeGenerationId || ui.result || ui.loading) return;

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
            tg?.showAlert?.('Видео готово! Результат отправлен в бот.');
          } else if (status.status === 'failed') {
            setUi(prev => ({ ...prev, error: 'Генерация не удалась' }));
            setPayment(prev => ({
              ...prev,
              pendingCost: 0,
              activeGenerationId: null,
              hasActiveGeneration: false
            }));
            generationGuard.clearActiveGeneration(SERVICE);

            // Загружаем актуальный баланс (возможен возврат средств при ошибке)
            loadBalance().catch(err => console.warn('Ошибка загрузки баланса:', err));
          }
        })
        .catch(err => {
          console.warn('Polling ошибка:', err);
          // При ошибке поллинга пробуем обновить баланс
          if (err.message?.includes('network') || err.message?.includes('timeout')) {
            loadBalance().catch(e => console.warn('Не удалось обновить баланс:', e));
          }
        });
  }, 7000);

  // === ЗАГРУЗКА БАЛАНСА / ЦЕНЫ ===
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
      if (response.success && response.services?.['kling-elements']) {
        setPayment(prev => ({
          ...prev,
          servicePrice: response.services['kling-elements'].price,
        }));
      }
    } catch (error) {
      console.error('Ошибка загрузки цен:', error);
    }
  };

  // === ВАЛИДАЦИЯ ===
  const validateFile = (file) => {
    const MAX_FILE_SIZE = 70 * 1024 * 1024;
    const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    if (file.size > MAX_FILE_SIZE) {
      return { valid: false, error: `Файл слишком большой (${(file.size / 1024 / 1024).toFixed(1)} МБ). Макс: 70 МБ` };
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return { valid: false, error: 'Формат не поддерживается. Только JPG, PNG, WEBP' };
    }
    return { valid: true };
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files).slice(0, 1);
    if (selectedFiles.length === 0) return;

    for (const file of selectedFiles) {
      const validation = validateFile(file);
      if (!validation.valid) {
        tg?.showAlert?.(validation.error) || alert(validation.error);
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

  // === ПРОВЕРКА СЕТИ ===
  const checkNetworkSpeed = async () => {
    try {
      if (navigator.connection) {
        const { effectiveType, downlink } = navigator.connection;
        if (['2g', 'slow-2g', '3g'].includes(effectiveType) || downlink < 1) return true;
      }

      const start = Date.now();
      await fetch(`${process.env.REACT_APP_API_URL}/api/pricing`, {
        method: 'HEAD',
        cache: 'no-cache',
      }).catch(() => {});
      const ping = Date.now() - start;

      return ping > 2000;
    } catch {
      return true;
    }
  };

  // === СКАЧИВАНИЕ ===
  const handleDownload = async (url, filename) => {
    try {
      if (window.Telegram?.WebApp?.downloadFile) {
        window.Telegram.WebApp.downloadFile(
            { url, file_name: filename || 'kling-video.mp4' },
            (accepted) => {
              if (accepted) tg?.showAlert?.('Файл скачивается!');
            }
        );
        return;
      }

      const response = await fetch(
          `${process.env.REACT_APP_API_URL}/ai/download-proxy?url=${encodeURIComponent(url)}`,
          { headers: { 'x-telegram-init-data': window.Telegram?.WebApp?.initData || '' } }
      );

      if (!response.ok) throw new Error('Ошибка прокси');

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename || 'kling-video.mp4';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Ошибка скачивания:', error);
      tg?.showAlert?.('Не удалось скачать. Откроем в новой вкладке...');
      setTimeout(() => {
        try { window.open(url, '_blank'); } catch {
          tg?.showAlert?.('Скачивание недоступно. Скопируйте ссылку.');
        }
      }, 1000);
    }
  };

  // === СБРОС ЗАВИСШЕЙ ГЕНЕРАЦИИ ===
  const handleResetGeneration = () => {
    if (tg?.showPopup) {
      tg.showPopup({
        title: 'Сбросить генерацию?',
        message: 'Это прервёт текущую задачу. Средства не вернутся, но можно начать новую генерацию.',
        buttons: [
          { id: 'reset', type: 'destructive', text: 'Сбросить' },
          { id: 'cancel', type: 'cancel', text: 'Отмена' },
        ],
      }, (btn) => {
        if (btn === 'reset') {
          setPayment(prev => ({
            ...prev,
            hasActiveGeneration: false,
            activeGenerationId: null,
            isProcessing: false,
            pendingCost: 0,
          }));
          setUi(prev => ({ ...prev, loading: false, error: null, result: null }));
          generationGuard.clearActiveGeneration(SERVICE, true);
          tg?.showAlert?.('Генерация сброшена. Можете начать новую.');
        }
      });
    } else {
      if (window.confirm('Сбросить текущую генерацию?\n\nСредства не вернутся.')) {
        setPayment(prev => ({
          ...prev,
          hasActiveGeneration: false,
          activeGenerationId: null,
          isProcessing: false,
          pendingCost: 0,
        }));
        setUi(prev => ({ ...prev, loading: false, error: null, result: null }));
        generationGuard.clearActiveGeneration(SERVICE, true);
        alert('Генерация сброшена.');
      }
    }
  };

  // === РУЧНОЕ ОБНОВЛЕНИЕ БАЛАНСА ===
  const handleRefreshBalance = async () => {
    try {
      await loadBalance();
      tg?.showAlert?.('Баланс обновлён');
    } catch (err) {
      tg?.showAlert?.('Не удалось обновить баланс. Проверьте соединение.');
    }
  };

  // === ГЕНЕРАЦИЯ ===
  const proceedWithGeneration = async () => {
    setPayment(prev => ({ ...prev, isProcessing: true, hasActiveGeneration: true }));
    setUi(prev => ({ ...prev, loading: true, error: null, result: null }));

    const previousBalance = payment.balance;
    const previousPendingCost = payment.pendingCost;

    // Оптимистично обновляем UI
    setPayment(prev => ({
      ...prev,
      balance: prev.balance - payment.servicePrice,
      pendingCost: prev.pendingCost + payment.servicePrice,
    }));
    onBalanceUpdate?.(-payment.servicePrice);

    // Флаг: была ли генерация реально запущена на сервере
    let generationStarted = false;

    const timeoutId = setTimeout(() => {
      if (paymentRef.current.isProcessing) {
        // При таймауте останавливаем UI-загрузку, но НЕ очищаем состояние
        setPayment(prev => ({ ...prev, isProcessing: false }));
        setUi(prev => ({
          ...prev,
          loading: false,
          error: 'Генерация продолжается на сервере. Результат придёт в бот.',
        }));
      }
    }, 300000);

    try {
      tg?.MainButton?.showProgress?.();

      // use safeStart wrapper to avoid overwriting other users' local slot
      const response = await generationGuard.safeStartKlingElements(apiService, form.files, form.prompt, options);

      if (response && response.success) {
        if (response.requestId) {
          generationGuard.acquireActiveGeneration(SERVICE, response.requestId);
          setPayment(prev => ({ ...prev, activeGenerationId: response.requestId }));
          generationStarted = true;
        }

        if (response.output) {
          // immediate result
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
          tg?.showAlert?.('Видео готово!');
        } else {
          // generation started on server
          tg?.showAlert?.('Генерация запущена! Результат будет отправлен в бот и Историю.');
        }
      } else {
        throw new Error(response?.error || response?.message || 'Ошибка генерации');
      }
    } catch (err) {
      console.error('Ошибка генерации:', err);
      const userMessage = err.message || 'Ошибка генерации';
      setUi(prev => ({ ...prev, error: userMessage }));

      // КЛЮЧЕВАЯ ЛОГИКА: проверяем, была ли генерация запущена
      if (generationStarted) {
        // Генерация УЖЕ ЗАПУЩЕНА на сервере!
        // Деньги списаны, результат придёт - НЕ ОТКАТЫВАЕМ баланс
        console.log('⚠️ Генерация запущена, но произошла ошибка связи. Результат придёт позже.');

        // Оставляем hasActiveGeneration = true для поллинга
        setPayment(prev => ({
          ...prev,
          hasActiveGeneration: true,
          pendingCost: payment.servicePrice,
        }));

        if (tg?.showPopup) {
          tg.showPopup({
            title: 'Генерация запущена',
            message: 'Запрос обработан сервером.\n\nРезультат придёт в Историю и бот через 2-5 минут.\n\nМожете закрыть страницу.',
            buttons: [{ id: 'ok', type: 'default', text: 'Понятно' }],
          });
        }
      } else {
        // Генерация НЕ была запущена - откатываем всё
        console.log('❌ Генерация не была запущена. Откатываем баланс.');

        // Пробуем загрузить актуальный баланс с сервера для надёжности
        try {
          await loadBalance();

          // Дополнительная проверка: изменился ли баланс на сервере?
          const serverBalanceChanged = paymentRef.current.balance < previousBalance;

          if (serverBalanceChanged) {
            // Странная ситуация: локально generationStarted=false, но сервер списал деньги
            console.warn('⚠️ Обнаружена рассинхронизация: сервер списал деньги, но requestId не был получен');
            setPayment(prev => ({
              ...prev,
              hasActiveGeneration: true,
              pendingCost: payment.servicePrice,
            }));

            if (tg?.showPopup) {
              tg.showPopup({
                title: 'Генерация запущена',
                message: 'Запрос был обработан.\n\nПроверьте результат в Истории через несколько минут.',
                buttons: [{ id: 'ok', type: 'default', text: 'Понятно' }],
              });
            }
          } else {
            // Сервер подтверждает: деньги НЕ списаны - откатываем локально
            setPayment(prev => ({
              ...prev,
              balance: previousBalance,
              pendingCost: previousPendingCost,
              hasActiveGeneration: false,
              activeGenerationId: null,
            }));
            onBalanceUpdate?.(payment.servicePrice);
            generationGuard.clearActiveGeneration(SERVICE);

            const isNetworkError = /timeout|network|fetch/i.test(err.message);
            if (tg?.showPopup) {
              tg.showPopup({
                title: isNetworkError ? 'Проблема с сетью' : 'Ошибка',
                message: isNetworkError
                    ? `${userMessage}\n\nДеньги не были списаны. Попробуйте ещё раз.`
                    : userMessage,
                buttons: [{ id: 'close', type: 'cancel', text: 'Закрыть' }],
              });
            }
          }
        } catch (balanceError) {
          // Не удалось загрузить баланс - критическая ситуация
          console.error('❌ Не удалось проверить баланс после ошибки:', balanceError);

          // Консервативный подход: считаем что генерация могла запуститься
          setPayment(prev => ({
            ...prev,
            hasActiveGeneration: true,
            pendingCost: payment.servicePrice,
          }));

          if (tg?.showPopup) {
            tg.showPopup({
              title: 'Нет соединения',
              message: 'Не удалось проверить статус.\n\nЕсли генерация запущена - результат придёт в бот.\n\nПроверьте Историю и баланс через несколько минут.',
              buttons: [{ id: 'ok', type: 'default', text: 'Понятно' }],
            });
          }
        }
      }
    } finally {
      clearTimeout(timeoutId);
      setUi(prev => ({ ...prev, loading: false }));
      setPayment(prev => ({ ...prev, isProcessing: false }));
      tg?.MainButton?.hideProgress?.();
    }
  };

  // Проверяем активные генерации более строго
  const handleSubmit = async () => {
    if (payment.hasActiveGeneration || payment.isProcessing || payment.activeGenerationId) {
      tg?.showAlert?.('Дождитесь завершения текущей генерации');
      return;
    }

    if (form.files.length === 0) {
      setUi(prev => ({ ...prev, error: 'Выберите изображение' }));
      return;
    }

    if (!form.prompt.trim()) {
      setUi(prev => ({ ...prev, error: 'Введите описание' }));
      return;
    }

    if (availableBalance < payment.servicePrice) {
      setUi(prev => ({
        ...prev,
        error: `Недостаточно средств. Нужно ${payment.servicePrice}₽`,
      }));
      return;
    }

    const shouldShowWarning = await checkNetworkSpeed();
    if (shouldShowWarning && tg?.showPopup) {
      tg.showPopup({
        title: 'Важная информация',
        message: 'Слабое соединение или VPN.\n\nГенерация займёт больше времени. Результат сохранится в "Истории".',
        buttons: [
          { id: 'continue', type: 'default', text: 'Продолжить' },
          { id: 'cancel', type: 'cancel', text: 'Отмена' },
        ],
      }, (btn) => {
        if (btn === 'continue') proceedWithGeneration();
      });
      return;
    }

    proceedWithGeneration();
  };

  const handleGoToBalance = () => {
    window.dispatchEvent(new CustomEvent('navigate-to-balance'));
  };

  // Render: show banner near top of component
  // inside JSX return put:
  /*
    {banner && (
      <div className={`banner banner-${banner.type}`}>
        {banner.text}
      </div>
    )}
  */

  // === JSX ===
  return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 100%)', paddingBottom: '100px' }}>
        {/* HEADER */}
        <div style={{ background: 'white', borderBottom: '1px solid #e5e7eb', padding: '16px 20px', position: 'sticky', top: 0, zIndex: 100, boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '24px', cursor: 'pointer', padding: '4px' }}>←</button>
            <div>
              <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Video style={{ width: '28px', height: '28px', color: '#FF6B6B' }} /> Оживить фото
              </h2>
              <p style={{ fontSize: '14px', color: '#6b7280', margin: '4px 0 0 36px' }}>Превратите фото в живое видео</p>
            </div>
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 20px' }}>
          {/* UPLOAD */}
          <div style={{ background: 'white', borderRadius: '16px', padding: '32px', boxShadow: '0 4px 6px rgba(0,0,0,0.07)', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <ImageIcon style={{ width: '24px', height: '24px', color: '#FF6B6B' }} />
              <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>Загрузите изображение</h3>
            </div>
            <label style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              border: '2px dashed #d1d5db', borderRadius: '12px', padding: '24px 12px',
              cursor: ui.loading ? 'not-allowed' : 'pointer', background: ui.loading ? '#f9fafb' : '#fafafa', opacity: ui.loading ? 0.6 : 1,
            }}>
              <input type="file" accept="image/*" onChange={handleFileChange} disabled={ui.loading} style={{ display: 'none' }} />
              <Upload style={{ width: '48px', height: '48px', color: '#A78BFA', marginBottom: '12px' }} />
              <span style={{ fontSize: '16px', fontWeight: '600', color: '#1f2937' }}>Выберите изображение</span>
              <span style={{ fontSize: '14px', color: '#6b7280' }}>Нажмите для выбора</span>
            </label>
            {form.previews.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '16px', marginTop: '24px' }}>
                  {form.previews.map((preview, i) => (
                      <div key={preview} style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', aspectRatio: '1' }}>
                        <img src={preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <button onClick={() => removeImage(i)} disabled={ui.loading} style={{
                          position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.7)', border: 'none', borderRadius: '50%', width: 28, height: 28,
                          display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                        }}>
                          <X style={{ width: '16px', height: '16px', color: 'white' }} />
                        </button>
                      </div>
                  ))}
                </div>
            )}
          </div>

          {/* PROMPT */}
          <div style={{ background: 'white', borderRadius: '16px', padding: '32px', boxShadow: '0 4px 6px rgba(0,0,0,0.07)', marginBottom: '24px' }}>
            <label style={{ fontSize: '16px', fontWeight: '600', color: '#1f2937', marginBottom: '12px', display: 'block' }}>Описание видео</label>
            <textarea
                value={form.prompt}
                onChange={e => setForm(prev => ({ ...prev, prompt: e.target.value }))}
                placeholder="Например: человек улыбается и машет рукой"
                disabled={ui.loading}
                rows={4}
                style={{ width: '100%', padding: '16px', fontFamily: 'inherit',  fontSize: '15px', border: '2px solid #e5e7eb', borderRadius: '12px', resize: 'vertical' }}
                onFocus={e => e.target.style.borderColor = '#FF6B6B'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
            />
          </div>

          {/* TIPS */}
          <div style={{ background: 'white', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 6px rgba(0,0,0,0.07)', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <Lightbulb style={{ width: '22px', height: '22px', color: '#f59e0b' }} />
              <h4 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>Советы</h4>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ padding: '14px 16px', background: '#fef3c7', borderLeft: '4px solid #f59e0b', borderRadius: '8px' }}>
                <p style={{ fontSize: '14px', color: '#78350f', margin: 0 }}>Опишите движение: "человек улыбается", "листья на ветру"</p>
              </div>
              <div style={{ padding: '14px 16px', background: '#f0fdf4', borderLeft: '4px solid #10b981', borderRadius: '8px' }}>
                <p style={{ fontSize: '14px', color: '#065f46', margin: 0 }}>Генерация: 2–5 минут. Результат придёт в бот даже если закроете страницу</p>
              </div>
              <div style={{ padding: '14px 16px', background: '#fef2f2', borderLeft: '4px solid #ef4444', borderRadius: '8px' }}>
                <p style={{ fontSize: '14px', color: '#991b1b', margin: 0 }}>Выключите VPN перед генерацией</p>
              </div>
            </div>
          </div>

          {/* ERROR */}
          {ui.error && (
              <div style={{ background: '#fee', border: '1px solid #fcc', borderRadius: '12px', padding: '16px 20px', marginBottom: '24px', display: 'flex', gap: '12px' }}>
                <AlertCircle style={{ width: '20px', height: '20px', color: '#dc2626' }} />
                <span style={{ color: '#dc2626', fontSize: '15px' }}>{ui.error}</span>
              </div>
          )}

          {/* RESULT */}
          {ui.result && (
              <div style={{ background: 'white', borderRadius: '16px', padding: '32px', boxShadow: '0 4px 6px rgba(0,0,0,0.07)', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                  <CheckCircle style={{ width: '24px', height: '24px', color: '#10b981' }} />
                  <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>Готово!</h3>
                </div>
                <div style={{ background: '#000', borderRadius: '12px', overflow: 'hidden', marginBottom: '20px' }}>
                  <video src={ui.result} controls playsInline style={{ width: '100%', maxHeight: '600px', display: 'block' }} />
                </div>
                <button onClick={() => handleDownload(ui.result, 'kling-video.mp4')} style={{
                  display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: 'white', padding: '14px 28px', borderRadius: '10px', border: 'none', fontWeight: '600', fontSize: '16px', cursor: 'pointer'
                }}>
                  <Download style={{ width: '20px', height: '20px' }} /> Скачать видео
                </button>
              </div>
          )}

          {/* ACTIVE GENERATION */}
          {payment.hasActiveGeneration && !ui.loading && (
              <div style={{ background: '#fefce8', border: '1px solid #f59e0b', borderRadius: '12px', padding: '16px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '10px' }}>
                  <div style={{ display: 'flex', gap: '10px', flex: 1 }}>
                    <Loader style={{ width: '18px', height: '18px', animation: 'spin 1s linear infinite', color: '#d97706', flexShrink: 0 }} />
                    <div>
                      <strong style={{ display: 'block', marginBottom: '4px' }}>Генерация на сервере...</strong>
                      <span style={{ fontSize: '14px', color: '#92400e' }}>
                Результат придёт в бот, даже если вы закроете приложение
                      </span>
                    </div>
                  </div>
                  {/*<button*/}
                  {/*    onClick={handleResetGeneration}*/}
                  {/*    style={{*/}
                  {/*      background: '#dc2626',*/}
                  {/*      color: 'white',*/}
                  {/*      border: 'none',*/}
                  {/*      borderRadius: '8px',*/}
                  {/*      padding: '8px 16px',*/}
                  {/*      fontSize: '13px',*/}
                  {/*      fontWeight: '600',*/}
                  {/*      cursor: 'pointer',*/}
                  {/*      whiteSpace: 'nowrap'*/}
                  {/*    }}*/}
                  {/*>*/}
                  {/*  Сбросить*/}
                  {/*</button>*/}
                </div>
              </div>
          )}

          {/* LOADING */}
          {ui.loading && (
              <div style={{ background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', border: '2px solid #93c5fd', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                  <Loader style={{ width: '24px', height: '24px', color: '#3b82f6', animation: 'spin 1s linear infinite' }} />
                  <h4 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1e40af', margin: 0 }}>Генерация видео...</h4>
                </div>
                <p style={{ fontSize: '15px', color: '#1e40af', margin: 0, lineHeight: '1.6' }}>
                  <strong>2–5 минут.</strong> Можете закрыть страницу - результат сохранится.
                </p>
                <div style={{ marginTop: '16px', height: '6px', background: '#bfdbfe', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: '100%', background: 'linear-gradient(90deg, #3b82f6, #8b5cf6, #3b82f6)', backgroundSize: '200% 100%', animation: 'progress 2s linear infinite' }} />
                </div>
              </div>
          )}

          {/* BALANCE */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px',
              background: availableBalance < payment.servicePrice ? '#fef2f2' : '#f0fdf4',
              borderRadius: '12px', marginBottom: '16px',
              border: availableBalance < payment.servicePrice ? '2px solid #fca5a5' : '2px solid #86efac'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                <Wallet style={{ width: '20px', height: '20px', color: availableBalance < payment.servicePrice ? '#dc2626' : '#16a34a' }} />
                <span style={{ fontWeight: '600', color: availableBalance < payment.servicePrice ? '#dc2626' : '#16a34a' }}>
                {payment.loadingBalance ? 'Загрузка...' : `Баланс: ${payment.balance}₽ (доступно: ${availableBalance}₽)`}
              </span>
              </div>
              {/*<button*/}
              {/*    onClick={handleRefreshBalance}*/}
              {/*    disabled={payment.loadingBalance}*/}
              {/*    style={{*/}
              {/*      background: 'transparent',*/}
              {/*      border: 'none',*/}
              {/*      cursor: payment.loadingBalance ? 'not-allowed' : 'pointer',*/}
              {/*      padding: '4px',*/}
              {/*      display: 'flex',*/}
              {/*      alignItems: 'center',*/}
              {/*      marginRight: '12px',*/}
              {/*      opacity: payment.loadingBalance ? 0.5 : 1*/}
              {/*    }}*/}
              {/*    title="Обновить баланс"*/}
              {/*>*/}
              {/*  <RefreshCw*/}
              {/*      style={{*/}
              {/*        width: '18px',*/}
              {/*        height: '18px',*/}
              {/*        color: '#6b7280',*/}
              {/*        animation: payment.loadingBalance ? 'spin 1s linear infinite' : 'none'*/}
              {/*      }}*/}
              {/*  />*/}
              {/*</button>*/}
              <div style={{ fontWeight: '700', color: '#1f2937', fontSize: '16px' }}>Стоимость: {payment.servicePrice}₽</div>
            </div>
          </div>

          {/* BUTTONS */}
          {availableBalance < payment.servicePrice && !payment.loadingBalance ? (
              <button onClick={handleGoToBalance} disabled={ui.loading || payment.isProcessing} style={{
                width: '100%', padding: '18px', background: ui.loading || payment.isProcessing ? '#d1d5db' : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                color: 'white', border: 'none', borderRadius: '12px', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px'
              }}>
                <Wallet style={{ width: '20px', height: '20px' }} /> Пополнить баланс
              </button>
          ) : (
              <button onClick={handleSubmit} disabled={
                  ui.loading ||
                  form.files.length === 0 ||
                  !form.prompt.trim() ||
                  payment.loadingBalance ||
                  payment.isProcessing ||
                  payment.hasActiveGeneration
              } style={{
                width: '100%', padding: '18px',
                background: (ui.loading || form.files.length === 0 || !form.prompt.trim() || payment.loadingBalance || payment.isProcessing || payment.hasActiveGeneration)
                    ? '#d1d5db' : 'linear-gradient(135deg, #A78BFA 0%, #8b5cf6 100%)',
                color: 'white', border: 'none', borderRadius: '12px', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px'
              }}>
                {ui.loading ? <> <Loader style={{ width: '20px', height: '20px', animation: 'spin 1s linear infinite' }} /> Обработка... </> : <> Обработать изображение </>}
              </button>
          )}
        </div>

        <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes progress { 0% { background-position: 0% 0%; } 100% { background-position: 200% 0%; } }
      `}</style>
      </div>
  );
};

export default KlingElements;