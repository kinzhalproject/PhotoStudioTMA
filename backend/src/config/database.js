const mongoose = require('mongoose');

class DatabaseConfig {
  constructor() {
    this.isConnected = false;
    this.connectionRetries = 0;
    this.maxRetries = 5;
    this.retryDelay = 5000; // 5 секунд
  }

  /**
   * Получение URI подключения к MongoDB
   * Поддерживает как локальное подключение, так и удаленное (MongoDB Atlas, VPS)
   */
  getMongoUri() {
    const {
      MONGODB_URI,
      MONGODB_HOST,
      MONGODB_PORT,
      MONGODB_DATABASE,
      MONGODB_USER,
      MONGODB_PASSWORD
    } = process.env;

    // Если указан полный URI - используем его (приоритет)
    if (MONGODB_URI) {
      return MONGODB_URI;
    }

    // Иначе собираем URI из компонентов
    const host = MONGODB_HOST ;
    const port = MONGODB_PORT;
    const database = MONGODB_DATABASE;

    // Если есть логин и пароль - используем авторизацию
    if (MONGODB_USER && MONGODB_PASSWORD) {
      return `mongodb://${MONGODB_USER}:${MONGODB_PASSWORD}@${host}:${port}/${database}?authSource=admin`;
    }

    // Локальное подключение без авторизации
    return `mongodb://${host}:${port}/${database}`;
  }

  /**
   * Настройки подключения к MongoDB
   */
  getConnectionOptions() {
    return {
      // Настройки производительности
      maxPoolSize: 10, // Максимальное количество соединений в пуле
      minPoolSize: 2,  // Минимальное количество соединений
      socketTimeoutMS: 45000, // Таймаут сокета
      serverSelectionTimeoutMS: 10000, // Таймаут выбора сервера
      
      // Безопасность
      retryWrites: true,
      retryReads: true,
      
      // Логирование (отключено в production)
      // serverApi: {
      //   version: '1',
      //   strict: true,
      //   deprecationErrors: true,
      // }
    };
  }

  /**
   * Подключение к MongoDB с повторными попытками
   */
  async connect() {
    try {
      const uri = this.getMongoUri();
      const options = this.getConnectionOptions();

      console.log('🔌 Подключение к MongoDB...');
      console.log(`📍 URI: ${uri.replace(/\/\/.*:.*@/, '//***:***@')}`); // Скрываем пароль в логах

      await mongoose.connect(uri, options);

      this.isConnected = true;
      this.connectionRetries = 0;

      console.log('✅ MongoDB успешно подключена');
      console.log(`📊 База данных: ${mongoose.connection.db.databaseName}`);

      // Обработчики событий
      this.setupEventHandlers();

      return mongoose.connection;
    } catch (error) {
      console.error('❌ Ошибка подключения к MongoDB:', error.message);

      // Повторные попытки подключения
      if (this.connectionRetries < this.maxRetries) {
        this.connectionRetries++;
        console.log(`🔄 Повторная попытка подключения (${this.connectionRetries}/${this.maxRetries}) через ${this.retryDelay/1000} сек...`);
        
        await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        return this.connect();
      }

      throw new Error(`Не удалось подключиться к MongoDB после ${this.maxRetries} попыток`);
    }
  }

  /**
   * Настройка обработчиков событий MongoDB
   */
  setupEventHandlers() {
    const db = mongoose.connection;

    // Успешное подключение
    db.on('connected', () => {
      console.log('📡 MongoDB: соединение установлено');
    });

    // Ошибка после подключения
    db.on('error', (error) => {
      console.error('❌ MongoDB ошибка:', error);
      this.isConnected = false;
    });

    // Разрыв соединения
    db.on('disconnected', () => {
      console.warn('⚠️  MongoDB: соединение разорвано');
      this.isConnected = false;
      
      // Попытка переподключения
      if (this.connectionRetries < this.maxRetries) {
        setTimeout(() => this.connect(), this.retryDelay);
      }
    });

    // Переподключение
    db.on('reconnected', () => {
      console.log('🔄 MongoDB: переподключение успешно');
      this.isConnected = true;
      this.connectionRetries = 0;
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await this.disconnect();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      await this.disconnect();
      process.exit(0);
    });
  }

  /**
   * Отключение от MongoDB
   */
  async disconnect() {
    try {
      if (this.isConnected) {
        await mongoose.connection.close();
        console.log('👋 MongoDB: соединение закрыто');
        this.isConnected = false;
      }
    } catch (error) {
      console.error('❌ Ошибка при отключении от MongoDB:', error);
    }
  }

  /**
   * Проверка статуса подключения
   */
  getStatus() {
    return {
      isConnected: this.isConnected,
      readyState: mongoose.connection.readyState,
      // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
      host: mongoose.connection.host,
      port: mongoose.connection.port,
      name: mongoose.connection.name
    };
  }

  /**
   * Создание индексов для всех моделей
   */
  async createIndexes() {
    try {
      console.log('🔨 Создание индексов для коллекций...');
      await mongoose.connection.db.collection('users').createIndexes([
        { key: { telegramId: 1 }, unique: true },
        { key: { createdAt: -1 } },
        { key: { balance: -1 } }
      ]);

      await mongoose.connection.db.collection('transactions').createIndexes([
        { key: { userId: 1, createdAt: -1 } },
        { key: { telegramId: 1, createdAt: -1 } },
        { key: { type: 1, createdAt: -1 } },
        { key: { 'paymentData.providerPaymentId': 1 }, sparse: true }
      ]);

      await mongoose.connection.db.collection('reviews').createIndexes([
        { key: { userId: 1, createdAt: -1 } },
        { key: { status: 1, isPublic: 1, rating: -1 } },
        { key: { service: 1, isPublic: 1, createdAt: -1 } }
      ]);

      console.log('✅ Индексы успешно созданы');
    } catch (error) {
      console.error('⚠️  Ошибка создания индексов:', error.message);
    }
  }
}

// Экспортируем singleton
module.exports = new DatabaseConfig();
