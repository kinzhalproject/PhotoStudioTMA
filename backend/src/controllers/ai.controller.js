const genApiService = require('../services/genapi.service');
const fs = require('fs');
const path = require('path');

class AIController {
  // Утилита для удаления файлов
  deleteFiles(filePaths) {
    if (!filePaths) return;
    
    const paths = Array.isArray(filePaths) ? filePaths : [filePaths];
    paths.forEach(filePath => {
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log('🗑️ Удален файл:', filePath);
        }
      } catch (error) {
        console.error('⚠️ Ошибка удаления файла:', filePath, error.message);
      }
    });
  }

  // Real ESRGAN - улучшение качества
  async realESRGAN(req, res) {
    let filePath = null;
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'Файл изображения обязателен'
        });
      }

      filePath = req.file.path;

      const options = {
        scale: parseInt(req.body.scale) || 2,
        face: req.body.face === 'true',
        model: req.body.model || 'RealESRGAN_x4plus'
      };

      console.log('🎨 Обработка Real ESRGAN:', filePath, options);

      const result = await genApiService.realESRGAN(filePath, options);

      // Удаляем загруженный файл после успешной обработки
      this.deleteFiles(filePath);

      res.json(result);
    } catch (error) {
      console.error('❌ Ошибка Real ESRGAN:', error);
      
      // Удаляем файл даже при ошибке
      if (filePath) {
        this.deleteFiles(filePath);
      }
      
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  // Kling Elements - генерация видео
  async klingElements(req, res) {
    let imagePaths = [];
    try {
      console.log('📥 Получен запрос Kling Elements');
      console.log('   Files:', req.files?.length || 0);
      console.log('   Body:', req.body);

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Необходимо загрузить хотя бы одно изображение'
        });
      }

      const { prompt, duration, aspectRatio, negativePrompt, translateInput } = req.body;

      if (!prompt) {
        // Удаляем файлы перед возвратом ошибки
        this.deleteFiles(req.files.map(f => f.path));
        return res.status(400).json({
          success: false,
          error: 'Промпт обязателен'
        });
      }

      imagePaths = req.files.map(file => file.path);

      if (imagePaths.length > 4) {
        // Удаляем файлы
        this.deleteFiles(imagePaths);
        return res.status(400).json({
          success: false,
          error: 'Максимум 4 изображения'
        });
      }

      console.log('🎬 Генерация Kling Elements');
      console.log('   Промпт:', prompt);
      console.log('   Изображений:', imagePaths.length);
      console.log('   Пути:', imagePaths);

      const result = await genApiService.klingElements(imagePaths, prompt, {
        duration: parseInt(duration) || 5,
        aspectRatio: aspectRatio || '16:9',
        negativePrompt: negativePrompt || 'blur, distort, and low quality',
        translateInput: translateInput !== 'false'
      });

      // Удаляем загруженные файлы после успешной обработки
      this.deleteFiles(imagePaths);

      res.json(result);
    } catch (error) {
      console.error('❌ Ошибка Kling Elements:', error.message);
      console.error('   Stack:', error.stack);
      
      // Удаляем файлы в случае ошибки
      if (imagePaths.length > 0) {
        this.deleteFiles(imagePaths);
      } else if (req.files) {
        this.deleteFiles(req.files.map(f => f.path));
      }
      
      res.status(error.status || 500).json({
        success: false,
        error: error.message,
        details: error.details
      });
    }
  }

  // Flux Kontext - редактирование изображений
  async fluxKontext(req, res) {
    let imagePaths = [];
    try {
      console.log('📥 Получен запрос Flux Kontext');
      console.log('   Files:', req.files?.length || 0);
      console.log('   Body:', req.body);

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Необходимо загрузить хотя бы одно изображение'
        });
      }

      const { 
        prompt, 
        translateInput, 
        model, 
        guidanceScale, 
        numImages, 
        outputFormat, 
        safetyTolerance,
        aspectRatio,
        isSync
      } = req.body;

      if (!prompt) {
        // Удаляем файлы перед возвратом ошибки
        this.deleteFiles(req.files.map(f => f.path));
        return res.status(400).json({
          success: false,
          error: 'Промпт обязателен'
        });
      }

      imagePaths = req.files.map(file => file.path);

      console.log('🎨 Обработка Flux Kontext');
      console.log('   Промпт:', prompt);
      console.log('   Изображений:', imagePaths.length);

      const result = await genApiService.fluxKontext(imagePaths, prompt, {
        translateInput: translateInput !== 'false',
        model: model || 'max',
        guidanceScale: parseFloat(guidanceScale) || 3.5,
        numImages: parseInt(numImages) || 1,
        outputFormat: outputFormat || 'jpeg',
        safetyTolerance: parseInt(safetyTolerance) || 6,
        aspectRatio: aspectRatio,
        isSync: isSync === 'true'
      });

      // Удаляем загруженные файлы после успешной обработки
      this.deleteFiles(imagePaths);

      res.json(result);
    } catch (error) {
      console.error('❌ Ошибка Flux Kontext:', error.message);
      
      // Удаляем файлы в случае ошибки
      if (imagePaths.length > 0) {
        this.deleteFiles(imagePaths);
      } else if (req.files) {
        this.deleteFiles(req.files.map(f => f.path));
      }
      
      res.status(error.status || 500).json({
        success: false,
        error: error.message,
        details: error.details
      });
    }
  }

  // Photo Restoration - УДАЛЕНО (VseGPT API больше не используется)
  /*
  async photoRestoration(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'Файл изображения обязателен'
        });
      }

      const prompt = req.body.prompt || 'Restore this photo';

      console.log('📸 Восстановление фото VseGPT:', req.file.path);

      const result = await vseGptService.photoRestoration(req.file.path, prompt);

      // Удаляем загруженный файл
      fs.unlinkSync(req.file.path);

      res.json(result);
    } catch (error) {
      console.error('❌ Ошибка Photo Restoration:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
  */

  // Проверка статуса задачи GenAPI
  async checkStatus(req, res) {
    try {
      const { requestId } = req.params;

      if (!requestId) {
        return res.status(400).json({
          success: false,
          error: 'Request ID обязателен'
        });
      }

      const result = await genApiService.checkStatus(requestId);
      res.json(result);
    } catch (error) {
      console.error('❌ Ошибка проверки статуса:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
}

module.exports = new AIController();