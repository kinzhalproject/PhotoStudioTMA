const genApiService = require('../services/genapi.service');
const pricingService = require('../services/pricing.service');
const Transaction = require('../models/Transaction');
const bot = require('../telegram-bot');
const fs = require('fs');

// Helper function to delete files
const deleteFiles = (filePaths) => {
  if (!filePaths) return;
  const paths = Array.isArray(filePaths) ? filePaths : [filePaths];
  paths.forEach(filePath => {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log('✅ Deleted file:', filePath);
      }
    } catch (error) {
      console.error('❌ Error deleting file:', error.message);
    }
  });
};

class AIController {
  async klingElements(req, res) {
    let imagePaths = [];
    
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, error: 'At least 1 image required' });
      }

      const prompt = req.body.prompt;
      if (!prompt) {
        deleteFiles(req.files.map(f => f.path));
        return res.status(400).json({ success: false, error: 'Prompt is required' });
      }

      imagePaths = req.files.map(file => file.path);
      if (imagePaths.length > 4) {
        deleteFiles(imagePaths);
        return res.status(400).json({ success: false, error: 'Maximum 4 images' });
      }

      const durationNum = parseInt(req.body.duration) || 5;
      const pricing = pricingService.calculateKlingElements();

      const user = req.user;
      if (!user.hasBalance(pricing.totalCost)) {
        deleteFiles(imagePaths);
        return res.status(402).json({
          success: false,
          error: 'Insufficient balance',
          required: pricing.totalCost,
          current: user.balance
        });
      }

      const result = await genApiService.klingElements(imagePaths, prompt, {
        duration: durationNum,
        aspectRatio: req.body.aspectRatio || '16:9',
        negativePrompt: req.body.negativePrompt || 'blur',
        translateInput: req.body.translateInput !== 'false'
      });

      const balanceBefore = user.balance;
      await user.deductBalance(pricing.totalCost);
      const balanceAfter = user.balance;

      await Transaction.createUsage(user._id, user.telegramId, pricing.totalCost, balanceAfter, balanceBefore, {
        service: 'kling-elements',
        requestId: result.requestId,
        cost: pricing.totalCost,
        inputFiles: imagePaths.length
      });

      await user.incrementStats('kling-elements');
      
      // 🔥 ОТПРАВКА РЕЗУЛЬТАТА В TELEGRAM
      const resultUrl = result.output || result.fullResponse?.[0]?.url;
      if (resultUrl && user.telegramId) {
        try {
          await bot.sendMessage(
            user.telegramId,
            `✅ Ваше видео готово!\n\n🎬 ${prompt}\n\n📥 Скачать: ${resultUrl}`,
            {
              parse_mode: 'HTML',
              reply_markup: {
                inline_keyboard: [[
                  { text: '📥 Открыть видео', url: resultUrl }
                ]]
              }
            }
          );
          console.log(`✅ Результат отправлен в Telegram: ${user.telegramId}`);
        } catch (botError) {
          console.error('❌ Ошибка отправки в Telegram:', botError.message);
        }
      }

      deleteFiles(imagePaths);

      res.json({ 
        ...result, 
        pricing, 
        balance: user.balance
      });
    } catch (error) {
      console.error('❌ Kling Elements Error:', error);
      
      // 🔥 ОТПРАВКА ОШИБКИ В TELEGRAM
      if (req.user?.telegramId) {
        try {
          await bot.sendMessage(
            req.user.telegramId,
            `❌ Ошибка генерации видео\n\n${error.message || 'Не удалось выполнить запрос'}`,
            { parse_mode: 'HTML' }
          );
        } catch (botError) {
          console.error('❌ Ошибка отправки ошибки в Telegram:', botError.message);
        }
      }
      
      if (imagePaths.length > 0) deleteFiles(imagePaths);
      res.status(error.status || 500).json({ success: false, error: error.message });
    }
  }

  async fluxKontext(req, res) {
    let imagePaths = [];
    
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, error: 'At least 1 image required' });
      }

      const prompt = req.body.prompt;
      if (!prompt) {
        deleteFiles(req.files.map(f => f.path));
        return res.status(400).json({ success: false, error: 'Prompt is required' });
      }

      imagePaths = req.files.map(file => file.path);
      const numOutputImages = parseInt(req.body.numImages) || 1;
      
      const pricing = pricingService.calculateFluxKontext();

      const user = req.user;
      if (!user.hasBalance(pricing.totalCost)) {
        deleteFiles(imagePaths);
        return res.status(402).json({
          success: false,
          error: 'Insufficient balance',
          required: pricing.totalCost,
          current: user.balance
        });
      }

      const result = await genApiService.fluxKontext(imagePaths, prompt, {
        translateInput: req.body.translateInput !== 'false',
        model: req.body.model || process.env.FLUX_MODEL_MODE || 'pro',
        guidanceScale: parseFloat(req.body.guidanceScale) || 3.5,
        numImages: numOutputImages,
        outputFormat: req.body.outputFormat || 'jpeg',
        safetyTolerance: parseInt(req.body.safetyTolerance) || 6,
        aspectRatio: req.body.aspectRatio,
        isSync: req.body.isSync === 'true'
      });

      const balanceBefore = user.balance;
      await user.deductBalance(pricing.totalCost);
      const balanceAfter = user.balance;

      await Transaction.createUsage(user._id, user.telegramId, pricing.totalCost, balanceAfter, balanceBefore, {
        service: 'flux-kontext',
        requestId: result.requestId,
        cost: pricing.totalCost,
        inputFiles: imagePaths.length,
        outputFiles: numOutputImages
      });

      await user.incrementStats('flux-kontext');
      
      // 🔥 ОТПРАВКА РЕЗУЛЬТАТА В TELEGRAM
      const resultUrl = result.output || result.fullResponse?.[0]?.url;
      if (resultUrl && user.telegramId) {
        try {
          await bot.sendMessage(
            user.telegramId,
            `✅ Ваше изображение готово!\n\n🎨 ${prompt}\n\n📥 Скачать: ${resultUrl}`,
            {
              parse_mode: 'HTML',
              reply_markup: {
                inline_keyboard: [[
                  { text: '📥 Открыть изображение', url: resultUrl }
                ]]
              }
            }
          );
          console.log(`✅ Результат отправлен в Telegram: ${user.telegramId}`);
        } catch (botError) {
          console.error('❌ Ошибка отправки в Telegram:', botError.message);
        }
      }

      deleteFiles(imagePaths);

      res.json({ 
        ...result, 
        pricing, 
        balance: user.balance
      });
    } catch (error) {
      console.error('❌ Flux Kontext Error:', error);
      
      // 🔥 ОТПРАВКА ОШИБКИ В TELEGRAM
      if (req.user?.telegramId) {
        try {
          await bot.sendMessage(
            req.user.telegramId,
            `❌ Ошибка генерации изображения\n\n${error.message || 'Не удалось выполнить запрос'}`,
            { parse_mode: 'HTML' }
          );
        } catch (botError) {
          console.error('❌ Ошибка отправки ошибки в Telegram:', botError.message);
        }
      }
      
      if (imagePaths.length > 0) deleteFiles(imagePaths);
      res.status(error.status || 500).json({ success: false, error: error.message });
    }
  }

  async checkStatus(req, res) {
    try {
      const requestId = req.params.requestId;
      if (!requestId) {
        return res.status(400).json({ success: false, error: 'Request ID required' });
      }

      const result = await genApiService.checkStatus(requestId);
      res.json(result);
    } catch (error) {
      console.error('❌ Check Status Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  // ✅ НОВЫЙ МЕТОД: Прокси для скачивания файлов (решает CORS)
   async downloadProxy(req, res) {
    try {
      const { url } = req.query;
      
      if (!url) {
        return res.status(400).json({ success: false, error: 'URL is required' });
      }

      console.log('📥 Download proxy request for:', url);

      const axios = require('axios');
      
      // Скачиваем файл
      const response = await axios({
        method: 'GET',
        url: url,
        responseType: 'stream',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; TelegramBot/1.0)'
        }
      });

      // ✅ Определяем имя файла из URL или заголовков
      let filename = 'download';
      const contentDisposition = response.headers['content-disposition'];
      
      if (contentDisposition) {
        const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (match && match[1]) {
          filename = match[1].replace(/['"]/g, '');
        }
      } else {
        // Извлекаем имя из URL
        const urlParts = url.split('/');
        const urlFilename = urlParts[urlParts.length - 1];
        if (urlFilename) {
          filename = urlFilename.split('?')[0]; // Убираем query params
        }
      }

      // ✅ Устанавливаем правильные заголовки для скачивания
      const contentType = response.headers['content-type'] || 'application/octet-stream';
      
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Access-Control-Allow-Origin', '*'); // Для CORS
      res.setHeader('Access-Control-Allow-Methods', 'GET');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Cache-Control', 'no-cache');
      
      // Если есть Content-Length, передаем его
      if (response.headers['content-length']) {
        res.setHeader('Content-Length', response.headers['content-length']);
      }

      // ✅ Передаем поток напрямую
      response.data.pipe(res);

      // Обработка ошибок потока
      response.data.on('error', (error) => {
        console.error('❌ Stream error:', error);
        if (!res.headersSent) {
          res.status(500).json({ success: false, error: 'Stream error' });
        }
      });

    } catch (error) {
      console.error('❌ Download Proxy Error:', error.message);
      
      if (!res.headersSent) {
        res.status(500).json({ 
          success: false, 
          error: error.message || 'Download failed'
        });
      }
    }
  }
}

module.exports = new AIController();