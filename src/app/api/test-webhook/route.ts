import { NextRequest, NextResponse } from 'next/server';
import { completePayment } from '@/lib/subscriptions';

export async function POST(request: NextRequest) {
  try {
    const { orderId } = await request.json();
    
    if (!orderId) {
      return NextResponse.json({ 
        success: false, 
        message: 'Order ID required' 
      }, { status: 400 });
    }

    // Find the payment record by order ID
    const { db } = await import('@/lib/firebase');
    const { collection, query, where, getDocs } = await import('firebase/firestore');
    
    const paymentsQuery = query(collection(db, 'payments'), where('orderId', '==', orderId));
    const querySnapshot = await getDocs(paymentsQuery);
    
    if (querySnapshot.empty) {
      return NextResponse.json({ 
        success: false, 
        message: 'Payment not found' 
      }, { status: 404 });
    }

    const paymentDoc = querySnapshot.docs[0];
    const paymentId = paymentDoc.id;
    const paymentData = paymentDoc.data();
    
    console.log('🧪 Test webhook triggered for payment:', { paymentId, orderId, currentStatus: paymentData.status });

    if (paymentData.status === 'completed') {
      return NextResponse.json({ 
        success: true, 
        message: 'Payment already completed' 
      });
    }

    // Complete the payment
    await completePayment(paymentId, false, 'test-webhook');
    
    return NextResponse.json({ 
      success: true, 
      message: 'Payment completed successfully via test webhook' 
    });

  } catch (error) {
    console.error('❌ Test webhook error:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Internal server error' 
    }, { status: 500 });
  }
}
