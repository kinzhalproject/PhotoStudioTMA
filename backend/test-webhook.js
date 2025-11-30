#!/usr/bin/env node

/**
 * 🧪 Скрипт для тестирования webhook обработки платежей
 * 
 * Использование:
 * node test-webhook.js <paymentId> [amount]
 * 
 * Примеры:
 * node test-webhook.js "29e36c9d-000f-5000-8000-10f7c4ace6c2"
 * node test-webhook.js "29e36c9d-000f-5000-8000-10f7c4ace6c2" 100
 * 
 * Отправит webhook на http://localhost:5000/api/payment/webhook
 * с статусом payment.succeeded
 */

const http = require('http');

const args = process.argv.slice(2);
const paymentId = args[0];
const amount = args[1] || '50.00';

if (!paymentId) {
  console.error('❌ Ошибка: укажите payment ID');
  console.log('Использование: node test-webhook.js <paymentId> [amount]');
  process.exit(1);
}

// Создаем mock-webhook от YooKassa
const webhookData = {
  type: 'notification',
  event: 'payment.succeeded',
  object: {
    type: 'payment',
    id: paymentId,
    status: 'succeeded',
    paid: true,
    amount: {
      value: amount,
      currency: 'RUB'
    },
    income_amount: {
      value: amount,
      currency: 'RUB'
    },
    created_at: new Date().toISOString(),
    test: false,
    description: 'Пополнение баланса',
    receipt_number: null,
    receipt_registration: null,
    captured_at: new Date().toISOString(),
    refunded_amount: {
      value: '0.00',
      currency: 'RUB'
    },
    payment_method: {
      type: 'bank_card',
      id: 'card-xxx',
      saved: false,
      card: {
        first6: '555555',
        last4: '5555',
        expiry_month: '12',
        expiry_year: '2025',
        card_type: 'MasterCard',
        issuer_country: 'RU'
      },
      title: null
    },
    recipient: {
      account_id: '12345',
      gateway_id: '1193071'
    },
    metadata: {
      userId: '60d5ec49c1b7b8a0f1234567',
      telegramId: '123456789'
    }
  }
};

const jsonData = JSON.stringify(webhookData);

console.log('🚀 Отправка webhook на http://localhost:5000/api/payment/webhook');
console.log('📦 Данные:', JSON.stringify(webhookData, null, 2));

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/payment/webhook',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(jsonData)
  }
};

const req = http.request(options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    console.log('✅ Ответ (статус', res.statusCode + '):', data);
    
    if (res.statusCode === 200) {
      console.log('🎉 Webhook обработан успешно!');
    } else {
      console.log('⚠️  Ошибка обработки webhook');
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Ошибка отправки webhook:', error);
  process.exit(1);
});

req.write(jsonData);
req.end();
