import axios from 'axios';
import generationGuard from '../utils/generationGuard'; // NEW (fixed path)

const API_URL = process.env.REACT_APP_API_URL;

class ApiService {
  constructor() {
    this.api = axios.create({
      baseURL: API_URL,
      timeout: 300000,
    });

    // Добавляем interceptor для автоматической передачи Telegram initData
    this.api.interceptors.request.use(
      (config) => {
        const tg = window.Telegram?.WebApp;
        if (tg && tg.initData) {
          config.headers['X-Telegram-Init-Data'] = tg.initData;
          console.log('📤 Отправка запроса с Telegram initData');
        } else {
          console.warn('⚠️ Telegram initData отсутствует');
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Interceptor для логирования ошибок
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response) {
          console.error('❌ Ошибка сервера:', error.response.status, error.response.data);
        } else if (error.code === 'ECONNABORTED') {
          console.error('⏰ Таймаут запроса:', error);
        } else if (error.code === 'ERR_NETWORK') {
          console.error('❌ Ошибка сети:', error);
        }
        return Promise.reject(error);
      }
    );

    // Initialize generationGuard to inject client user id header and FormData field
    try {
      generationGuard.patchApiService(this); // NEW: injects X-Client-User-Id and FormData clientUserId
    } catch (e) {
      console.warn('generationGuard.patchApiService failed', e);
    }
  }

  // Обертка для всех запросов с повтором
  async _requestWithRetry(requestFn, retries = 2) {
    for (let i = 0; i <= retries; i++) {
      try {
        return await requestFn();
      } catch (error) {
        // Повторяем только при сетевых ошибках и таймаутах
        const shouldRetry = (error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED') && i < retries;
        
        if (!shouldRetry) {
          throw error;
        }
        
        // Ждем перед повтором (экспоненциальная задержка)
        const delay = Math.min(1000 * Math.pow(2, i), 5000);
        console.log(`🔄 Повторная попытка через ${delay}ms (попытка ${i + 2}/${retries + 1})`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  // Real ESRGAN - улучшение качества
  async realESRGAN(file, options = {}) {
    return this._requestWithRetry(async () => {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('scale', options.scale || 2);
      formData.append('face', options.face || false);
      formData.append('model', options.model || 'RealESRGAN_x4plus');

      const response = await this.api.post('/ai/real-esrgan', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    });
  }

  // Kling Elements - генерация видео
  async klingElements(files, prompt, options = {}) {
    return this._requestWithRetry(async () => {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append('images', file);
      });

      formData.append('prompt', String(prompt));
      // snake_case keys to match backend expectation
      formData.append('translate_input', String(options.translateInput !== false));
      formData.append('duration', String(options.duration || 5));
      formData.append('aspect_ratio', String(options.aspectRatio || '16:9'));
      formData.append('negative_prompt', String(options.negativePrompt || 'blur'));
      formData.append('model', String(options.model || 'standard'));

      const response = await this.api.post('/ai/kling-elements', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    });
  }

  // Flux Kontext - редактирование изображений
  async fluxKontext(files, prompt, options = {}) {
    return this._requestWithRetry(async () => {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append('images', file);
      });

      formData.append('prompt', String(prompt));
      // snake_case keys
      formData.append('translate_input', String(options.translateInput !== false));
      formData.append('model', String(options.model || 'max'));
      formData.append('guidance_scale', String(options.guidanceScale || 3.5));
      formData.append('num_images', String(options.numImages || 1));
      formData.append('output_format', String(options.outputFormat || 'jpeg'));
      formData.append('safety_tolerance', String(options.safetyTolerance || 6));
      if (options.aspectRatio) formData.append('aspect_ratio', String(options.aspectRatio));
      if (options.isSync !== undefined) formData.append('is_sync', String(options.isSync));

      const response = await this.api.post('/ai/flux-kontext', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    });
  }

  // Проверка статуса задачи
  async checkStatus(requestId) {
    return this._requestWithRetry(async () => {
      const response = await this.api.get(`/ai/status/${requestId}`);
      return response.data;
    });
  }

  // ========== USER API ==========
  
  // Получить профиль пользователя
  async getProfile() {
    return this._requestWithRetry(async () => {
      const response = await this.api.get('/user/profile');
      return response.data;
    });
  }

  // Получить баланс
  async getBalance() {
    return this._requestWithRetry(async () => {
      const response = await this.api.get('/user/balance');
      return response.data;
    });
  }

  // Пополнить баланс
  async topUpBalance(amount) {
    return this._requestWithRetry(async () => {
      const response = await this.api.post('/user/balance/topup', { amount });
      return response.data;
    });
  }

  // Получить историю транзакций
  async getTransactions(limit = 20, skip = 0) {
    return this._requestWithRetry(async () => {
      const response = await this.api.get('/user/transactions', {
        params: { limit, skip }
      });
      return response.data;
    });
  }

  // Получить статистику
  async getStats() {
    return this._requestWithRetry(async () => {
      const response = await this.api.get('/user/stats');
      return response.data;
    });
  }

  // ===== МЕТОДЫ ДЛЯ ПОЛУЧЕНИЯ ЦЕН =====

  // Получить прайс-лист всех AI услуг с бэкенда
  async getPriceList() {
    return this._requestWithRetry(async () => {
      const response = await this.api.get('/pricing/services', {
        timeout: 10000 // 10 секунд таймаут
      });
      return response.data;
    }, 3); // 3 попытки
  }

  // Получить пакеты пополнения баланса
  async getPaymentPackages() {
    return this._requestWithRetry(async () => {
      const response = await this.api.get('/pricing/packages', {
        timeout: 10000 // 10 секунд таймаут для критичных запросов
      });
      return response.data;
    }, 3); // 3 попытки вместо 2
  }

  // ===== МЕТОДЫ ДЛЯ ПЛАТЕЖЕЙ =====

  // Создать платеж и получить URL для оплаты
  async createPayment(amount, description) {
    return this._requestWithRetry(async () => {
      const response = await this.api.post('/payment/create', { 
        amount, 
        description 
      });
      return response.data;
    });
  }

  // Проверить статус платежа
  async checkPaymentStatus(paymentId) {
    return this._requestWithRetry(async () => {
      const response = await this.api.get(`/payment/status/${paymentId}`);
      return response.data;
    });
  }

  // Отменить платеж
  async cancelPayment(paymentId) {
    return this._requestWithRetry(async () => {
      const response = await this.api.post(`/payment/cancel/${paymentId}`);
      return response.data;
    });
  }

  // Получить историю платежей
  async getPaymentHistory(limit = 20, skip = 0) {
    return this._requestWithRetry(async () => {
      const response = await this.api.get('/payment/history', {
        params: { limit, skip }
      });
      return response.data;
    });
  }

  // ===== МЕТОДЫ ДЛЯ РАБОТЫ С ОТЗЫВАМИ =====
  // Получить публичные отзывы
  async getPublicReviews(params = {}) {
    return this._requestWithRetry(async () => {
      const response = await this.api.get('/reviews/public', { params });
      return response.data;
    });
  }
  // Создать отзыв
  async createReview(reviewData) {
    return this._requestWithRetry(async () => {
      const response = await this.api.post('/reviews', reviewData);
      return response.data;
    });
  }

  // Удалить отзыв
  async deleteReview(reviewId) {
    return this._requestWithRetry(async () => {
      const response = await this.api.delete(`/reviews/${reviewId}`);
      return response.data;
    });
  }

  // Обновить отзыв
  async updateReview(reviewId, reviewData) {
    return this._requestWithRetry(async () => {
      const response = await this.api.put(`/reviews/${reviewId}`, reviewData);
      return response.data;
    });
  }

  // ===== МЕТОДЫ ДЛЯ АДМИНИСТРАТОРА =====
  // Получить статистику администратора
  async getAdminStats() {
    return this._requestWithRetry(async () => {
      const response = await this.api.get('/admin/stats');
      return response.data;
    });
  }

  // Отправить рассылку
  async sendBroadcast(broadcastData) {
    return this._requestWithRetry(async () => {
      const response = await this.api.post('/broadcast/send', broadcastData);
      return response.data;
    });
  }

  // Отправить сообщение одному пользователю
  async sendToUser(telegramId, message) {
    return this._requestWithRetry(async () => {
      const response = await this.api.post('/broadcast/send-to-user', {
        telegramId,
        message
      });
      return response.data;
    });
  }

  // ===== ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ =====

  // Универсальный метод GET
  async get(endpoint, params = {}) {
    return this._requestWithRetry(async () => {
      const response = await this.api.get(endpoint, { params });  
      return response.data;
    });
  }

  // Универсальный метод POST
  async post(endpoint, data = {}) {
    return this._requestWithRetry(async () => {
      const response = await this.api.post(endpoint, data);
      return response.data;
    });
  }

  // Универсальный метод PUT
  async put(endpoint, data = {}) {
    return this._requestWithRetry(async () => {
      const response = await this.api.put(endpoint, data);
      return response.data;
    });
  }

  // Универсальный метод DELETE
  async delete(endpoint) {
    return this._requestWithRetry(async () => {
      const response = await this.api.delete(endpoint);
      return response.data;
    });
  }
}

const apiService = new ApiService();
export default apiService;