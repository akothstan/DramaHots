import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, updateDoc, doc, Timestamp } from 'firebase/firestore';
import { completePayment } from '@/lib/subscriptions';
import { normalizePhoneNumber, getUserByPhoneNumber } from '@/lib/admin';

/**
 * API route to fix payments where phone number doesn't match user account
 * This fixes cases where payment was made with a different phone number
 * 
 * Query params:
 * - paymentPhone: Phone number used for payment (e.g., 07885672140)
 * - userPhone: User's actual phone number (e.g., 0680676990)
 * - amount: Payment amount (optional, for verification)
 */
export async function POST(request: NextRequest) {
  try {
    const { paymentPhone, userPhone, amount } = await request.json();
    
    if (!paymentPhone || !userPhone) {
      return NextResponse.json({
        success: false,
        error: 'Payment phone number and user phone number are required'
      }, { status: 400 });
    }
    
    console.log('🔍 Fixing payment:', { paymentPhone, userPhone, amount });
    
    // Normalize phone numbers
    const normalizedPaymentPhone = normalizePhoneNumber(paymentPhone);
    const normalizedUserPhone = normalizePhoneNumber(userPhone);
    
    console.log('Normalized phones:', { normalizedPaymentPhone, normalizedUserPhone });
    
    // Find payment by phone number
    const paymentsRef = collection(db, 'payments');
    let paymentQuery = query(
      paymentsRef,
      where('phoneNumber', '==', paymentPhone)
    );
    
    if (amount) {
      paymentQuery = query(
        paymentsRef,
        where('phoneNumber', '==', paymentPhone),
        where('amount', '==', amount)
      );
    }
    
    const paymentSnapshot = await getDocs(paymentQuery);
    
    if (paymentSnapshot.empty) {
      // Try with normalized phone number
      let normalizedQuery = query(
        paymentsRef,
        where('phoneNumber', '==', normalizedPaymentPhone)
      );
      
      if (amount) {
        normalizedQuery = query(
          paymentsRef,
          where('phoneNumber', '==', normalizedPaymentPhone),
          where('amount', '==', amount)
        );
      }
      
      const normalizedSnapshot = await getDocs(normalizedQuery);
      
      if (normalizedSnapshot.empty) {
        return NextResponse.json({
          success: false,
          error: 'Payment not found'
        }, { status: 404 });
      }
      
      var paymentDoc = normalizedSnapshot.docs[0];
    } else {
      var paymentDoc = paymentSnapshot.docs[0];
    }
    
    const payment = paymentDoc.data();
    const paymentId = paymentDoc.id;
    
    console.log('✅ Payment found:', {
      id: paymentId,
      phoneNumber: payment.phoneNumber,
      amount: payment.amount,
      status: payment.status,
      gameId: payment.gameId,
      userId: payment.userId
    });
    
    // Find user by phone number
    const user = await getUserByPhoneNumber(userPhone);
    
    if (!user) {
      return NextResponse.json({
        success: false,
        error: `User not found for phone number: ${userPhone}`
      }, { status: 404 });
    }
    
    console.log('✅ User found:', {
      id: user.uid,
      phoneNumber: user.phoneNumber,
      username: user.username,
      displayName: user.displayName
    });
    
    // Update payment with correct userId if needed
    if (payment.userId !== user.uid) {
      console.log('📝 Updating payment userId...');
      await updateDoc(doc(db, 'payments', paymentId), {
        userId: user.uid
      });
      console.log('✅ Payment userId updated');
    }
    
    // If payment is completed but game access doesn't exist, create it
    if (payment.status === 'completed' && payment.gameId) {
      // Check if game access exists
      const { collection: gameAccessCollection, query: gameAccessQuery, where: gameAccessWhere, getDocs: getGameAccessDocs } = await import('firebase/firestore');
      const gameAccessesRef = gameAccessCollection(db, 'gameAccesses');
      const accessQuery = gameAccessQuery(
        gameAccessesRef,
        gameAccessWhere('userId', '==', user.uid),
        gameAccessWhere('gameId', '==', payment.gameId),
        gameAccessWhere('isActive', '==', true)
      );
      
      const accessSnapshot = await getGameAccessDocs(accessQuery);
      
      if (accessSnapshot.empty) {
        console.log('⚠️ Game access not found, creating it...');
        
        // Re-process the payment to create game access
        // First, set payment status back to pending temporarily
        await updateDoc(doc(db, 'payments', paymentId), {
          status: 'pending'
        });
        
        // Complete the payment again
        await completePayment(paymentId, false, 'api-fix');
        
        console.log('✅ Game access created');
      } else {
        console.log('✅ Game access already exists');
      }
    } else if (payment.status === 'pending') {
      // If payment is still pending, complete it
      console.log('📝 Completing pending payment...');
      await completePayment(paymentId, false, 'api-fix');
      console.log('✅ Payment completed');
    }
    
    return NextResponse.json({
      success: true,
      message: 'Payment fixed successfully',
      payment: {
        id: paymentId,
        userId: user.uid,
        status: payment.status,
        gameId: payment.gameId
      }
    });
    
  } catch (error) {
    console.error('❌ Error fixing payment:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fix payment'
    }, { status: 500 });
  }
}

