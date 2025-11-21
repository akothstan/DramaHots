const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = 8000;

// Configuration
const ZENOPAY_API_KEY = 'DzsvpSi3aGfXLISArphWB5nxFo3NFBx2kQ9JlKHMLVhgTAa6a38oQtB0WJ1JlIoVso-qE4IeGTOFHwqPUPawow';
const ZENOPAY_ACCOUNT_ID = 'zp83780195';
const SUCCESS_URL = 'http://localhost:3000/api/webhook/zenopay';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../GATEWAY')));

// Payment initiation endpoint
app.post('/api/payment/initiate', async (req, res) => {
  try {
    const { phoneNumber, amount, packageType } = req.body;
    
    if (!phoneNumber || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Phone number and amount are required'
      });
    }

    // Validate phone number format (Tanzania)
    if (!/^0[67][0-9]{8}$/.test(phoneNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit phone number (06XXXXXXXX or 07XXXXXXXX)'
      });
    }

    const orderId = 'PAY_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8);
    
    const payload = {
      order_id: orderId,
      buyer_email: 'customer@example.com',
      buyer_name: 'Customer',
      buyer_phone: phoneNumber,
      amount: parseInt(amount),
      webhook_url: SUCCESS_URL,
      account_id: ZENOPAY_ACCOUNT_ID
    };

    console.log('Initiating payment with ZenoPay:', JSON.stringify(payload, null, 2));

    let response;
    try {
      response = await axios.post(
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

      console.log('ZenoPay response status:', response.status);
      console.log('ZenoPay response data:', JSON.stringify(response.data, null, 2));
    } catch (error) {
      console.error('ZenoPay API Error:');
      console.error('Status:', error.response?.status);
      console.error('Data:', error.response?.data);
      console.error('Message:', error.message);
      throw error;
    }

    if (response.status === 200 && response.data.status === 'success') {
      // Generate USSD code based on package type
      const ussdCodes = {
        'FEDHA': '*150*00#',
        'CHUMA': '*150*00#', 
        'DHAHABU': '*150*00#',
        'ALMASI': '*150*00#',
        'MALKIA': '*150*00#'
      };
      
      res.json({
        success: true,
        message: response.data.message || 'USSD push sent successfully. Please check your phone.',
        order_id: response.data.order_id || orderId,
        ussdCode: ussdCodes[packageType] || '*150*00#',
        phoneNumber: phoneNumber,
        amount: amount
      });
    } else {
      res.status(400).json({
        success: false,
        message: response.data.message || 'Payment initiation failed'
      });
    }

  } catch (error) {
    console.error('Payment initiation error:', error.response?.data || error.message);
    
    let errorMessage = 'Payment failed';
    if (error.response?.status === 403) {
      errorMessage = 'Invalid API Key. Please verify your API credentials.';
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (error.code === 'ECONNABORTED') {
      errorMessage = 'Request timeout. Please try again.';
    }

    res.status(400).json({
      success: false,
      message: errorMessage
    });
  }
});

// Payment status check endpoint
app.get('/api/payment/status', async (req, res) => {
  try {
    const { order_id } = req.query;
    
    if (!order_id) {
      return res.status(400).json({
        status: 'error',
        message: 'Order ID required'
      });
    }

    console.log('Checking payment status for order:', order_id);

    const response = await axios.get(
      `https://zenoapi.com/api/payments/order-status?order_id=${order_id}`,
      {
        headers: {
          'x-api-key': ZENOPAY_API_KEY
        },
        timeout: 30000
      }
    );

    console.log('ZenoPay status response:', response.data);

    if (response.data.result === 'SUCCESS' && response.data.data && response.data.data[0]) {
      const orderData = response.data.data[0];
      res.json({
        status: 'success',
        order_id: orderData.order_id || 'N/A',
        message: response.data.message || 'Order found',
        payment_status: orderData.payment_status || 'PENDING',
        amount: orderData.amount || 'N/A',
        channel: orderData.channel || 'N/A',
        reference: orderData.reference || 'N/A'
      });
    } else {
      res.json({
        status: 'error',
        message: response.data.message || 'Order not found or API error'
      });
    }

  } catch (error) {
    console.error('Status check error:', error.response?.data || error.message);
    
    res.status(500).json({
      status: 'error',
      message: 'Failed to check payment status'
    });
  }
});

// Serve the payment page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../GATEWAY/index.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 Payment Gateway Server running on 
    http://localhost:${PORT}`);
  console.log(`📱 ZenoPay API Key: ${ZENOPAY_API_KEY.substring(0, 10)}...`);
  console.log(`🔗 Webhook URL: ${SUCCESS_URL}`);
});
