import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

// Configuration
const ZENOPAY_API_KEY = process.env.ZENOPAY_API_KEY || 'D52N2EYmbYKwYxZedRZBiAoWC1JwjTzJ4NIGMILPY14l_3itgqoVRIMLb6lC8eN2yRijjFjdnddFTclRLeLm4A';
const ZENOPAY_ACCOUNT_ID = process.env.ZENOPAY_ACCOUNT_ID || 'zp72205349';
const SUCCESS_URL = process.env.WEBHOOK_URL || 'http://localhost:3001/api/webhook/zenopay';

export async function POST(request: NextRequest) {
  try {
    // For development, we'll skip authentication
    // In production, you should implement proper authentication

    const { packageType, phoneNumber } = await request.json();
    
    if (!packageType || !phoneNumber) {
      return NextResponse.json({ 
        success: false, 
        message: 'Package type and phone number are required' 
      }, { status: 400 });
    }

    // Get package amount from Firestore (dynamic)
    let amount: number;
    try {
      const { getPackageConfig } = await import('@/lib/subscriptions');
      const packageConfig = await getPackageConfig(packageType as any);
      amount = packageConfig.price;
      
      if (!amount || amount <= 0) {
        return NextResponse.json({ 
          success: false, 
          message: 'Invalid package type or price' 
        }, { status: 400 });
      }
    } catch (error) {
      console.error('Error getting package config:', error);
      return NextResponse.json({ 
        success: false, 
        message: 'Failed to get package configuration' 
      }, { status: 500 });
    }

    // Validate phone number format (Tanzania)
    if (!/^0[67][0-9]{8}$/.test(phoneNumber)) {
      return NextResponse.json({
        success: false,
        message: 'Please enter a valid 10-digit phone number (06XXXXXXXX or 07XXXXXXXX)'
      }, { status: 400 });
    }

    const orderId = 'PAY_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8);
    
    const payload = {
      order_id: orderId,
      buyer_email: 'customer@example.com',
      buyer_name: 'Customer',
      buyer_phone: phoneNumber,
      amount: amount,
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
    } catch (error: any) {
      console.error('ZenoPay API Error:');
      console.error('Status:', error.response?.status);
      console.error('Data:', error.response?.data);
      console.error('Message:', error.message);
      throw error;
    }

    if (response.status === 200 && response.data.status === 'success') {
      // Generate USSD code based on package type
      const ussdCodes: Record<string, string> = {
        'FEDHA': '*150*00#',
        'CHUMA': '*150*00#', 
        'DHAHABU': '*150*00#',
        'ALMASI': '*150*00#',
        'MALKIA': '*150*00#'
      };
      
      return NextResponse.json({
        success: true,
        message: response.data.message || 'USSD push sent successfully. Please check your phone.',
        orderId: response.data.order_id || orderId,
        ussdCode: ussdCodes[packageType] || '*150*00#',
        phoneNumber: phoneNumber,
        amount: amount
      });
    } else {
      return NextResponse.json({
        success: false,
        message: response.data.message || 'Payment initiation failed'
      }, { status: 400 });
    }

  } catch (error: any) {
    console.error('Payment initiation error:', error.response?.data || error.message);
    
    let errorMessage = 'Payment failed';
    if (error.response?.status === 403) {
      errorMessage = 'Invalid API Key. Please verify your API credentials.';
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (error.code === 'ECONNABORTED') {
      errorMessage = 'Request timeout. Please try again.';
    }

    return NextResponse.json({
      success: false,
      message: errorMessage
    }, { status: 400 });
  }
}
