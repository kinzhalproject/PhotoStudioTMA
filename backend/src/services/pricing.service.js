/**
 * Сервис для управления ценами на AI услуги
 * Статичные цены без скидок и бонусов
 */

class PricingService {
  constructor() {
    // Статичные цены на услуги (в рублях)
    // Соответствуют ценам из фронтенда
    this.prices = {
      'kling-elements': 135,      // Оживить фото - 135₽
      'flux-kontext': 65,         // Восстановление и оцветление - 65₽
      'real-esrgan': 65           // Улучшение качества - 65₽ (если используется)
    };
  }

  /**
   * Рассчитать стоимость Kling Elements (оживить фото)
   * Статичная цена: 135₽
   */
  calculateKlingElements(options = {}) {
    const cost = this.prices['kling-elements'];

    return {
      service: 'kling-elements',
      totalCost: cost,
      description: 'Оживить фото (5 сек видео)'
    };
  }

  /**
   * Рассчитать стоимость Flux Kontext (восстановление и оцветление)
   * Статичная цена: 65₽
   */
  calculateFluxKontext(options = {}) {
    const cost = this.prices['flux-kontext'];

    return {
      service: 'flux-kontext',
      totalCost: cost,
      description: 'Восстановление и оцветление фото'
    };
  }

  /**
   * Рассчитать стоимость Real ESRGAN (улучшение качества)
   * Статичная цена: 65₽
   */
  calculateRealESRGAN(options = {}) {
    const cost = this.prices['real-esrgan'];

    return {
      service: 'real-esrgan',
      totalCost: cost,
      description: 'Улучшение качества изображения'
    };
  }

  /**
   * Получить стоимость услуги по типу
   */
  getServiceCost(service, options = {}) {
    switch (service) {
      case 'kling-elements':
        return this.calculateKlingElements(options);
      case 'flux-kontext':
        return this.calculateFluxKontext(options);
      case 'real-esrgan':
        return this.calculateRealESRGAN(options);
      default:
        throw new Error(`Неизвестный сервис: ${service}`);
    }
  }

  /**
   * Получить прайс-лист всех услуг
   */
  getPriceList() {
    return {
      services: {
        'kling-elements': {
          name: 'Оживить фото',
          description: 'Создаёт видео из изображения (5 сек)',
          price: this.prices['kling-elements'],
          currency: '₽'
        },
        'flux-kontext': {
          name: 'Восстановление и оцветление фото',
          description: 'Редактирование и улучшение изображений',
          price: this.prices['flux-kontext'],
          currency: '₽'
        },
        'real-esrgan': {
          name: 'Улучшение качества',
          description: 'Улучшение качества изображений',
          price: this.prices['real-esrgan'],
          currency: '₽'
        }
      }
    };
  }

  /**
   * Обновить цены (для администратора)
   */
  updatePrices(service, newPrice) {
    if (!this.prices[service]) {
      throw new Error(`Сервис не найден: ${service}`);
    }

    this.prices[service] = newPrice;
    console.log(`💰 Цены обновлены для ${service}: ${newPrice}₽`);
    return this.prices[service];
  }
}

// Экспортируем singleton
module.exports = new PricingService();
