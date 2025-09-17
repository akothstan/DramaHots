import { NextRequest, NextResponse } from 'next/server';
import { getAllPayments, getUserById, getUserByPhoneNumber } from '@/lib/admin';

export async function GET(request: NextRequest) {
  try {
    // For development, skip authentication
    // In production, you should implement proper admin authentication
    
    const payments = await getAllPayments();
    
    // Transform payments to include user information
    const paymentsWithUserInfo = await Promise.all(payments.map(async (payment) => {
      let userName = 'Unknown User';
      let userPhone = payment.phoneNumber;
      
      // Try to get user by userId first
      let user = await getUserById(payment.userId);
      
      if (!user) {
        // If user not found by userId, try to find by phone number
        user = await getUserByPhoneNumber(payment.phoneNumber);
      }
      
      if (user) {
        userName = user.displayName || user.username || 'User';
        userPhone = user.phoneNumber || payment.phoneNumber;
      }
      
      return {
        id: payment.id,
        userId: payment.userId,
        userName,
        userPhone,
        packageType: payment.packageType,
        amount: payment.amount,
        status: payment.status,
        phoneNumber: payment.phoneNumber,
        transactionId: payment.orderId,
        createdAt: payment.createdAt.toISOString(),
        completedAt: payment.completedAt?.toISOString(),
        failureReason: payment.failureReason,
        isManuallyCompleted: payment.isManuallyCompleted,
        completedBy: payment.completedBy
      };
    }));

    console.log('Payments loaded from database:', paymentsWithUserInfo.map(p => ({ id: p.id, status: p.status, phoneNumber: p.phoneNumber, userName: p.userName })));

    return NextResponse.json({
      success: true,
      payments: paymentsWithUserInfo
    });

  } catch (error) {
    console.error('Error fetching payments:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch payments'
    }, { status: 500 });
  }
}
