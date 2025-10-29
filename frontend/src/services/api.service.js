import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;

class ApiService {
  constructor() {
    this.api = axios.create({
      baseURL: API_URL,  // URL уже содержит /api из .env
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
  }

  // Real ESRGAN - улучшение качества
  async realESRGAN(file, options = {}) {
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
  }

  // Kling Elements - генерация видео
  async klingElements(files, prompt, options = {}) {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('images', file);
    });
    
    formData.append('prompt', String(prompt));
    formData.append('duration', String(options.duration || 5));
    formData.append('aspectRatio', String(options.aspectRatio || '16:9'));
    formData.append('negativePrompt', String(options.negativePrompt || 'blur'));
    formData.append('translateInput', String(options.translateInput !== false));

    const response = await this.api.post('/ai/kling-elements', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  // Flux Kontext - редактирование изображений
  async fluxKontext(files, prompt, options = {}) {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('images', file);
    });
    
    formData.append('prompt', String(prompt));
    formData.append('translateInput', String(options.translateInput !== false));
    formData.append('model', String(options.model || 'max'));
    formData.append('guidanceScale', String(options.guidanceScale || 3.5));
    formData.append('numImages', String(options.numImages || 1));
    formData.append('outputFormat', String(options.outputFormat || 'jpeg'));
    formData.append('safetyTolerance', String(options.safetyTolerance || 6));
    
    if (options.aspectRatio) {
      formData.append('aspectRatio', String(options.aspectRatio));
    }
    
    if (options.isSync !== undefined) {
      formData.append('isSync', String(options.isSync));
    }

    const response = await this.api.post('/ai/flux-kontext', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  // Проверка статуса задачи
  async checkStatus(requestId) {
    const response = await this.api.get(`/ai/status/${requestId}`);
    return response.data;
  }

  // ========== USER API ==========
  
  // Получить профиль пользователя
  async getProfile() {
    const response = await this.api.get('/user/profile');
    return response.data;
  }

  // Получить баланс
  async getBalance() {
    const response = await this.api.get('/user/balance');
    return response.data;
  }

  // Пополнить баланс
  async topUpBalance(amount) {
    const response = await this.api.post('/user/balance/topup', { amount });
    return response.data;
  }

  // Получить историю транзакций
  async getTransactions(limit = 20, skip = 0) {
    const response = await this.api.get('/user/transactions', {
      params: { limit, skip }
    });
    return response.data;
  }

  // Получить статистику
  async getStats() {
    const response = await this.api.get('/user/stats');
    return response.data;
  }

  // ===== МЕТОДЫ ДЛЯ ПОЛУЧЕНИЯ ЦЕН =====

  // Получить прайс-лист всех AI услуг с бэкенда
  async getPriceList() {
    const response = await this.api.get('/pricing/services');
    return response.data;
  }

  // Получить пакеты пополнения баланса
  async getPaymentPackages() {
    const response = await this.api.get('/pricing/packages');
    return response.data;
  }

  // ===== МЕТОДЫ ДЛЯ ПЛАТЕЖЕЙ =====

  // Создать платеж и получить URL для оплаты
  async createPayment(amount, description) {
    const response = await this.api.post('/payment/create', { 
      amount, 
      description 
    });
    return response.data;
  }

  // Проверить статус платежа
  async checkPaymentStatus(paymentId) {
    const response = await this.api.get(`/payment/status/${paymentId}`);
    return response.data;
  }

  // Отменить платеж
  async cancelPayment(paymentId) {
    const response = await this.api.post(`/payment/cancel/${paymentId}`);
    return response.data;
  }

  // Получить историю платежей
  async getPaymentHistory(limit = 20, skip = 0) {
    const response = await this.api.get('/payment/history', {
      params: { limit, skip }
    });
    return response.data;
  }

  // ===== МЕТОДЫ ДЛЯ РАБОТЫ С ОТЗЫВАМИ =====

  // Получить публичные отзывы
  async getPublicReviews(params = {}) {
    const response = await this.api.get('/reviews/public', { params });
    return response.data;
  }

  // Получить средний рейтинг
  async getAverageRating(service) {
    const params = service ? { service } : {};
    const response = await this.api.get('/reviews/average-rating', { params });
    return response.data;
  }

  // Создать отзыв
  async createReview(reviewData) {
    const response = await this.api.post('/reviews', reviewData);
    return response.data;
  }

  // Получить мои отзывы
  async getMyReviews() {
    const response = await this.api.get('/reviews/my-reviews');
    return response.data;
  }

  // Удалить отзыв
  async deleteReview(reviewId) {
    const response = await this.api.delete(`/reviews/${reviewId}`);
    return response.data;
  }

  // Обновить отзыв
  async updateReview(reviewId, reviewData) {
    const response = await this.api.put(`/reviews/${reviewId}`, reviewData);
    return response.data;
  }

  // Toggle helpful (лайк)
  async toggleHelpful(reviewId) {
    const response = await this.api.post(`/reviews/${reviewId}/helpful`);
    return response.data;
  }

  // ===== МЕТОДЫ ДЛЯ РАБОТЫ С ПЛАТЕЖАМИ (YOOKASSA) =====

  // Создать платеж и получить URL для оплаты
  async createPayment(amount, description) {
    const response = await this.api.post('/payment/create', { 
      amount, 
      description 
    });
    return response.data;
  }

  // Проверить статус платежа
  async checkPaymentStatus(paymentId) {
    const response = await this.api.get(`/payment/status/${paymentId}`);
    return response.data;
  }

  // Отменить платеж
  async cancelPayment(paymentId) {
    const response = await this.api.post(`/payment/cancel/${paymentId}`);
    return response.data;
  }

  // Получить историю платежей
  async getPaymentHistory(limit = 20, skip = 0) {
    const response = await this.api.get('/payment/history', {
      params: { limit, skip }
    });
    return response.data;
  }

  // ===== ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ =====

  // Универсальный метод GET
  async get(endpoint, params = {}) {
    const response = await this.api.get(endpoint, { params });  
    return response.data;
  }

  // Универсальный метод POST
  async post(endpoint, data = {}) {
    const response = await this.api.post(endpoint, data);
    return response.data;
  }

  // Универсальный метод PUT
  async put(endpoint, data = {}) {
    const response = await this.api.put(endpoint, data);
    return response.data;
  }

  // Универсальный метод DELETE
  async delete(endpoint) {
    const response = await this.api.delete(endpoint);
    return response.data;
  }
}

const apiService = new ApiService();
export default apiService;