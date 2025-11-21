import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

// Configuration
const ZENOPAY_API_KEY = process.env.ZENOPAY_API_KEY || 'DzsvpSi3aGfXLISArphWB5nxFo3NFBx2kQ9JlKHMLVhgTAa6a38oQtB0WJ1JlIoVso-qE4IeGTOFHwqPUPawow';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('order_id');

    if (!orderId) {
      return NextResponse.json({ 
        status: 'error',
        message: 'Order ID required' 
      }, { status: 400 });
    }

    console.log('Checking payment status for order:', orderId);

    const response = await axios.get(
      `https://zenoapi.com/api/payments/order-status?order_id=${orderId}`,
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
      return NextResponse.json({
        status: 'success',
        order_id: orderData.order_id || 'N/A',
        message: response.data.message || 'Order found',
        payment_status: orderData.payment_status || 'PENDING',
        amount: orderData.amount || 'N/A',
        channel: orderData.channel || 'N/A',
        reference: orderData.reference || 'N/A'
      });
    } else {
      return NextResponse.json({
        status: 'error',
        message: response.data.message || 'Order not found or API error'
      });
    }

  } catch (error: any) {
    console.error('Status check error:', error.response?.data || error.message);
    
    return NextResponse.json({
      status: 'error',
      message: 'Failed to check payment status'
    }, { status: 500 });
  }
}
