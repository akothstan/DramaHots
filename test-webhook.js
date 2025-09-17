const axios = require('axios');

async function testWebhook() {
  console.log('Testing webhook endpoint...\n');

  const webhookData = {
    order_id: 'TEST_WEBHOOK_' + Date.now(),
    payment_status: 'COMPLETED',
    amount: 2000,
    phone_number: '0788123456'
  };

  try {
    const response = await axios.post(
      'http://localhost:3001/api/webhook/zenopay',
      webhookData,
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );

    console.log('✅ Webhook Response:');
    console.log('Status:', response.status);
    console.log('Data:', response.data);

  } catch (error) {
    console.log('❌ Webhook Error:');
    console.log('Status:', error.response?.status);
    console.log('Data:', error.response?.data);
    console.log('Message:', error.message);
  }
}

testWebhook();
