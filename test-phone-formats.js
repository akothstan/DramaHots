const axios = require('axios');

const ZENOPAY_API_KEY = 'DzsvpSi3aGfXLISArphWB5nxFo3NFBx2kQ9JlKHMLVhgTAa6a38oQtB0WJ1JlIoVso-qE4IeGTOFHwqPUPawow';
const ZENOPAY_ACCOUNT_ID = 'zp83780195';

async function testPhoneFormats() {
  console.log('Testing different phone number formats...\n');

  const phoneNumbers = [
    '0788123456',    // Current format
    '255788123456',  // International format
    '+255788123456', // International format with +
    '788123456',     // Without leading 0
    '255788123456'   // Full international
  ];

  for (const phone of phoneNumbers) {
    console.log(`\nTesting phone number: ${phone}`);
    
    const payload = {
      order_id: 'TEST_' + Date.now() + '_' + phone.replace(/[^0-9]/g, ''),
      buyer_email: 'test@example.com',
      buyer_name: 'Test User',
      buyer_phone: phone,
      amount: 2000,
      webhook_url: 'http://localhost:3001/api/webhook/zenopay',
      account_id: ZENOPAY_ACCOUNT_ID
    };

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

      console.log(`✅ Status: ${response.data.status}`);
      console.log(`   Message: ${response.data.message}`);
      console.log(`   Order ID: ${response.data.order_id}`);

    } catch (error) {
      console.log(`❌ Error: ${error.response?.data?.message || error.message}`);
    }

    // Wait a bit between requests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

testPhoneFormats();
