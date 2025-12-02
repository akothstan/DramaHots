import { 
  collection, 
  doc, 
  getDocs, 
  getDoc,
  getDocFromServer,
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  onSnapshot,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from './firebase';
import { 
  User, 
  Movie, 
  Series, 
  Story, 
  PaymentRequest, 
  AdminUser,
  UserSubscription,
  SubscriptionPackage 
} from '@/types';
import { processSubscription, completePayment, failPayment } from './subscriptions';

// Phone number normalization utility
export const normalizePhoneNumber = (phoneNumber: string): string => {
  if (!phoneNumber) return phoneNumber;
  
  // Remove all non-digit characters
  let cleaned = phoneNumber.replace(/\D/g, '');
  
  // If it starts with 255, convert to +255 format
  if (cleaned.startsWith('255')) {
    return `+${cleaned}`;
  }
  
  // If it starts with 0, convert to +255 format
  if (cleaned.startsWith('0')) {
    return `+255${cleaned.substring(1)}`;
  }
  
  // If it doesn't start with +, add it
  if (!phoneNumber.startsWith('+')) {
    return `+${cleaned}`;
  }
  
  return phoneNumber;
};

// User Management
export const getAllUsers = async (): Promise<User[]> => {
  try {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        uid: data.uid || doc.id,
        createdAt: data.createdAt.toDate(),
        lastLoginAt: data.lastLoginAt.toDate(),
        subscription: data.subscription ? {
          ...data.subscription,
          startDate: data.subscription.startDate.toDate(),
          endDate: data.subscription.endDate.toDate(),
          createdAt: data.subscription.createdAt.toDate(),
        } : null,
      } as User;
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return [];
  }
};

export const getUserById = async (userId: string): Promise<User | null> => {
  try {
    const docRef = doc(db, 'users', userId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        ...data,
        uid: data.uid || docSnap.id,
        createdAt: data.createdAt.toDate(),
        lastLoginAt: data.lastLoginAt.toDate(),
        subscription: data.subscription ? {
          ...data.subscription,
          startDate: data.subscription.startDate.toDate(),
          endDate: data.subscription.endDate.toDate(),
          createdAt: data.subscription.createdAt.toDate(),
        } : null,
      } as User;
    }
    return null;
  } catch (error) {
    console.error('Error fetching user:', error);
    return null;
  }
};

export const getUserByPhoneNumber = async (phoneNumber: string): Promise<User | null> => {
  try {
    // Normalize phone number to +255 format (standard format in database)
    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    
    // Try with normalized phone number first
    let q = query(collection(db, 'users'), where('phoneNumber', '==', normalizedPhone));
    let querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      const data = doc.data();
      return {
        ...data,
        uid: data.uid || doc.id,
        createdAt: data.createdAt.toDate(),
        lastLoginAt: data.lastLoginAt.toDate(),
        subscription: data.subscription ? {
          ...data.subscription,
          startDate: data.subscription.startDate.toDate(),
          endDate: data.subscription.endDate.toDate(),
          createdAt: data.subscription.createdAt.toDate(),
        } : null,
      } as User;
    }
    
    // If not found, try with original phone number (in case it's already in correct format)
    if (phoneNumber !== normalizedPhone) {
      q = query(collection(db, 'users'), where('phoneNumber', '==', phoneNumber));
      querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        const data = doc.data();
        return {
          ...data,
          uid: data.uid || doc.id,
          createdAt: data.createdAt.toDate(),
          lastLoginAt: data.lastLoginAt.toDate(),
          subscription: data.subscription ? {
            ...data.subscription,
            startDate: data.subscription.startDate.toDate(),
            endDate: data.subscription.endDate.toDate(),
            createdAt: data.subscription.createdAt.toDate(),
          } : null,
        } as User;
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching user by phone number:', error);
    return null;
  }
};

export const blockUser = async (userId: string, adminId?: string, adminName?: string): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    const user = await getUserById(userId);
    await updateDoc(userRef, {
      isBlocked: true,
      blockedAt: Timestamp.now()
    });
    
    // Log activity
    await logActivity(
      'User blocked',
      `User ${user?.displayName || user?.phoneNumber || userId} has been blocked`,
      'admin_action',
      adminId,
      adminName,
      { userId, userPhone: user?.phoneNumber }
    );
  } catch (error) {
    console.error('Error blocking user:', error);
    throw error;
  }
};

export const unblockUser = async (userId: string, adminId?: string, adminName?: string): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    const user = await getUserById(userId);
    await updateDoc(userRef, {
      isBlocked: false,
      unblockedAt: Timestamp.now()
    });
    
    // Log activity
    await logActivity(
      'User unblocked',
      `User ${user?.displayName || user?.phoneNumber || userId} has been unblocked`,
      'admin_action',
      adminId,
      adminName,
      { userId, userPhone: user?.phoneNumber }
    );
  } catch (error) {
    console.error('Error unblocking user:', error);
    throw error;
  }
};

export const deleteUser = async (userId: string): Promise<void> => {
  try {
    const batch = writeBatch(db);
    
    // Delete user document
    const userRef = doc(db, 'users', userId);
    batch.delete(userRef);
    
    // Delete user's payment history
    const paymentsQuery = query(collection(db, 'payments'), where('userId', '==', userId));
    const paymentsSnapshot = await getDocs(paymentsQuery);
    paymentsSnapshot.docs.forEach(paymentDoc => {
      batch.delete(paymentDoc.ref);
    });
    
    await batch.commit();
  } catch (error) {
    console.error('Error deleting user:', error);
    throw error;
  }
};

export const addManualSubscription = async (
  userId: string, 
  packageType: SubscriptionPackage,
  adminId: string
): Promise<void> => {
  try {
    // Normalize packageType to uppercase to match Firestore package IDs
    const normalizedPackageType = (packageType || '').toUpperCase().trim() as SubscriptionPackage;
    console.log('💰 MANUAL PAYMENT: Starting addManualSubscription for user:', userId, 'package:', normalizedPackageType, '(original:', packageType, ')');
    const user = await getUserById(userId);
    if (!user) throw new Error('User not found');

    // Create a manual payment record for tracking
    const paymentData = {
      userId,
      packageType: normalizedPackageType, // Store as uppercase
      amount: 0, // Manual subscription
      phoneNumber: user.phoneNumber,
      status: 'completed' as const,
      isManuallyCompleted: true,
      completedBy: adminId,
      createdAt: Timestamp.now(),
      completedAt: Timestamp.now()
    };

    const paymentRef = await addDoc(collection(db, 'payments'), paymentData);
    
    // Process the subscription with normalized packageType
    await processSubscription(user, normalizedPackageType, paymentRef.id, true, adminId);
  } catch (error) {
    console.error('Error adding manual subscription:', error);
    throw error;
  }
};

export const addDirectSubscription = async (
  userId: string, 
  packageType: SubscriptionPackage,
  adminId: string
): Promise<void> => {
  // Get admin name for logging
  const adminDoc = await getDoc(doc(db, 'admins', adminId));
  const adminName = adminDoc.exists() ? adminDoc.data().displayName : undefined;
  try {
    // Normalize packageType to uppercase to match Firestore package IDs
    const normalizedPackageType = (packageType || '').toUpperCase().trim() as SubscriptionPackage;
    console.log('🚀 DIRECT SUBSCRIPTION: Starting addDirectSubscription for user:', userId, 'package:', normalizedPackageType, '(original:', packageType, ')');
    const user = await getUserById(userId);
    if (!user) throw new Error('User not found');

    // Import subscription functions
    const { getPackageConfig, calculateSubscriptionEndDate, isUpgrade, calculateDoubledDuration } = await import('./subscriptions');
    
    const packageConfig = await getPackageConfig(normalizedPackageType);
    const now = new Date();
    
    // Determine subscription type and calculate end date
    const isRenewal = user.subscription && 
      (user.subscription.packageType || '').toUpperCase().trim() === normalizedPackageType && 
      user.subscription.isActive;
    
    const isUpgradeTransaction = user.subscription && 
      user.subscription.isActive && 
      await isUpgrade((user.subscription.packageType || '').toUpperCase().trim() as SubscriptionPackage, normalizedPackageType);

    let endDate: Date;
    let isRenewalFlag = false;
    let isUpgradeFlag = false;

    if (isRenewal && user.subscription && user.subscription.isActive) {
      // Same package renewal - add standard duration to current end date
      const currentEndDate = new Date(user.subscription.endDate);
      endDate = new Date(currentEndDate.getTime() + (packageConfig.days * 24 * 60 * 60 * 1000));
      isRenewalFlag = true;
    } else if (isUpgradeTransaction && user.subscription) {
      // Upgrade - add standard duration to current end date (not doubled)
      const currentEndDate = new Date(user.subscription.endDate);
      endDate = new Date(currentEndDate.getTime() + (packageConfig.days * 24 * 60 * 60 * 1000));
      isUpgradeFlag = true;
    } else if (user.subscription && user.subscription.isActive) {
      // Stacking: Add new package time to existing subscription
      const remainingTime = user.subscription.endDate.getTime() - now.getTime();
      const newPackageTime = packageConfig.days * 24 * 60 * 60 * 1000;
      endDate = new Date(now.getTime() + remainingTime + newPackageTime);
    } else {
      // New subscription
      endDate = await calculateSubscriptionEndDate(user, packageType);
    }
    
    // Create new subscription directly - use normalized packageType
    const newSubscription = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      packageType: normalizedPackageType, // Store as uppercase to match Firestore package IDs
      startDate: Timestamp.fromDate(now),
      endDate: Timestamp.fromDate(endDate),
      isActive: true,
      transactionId: `direct_${Date.now()}`,
      amount: packageConfig.price, // Use actual package price
      isRenewal: isRenewalFlag,
      isUpgrade: isUpgradeFlag,
      previousPackage: user.subscription?.packageType ? (user.subscription.packageType.toUpperCase().trim() as SubscriptionPackage) : null,
      createdAt: Timestamp.fromDate(now),
      addedBy: adminId
    };

    // Update user document directly
    const userRef = doc(db, 'users', userId);
    const updatedSubscriptionHistory = [...(user.subscriptionHistory || []), newSubscription];
    
    // IMPORTANT: Do NOT deactivate previous subscriptions when adding a new one
    // Users can have multiple active subscriptions (e.g., Fedha, Chuma, Almasi)
    // All active subscriptions should remain active so users can access content from all packages they've paid for
    // Only deactivate subscriptions that have actually expired (handled by checkSubscriptionExpiry)
    // This matches the behavior of processSubscription function

    await updateDoc(userRef, {
      subscription: newSubscription,
      subscriptionHistory: updatedSubscriptionHistory.map(sub => ({
        ...sub,
        startDate: sub.startDate instanceof Date ? Timestamp.fromDate(sub.startDate) : sub.startDate,
        endDate: sub.endDate instanceof Date ? Timestamp.fromDate(sub.endDate) : sub.endDate,
        createdAt: sub.createdAt instanceof Date ? Timestamp.fromDate(sub.createdAt) : sub.createdAt
      }))
    });

    console.log('✅ DIRECT SUBSCRIPTION: Successfully added for user', userId, 'by admin', adminId, 'Package:', normalizedPackageType, 'Amount:', packageConfig.price);
    
    // Log activity
    await logActivity(
      'Direct subscription added',
      `${normalizedPackageType} subscription added for user ${user.displayName || user.phoneNumber || userId}`,
      'subscription',
      adminId,
      adminName,
      { userId, userPhone: user.phoneNumber, packageType: normalizedPackageType, amount: packageConfig.price }
    );
    
    // Force refresh user data in real-time
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        lastUpdated: Timestamp.now()
      });
      console.log('🔄 User data refresh triggered for real-time update');
    } catch (refreshError) {
      console.warn('Could not trigger user data refresh:', refreshError);
    }
  } catch (error) {
    console.error('Error adding direct subscription:', error);
    throw error;
  }
};

export const removeUserSubscription = async (
  userId: string,
  adminId: string
): Promise<void> => {
  try {
    const user = await getUserById(userId);
    if (!user) throw new Error('User not found');

    // Get admin name for logging
    const adminDoc = await getDoc(doc(db, 'admins', adminId));
    const adminName = adminDoc.exists() ? adminDoc.data().displayName : undefined;

    const userRef = doc(db, 'users', userId);
    
    // Deactivate all subscriptions in subscriptionHistory
    const deactivatedHistory = (user.subscriptionHistory || []).map(sub => ({
      ...sub,
      isActive: false
    })).map(sub => ({
      ...sub,
      startDate: sub.startDate instanceof Date ? Timestamp.fromDate(sub.startDate) : sub.startDate,
      endDate: sub.endDate instanceof Date ? Timestamp.fromDate(sub.endDate) : sub.endDate,
      createdAt: sub.createdAt instanceof Date ? Timestamp.fromDate(sub.createdAt) : sub.createdAt
    }));
    
    // Remove the active subscription AND deactivate all subscriptions in history
    await updateDoc(userRef, {
      subscription: null,
      subscriptionHistory: deactivatedHistory
    });

    console.log(`Subscription removed for user ${userId} by admin ${adminId}. All subscriptions deactivated.`);
    
    // Log activity
    await logActivity(
      'Subscription removed',
      `Subscription removed for user ${user.displayName || user.phoneNumber || userId}`,
      'subscription',
      adminId,
      adminName,
      { userId, userPhone: user.phoneNumber, packageType: user.subscription?.packageType }
    );
    
    // Force refresh user data in real-time
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        lastUpdated: Timestamp.now()
      });
      console.log('User data refresh triggered for real-time update');
    } catch (refreshError) {
      console.warn('Could not trigger user data refresh:', refreshError);
    }
  } catch (error) {
    console.error('Error removing user subscription:', error);
    throw error;
  }
};

// Content Management
export const createMovie = async (movieData: Omit<Movie, 'id' | 'createdAt' | 'updatedAt' | 'views'>): Promise<string> => {
  try {
    const docRef = await addDoc(collection(db, 'movies'), {
      ...movieData,
      views: 0,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      releaseDate: Timestamp.fromDate(movieData.releaseDate)
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating movie:', error);
    throw error;
  }
};

export const updateMovie = async (movieId: string, movieData: Partial<Movie>): Promise<void> => {
  try {
    const movieRef = doc(db, 'movies', movieId);
    const updateData = {
      ...movieData,
      updatedAt: Timestamp.now(),
      ...(movieData.releaseDate && { releaseDate: Timestamp.fromDate(movieData.releaseDate) })
    };
    await updateDoc(movieRef, updateData);
  } catch (error) {
    console.error('Error updating movie:', error);
    throw error;
  }
};

export const deleteMovie = async (movieId: string): Promise<void> => {
  try {
    const movieRef = doc(db, 'movies', movieId);
    await deleteDoc(movieRef);
  } catch (error) {
    console.error('Error deleting movie:', error);
    throw error;
  }
};

export const createSeries = async (seriesData: Omit<Series, 'id' | 'createdAt' | 'updatedAt' | 'views' | 'seasons'>): Promise<string> => {
  try {
    const docRef = await addDoc(collection(db, 'series'), {
      ...seriesData,
      views: 0,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating series:', error);
    throw error;
  }
};

export const updateSeries = async (seriesId: string, seriesData: Partial<Series>): Promise<void> => {
  try {
    const seriesRef = doc(db, 'series', seriesId);
    const updateData = {
      ...seriesData,
      updatedAt: Timestamp.now()
    };
    await updateDoc(seriesRef, updateData);
  } catch (error) {
    console.error('Error updating series:', error);
    throw error;
  }
};

export const deleteSeries = async (seriesId: string): Promise<void> => {
  try {
    const batch = writeBatch(db);
    
    // Delete series document
    const seriesRef = doc(db, 'series', seriesId);
    batch.delete(seriesRef);
    
    // Delete all seasons
    const seasonsQuery = query(collection(db, 'seasons'), where('seriesId', '==', seriesId));
    const seasonsSnapshot = await getDocs(seasonsQuery);
    seasonsSnapshot.docs.forEach(seasonDoc => {
      batch.delete(seasonDoc.ref);
    });
    
    // Delete all episodes
    const episodesQuery = query(collection(db, 'episodes'), where('seriesId', '==', seriesId));
    const episodesSnapshot = await getDocs(episodesQuery);
    episodesSnapshot.docs.forEach(episodeDoc => {
      batch.delete(episodeDoc.ref);
    });
    
    await batch.commit();
  } catch (error) {
    console.error('Error deleting series:', error);
    throw error;
  }
};

export const createStory = async (storyData: Omit<Story, 'id' | 'createdAt' | 'updatedAt' | 'views'>): Promise<string> => {
  try {
    const docRef = await addDoc(collection(db, 'stories'), {
      ...storyData,
      views: 0,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating story:', error);
    throw error;
  }
};

export const updateStory = async (storyId: string, storyData: Partial<Story>): Promise<void> => {
  try {
    const storyRef = doc(db, 'stories', storyId);
    const updateData = {
      ...storyData,
      updatedAt: Timestamp.now()
    };
    await updateDoc(storyRef, updateData);
  } catch (error) {
    console.error('Error updating story:', error);
    throw error;
  }
};

export const deleteStory = async (storyId: string): Promise<void> => {
  try {
    const storyRef = doc(db, 'stories', storyId);
    await deleteDoc(storyRef);
  } catch (error) {
    console.error('Error deleting story:', error);
    throw error;
  }
};

// Payment Management
export const getAllPayments = async (): Promise<PaymentRequest[]> => {
  try {
    const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
      createdAt: doc.data().createdAt.toDate(),
      ...(doc.data().completedAt && { completedAt: doc.data().completedAt.toDate() })
    })) as PaymentRequest[];
  } catch (error) {
    console.error('Error fetching payments:', error);
    return [];
  }
};

export const getPaymentById = async (paymentId: string): Promise<PaymentRequest | null> => {
  try {
    const docRef = doc(db, 'payments', paymentId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        ...data,
        id: docSnap.id,
        createdAt: data.createdAt.toDate(),
        ...(data.completedAt && { completedAt: data.completedAt.toDate() })
      } as PaymentRequest;
    }
    return null;
  } catch (error) {
    console.error('Error fetching payment:', error);
    return null;
  }
};

export const completePaymentManually = async (paymentId: string, adminId: string): Promise<void> => {
  try {
    // Get admin name and payment details for logging
    const [adminDoc, payment] = await Promise.all([
      getDoc(doc(db, 'admins', adminId)),
      getPaymentById(paymentId)
    ]);
    const adminName = adminDoc.exists() ? adminDoc.data().displayName : undefined;
    
    await completePayment(paymentId, true, adminId);
    
    // Log activity
    if (payment) {
      await logActivity(
        'Manual payment approved',
        `Payment of ${payment.amount} TZS for ${payment.packageType || payment.gameId || 'subscription'} approved`,
        'payment',
        adminId,
        adminName,
        { paymentId, amount: payment.amount, packageType: payment.packageType, gameId: payment.gameId }
      );
    }
  } catch (error) {
    console.error('Error completing payment manually:', error);
    throw error;
  }
};

export const failPaymentManually = async (paymentId: string, reason: string, adminId?: string): Promise<void> => {
  try {
    // Get admin name and payment details for logging
    let adminName: string | undefined;
    if (adminId) {
      const adminDoc = await getDoc(doc(db, 'admins', adminId));
      adminName = adminDoc.exists() ? adminDoc.data().displayName : undefined;
    }
    const payment = await getPaymentById(paymentId);
    
    await failPayment(paymentId, reason);
    
    // Log activity
    if (payment) {
      await logActivity(
        'Payment failed',
        `Payment of ${payment.amount} TZS failed: ${reason}`,
        'payment',
        adminId,
        adminName,
        { paymentId, amount: payment.amount, reason, packageType: payment.packageType }
      );
    }
  } catch (error) {
    console.error('Error failing payment manually:', error);
    throw error;
  }
};

// Analytics
export interface AdminAnalytics {
  totalUsers: number;
  activeSubscriptions: number;
  totalRevenue: number;
  monthlyRevenue: number;
  totalMovies: number;
  totalSeries: number;
  totalStories: number;
  pendingPayments: number;
  blockedUsers: number;
}

export const getAnalytics = async (): Promise<AdminAnalytics> => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Get all collections data in parallel
    const [usersSnapshot, paymentsSnapshot, moviesSnapshot, seriesSnapshot, storiesSnapshot] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'payments')),
      getDocs(collection(db, 'movies')),
      getDocs(collection(db, 'series')),
      getDocs(collection(db, 'stories'))
    ]);

    const users = usersSnapshot.docs.map(doc => doc.data() as User);
    const payments = paymentsSnapshot.docs.map(doc => ({
      ...doc.data(),
      createdAt: doc.data().createdAt.toDate(),
      ...(doc.data().completedAt && { completedAt: doc.data().completedAt.toDate() })
    })) as PaymentRequest[];

    // Calculate analytics
    const totalUsers = users.length;
    const activeSubscriptions = users.filter(user => 
      user.subscription && 
      user.subscription.isActive && 
      new Date(user.subscription.endDate) > now
    ).length;
    const blockedUsers = users.filter(user => user.isBlocked).length;

    const completedPayments = payments.filter(p => p.status === 'completed');
    const totalRevenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);
    const monthlyRevenue = completedPayments
      .filter(p => p.completedAt && p.completedAt >= startOfMonth)
      .reduce((sum, p) => sum + p.amount, 0);

    const pendingPayments = payments.filter(p => p.status === 'pending').length;

    return {
      totalUsers,
      activeSubscriptions,
      totalRevenue,
      monthlyRevenue,
      totalMovies: moviesSnapshot.size,
      totalSeries: seriesSnapshot.size,
      totalStories: storiesSnapshot.size,
      pendingPayments,
      blockedUsers
    };
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return {
      totalUsers: 0,
      activeSubscriptions: 0,
      totalRevenue: 0,
      monthlyRevenue: 0,
      totalMovies: 0,
      totalSeries: 0,
      totalStories: 0,
      pendingPayments: 0,
      blockedUsers: 0
    };
  }
};

// Real-time subscriptions for admin
export const subscribeToUsers = (callback: (users: User[]) => void) => {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
  
  return onSnapshot(q, (querySnapshot) => {
    const users = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        uid: data.uid || doc.id,
        createdAt: data.createdAt.toDate(),
        lastLoginAt: data.lastLoginAt.toDate(),
        subscription: data.subscription ? {
          ...data.subscription,
          startDate: data.subscription.startDate.toDate(),
          endDate: data.subscription.endDate.toDate(),
          createdAt: data.subscription.createdAt.toDate(),
        } : null,
      } as User;
    });
    callback(users);
  });
};

export const subscribeToPayments = (callback: (payments: PaymentRequest[]) => void) => {
  const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'));
  
  return onSnapshot(q, (querySnapshot) => {
    const payments = querySnapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
      createdAt: doc.data().createdAt.toDate(),
      ...(doc.data().completedAt && { completedAt: doc.data().completedAt.toDate() })
    })) as PaymentRequest[];
    callback(payments);
  });
};

export const subscribeToAnalytics = (callback: (analytics: AdminAnalytics) => void) => {
  // Subscribe to multiple collections for real-time analytics
  const unsubscribeUsers = onSnapshot(collection(db, 'users'), () => {
    getAnalytics().then(callback);
  });
  
  const unsubscribePayments = onSnapshot(collection(db, 'payments'), () => {
    getAnalytics().then(callback);
  });

  // Return combined unsubscribe function
  return () => {
    unsubscribeUsers();
    unsubscribePayments();
  };
};

// Detailed Analytics Interface
export interface DetailedAnalytics {
  // Basic metrics
  totalUsers: number;
  activeSubscriptions: number;
  totalRevenue: number;
  monthlyRevenue: number;
  weeklyRevenue: number;
  dailyRevenue: number;
  totalMovies: number;
  totalSeries: number;
  totalStories: number;
  pendingPayments: number;
  blockedUsers: number;
  
  // Revenue breakdown
  revenueByPackage: {
    FEDHA: number;
    CHUMA: number;
    DHAHABU: number;
    ALMASI: number;
    MALKIA: number;
  };
  
  // Subscription breakdown
  subscriptionsByPackage: {
    FEDHA: number;
    CHUMA: number;
    DHAHABU: number;
    ALMASI: number;
    MALKIA: number;
  };
  
  // Payment statistics
  totalPayments: number;
  completedPayments: number;
  failedPayments: number;
  cancelledPayments: number;
  successRate: number;
  
  // User statistics
  newUsersToday: number;
  newUsersThisWeek: number;
  newUsersThisMonth: number;
  usersWithSubscription: number;
  usersWithoutSubscription: number;
  
  // Revenue trends (last 7 days)
  dailyRevenueLast7Days: { date: string; revenue: number }[];
  
  // User growth (last 7 days)
  dailyUsersLast7Days: { date: string; users: number }[];
  
  // Payment trends (last 7 days)
  dailyPaymentsLast7Days: { date: string; completed: number; failed: number }[];
}

export const getDetailedAnalytics = async (): Promise<DetailedAnalytics> => {
  try {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // Get all collections data in parallel
    const [usersSnapshot, paymentsSnapshot, moviesSnapshot, seriesSnapshot, storiesSnapshot] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'payments')),
      getDocs(collection(db, 'movies')),
      getDocs(collection(db, 'series')),
      getDocs(collection(db, 'stories'))
    ]);

    const users = usersSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        uid: data.uid || doc.id,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        lastLoginAt: data.lastLoginAt?.toDate ? data.lastLoginAt.toDate() : new Date(),
        subscription: data.subscription ? {
          ...data.subscription,
          startDate: data.subscription.startDate?.toDate ? data.subscription.startDate.toDate() : new Date(),
          endDate: data.subscription.endDate?.toDate ? data.subscription.endDate.toDate() : new Date(),
        } : null,
      } as User;
    });
    
    const payments = paymentsSnapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
      createdAt: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date(),
      ...(doc.data().completedAt && { completedAt: doc.data().completedAt?.toDate ? doc.data().completedAt.toDate() : new Date() })
    })) as PaymentRequest[];

    // Basic metrics
    const totalUsers = users.length;
    const activeSubscriptions = users.filter(user => 
      user.subscription && 
      user.subscription.isActive && 
      new Date(user.subscription.endDate) > now
    ).length;
    const blockedUsers = users.filter(user => user.isBlocked).length;

    // Payment statistics
    const completedPayments = payments.filter(p => p.status === 'completed');
    const failedPayments = payments.filter(p => p.status === 'failed');
    const cancelledPayments = payments.filter(p => p.status === 'cancelled');
    const totalPayments = payments.length;
    const successRate = totalPayments > 0 ? (completedPayments.length / totalPayments) * 100 : 0;

    // Revenue calculations
    const totalRevenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);
    const monthlyRevenue = completedPayments
      .filter(p => p.completedAt && p.completedAt >= startOfMonth)
      .reduce((sum, p) => sum + p.amount, 0);
    const weeklyRevenue = completedPayments
      .filter(p => p.completedAt && p.completedAt >= startOfWeek)
      .reduce((sum, p) => sum + p.amount, 0);
    const dailyRevenue = completedPayments
      .filter(p => p.completedAt && p.completedAt >= startOfDay)
      .reduce((sum, p) => sum + p.amount, 0);

    // Revenue by package
    const revenueByPackage = {
      FEDHA: 0,
      CHUMA: 0,
      DHAHABU: 0,
      ALMASI: 0,
      MALKIA: 0
    };
    
    completedPayments.forEach(payment => {
      if (payment.packageType && revenueByPackage.hasOwnProperty(payment.packageType)) {
        revenueByPackage[payment.packageType as keyof typeof revenueByPackage] += payment.amount;
      }
    });

    // Subscriptions by package
    const subscriptionsByPackage = {
      FEDHA: 0,
      CHUMA: 0,
      DHAHABU: 0,
      ALMASI: 0,
      MALKIA: 0
    };
    
    users.forEach(user => {
      if (user.subscription && user.subscription.isActive && new Date(user.subscription.endDate) > now) {
        const packageType = user.subscription.packageType;
        if (subscriptionsByPackage.hasOwnProperty(packageType)) {
          subscriptionsByPackage[packageType as keyof typeof subscriptionsByPackage]++;
        }
      }
    });

    // User statistics
    const newUsersToday = users.filter(u => new Date(u.createdAt) >= startOfDay).length;
    const newUsersThisWeek = users.filter(u => new Date(u.createdAt) >= startOfWeek).length;
    const newUsersThisMonth = users.filter(u => new Date(u.createdAt) >= startOfMonth).length;
    const usersWithSubscription = users.filter(u => u.subscription && u.subscription.isActive && new Date(u.subscription.endDate) > now).length;
    const usersWithoutSubscription = totalUsers - usersWithSubscription;

    // Last 7 days revenue
    const dailyRevenueLast7Days: { date: string; revenue: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(date.getDate() + 1);
      
      const revenue = completedPayments
        .filter(p => p.completedAt && p.completedAt >= date && p.completedAt < nextDate)
        .reduce((sum, p) => sum + p.amount, 0);
      
      dailyRevenueLast7Days.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        revenue
      });
    }

    // Last 7 days users
    const dailyUsersLast7Days: { date: string; users: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(date.getDate() + 1);
      
      const usersCount = users.filter(u => {
        const userDate = new Date(u.createdAt);
        return userDate >= date && userDate < nextDate;
      }).length;
      
      dailyUsersLast7Days.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        users: usersCount
      });
    }

    // Last 7 days payments
    const dailyPaymentsLast7Days: { date: string; completed: number; failed: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(date.getDate() + 1);
      
      const completed = completedPayments.filter(p => {
        const paymentDate = p.completedAt || p.createdAt;
        return paymentDate >= date && paymentDate < nextDate;
      }).length;
      
      const failed = failedPayments.filter(p => {
        const paymentDate = p.createdAt;
        return paymentDate >= date && paymentDate < nextDate;
      }).length;
      
      dailyPaymentsLast7Days.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        completed,
        failed
      });
    }

    return {
      totalUsers,
      activeSubscriptions,
      totalRevenue,
      monthlyRevenue,
      weeklyRevenue,
      dailyRevenue,
      totalMovies: moviesSnapshot.size,
      totalSeries: seriesSnapshot.size,
      totalStories: storiesSnapshot.size,
      pendingPayments: payments.filter(p => p.status === 'pending').length,
      blockedUsers,
      revenueByPackage,
      subscriptionsByPackage,
      totalPayments,
      completedPayments: completedPayments.length,
      failedPayments: failedPayments.length,
      cancelledPayments: cancelledPayments.length,
      successRate,
      newUsersToday,
      newUsersThisWeek,
      newUsersThisMonth,
      usersWithSubscription,
      usersWithoutSubscription,
      dailyRevenueLast7Days,
      dailyUsersLast7Days,
      dailyPaymentsLast7Days
    };
  } catch (error) {
    console.error('Error fetching detailed analytics:', error);
    return {
      totalUsers: 0,
      activeSubscriptions: 0,
      totalRevenue: 0,
      monthlyRevenue: 0,
      weeklyRevenue: 0,
      dailyRevenue: 0,
      totalMovies: 0,
      totalSeries: 0,
      totalStories: 0,
      pendingPayments: 0,
      blockedUsers: 0,
      revenueByPackage: { FEDHA: 0, CHUMA: 0, DHAHABU: 0, ALMASI: 0, MALKIA: 0 },
      subscriptionsByPackage: { FEDHA: 0, CHUMA: 0, DHAHABU: 0, ALMASI: 0, MALKIA: 0 },
      totalPayments: 0,
      completedPayments: 0,
      failedPayments: 0,
      cancelledPayments: 0,
      successRate: 0,
      newUsersToday: 0,
      newUsersThisWeek: 0,
      newUsersThisMonth: 0,
      usersWithSubscription: 0,
      usersWithoutSubscription: 0,
      dailyRevenueLast7Days: [],
      dailyUsersLast7Days: [],
      dailyPaymentsLast7Days: []
    };
  }
};

export const subscribeToDetailedAnalytics = (callback: (analytics: DetailedAnalytics) => void) => {
  // Subscribe to multiple collections for real-time analytics
  const unsubscribeUsers = onSnapshot(collection(db, 'users'), () => {
    getDetailedAnalytics().then(callback);
  });
  
  const unsubscribePayments = onSnapshot(collection(db, 'payments'), () => {
    getDetailedAnalytics().then(callback);
  });
  
  const unsubscribeMovies = onSnapshot(collection(db, 'movies'), () => {
    getDetailedAnalytics().then(callback);
  });
  
  const unsubscribeSeries = onSnapshot(collection(db, 'series'), () => {
    getDetailedAnalytics().then(callback);
  });
  
  const unsubscribeStories = onSnapshot(collection(db, 'stories'), () => {
    getDetailedAnalytics().then(callback);
  });

  // Return combined unsubscribe function
  return () => {
    unsubscribeUsers();
    unsubscribePayments();
    unsubscribeMovies();
    unsubscribeSeries();
    unsubscribeStories();
  };
};

// Activity Log Types
export interface ActivityLog {
  id: string;
  title: string;
  description: string;
  type: 'admin_action' | 'system_event' | 'user_action' | 'payment' | 'content' | 'subscription';
  adminId?: string;
  adminName?: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

// Log activity to Firestore
export const logActivity = async (
  title: string,
  description: string,
  type: ActivityLog['type'],
  adminId?: string,
  adminName?: string,
  metadata?: Record<string, any>
): Promise<void> => {
  try {
    await addDoc(collection(db, 'activityLogs'), {
      title,
      description,
      type,
      adminId: adminId || null,
      adminName: adminName || null,
      timestamp: Timestamp.now(),
      metadata: metadata || {}
    });
  } catch (error) {
    console.error('Error logging activity:', error);
    // Don't throw - activity logging should not break the main flow
  }
};

// Get recent activity logs
export const getActivityLogs = async (limitCount: number = 20): Promise<ActivityLog[]> => {
  try {
    const logsRef = collection(db, 'activityLogs');
    const q = query(logsRef, orderBy('timestamp', 'desc'), limit(limitCount));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data.title,
        description: data.description,
        type: data.type,
        adminId: data.adminId,
        adminName: data.adminName,
        timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(data.timestamp),
        metadata: data.metadata || {}
      };
    });
  } catch (error) {
    console.error('Error fetching activity logs:', error);
    return [];
  }
};

// Subscribe to activity logs in real-time
export const subscribeToActivityLogs = (
  callback: (logs: ActivityLog[]) => void,
  limitCount: number = 20
): (() => void) => {
  const logsRef = collection(db, 'activityLogs');
  const q = query(logsRef, orderBy('timestamp', 'desc'), limit(limitCount));
  
  return onSnapshot(q, (querySnapshot) => {
    const logs: ActivityLog[] = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data.title,
        description: data.description,
        type: data.type,
        adminId: data.adminId,
        adminName: data.adminName,
        timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(data.timestamp),
        metadata: data.metadata || {}
      };
    });
    callback(logs);
  });
};

// Storage Usage Types
export interface StorageUsage {
  contentCDN: {
    used: number; // percentage
    total: number; // estimated total items
    usedItems: number; // actual items
  };
  database: {
    used: number; // percentage
    total: number; // estimated total documents
    usedDocs: number; // actual document count
  };
  previewAssets: {
    used: number; // percentage
    total: number; // estimated total assets
    usedAssets: number; // actual asset count
  };
}

// Calculate storage usage
export const getStorageUsage = async (): Promise<StorageUsage> => {
  try {
    // Get counts from Firestore
    const [usersSnapshot, moviesSnapshot, seriesSnapshot, storiesSnapshot, paymentsSnapshot] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'movies')),
      getDocs(collection(db, 'series')),
      getDocs(collection(db, 'stories')),
      getDocs(collection(db, 'payments'))
    ]);

    // Calculate database usage (estimate based on document count)
    // Firestore free tier: 1GB storage, ~1M documents
    // We'll estimate based on document count (assuming average 1KB per doc)
    const totalDocs = usersSnapshot.size + moviesSnapshot.size + seriesSnapshot.size + storiesSnapshot.size + paymentsSnapshot.size;
    const estimatedDocSize = 1; // KB per document (conservative estimate)
    const totalDocSizeKB = totalDocs * estimatedDocSize;
    const firestoreFreeTierKB = 1024 * 1024; // 1GB in KB
    const databaseUsedPercent = Math.min((totalDocSizeKB / firestoreFreeTierKB) * 100, 100);

    // Calculate Content CDN usage (based on content items)
    // Estimate: Each movie/series/episode uses external CDN (Google Drive, etc.)
    // We'll estimate based on number of content items
    const totalContentItems = moviesSnapshot.size + seriesSnapshot.size;
    const estimatedCDNItems = 10000; // Estimated max items
    const contentCDNUsedPercent = Math.min((totalContentItems / estimatedCDNItems) * 100, 100);

    // Calculate Preview Assets (thumbnails)
    // Count items with thumbnail URLs
    let thumbnailCount = 0;
    moviesSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.thumbnailUrl) thumbnailCount++;
    });
    seriesSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.thumbnailUrl) thumbnailCount++;
      // Also count episode thumbnails
      if (data.seasons) {
        data.seasons.forEach((season: any) => {
          if (season.thumbnailUrl) thumbnailCount++;
          if (season.episodes) {
            season.episodes.forEach((episode: any) => {
              if (episode.thumbnailUrl) thumbnailCount++;
            });
          }
        });
      }
    });
    storiesSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.thumbnailUrl) thumbnailCount++;
    });
    
    const estimatedMaxThumbnails = 5000; // Estimated max thumbnails
    const previewAssetsUsedPercent = Math.min((thumbnailCount / estimatedMaxThumbnails) * 100, 100);

    return {
      contentCDN: {
        used: Math.round(contentCDNUsedPercent),
        total: estimatedCDNItems,
        usedItems: totalContentItems
      },
      database: {
        used: Math.round(databaseUsedPercent),
        total: 1000000, // Firestore free tier limit
        usedDocs: totalDocs
      },
      previewAssets: {
        used: Math.round(previewAssetsUsedPercent),
        total: estimatedMaxThumbnails,
        usedAssets: thumbnailCount
      }
    };
  } catch (error) {
    console.error('Error calculating storage usage:', error);
    // Return default values on error
    return {
      contentCDN: { used: 0, total: 10000, usedItems: 0 },
      database: { used: 0, total: 1000000, usedDocs: 0 },
      previewAssets: { used: 0, total: 5000, usedAssets: 0 }
    };
  }
};

// Subscribe to storage usage updates
export const subscribeToStorageUsage = (callback: (usage: StorageUsage) => void): (() => void) => {
  // Update storage usage when collections change
  const unsubscribeUsers = onSnapshot(collection(db, 'users'), () => {
    getStorageUsage().then(callback);
  });
  
  const unsubscribeMovies = onSnapshot(collection(db, 'movies'), () => {
    getStorageUsage().then(callback);
  });
  
  const unsubscribeSeries = onSnapshot(collection(db, 'series'), () => {
    getStorageUsage().then(callback);
  });
  
  const unsubscribeStories = onSnapshot(collection(db, 'stories'), () => {
    getStorageUsage().then(callback);
  });

  // Initial load
  getStorageUsage().then(callback);

  return () => {
    unsubscribeUsers();
    unsubscribeMovies();
    unsubscribeSeries();
    unsubscribeStories();
  };
};

// Update admin profile
export const updateAdminProfile = async (
  adminId: string,
  profileData: {
    displayName?: string;
    profilePhotoURL?: string | null;
  }
): Promise<void> => {
  try {
    if (!adminId) {
      throw new Error('Admin ID is required');
    }

    const adminRef = doc(db, 'admins', adminId);
    
    // Check if admin document exists
    const adminDocCheck = await getDoc(adminRef);
    if (!adminDocCheck.exists()) {
      throw new Error('Admin document not found. Please contact system administrator.');
    }

    const updateData: any = {
      updatedAt: Timestamp.now()
    };

    if (profileData.displayName !== undefined && profileData.displayName !== null) {
      if (typeof profileData.displayName !== 'string' || !profileData.displayName.trim()) {
        throw new Error('Display name must be a non-empty string');
      }
      updateData.displayName = profileData.displayName.trim();
    }

    if (profileData.profilePhotoURL !== undefined) {
      // Allow null to remove photo, or a valid string URL
      if (profileData.profilePhotoURL !== null && typeof profileData.profilePhotoURL !== 'string') {
        throw new Error('Profile photo URL must be a valid URL string or null');
      }
      // Explicitly set to null if provided, or the string value
      // Use FieldValue.delete() equivalent by setting to null (Firestore will store null)
      updateData.profilePhotoURL = profileData.profilePhotoURL === null ? null : profileData.profilePhotoURL;
      console.log('📸 Profile photo URL update:', {
        provided: profileData.profilePhotoURL,
        type: typeof profileData.profilePhotoURL,
        isNull: profileData.profilePhotoURL === null,
        willSave: updateData.profilePhotoURL
      });
    }

    // Get old admin data before update
    const adminDocBefore = await getDoc(adminRef);
    const oldAdminData = adminDocBefore.exists() ? adminDocBefore.data() : null;
    const oldDisplayName = oldAdminData?.displayName;

    console.log('📝 Updating admin profile:', { 
      adminId, 
      updateData,
      updateDataKeys: Object.keys(updateData),
      updateDataValues: updateData
    });
    
    try {
      await updateDoc(adminRef, updateData);
      console.log('✅ updateDoc completed successfully');
    } catch (updateError: any) {
      console.error('❌ updateDoc failed:', updateError);
      console.error('Error code:', updateError?.code);
      console.error('Error message:', updateError?.message);
      throw updateError;
    }
    
    // Verify the update was saved correctly - wait a bit for Firestore to propagate
    // Use getDocFromServer to force a server read and bypass cache
    await new Promise(resolve => setTimeout(resolve, 500));
    const verifyDoc = await getDocFromServer(adminRef);
    if (verifyDoc.exists()) {
      const verifiedData = verifyDoc.data();
      console.log('✅ Verified saved data from Firestore:', {
        displayName: verifiedData.displayName,
        profilePhotoURL: verifiedData.profilePhotoURL,
        profilePhotoURLType: typeof verifiedData.profilePhotoURL,
        profilePhotoURLIsNull: verifiedData.profilePhotoURL === null,
        profilePhotoURLEmpty: verifiedData.profilePhotoURL === '',
        allFields: {
          uid: verifiedData.uid,
          email: verifiedData.email,
          displayName: verifiedData.displayName,
          profilePhotoURL: verifiedData.profilePhotoURL,
          role: verifiedData.role
        }
      });
      
      // Check if the update actually took effect
      if (updateData.displayName && verifiedData.displayName !== updateData.displayName) {
        console.error('⚠️ WARNING: displayName was not saved correctly!', {
          expected: updateData.displayName,
          actual: verifiedData.displayName
        });
      }
      if (updateData.profilePhotoURL !== undefined && verifiedData.profilePhotoURL !== updateData.profilePhotoURL) {
        console.error('⚠️ WARNING: profilePhotoURL was not saved correctly!', {
          expected: updateData.profilePhotoURL,
          actual: verifiedData.profilePhotoURL,
          expectedType: typeof updateData.profilePhotoURL,
          actualType: typeof verifiedData.profilePhotoURL
        });
      }
    } else {
      console.error('❌ CRITICAL: Admin document does not exist after update!');
    }

    // Get updated admin data
    const adminDocAfter = await getDoc(adminRef);
    const newAdminData = adminDocAfter.exists() ? adminDocAfter.data() : null;
    const newDisplayName = profileData.displayName || newAdminData?.displayName;

    // Update adminName in recent activity logs (last 100) if display name changed
    if (profileData.displayName && oldDisplayName && profileData.displayName !== oldDisplayName) {
      try {
        const logsRef = collection(db, 'activityLogs');
        const q = query(
          logsRef,
          where('adminId', '==', adminId),
          orderBy('timestamp', 'desc'),
          limit(100)
        );
        const logsSnapshot = await getDocs(q);
        
        if (!logsSnapshot.empty) {
          const batch = writeBatch(db);
          logsSnapshot.docs.forEach((logDoc) => {
            batch.update(logDoc.ref, {
              adminName: newDisplayName
            });
          });
          await batch.commit();
          console.log(`✅ Updated admin name in ${logsSnapshot.size} recent activity logs`);
        }
      } catch (error) {
        console.warn('Could not update activity logs with new admin name:', error);
        // Don't throw - this is a nice-to-have feature
      }

      // Log activity for profile update
      await logActivity(
        'Profile updated',
        `Admin ${oldDisplayName} updated their profile name to ${newDisplayName}`,
        'admin_action',
        adminId,
        newDisplayName,
        { oldDisplayName, newDisplayName }
      );
    } else {
      // Log activity for profile update
      await logActivity(
        'Profile updated',
        `Admin profile information updated`,
        'admin_action',
        adminId,
        newDisplayName,
        { changes: Object.keys(profileData) }
      );
    }

    console.log('✅ Admin profile updated successfully');
  } catch (error) {
    console.error('Error updating admin profile:', error);
    throw error;
  }
};