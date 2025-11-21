const axios = require('axios');

const ZENOPAY_API_KEY = 'DzsvpSi3aGfXLISArphWB5nxFo3NFBx2kQ9JlKHMLVhgTAa6a38oQtB0WJ1JlIoVso-qE4IeGTOFHwqPUPawow';
const ZENOPAY_ACCOUNT_ID = 'zp83780195';

async function testSpecificPhone() {
  console.log('Testing ZenoPay API with phone number: 0788672140\n');

  const payload = {
    order_id: 'TEST_' + Date.now(),
    buyer_email: 'test@example.com',
    buyer_name: 'Test User',
    buyer_phone: '0788672140',
    amount: 2000,
    webhook_url: 'http://localhost:3001/api/webhook/zenopay',
    account_id: ZENOPAY_ACCOUNT_ID
  };

  console.log('Payload:', JSON.stringify(payload, null, 2));

  try {
    const response = await axios.post(
      'https://zenoapi.com/api/payments/mobile_money_tanzania',
      payload,
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ZENOPAY_API_KEY
        },
        timeout: 30000
      }
    );

    console.log('\n✅ ZenoPay API Response:');
    console.log('Status:', response.status);
    console.log('Data:', JSON.stringify(response.data, null, 2));

    if (response.data.status === 'success') {
      console.log('\n🎉 USSD push should be sent to 0788672140!');
      console.log('Check your phone for USSD prompt...');
    } else {
      console.log('\n❌ Payment initiation failed:', response.data.message);
    }

  } catch (error) {
    console.log('\n❌ ZenoPay API Error:');
    console.log('Status:', error.response?.status);
    console.log('Data:', error.response?.data);
    console.log('Message:', error.message);
  }
}

testSpecificPhone();
