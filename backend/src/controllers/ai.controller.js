const genApiService = require('../services/genapi.service');
const pricingService = require('../services/pricing.service');
const Transaction = require('../models/Transaction');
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
      deleteFiles(imagePaths);

      res.json({ ...result, pricing, balance: user.balance });
    } catch (error) {
      console.error('❌ Kling Elements Error:', error);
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
      deleteFiles(imagePaths);

      res.json({ ...result, pricing, balance: user.balance });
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

      const result = await genApiService.checkStatus(requestId);
      res.json(result);
    } catch (error) {
      console.error('❌ Check Status Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new AIController();