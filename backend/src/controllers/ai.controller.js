const genApiService = require('../services/genapi.service');
const pricingService = require('../services/pricing.service');
const Transaction = require('../models/Transaction');
const bot = require('../telegram-bot');
const fs = require('fs');
const { startGeneration, checkStatus } = require('../services/generation.service');
const Generation = require('../models/Generation');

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
// controllers/ai.controller.js

class AIController {
  async klingElements(req, res) {
    let imagePaths = [];
    
    try {
      // validation...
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

      const pricing = pricingService.calculateKlingElements();
      const user = req.user;

      // SERVER-SIDE PROTECTION: do not allow if user already has an active generation
      const existingActive = await Generation.findOne({ userId: user._id, active: true });
      if (existingActive) {
        return res.status(409).json({ success: false, error: 'Active generation in progress' });
      }

      if (!user.hasBalance(pricing.totalCost)) {
        deleteFiles(imagePaths);
        return res.status(402).json({
          success: false,
          error: 'Insufficient balance',
          required: pricing.totalCost,
          current: user.balance
        });
      }

      // Create generation record FIRST (active=true) to reserve slot / prevent race
      let gen;
      try {
        gen = await startGeneration(user._id, prompt, 'kling-elements', req.files /* pass multer files */, {
          duration: parseInt(req.body.duration) || 5,
          aspectRatio: req.body.aspectRatio || '16:9',
          negativePrompt: req.body.negativePrompt || 'blur',
          translateInput: req.body.translateInput !== 'false'
        });
      } catch (createErr) {
        // duplicate active index race — no money withdrawn yet
        if (createErr && createErr.code === 11000) {
          return res.status(409).json({ success: false, error: 'Active generation already exists' });
        }
        throw createErr;
      }

      // Now deduct funds and create transaction. If deduction fails, mark generation failed and clear active
      try {
        const balanceBefore = user.balance;
        await user.deductBalance(pricing.totalCost);
        const balanceAfter = user.balance;

        await Transaction.createUsage(user._id, user.telegramId, pricing.totalCost, balanceAfter, balanceBefore, {
          service: 'kling-elements',
          cost: pricing.totalCost,
          inputFiles: imagePaths.length
        });
      } catch (deductErr) {
        console.error('Deduction failed after gen creation:', deductErr);
        // mark generation as failed and clear active
        await Generation.updateOne({ _id: gen._id }, { status: 'failed', error: 'payment_failed', active: false });
        return res.status(402).json({ success: false, error: 'Payment failed' });
      }

      // IMPORTANT: DO NOT delete files here — generation.service will remove them after processing
      res.json({ success: true, requestId: gen.requestId, pricing, balance: user.balance });

    } catch (error) {
      console.error('❌ Kling Elements Error:', error);
      if (imagePaths.length > 0) deleteFiles(imagePaths);
      res.status(error.status || 500).json({ success: false, error: error.message });
    }
  }

  async fluxKontext(req, res) {
    let imagePaths = [];
    try {
      // validation
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, error: 'At least 1 image required' });
      }

      const prompt = req.body.prompt;
      if (!prompt) {
        deleteFiles(req.files.map(f => f.path));
        return res.status(400).json({ success: false, error: 'Prompt is required' });
      }

      imagePaths = req.files.map(file => file.path);
      const pricing = pricingService.calculateFluxKontext();
      const user = req.user;

      // SERVER-SIDE PROTECTION: do not allow if user already has an active generation
      const existingActive = await Generation.findOne({ userId: user._id, active: true });
      if (existingActive) {
        return res.status(409).json({ success: false, error: 'Active generation in progress' });
      }

      // Check balance before creating generation (avoid reserving for insufficient funds)
      if (!user.hasBalance(pricing.totalCost)) {
        deleteFiles(imagePaths);
        return res.status(402).json({ success: false, error: 'Insufficient balance', required: pricing.totalCost, current: user.balance });
      }

      // Create generation record FIRST (active=true) to reserve slot / prevent race
      let gen;
      try {
        gen = await startGeneration(user._id, prompt, 'flux-kontext', req.files, {
          translateInput: req.body.translateInput !== 'false',
          model: req.body.model || process.env.FLUX_MODEL_MODE || 'pro',
          guidanceScale: parseFloat(req.body.guidanceScale) || 3.5,
          numImages: parseInt(req.body.numImages) || 1,
          outputFormat: req.body.outputFormat || 'jpeg',
          safetyTolerance: parseInt(req.body.safetyTolerance) || 6,
          aspectRatio: req.body.aspectRatio,
          isSync: req.body.isSync === 'true'
        });
      } catch (createErr) {
        if (createErr && createErr.code === 11000) {
          return res.status(409).json({ success: false, error: 'Active generation already exists' });
        }
        throw createErr;
      }

      // Now deduct funds and create transaction. If deduction fails, mark generation failed and clear active
      try {
        const balanceBefore = user.balance;
        await user.deductBalance(pricing.totalCost);
        const balanceAfter = user.balance;

        await Transaction.createUsage(user._id, user.telegramId, pricing.totalCost, balanceAfter, balanceBefore, {
          service: 'flux-kontext',
          cost: pricing.totalCost,
          inputFiles: imagePaths.length,
          outputFiles: parseInt(req.body.numImages) || 1
        });
      } catch (deductErr) {
        console.error('Deduction failed after gen creation:', deductErr);
        await Generation.updateOne({ _id: gen._id }, { status: 'failed', error: 'payment_failed', active: false });
        return res.status(402).json({ success: false, error: 'Payment failed' });
      }

      // IMPORTANT: DO NOT delete files here — generation.service will remove them after processing
      res.json({ success: true, requestId: gen.requestId, pricing, balance: user.balance });

    } catch (error) {
      console.error('❌ Flux Kontext Error:', error);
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

      const gen = await checkStatus(requestId);
      if (!gen) return res.status(404).json({ success: false, error: 'Not found' });

      res.json({
        success: true,
        status: gen.status,
        output: gen.outputUrl,
        requestId: gen.requestId,
        error: gen.error || null,
        notified: !!gen.notified,
        active: !!gen.active,
        genApiRequestId: gen.genApiRequestId || null
      });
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

  // NEW: вернуть последнюю (или активную) генерацию текущего пользователя
  async myGeneration(req, res) {
    try {
      const user = req.user;
      if (!user) return res.status(401).json({ success: false, error: 'Unauthorized' });

      // Сначала ищем active задачу, если нет — последнюю
      let gen = await Generation.findOne({ userId: user._id, active: true }).sort({ createdAt: -1 });
      if (!gen) {
        gen = await Generation.findOne({ userId: user._id }).sort({ createdAt: -1 });
      }

      if (!gen) {
        return res.json({ success: true, generation: null });
      }

      res.json({
        success: true,
        generation: {
          requestId: gen.requestId,
          status: gen.status,
          output: gen.outputUrl,
          notified: !!gen.notified,
          active: !!gen.active,
          createdAt: gen.createdAt,
          completedAt: gen.completedAt || null,
          genApiRequestId: gen.genApiRequestId || null
        }
      });
    } catch (err) {
      console.error('❌ myGeneration error:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  }

}

module.exports = new AIController();