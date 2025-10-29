/**
 * Сервис для управления ценами на AI услуги и пакеты пополнения
 */

class PricingService {
  constructor() {
    // Статичные цены на услуги (в рублях)
    this.prices = {
      'kling-elements': 135,      // Оживить фото - 135₽
      'flux-kontext': 65,         // Восстановление и оцветление - 65₽
      'real-esrgan': 65           // Улучшение качества - 65₽
    };

    // ✅ Пакеты пополнения баланса (защищенные на бэкенде)
    this.topUpPackages = [
      { 
        amount: 65, 
        description: '1 реставрация или 0 оживлений',
        popular: false
      },
      { 
        amount: 135, 
        description: '2 реставрации или 1 оживление',
        popular: false
      },
      { 
        amount: 270, 
        description: '4 реставрации или 2 оживления',
        popular: true
      },
      { 
        amount: 405, 
        description: '6 реставраций или 3 оживления',
        popular: false
      }
    ];
  }

  /**
   * Получить пакеты пополнения
   */
  getTopUpPackages() {
    return this.topUpPackages;
  }

  /**
   * Проверить, что сумма соответствует одному из пакетов
   */
  isValidTopUpAmount(amount) {
    return this.topUpPackages.some(pkg => pkg.amount === amount);
  }

  /**
   * Рассчитать стоимость Kling Elements (оживить фото)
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

module.exports = new PricingService();