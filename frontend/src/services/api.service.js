import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;

class ApiService {
  constructor() {
    this.api = axios.create({
      baseURL: `${API_URL}/api/ai`,
      timeout: 300000, // 5 минут для обработки видео
    });

    // Добавляем interceptor для автоматической передачи Telegram initData
    this.api.interceptors.request.use((config) => {
      // Проверяем, доступен ли Telegram WebApp API
      if (window.Telegram?.WebApp?.initData) {
        config.headers['x-telegram-init-data'] = window.Telegram.WebApp.initData;
      }
      return config;
    }, (error) => {
      return Promise.reject(error);
    });
  }

  // Real ESRGAN - улучшение качества
  async realESRGAN(file, options = {}) {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('scale', options.scale || 2);
    formData.append('face', options.face || false);
    formData.append('model', options.model || 'RealESRGAN_x4plus');

    const response = await this.api.post('/real-esrgan', formData, {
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
    
    // Все параметры передаем как строки
    formData.append('prompt', String(prompt));
    formData.append('duration', String(options.duration || 5));
    formData.append('aspectRatio', String(options.aspectRatio || '16:9'));
    formData.append('negativePrompt', String(options.negativePrompt || 'blur, distort, and low quality'));
    formData.append('translateInput', String(options.translateInput !== false));
    formData.append('model', String(options.model || 'standard'));

    const response = await this.api.post('/kling-elements', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }


  // Flux Kontext - редактирование изображений
  async fluxKontext(files, prompt, options = {}) {
    const formData = new FormData();
    
    // Если files - массив, добавляем все файлы
    if (Array.isArray(files)) {
      files.forEach((file) => {
        formData.append('images', file);
      });
    } else {
      formData.append('images', files);
    }
    
    // Все параметры передаем как строки
    formData.append('prompt', String(prompt));
    formData.append('translateInput', String(options.translateInput !== false));
    formData.append('model', String(options.model || 'pro'));
    formData.append('guidanceScale', String(options.guidanceScale || 3.5));
    formData.append('numImages', String(options.numImages || 1));
    formData.append('outputFormat', String(options.outputFormat || 'jpeg'));
    formData.append('safetyTolerance', String(options.safetyTolerance || 6));
    
    if (options.aspectRatio) {
      formData.append('aspectRatio', String(options.aspectRatio));
    }
    
    formData.append('isSync', String(options.isSync || false));

    const response = await this.api.post('/flux-kontext', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  // Photo Restoration - восстановление фото
  async photoRestoration(file, prompt = 'Restore this photo') {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('prompt', prompt);

    const response = await this.api.post('/photo-restoration', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  // Проверка статуса задачи
  async checkStatus(requestId) {
    const response = await this.api.get(`/status/${requestId}`);
    return response.data;
  }
}

const apiService = new ApiService();
export default apiService;
