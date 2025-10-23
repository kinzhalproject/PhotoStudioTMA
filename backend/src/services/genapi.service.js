const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

class GenApiService {
  constructor() {
    this.apiKey = process.env.GENAPI_KEY;
    this.baseURL = 'https://api.gen-api.ru/api/v1';
  }

  // Утилита для удаления файлов
  deleteFiles(filePaths) {
    if (!filePaths) return;
    
    const paths = Array.isArray(filePaths) ? filePaths : [filePaths];
    paths.forEach(filePath => {
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log('🗑️ Сервис удалил файл:', filePath);
        }
      } catch (error) {
        console.error('⚠️ Ошибка удаления файла в сервисе:', filePath, error.message);
      }
    });
  }

  async realESRGAN(imagePath, options = {}) {
    try {
      const formData = new FormData();
      formData.append('image', fs.createReadStream(imagePath));
      formData.append('scale', String(options.scale || 2));
      formData.append('face', options.face ? '1' : '0');
      formData.append('model', options.model || 'RealESRGAN_x4plus');
      formData.append('is_sync', options.isSync ? '1' : '0');

      console.log('📤 Отправка в GenAPI Real-ESRGAN...');
      console.log('   Параметры:', {
        scale: options.scale || 2,
        face: options.face || false,
        model: options.model || 'RealESRGAN_x4plus',
        is_sync: options.isSync || false
      });

      const response = await axios.post(`${this.baseURL}/networks/real-esrgan`, formData, {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json'
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      });

      console.log('✅ Ответ от GenAPI Real-ESRGAN:', response.data);

      const requestId = response.data.request_id || response.data.id;
      if (!options.isSync && requestId && (response.data.status === 'starting' || response.data.status === 'processing')) {
        console.log(`⏳ Задача в обработке, используем long-polling для request_id: ${requestId}`);
        return await this.waitForResult(requestId, 60, 2000);
      }

      return this.handleResponse(response.data);
    } catch (error) {
      console.error('❌ GenAPI Real-ESRGAN Error:', error.response?.data || error.message);
      throw this.handleError(error);
    }
  }
  
  async klingElements(imagePaths, prompt, options = {}) {
    try {
      const formData = new FormData();
      
      // Добавляем файлы
      for (const imagePath of imagePaths) {
        formData.append('input_image_urls[]', fs.createReadStream(imagePath), {
          filename: imagePath.split('\\').pop(),
          contentType: 'image/jpeg'
        });
      }

      formData.append('prompt', prompt);
      formData.append('translate_input', '1');
      formData.append('duration', String(options.duration || 5));
      formData.append('aspect_ratio', options.aspectRatio || '16:9');
      formData.append('model', options.model || 'standard');
      
      if (options.negativePrompt) {
        formData.append('negative_prompt', options.negativePrompt);
      }

      console.log('📤 Отправка в GenAPI Kling Elements...');
      console.log('   Промпт:', prompt);
      console.log('   Изображений:', imagePaths.length);

      const response = await axios.post(
        `${this.baseURL}/networks/kling-elements`,
        formData,
        {
          headers: {
            ...formData.getHeaders(),
            'Authorization': `Bearer ${this.apiKey}`,
            'Accept': 'application/json'
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          timeout: 300000
        }
      );

      console.log('✅ Ответ от GenAPI:', response.data);

      if (response.data.request_id && (response.data.status === 'starting' || response.data.status === 'processing')) {
        console.log(`⏳ Задача в обработке, используем long-polling для request_id: ${response.data.request_id}`);
        return await this.waitForResult(response.data.request_id, 120, 5000);
      }

      return this.handleResponse(response.data);
    } catch (error) {
      console.error('❌ GenAPI Kling Error:', error.response?.data || error.message);
      throw this.handleError(error);
    }
  }

  async fluxKontext(imagePaths, prompt, options = {}) {
    try {
      const formData = new FormData();
      
      // Добавляем изображения
      for (const imagePath of imagePaths) {
        formData.append('images[]', fs.createReadStream(imagePath), {
          filename: imagePath.split('\\').pop(),
          contentType: 'image/jpeg'
        });
      }

      formData.append('prompt', String(prompt));
      
      const translateInput = options.translateInput === false || options.translateInput === '0' || options.translateInput === 'false' ? '0' : '1';
      formData.append('translate_input', translateInput);
      
      formData.append('model', String(options.model || process.env.FLUX_MODEL_MODE || 'pro'));
      formData.append('guidance_scale', String(options.guidanceScale || process.env.FLUX_MODEL_guidanceScale || 3.5));
      formData.append('num_images', String(options.numImages || 1));
      formData.append('output_format', String(options.outputFormat || 'jpeg'));
      formData.append('safety_tolerance', String(options.safetyTolerance || 6));
      
      if (options.aspectRatio) {
        formData.append('aspect_ratio', String(options.aspectRatio));
      }

      console.log('📤 Отправка в GenAPI Flux Kontext...');
      console.log('   Промпт:', prompt);
      console.log('   Изображений:', imagePaths.length);

      const response = await axios.post(
        `${this.baseURL}/networks/flux-kontext`,
        formData,
        {
          headers: {
            ...formData.getHeaders(),
            'Authorization': `Bearer ${this.apiKey}`,
            'Accept': 'application/json'
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          timeout: 300000
        }
      );

      console.log('✅ Ответ от GenAPI Flux Kontext:', response.data);

      const requestId = response.data.request_id || response.data.id;
      if (!options.isSync && requestId && (response.data.status === 'starting' || response.data.status === 'processing')) {
        console.log(`⏳ Задача в обработке, используем long-polling для request_id: ${requestId}`);
        return await this.waitForResult(requestId, 60, 3000);
      }

      return this.handleResponse(response.data);
    } catch (error) {
      console.error('❌ GenAPI Flux Kontext Error:', error.response?.data || error.message);
      throw this.handleError(error);
    }
  }

  async waitForResult(requestId, maxAttempts = 120, interval = 10000) {
    console.log(`⏳ Ожидание результата для request_id: ${requestId}`);
    console.log(`⏱️ Long-polling: проверяем каждые ${interval/1000} секунд (макс. ${maxAttempts} попыток)`);
    
    const initialDelay = interval < 5000 ? 1000 : 5000;
    console.log(`⏱️ Ждём ${initialDelay/1000} секунд перед первой проверкой...`);
    await new Promise(resolve => setTimeout(resolve, initialDelay));
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        if (attempt > 0) {
          await new Promise(resolve => setTimeout(resolve, interval));
        }

        const response = await axios.get(
          `${this.baseURL}/request/get/${requestId}`,
          {
            headers: {
              'Authorization': `Bearer ${this.apiKey}`,
              'Accept': 'application/json'
            }
          }
        );

        const status = response.data.status;
        console.log(`📊 Попытка ${attempt + 1}/${maxAttempts}, статус: ${status}`);

        if (status === 'success') {
          console.log('✅ Генерация завершена успешно!');
          return this.handleResponse(response.data);
        }

        if (status === 'failed' || status === 'error') {
          const errorMsg = response.data.result || response.data.error || 'Неизвестная ошибка';
          throw new Error(`Генерация не удалась: ${errorMsg}`);
        }

        if (status === 'processing' || status === 'starting') {
          continue;
        }

      } catch (error) {
        if (error.response?.status === 404 || error.response?.status === 500) {
          console.log(`⚠️ Временная ошибка (${error.response?.status}), продолжаем ждать... (попытка ${attempt + 1})`);
          continue;
        }
        throw error;
      }
    }

    throw new Error(`Превышено время ожидания (${maxAttempts * interval / 1000 / 60} минут). Проверьте результат на сайте GenAPI.`);
  }

  async checkStatus(requestId) {
    try {
      const response = await axios.get(`${this.baseURL}/request/get/${requestId}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json'
        }
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  handleResponse(data) {
    console.log('📋 Обработка ответа, статус:', data.status);
    console.log('📋 Полный ответ:', JSON.stringify(data, null, 2));
    
    if (data.status === 'success') {
      const output = data.result?.[0] || data.output;
      
      const result = {
        success: true,
        requestId: data.id || data.request_id,
        output: output,
        responseType: data.response_type,
        fullResponse: data.full_response
      };
      console.log('✅ Возвращаем результат:', result);
      return result;
    } else if (data.status === 'starting' || data.status === 'processing') {
      return {
        success: true,
        status: data.status,
        requestId: data.id || data.request_id,
        message: 'Задача в обработке',
        pollUrl: `/api/ai/status/${data.id || data.request_id}`
      };
    } else if (data.status === 'error' || data.status === 'failed') {
      throw new Error(data.error || data.message || 'Ошибка обработки');
    } else {
      throw new Error(`Неожиданный статус: ${data.status}`);
    }
  }

  handleError(error) {
    const status = error.response?.status;
    const data = error.response?.data;

    const errorMessages = {
      400: 'Некорректный запрос',
      401: 'Неверный API ключ',
      402: 'Недостаточно средств на балансе',
      404: 'Не найдено',
      419: 'Слишком много запросов',
      422: 'Ошибка валидации параметров',
      500: 'Внутренняя ошибка сервера GenAPI',
      503: 'Сервис временно недоступен'
    };

    let message = errorMessages[status] || 'Ошибка GenAPI';
    
    if (data?.error) {
      message = `${message}: ${data.error}`;
    } else if (data?.message) {
      message = `${message}: ${data.message}`;
    } else if (data?.errors_validation) {
      const validationErrors = Object.entries(data.errors_validation)
        .map(([field, errors]) => `${field}: ${errors.join(', ')}`)
        .join('; ');
      message = `${message}: ${validationErrors}`;
    }
    
    console.error('GenAPI Error:', {
      status,
      message,
      data,
      validation: data?.errors_validation
    });
    
    const err = new Error(message);
    err.status = status;
    err.details = data;
    
    return err;
  }
}

module.exports = new GenApiService();