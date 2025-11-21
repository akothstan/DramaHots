const axios = require('axios');

const ZENOPAY_API_KEY = 'DzsvpSi3aGfXLISArphWB5nxFo3NFBx2kQ9JlKHMLVhgTAa6a38oQtB0WJ1JlIoVso-qE4IeGTOFHwqPUPawow';
const ZENOPAY_ACCOUNT_ID = 'zp83780195';

async function testCompleteFlow() {
  console.log('🧪 Testing Complete Payment Flow with 0788672140\n');

  // Step 1: Initiate Payment
  console.log('1️⃣ Initiating payment...');
  const orderId = 'FLOW_TEST_' + Date.now();
  
  const payload = {
    order_id: orderId,
    buyer_email: 'test@example.com',
    buyer_name: 'Test User',
    buyer_phone: '0788672140',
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

    console.log('✅ Payment initiated successfully!');
    console.log('   Order ID:', response.data.order_id);
    console.log('   Message:', response.data.message);
    console.log('   Status:', response.data.status);

    if (response.data.status === 'success') {
      console.log('\n📱 USSD push sent to 0788672140');
      console.log('   Please check your phone for USSD prompt');
      console.log('   Complete the payment on your phone');
      
      // Step 2: Check Payment Status
      console.log('\n2️⃣ Checking payment status...');
      
      // Wait a bit before checking status
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      try {
        const statusResponse = await axios.get(
          `https://zenoapi.com/api/payments/order-status?order_id=${orderId}`,
          {
            headers: {
              'x-api-key': ZENOPAY_API_KEY
            },
            timeout: 30000
          }
        );

        console.log('✅ Status check successful!');
        console.log('   Status:', statusResponse.data.result);
        
        if (statusResponse.data.data && statusResponse.data.data[0]) {
          const orderData = statusResponse.data.data[0];
          console.log('   Payment Status:', orderData.payment_status);
          console.log('   Amount:', orderData.amount);
          console.log('   Phone:', orderData.msisdn);
        }

      } catch (statusError) {
        console.log('⚠️ Status check failed:', statusError.response?.data?.message || statusError.message);
      }

      console.log('\n🎯 Next Steps:');
      console.log('1. Check your phone (0788672140) for USSD prompt');
      console.log('2. Complete the payment by entering your PIN');
      console.log('3. The system will automatically detect completion');
      console.log('4. Your subscription will be activated');

    } else {
      console.log('❌ Payment initiation failed:', response.data.message);
    }

  } catch (error) {
    console.log('❌ Payment initiation error:');
    console.log('   Status:', error.response?.status);
    console.log('   Message:', error.response?.data?.message || error.message);
  }
}

testCompleteFlow();
