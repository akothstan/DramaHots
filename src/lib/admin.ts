import { 
  collection, 
  doc, 
  getDocs, 
  getDoc,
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
    const q = query(collection(db, 'users'), where('phoneNumber', '==', phoneNumber));
    const querySnapshot = await getDocs(q);
    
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
    return null;
  } catch (error) {
    console.error('Error fetching user by phone number:', error);
    return null;
  }
};

export const blockUser = async (userId: string): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      isBlocked: true,
      blockedAt: Timestamp.now()
    });
  } catch (error) {
    console.error('Error blocking user:', error);
    throw error;
  }
};

export const unblockUser = async (userId: string): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      isBlocked: false,
      unblockedAt: Timestamp.now()
    });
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
    console.log('💰 MANUAL PAYMENT: Starting addManualSubscription for user:', userId, 'package:', packageType);
    const user = await getUserById(userId);
    if (!user) throw new Error('User not found');

    // Create a manual payment record for tracking
    const paymentData = {
      userId,
      packageType,
      amount: 0, // Manual subscription
      phoneNumber: user.phoneNumber,
      status: 'completed' as const,
      isManuallyCompleted: true,
      completedBy: adminId,
      createdAt: Timestamp.now(),
      completedAt: Timestamp.now()
    };

    const paymentRef = await addDoc(collection(db, 'payments'), paymentData);
    
    // Process the subscription
    await processSubscription(user, packageType, paymentRef.id, true, adminId);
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
  try {
    console.log('🚀 DIRECT SUBSCRIPTION: Starting addDirectSubscription for user:', userId, 'package:', packageType);
    const user = await getUserById(userId);
    if (!user) throw new Error('User not found');

    // Import subscription functions
    const { SUBSCRIPTION_PACKAGES, calculateSubscriptionEndDate, isUpgrade, calculateDoubledDuration } = await import('./subscriptions');
    
    const packageConfig = SUBSCRIPTION_PACKAGES[packageType];
    const now = new Date();
    
    // Determine subscription type and calculate end date
    const isRenewal = user.subscription && 
      user.subscription.packageType === packageType && 
      user.subscription.isActive;
    
    const isUpgradeTransaction = user.subscription && 
      user.subscription.isActive && 
      isUpgrade(user.subscription.packageType, packageType);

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
      endDate = calculateSubscriptionEndDate(user, packageType);
    }
    
    // Create new subscription directly
    const newSubscription = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      packageType,
      startDate: Timestamp.fromDate(now),
      endDate: Timestamp.fromDate(endDate),
      isActive: true,
      transactionId: `direct_${Date.now()}`,
      amount: packageConfig.price, // Use actual package price
      isRenewal: isRenewalFlag,
      isUpgrade: isUpgradeFlag,
      previousPackage: user.subscription?.packageType || null,
      createdAt: Timestamp.fromDate(now),
      addedBy: adminId
    };

    // Update user document directly
    const userRef = doc(db, 'users', userId);
    const updatedSubscriptionHistory = [...(user.subscriptionHistory || []), newSubscription];
    
    // Deactivate previous subscription if exists
    if (user.subscription) {
      const updatedHistory = updatedSubscriptionHistory.map(sub => 
        sub.id === user.subscription?.id ? { ...sub, isActive: false } : sub
      );
      updatedSubscriptionHistory.splice(0, updatedSubscriptionHistory.length, ...updatedHistory);
    }

    await updateDoc(userRef, {
      subscription: newSubscription,
      subscriptionHistory: updatedSubscriptionHistory.map(sub => ({
        ...sub,
        startDate: sub.startDate instanceof Date ? Timestamp.fromDate(sub.startDate) : sub.startDate,
        endDate: sub.endDate instanceof Date ? Timestamp.fromDate(sub.endDate) : sub.endDate,
        createdAt: sub.createdAt instanceof Date ? Timestamp.fromDate(sub.createdAt) : sub.createdAt
      }))
    });

    console.log('✅ DIRECT SUBSCRIPTION: Successfully added for user', userId, 'by admin', adminId, 'Package:', packageType, 'Amount:', packageConfig.price);
    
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

    const userRef = doc(db, 'users', userId);
    
    // Remove the active subscription
    await updateDoc(userRef, {
      subscription: null
    });

    console.log(`Subscription removed for user ${userId} by admin ${adminId}`);
    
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
    await completePayment(paymentId, true, adminId);
  } catch (error) {
    console.error('Error completing payment manually:', error);
    throw error;
  }
};

export const failPaymentManually = async (paymentId: string, reason: string): Promise<void> => {
  try {
    await failPayment(paymentId, reason);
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
