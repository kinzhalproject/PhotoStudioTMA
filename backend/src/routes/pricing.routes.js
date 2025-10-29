const express = require('express');
const router = express.Router();
const pricingService = require('../services/pricing.service');

/**
 * ✅ ПУБЛИЧНЫЙ ЭНДПОИНТ: Получить прайс-лист всех услуг
 * GET /api/pricing/services
 * 
 * Возвращает актуальные цены на все AI сервисы
 * Не требует авторизации - доступен всем
 */
router.get('/services', (req, res) => {
  try {
    const priceList = pricingService.getPriceList();
    
    console.log('💰 Запрос прайс-листа');
    
    res.json({
      success: true,
      ...priceList
    });
  } catch (error) {
    console.error('❌ Ошибка получения прайс-листа:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * ✅ ПУБЛИЧНЫЙ ЭНДПОИНТ: Получить пакеты пополнения
 * GET /api/pricing/packages
 * 
 * Возвращает доступные пакеты пополнения баланса
 * Не требует авторизации - доступен всем
 */
router.get('/packages', (req, res) => {
  try {
    const packages = pricingService.getTopUpPackages();
    
    console.log('📦 Запрос пакетов пополнения');
    
    res.json({
      success: true,
      packages
    });
  } catch (error) {
    console.error('❌ Ошибка получения пакетов:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
