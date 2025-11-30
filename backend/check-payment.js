#!/usr/bin/env node

/**
 * 🧪 Скрипт для проверки статуса платежа в YooKassa
 * 
 * Использование:
 * node check-payment.js <paymentId>
 * 
 * Пример:
 * node check-payment.js "29e36c9d-000f-5000-8000-10f7c4ace6c2"
 */

require('dotenv').config();
const axios = require('axios');

const args = process.argv.slice(2);
const paymentId = args[0];

if (!paymentId) {
  console.error('❌ Ошибка: укажите payment ID');
  console.log('Использование: node check-payment.js <paymentId>');
  process.exit(1);
}

const Checkout = require('@a2seven/yoo-checkout');

const checkout = new Checkout({
  shopId: process.env.YOOKASSA_SHOP_ID,
  secretKey: process.env.YOOKASSA_SECRET_KEY
});

console.log('🔍 Проверка статуса платежа:', paymentId);
console.log('🏪 Shop ID:', process.env.YOOKASSA_SHOP_ID);

checkout.getPayment(paymentId)
  .then((payment) => {
    console.log('\n✅ Платеж найден:');
    console.log('  ID:', payment.id);
    console.log('  Статус:', payment.status);
    console.log('  Оплачено:', payment.paid ? 'ДА ✅' : 'НЕТ ❌');
    console.log('  Сумма:', payment.amount.value, payment.amount.currency);
    console.log('  Создан:', payment.created_at);
    
    if (payment.captured_at) {
      console.log('  Подтвержден:', payment.captured_at);
    }
    
    if (payment.metadata) {
      console.log('  Метаданные:', JSON.stringify(payment.metadata, null, 2));
    }
  })
  .catch((error) => {
    console.error('❌ Ошибка:', error.message);
    if (error.response?.data) {
      console.error('Детали:', JSON.stringify(error.response.data, null, 2));
    }
    process.exit(1);
  });
