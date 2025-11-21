import { NextRequest, NextResponse } from 'next/server';
import { completePayment, failPayment } from '@/lib/subscriptions';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('🔔 ZenoPay Webhook received:', JSON.stringify(body, null, 2));
    
    // Verify the webhook is from ZenoPay (you should add proper verification)
    const { order_id, payment_status, amount, phone_number } = body;
    
    if (!order_id) {
      console.error('❌ Webhook error: Order ID required');
      return NextResponse.json({ success: false, message: 'Order ID required' }, { status: 400 });
    }

    // Find the payment record by order ID
    const { db } = await import('@/lib/firebase');
    const { collection, query, where, getDocs } = await import('firebase/firestore');
    
    const paymentsQuery = query(collection(db, 'payments'), where('orderId', '==', order_id));
    const querySnapshot = await getDocs(paymentsQuery);
    
    if (querySnapshot.empty) {
      console.error('❌ Payment not found for order ID:', order_id);
      return NextResponse.json({ success: false, message: 'Payment not found' }, { status: 404 });
    }

    const paymentDoc = querySnapshot.docs[0];
    const paymentId = paymentDoc.id;
    const paymentData = paymentDoc.data();
    
    console.log('📋 Payment found:', { paymentId, currentStatus: paymentData.status, orderId: order_id });

    // Only process if payment is still pending
    if (paymentData.status === 'completed') {
      console.log('✅ Payment already completed, skipping webhook processing');
      return NextResponse.json({ success: true, message: 'Payment already completed' });
    }

    if (payment_status === 'COMPLETED') {
      console.log('🎉 Processing completed payment via webhook...');
      
      // Update payment record with actual payer's phone number if different
      // This ensures the subscription is activated for the user who actually paid
      if (phone_number && phone_number !== paymentData.phoneNumber) {
        console.log('📱 Updating payment with actual payer phone number:', {
          original: paymentData.phoneNumber,
          actualPayer: phone_number
        });
        
        const { updateDoc, doc } = await import('firebase/firestore');
        
        await updateDoc(doc(db, 'payments', paymentId), {
          phoneNumber: phone_number,
          actualPayerPhone: phone_number // Store both for reference
        });
        
        console.log('✅ Payment phone number updated to actual payer:', phone_number);
      }
      
      // Complete the payment
      await completePayment(paymentId, false, 'zenopay-webhook');
      console.log('✅ Payment completed successfully via webhook:', order_id);
    } else if (payment_status === 'FAILED') {
      console.log('❌ Processing failed payment via webhook...');
      // Mark payment as failed
      await failPayment(paymentId, 'Payment failed via ZenoPay webhook');
      console.log('❌ Payment failed via webhook:', order_id);
    } else {
      console.log('⏳ Payment status not final:', payment_status);
    }

    return NextResponse.json({ success: true, message: 'Webhook processed' });

  } catch (error) {
    console.error('❌ Webhook processing error:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Internal server error' 
    }, { status: 500 });
  }
}
