const express = require('express');
const router = express.Router();
const pricingService = require('../services/pricing.service');

/**
 * ✅ ПУБЛИЧНЫЙ ЭНДПОИНТ: Получить прайс-лист всех услуг
 * GET /api/pricing/services
 */
router.get('/services', (req, res) => {
  try {
    const priceList = pricingService.getPriceList();
    
    if (!priceList || !priceList.services) {
      console.error('❌ Прайс-лист пустой или некорректный:', priceList);
      return res.status(500).json({
        success: false,
        error: 'Прайс-лист недоступен'
      });
    }
    
    console.log('💰 Отдача прайс-листа:', Object.keys(priceList.services).length, 'услуг');
    
    res.json({
      success: true,
      ...priceList
    });
  } catch (error) {
    console.error('❌ ОШИБКА получения прайс-листа:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * ✅ ПУБЛИЧНЫЙ ЭНДПОИНТ: Получить пакеты пополнения
 * GET /api/pricing/packages
 */
router.get('/packages', (req, res) => {
  try {
    const packages = pricingService.getTopUpPackages();
    
    if (!packages || packages.length === 0) {
      console.error('❌ Пакеты пустые или undefined:', packages);
      return res.status(500).json({
        success: false,
        error: 'Пакеты пополнения недоступны'
      });
    }
    
    console.log('📦 Отдача пакетов:', packages.length, 'шт');
    
    res.json({
      success: true,
      packages
    });
  } catch (error) {
    console.error('❌ ОШИБКА получения пакетов:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;