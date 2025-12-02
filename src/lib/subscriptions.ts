import { 
  collection, 
  doc, 
  updateDoc, 
  addDoc, 
  query, 
  where, 
  getDocs,
  getDoc,
  Timestamp,
  onSnapshot,
  orderBy
} from 'firebase/firestore';
import { db } from './firebase';
import { 
  User, 
  UserSubscription, 
  SubscriptionPackage, 
  PaymentRequest, 
  PaymentStatus 
} from '@/types';
import { getAllPackages, getPackage, PackageConfig, initializeDefaultPackages } from './package-management';

// Fallback packages (used if Firestore packages are not available)
// Only game packages remain as fallback - subscription packages must come from Firestore
const FALLBACK_PACKAGES: Partial<Record<SubscriptionPackage, { days: number; price: number; name: string }>> = {
  KITONGA: { days: 0, price: 1000, name: 'KITONGA' },
  SWALA: { days: 0, price: 5000, name: 'SWALA' },
  ZEBRA: { days: 0, price: 8000, name: 'ZEBRA' },
  SIMBA: { days: 0, price: 9000, name: 'SIMBA' }
};

// Cache for packages
let packagesCache: Map<SubscriptionPackage, PackageConfig> | null = null;
let packagesCacheTime: number = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Cache for package hierarchy (sorted by order)
let packageHierarchyCache: SubscriptionPackage[] | null = null;

// Function to invalidate package cache (call this when packages are updated)
export const invalidatePackageCache = (): void => {
  console.log('🔄 Invalidating package cache...');
  packagesCache = null;
  packagesCacheTime = 0;
  packageHierarchyCache = null; // Also invalidate hierarchy cache
  console.log('✅ Package cache invalidated');
};

// Get packages from Firestore with caching
const getPackagesFromFirestore = async (): Promise<Map<SubscriptionPackage, PackageConfig>> => {
  const now = Date.now();
  
  // Return cached packages if still valid
  if (packagesCache && (now - packagesCacheTime) < CACHE_DURATION) {
    return packagesCache;
  }
  
  try {
    const packages = await getAllPackages();
    const packagesMap = new Map<SubscriptionPackage, PackageConfig>();
    
    packages.forEach(pkg => {
      if (pkg.isActive) {
        packagesMap.set(pkg.id as SubscriptionPackage, pkg);
      }
    });
    
    packagesCache = packagesMap;
    packagesCacheTime = now;
    
    // Update hierarchy cache - include ALL active packages (both subscription and game packages)
    // Sort by order for hierarchy, but also include game packages (days = 0) for exact matching
    const allPackages = Array.from(packagesMap.values())
      .filter(pkg => pkg.isActive)
      .sort((a, b) => {
        // Subscription packages (days > 0) first, sorted by order
        if (a.days > 0 && b.days > 0) {
          return a.order - b.order;
        }
        // Game packages (days = 0) after subscription packages
        if (a.days > 0) return -1;
        if (b.days > 0) return 1;
        // Both are game packages, sort by order
        return a.order - b.order;
      })
      .map(pkg => pkg.id as SubscriptionPackage);
    
    packageHierarchyCache = allPackages;
    console.log('📦 Updated package hierarchy cache:', allPackages);
    
    return packagesMap;
  } catch (error) {
    console.error('Error fetching packages from Firestore:', error);
    // Return empty map - packages must be configured in Firestore
    // Only return game packages as fallback if needed
    const fallbackMap = new Map<SubscriptionPackage, PackageConfig>();
    Object.entries(FALLBACK_PACKAGES).forEach(([id, config]) => {
      if (config) {
        fallbackMap.set(id as SubscriptionPackage, {
          id: id as SubscriptionPackage,
          name: config.name,
          price: config.price,
          days: config.days,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          order: 0
        });
      }
    });
    return fallbackMap;
  }
};

// Get package config (with fallback)
export const getPackageConfig = async (packageType: SubscriptionPackage): Promise<{ days: number; price: number; name: string }> => {
  // Normalize packageType to uppercase to match Firestore package IDs
  const normalizedPackageType = (packageType || '').toUpperCase().trim() as SubscriptionPackage;
  
  try {
    const packages = await getPackagesFromFirestore();
    const pkg = packages.get(normalizedPackageType);
    
    if (pkg) {
      console.log(`📦 Package config for ${normalizedPackageType} (original: ${packageType}):`, { days: pkg.days, price: pkg.price, name: pkg.name });
      return {
        days: pkg.days,
        price: pkg.price,
        name: pkg.name
      };
    } else {
      console.warn(`⚠️ Package ${normalizedPackageType} (original: ${packageType}) not found in Firestore, using fallback`);
    }
  } catch (error) {
    console.error('Error getting package config:', error);
  }
  
  // Fallback to hardcoded packages (only for game packages) - also normalize
  const fallback = FALLBACK_PACKAGES[normalizedPackageType];
  if (fallback) {
    console.log(`📦 Using fallback config for ${normalizedPackageType}:`, fallback);
    return fallback;
  }
  
  // If no fallback available, throw error - package must be configured in Firestore
  console.error(`❌ Package ${normalizedPackageType} (original: ${packageType}) not found in Firestore and no fallback available`);
  throw new Error(`Package ${normalizedPackageType} is not configured. Please add it in the admin panel.`);
};

// Legacy SUBSCRIPTION_PACKAGES export for backward compatibility
export const SUBSCRIPTION_PACKAGES = new Proxy({} as Record<SubscriptionPackage, { days: number; price: number; name: string }>, {
  get: async (target, prop: string) => {
    const packageType = prop as SubscriptionPackage;
    return await getPackageConfig(packageType);
  }
}) as Record<SubscriptionPackage, { days: number; price: number; name: string }>;

export const getPackageHierarchy = async (): Promise<SubscriptionPackage[]> => {
  try {
    const packages = await getPackagesFromFirestore();
    // Return only subscription packages (with days > 0), sorted by order
    const hierarchy = Array.from(packages.values())
      .filter(pkg => pkg.days > 0 && pkg.isActive)
      .sort((a, b) => a.order - b.order)
      .map(pkg => pkg.id as SubscriptionPackage);
    
    // Update cache
    packageHierarchyCache = hierarchy;
    return hierarchy;
  } catch (error) {
    console.error('Error getting package hierarchy:', error);
    // Return empty array - packages must be configured in Firestore
    return [] as SubscriptionPackage[];
  }
};

// Preload package cache to ensure hierarchy is available
export const preloadPackageCache = async (): Promise<void> => {
  try {
    await getPackagesFromFirestore();
    console.log('✅ Package cache preloaded');
  } catch (error) {
    console.error('Error preloading package cache:', error);
  }
};

// Set up real-time listener for package changes
// This invalidates the cache immediately when packages are added/removed/updated
let packageListenerUnsubscribe: (() => void) | null = null;

export const setupPackageRealtimeListener = (): (() => void) => {
  // If listener already exists, return existing unsubscribe function
  if (packageListenerUnsubscribe) {
    return packageListenerUnsubscribe;
  }

  console.log('🔔 Setting up real-time package listener...');
  
  const packagesRef = collection(db, 'subscriptionPackages');
  const q = query(packagesRef, orderBy('order', 'asc'));
  
  packageListenerUnsubscribe = onSnapshot(q, async (snapshot) => {
    console.log('📦 Package collection changed - updating cache immediately');
    
    // Immediately update cache with fresh data from snapshot
    try {
      const { getAllPackages } = await import('./package-management');
      const packages = await getAllPackages();
      const packagesMap = new Map<SubscriptionPackage, PackageConfig>();
      
      packages.forEach(pkg => {
        if (pkg.isActive) {
          packagesMap.set(pkg.id as SubscriptionPackage, pkg);
        }
      });
      
      // Update cache immediately (bypass cache duration check)
      packagesCache = packagesMap;
      packagesCacheTime = Date.now();
      
      // Update hierarchy cache
      const allPackages = Array.from(packagesMap.values())
        .filter(pkg => pkg.isActive)
        .sort((a, b) => {
          if (a.days > 0 && b.days > 0) {
            return a.order - b.order;
          }
          if (a.days > 0) return -1;
          if (b.days > 0) return 1;
          return a.order - b.order;
        })
        .map(pkg => pkg.id as SubscriptionPackage);
      
      packageHierarchyCache = allPackages;
      console.log('✅ Package cache updated in real-time:', allPackages);
    } catch (error) {
      console.error('Error updating package cache from real-time listener:', error);
      // Fallback: just invalidate cache
      invalidatePackageCache();
    }
  }, (error) => {
    console.error('Error in package real-time listener:', error);
  });

  console.log('✅ Real-time package listener set up');
  
  return packageListenerUnsubscribe;
};

// Cleanup function to remove listener
export const cleanupPackageRealtimeListener = (): void => {
  if (packageListenerUnsubscribe) {
    console.log('🧹 Cleaning up package real-time listener');
    packageListenerUnsubscribe();
    packageListenerUnsubscribe = null;
  }
};

export const isUpgrade = async (currentPackage: SubscriptionPackage, newPackage: SubscriptionPackage): Promise<boolean> => {
  const hierarchy = await getPackageHierarchy();
  return hierarchy.indexOf(newPackage) > hierarchy.indexOf(currentPackage);
};

export const calculateSubscriptionEndDate = async (
  user: User, 
  packageType: SubscriptionPackage, 
  isRenewal: boolean = false
): Promise<Date> => {
  const packageConfig = await getPackageConfig(packageType);
  const now = new Date();
  
  console.log(`📅 Calculating end date for ${packageType}:`, {
    packageDays: packageConfig.days,
    isRenewal,
    hasActiveSubscription: user.subscription?.isActive
  });
  
  if (user.subscription && user.subscription.isActive && isRenewal) {
    // If renewing active subscription, extend from current end date
    const currentEndDate = new Date(user.subscription.endDate);
    if (currentEndDate > now) {
      // Subscription still active, extend from end date
      const newEndDate = new Date(currentEndDate.getTime() + (packageConfig.days * 24 * 60 * 60 * 1000));
      console.log(`📅 Renewal: Extending from ${currentEndDate.toISOString()} to ${newEndDate.toISOString()} (+${packageConfig.days} days)`);
      return newEndDate;
    }
  }
  
  // New subscription or expired subscription
  const newEndDate = new Date(now.getTime() + (packageConfig.days * 24 * 60 * 60 * 1000));
  console.log(`📅 New subscription: ${now.toISOString()} to ${newEndDate.toISOString()} (+${packageConfig.days} days)`);
  return newEndDate;
};

export const calculateDoubledDuration = async (
  user: User, 
  packageType: SubscriptionPackage
): Promise<Date> => {
  const packageConfig = await getPackageConfig(packageType);
  const now = new Date();
  let baseEndDate: Date;

  if (user.subscription && user.subscription.isActive) {
    const currentEndDate = new Date(user.subscription.endDate);
    if (currentEndDate > now) {
      // Current subscription is active, use its end date as base
      baseEndDate = currentEndDate;
    } else {
      baseEndDate = now;
    }
  } else {
    baseEndDate = now;
  }

  // Double the package duration
  const doubleDuration = packageConfig.days * 2;
  return new Date(baseEndDate.getTime() + (doubleDuration * 24 * 60 * 60 * 1000));
};

export const processSubscription = async (
  user: User,
  packageType: SubscriptionPackage,
  paymentId: string,
  isManuallyCompleted: boolean = false,
  completedBy?: string
): Promise<UserSubscription> => {
  // Normalize packageType to uppercase to match Firestore package IDs
  const normalizedPackageType = (packageType || '').toUpperCase().trim() as SubscriptionPackage;
  console.log('📦 Processing subscription - Original:', packageType, 'Normalized:', normalizedPackageType);
  
  const packageConfig = await getPackageConfig(normalizedPackageType);
  const now = new Date();
  
  // Determine if this is a renewal or upgrade - normalize existing subscription packageType for comparison
  const existingPackageType = user.subscription?.packageType ? (user.subscription.packageType.toUpperCase().trim() as SubscriptionPackage) : null;
  const isRenewal = user.subscription && 
    existingPackageType === normalizedPackageType && 
    user.subscription.isActive;
  
  const isUpgradeTransaction = user.subscription && 
    user.subscription.isActive && 
    existingPackageType &&
    await isUpgrade(existingPackageType, normalizedPackageType);

  let endDate: Date;
  let amount = packageConfig.price;

  if (isRenewal && user.subscription && user.subscription.isActive) {
    // Same package renewal - add standard duration to current end date
    const currentEndDate = new Date(user.subscription.endDate);
    endDate = new Date(currentEndDate.getTime() + (packageConfig.days * 24 * 60 * 60 * 1000));
  } else if (isUpgradeTransaction && user.subscription) {
    // Upgrade - add standard duration to current end date (not doubled)
    const currentEndDate = new Date(user.subscription.endDate);
    endDate = new Date(currentEndDate.getTime() + (packageConfig.days * 24 * 60 * 60 * 1000));
  } else if (user.subscription && user.subscription.isActive) {
    // Stacking: Add new package time to existing subscription
    const remainingTime = user.subscription.endDate.getTime() - now.getTime();
    const newPackageTime = packageConfig.days * 24 * 60 * 60 * 1000;
    endDate = new Date(now.getTime() + remainingTime + newPackageTime);
  } else {
    // New subscription
    endDate = await calculateSubscriptionEndDate(user, packageType);
  }

  // Create new subscription record - use normalized packageType
  const newSubscription: UserSubscription = {
    id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    packageType: normalizedPackageType, // Store as uppercase to match Firestore package IDs
    startDate: now,
    endDate,
    isActive: true,
    transactionId: paymentId,
    amount,
    isRenewal: !!isRenewal,
    isUpgrade: !!isUpgradeTransaction,
    previousPackage: existingPackageType,
    createdAt: now
  };

  // Update user document
  const userRef = doc(db, 'users', user.uid);
  const updatedSubscriptionHistory = [...(user.subscriptionHistory || []), newSubscription];
  
  // IMPORTANT: Do NOT deactivate previous subscriptions when adding a new one
  // Users can have multiple active subscriptions (e.g., Fedha, Chuma, Almasi)
  // All active subscriptions should remain active so users can access content from all packages they've paid for
  // Only deactivate subscriptions that have actually expired (handled by checkSubscriptionExpiry)
  // This allows users to accumulate subscription days across different packages

  await updateDoc(userRef, {
    subscription: {
      ...newSubscription,
      startDate: Timestamp.fromDate(newSubscription.startDate),
      endDate: Timestamp.fromDate(newSubscription.endDate),
      createdAt: Timestamp.fromDate(newSubscription.createdAt)
    },
    subscriptionHistory: updatedSubscriptionHistory.map(sub => ({
      ...sub,
      startDate: sub.startDate instanceof Date ? Timestamp.fromDate(sub.startDate) : sub.startDate,
      endDate: sub.endDate instanceof Date ? Timestamp.fromDate(sub.endDate) : sub.endDate,
      createdAt: sub.createdAt instanceof Date ? Timestamp.fromDate(sub.createdAt) : sub.createdAt
    }))
  });

  return newSubscription;
};

// Validate and clean up expired subscriptions in real-time
export const validateAndCleanupSubscriptions = async (user: User): Promise<void> => {
  const now = new Date();
  let needsUpdate = false;
  const updates: any = {};

  // Check current subscription
  if (user.subscription && user.subscription.isActive) {
    const endDate = user.subscription.endDate instanceof Date 
      ? user.subscription.endDate 
      : new Date(user.subscription.endDate);
    
    if (endDate <= now) {
      // Subscription expired, deactivate it
      updates['subscription.isActive'] = false;
      needsUpdate = true;
      console.log('🕒 Current subscription expired, deactivating:', user.uid);
    }
  }

  // Check subscriptionHistory for expired subscriptions
  if (user.subscriptionHistory && user.subscriptionHistory.length > 0) {
    const updatedHistory = user.subscriptionHistory.map(sub => {
      const endDate = sub.endDate instanceof Date ? sub.endDate : new Date(sub.endDate);
      if (sub.isActive && endDate <= now) {
        console.log('🕒 Subscription in history expired, deactivating:', sub.id);
        return { ...sub, isActive: false };
      }
      return sub;
    });

    // Check if any subscriptions were updated
    const hasChanges = updatedHistory.some((sub, index) => 
      sub.isActive !== user.subscriptionHistory[index].isActive
    );

    if (hasChanges) {
      updates.subscriptionHistory = updatedHistory.map(sub => ({
        ...sub,
        startDate: sub.startDate instanceof Date ? Timestamp.fromDate(sub.startDate) : sub.startDate,
        endDate: sub.endDate instanceof Date ? Timestamp.fromDate(sub.endDate) : sub.endDate,
        createdAt: sub.createdAt instanceof Date ? Timestamp.fromDate(sub.createdAt) : sub.createdAt
      }));
      needsUpdate = true;
    }
  }

  // Update database if needed
  if (needsUpdate) {
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, updates);
      console.log('✅ Cleaned up expired subscriptions for user:', user.uid);
    } catch (error) {
      console.error('❌ Error cleaning up expired subscriptions:', error);
    }
  }
};

export const checkSubscriptionExpiry = async (user: User): Promise<boolean> => {
  // First validate and cleanup expired subscriptions
  await validateAndCleanupSubscriptions(user);

  if (!user.subscription || !user.subscription.isActive) {
    return false;
  }

  const now = new Date();
  const endDate = user.subscription.endDate instanceof Date 
    ? user.subscription.endDate 
    : new Date(user.subscription.endDate);

  if (endDate <= now) {
    // Subscription expired, deactivate it
    const userRef = doc(db, 'users', user.uid);
    await updateDoc(userRef, {
      'subscription.isActive': false
    });
    return false;
  }

  return true;
};

// Helper function to check if a package is equal to or higher than a required package
const hasPackageAccess = async (
  userPackage: SubscriptionPackage,
  requiredPackage: SubscriptionPackage
): Promise<boolean> => {
  const hierarchy = await getPackageHierarchy();
  const userPackageIndex = hierarchy.indexOf(userPackage);
  const requiredPackageIndex = hierarchy.indexOf(requiredPackage);
  
  // If package not found in hierarchy (e.g., game packages), check for exact match
  if (userPackageIndex === -1 || requiredPackageIndex === -1) {
    return userPackage === requiredPackage;
  }
  
  // User has access if their package is equal to or higher than required package
  return userPackageIndex >= requiredPackageIndex;
};

// Async version that validates subscriptions before checking access
export const hasAccessToContentAsync = async (
  user: User | null, 
  requiredPackages: SubscriptionPackage[]
): Promise<boolean> => {
  if (!user) {
    return false;
  }

  // Validate and cleanup expired subscriptions before checking access
  await validateAndCleanupSubscriptions(user);
  
  // Then check access (this will use the updated user data)
  return hasAccessToContent(user, requiredPackages);
};

export const hasAccessToContent = (
  user: User | null, 
  requiredPackages: SubscriptionPackage[]
): boolean => {
  console.log('Checking access for user:', user ? user.uid : 'null');
  
  if (!user) {
    console.log('No user found');
    return false;
  }

  if (!requiredPackages || requiredPackages.length === 0) {
    // No package requirement means free content
    console.log('No package requirement - access granted');
    return true;
  }

  const now = new Date();
  
  // CRITICAL: Always validate expiry in real-time, regardless of isActive flag
  // This ensures that expired subscriptions or admin-removed subscriptions are immediately blocked
  // Check ALL subscriptions from subscriptionHistory and validate expiry
  const validSubscriptions = (user.subscriptionHistory || []).filter(sub => {
    const endDate = sub.endDate instanceof Date ? sub.endDate : new Date(sub.endDate);
    // Validate: must be active AND not expired (real-time check)
    // Even if isActive is true, if expired, deny access
    return sub.isActive && endDate > now;
  });

  // Also check current subscription if it exists - validate expiry in real-time
  if (user.subscription) {
    const currentEndDate = user.subscription.endDate instanceof Date 
      ? user.subscription.endDate 
      : new Date(user.subscription.endDate);
    
    // Real-time validation: check both isActive flag AND expiry date
    // If admin removed it (isActive=false) OR expired (endDate <= now), deny access
    if (user.subscription.isActive && currentEndDate > now) {
      // Check if current subscription is already in validSubscriptions
      const alreadyIncluded = validSubscriptions.some(sub => 
        sub.id === user.subscription?.id
      );
      if (!alreadyIncluded) {
        validSubscriptions.push(user.subscription);
      }
    } else {
      // Subscription is inactive or expired - log for debugging
      if (!user.subscription.isActive) {
        console.log('⚠️ Subscription is inactive (possibly removed by admin)');
      }
      if (currentEndDate <= now) {
        console.log('⚠️ Subscription expired:', { 
          endDate: currentEndDate.toISOString(), 
          now: now.toISOString() 
        });
      }
    }
  }

  if (validSubscriptions.length === 0) {
    console.log('❌ No valid active subscriptions found for user');
    return false;
  }

  // Check if user has access to ANY of the required packages
  // Use dynamic hierarchy from Firestore cache, fallback to hardcoded if cache not available
  const getHierarchy = (): SubscriptionPackage[] => {
    // Try to use cached hierarchy first
    if (packageHierarchyCache && packageHierarchyCache.length > 0) {
      return packageHierarchyCache;
    }
    
    // Try to get from packages cache and build hierarchy
    if (packagesCache && packagesCache.size > 0) {
      const hierarchy = Array.from(packagesCache.values())
        .filter(pkg => pkg.isActive)
        .sort((a, b) => {
          if (a.days > 0 && b.days > 0) return a.order - b.order;
          if (a.days > 0) return -1;
          if (b.days > 0) return 1;
          return a.order - b.order;
        })
        .map(pkg => pkg.id as SubscriptionPackage);
      
      if (hierarchy.length > 0) {
        packageHierarchyCache = hierarchy;
        return hierarchy;
      }
    }
    
    // No packages available - return empty array
    // Packages must be configured in Firestore via admin panel
    console.warn('⚠️ No packages found in cache or Firestore. Please configure packages in admin panel.');
    return [];
  };
  
  const hierarchy = getHierarchy();
  
  const hasRequiredPackage = requiredPackages.some(requiredPkg => {
    // Normalize required package to uppercase
    const normalizedRequired = (requiredPkg || '').toUpperCase().trim();
    
    return validSubscriptions.some(sub => {
      // Normalize user's package type to uppercase for comparison
      const userPackage = (sub.packageType || '').toUpperCase().trim();
      
      // First, check for exact match (works for all packages including new ones like "umande")
      if (userPackage === normalizedRequired) {
        console.log(`✅ Exact match found: ${userPackage} === ${normalizedRequired}`);
        return true;
      }
      
      // Then check hierarchy for subscription packages (days > 0)
      // Normalize hierarchy packages for comparison
      const normalizedHierarchy = hierarchy.map(p => (p || '').toUpperCase().trim());
      const userPackageIndex = normalizedHierarchy.indexOf(userPackage);
      const requiredPackageIndex = normalizedHierarchy.indexOf(normalizedRequired);
      
      // If both packages are in hierarchy, use hierarchy logic
      if (userPackageIndex !== -1 && requiredPackageIndex !== -1) {
        // User has access if their package is equal to or higher than required package
        const hasAccess = userPackageIndex >= requiredPackageIndex;
        if (hasAccess) {
          console.log(`✅ Hierarchy match: ${userPackage} (index ${userPackageIndex}) >= ${normalizedRequired} (index ${requiredPackageIndex})`);
        } else {
          console.log(`❌ Hierarchy check failed: ${userPackage} (index ${userPackageIndex}) < ${normalizedRequired} (index ${requiredPackageIndex})`);
        }
        return hasAccess;
      }
      
      // If one or both packages not in hierarchy
      const userInHierarchy = userPackageIndex !== -1;
      const requiredInHierarchy = requiredPackageIndex !== -1;
      
      // SPECIAL CASE: If required package is not in hierarchy (old/removed package),
      // allow access if user has ANY active subscription (since old packages were replaced)
      if (!requiredInHierarchy && userInHierarchy) {
        // Required package doesn't exist anymore (old hardcoded package removed)
        // User has a valid subscription package, so grant access
        console.log(`✅ Legacy package access: Required package ${normalizedRequired} not in hierarchy (old/removed), but user has active subscription ${userPackage}`);
        return true;
      }
      
      // If user package not in hierarchy but required is, or both not in hierarchy, deny access
      console.log(`❌ No match: ${userPackage} doesn't match ${normalizedRequired}`, {
        userPackage,
        requiredPackage: normalizedRequired,
        userInHierarchy,
        requiredInHierarchy,
        userPackageIndex,
        requiredPackageIndex,
        hierarchy: normalizedHierarchy,
        hierarchyLength: normalizedHierarchy.length
      });
      return false;
    });
  });

  console.log('✅ Subscription check result:', { 
    userId: user.uid,
    userPhone: user.phoneNumber,
    validSubscriptions: validSubscriptions.map(sub => ({
      id: sub.id,
      packageType: sub.packageType,
      normalizedPackageType: (sub.packageType || '').toUpperCase().trim(),
      endDate: (sub.endDate instanceof Date ? sub.endDate : new Date(sub.endDate)).toISOString(),
      isActive: sub.isActive
    })),
    requiredPackages,
    normalizedRequiredPackages: requiredPackages.map(p => (p || '').toUpperCase().trim()),
    hasRequiredPackage,
    hierarchy: hierarchy,
    hierarchyLength: hierarchy.length,
    hierarchyDetails: hierarchy.map((pkg, index) => ({ package: pkg, index, position: index + 1 })),
    now: now.toISOString()
  });

  return hasRequiredPackage;
};

// Check game-specific access (checks both subscription and individual game access)
export const hasAccessToGame = async (
  user: User | null,
  gameId: string,
  requiredPackages: SubscriptionPackage[]
): Promise<boolean> => {
  if (!user) {
    return false;
  }

  // First check if user has individual game access
  try {
    const { getUserGameAccess } = await import('./games');
    const accessResult = await getUserGameAccess(user.uid, gameId);
    
    if (accessResult.success && accessResult.data) {
      const access = accessResult.data;
      const now = new Date();
      
      // Check if game access is active and not expired
      if (access.isActive && access.endDate > now) {
        console.log('User has active game-specific access:', { gameId, endDate: access.endDate });
        return true;
      }
    }
  } catch (error) {
    console.error('Error checking game access:', error);
  }

  // Fallback to subscription-based access (for backward compatibility)
  return hasAccessToContent(user, requiredPackages);
};

export const getUserSubscriptionStatus = (user: User | null): {
  isActive: boolean;
  packageType?: SubscriptionPackage;
  daysRemaining?: number;
  endDate?: Date;
} => {
  if (!user || !user.subscription) {
    return { isActive: false };
  }

  const now = new Date();
  const endDate = new Date(user.subscription.endDate);
  const daysRemaining = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  return {
    isActive: user.subscription.isActive && endDate > now,
    packageType: user.subscription.packageType,
    daysRemaining: Math.max(0, daysRemaining),
    endDate
  };
};

// Payment integration with ZenoPay
export const initiatePayment = async (
  user: User,
  packageType: string,
  phoneNumber: string
): Promise<PaymentRequest> => {
  // Normalize packageType to uppercase to match Firestore package IDs
  const normalizedPackageType = (packageType || '').toUpperCase().trim() as SubscriptionPackage;
  const packageConfig = await getPackageConfig(normalizedPackageType);
  
  const paymentRequest: Omit<PaymentRequest, 'id'> = {
    userId: user.uid,
    packageType: normalizedPackageType, // Store as uppercase
    amount: packageConfig.price,
    phoneNumber,
    status: 'pending',
    createdAt: new Date(),
    isManuallyCompleted: false,
    paymentType: 'subscription'
  };

  // Add to Firestore
  const docRef = await addDoc(collection(db, 'payments'), {
    ...paymentRequest,
    createdAt: Timestamp.fromDate(paymentRequest.createdAt)
  });

  const payment: PaymentRequest = {
    ...paymentRequest,
    id: docRef.id
  };

  // Add payment to user's payment history immediately
  const userRef = doc(db, 'users', user.uid);
  const updatedPaymentHistory = [...(user.paymentHistory || []), payment];
  
  await updateDoc(userRef, {
    paymentHistory: updatedPaymentHistory.map(p => ({
      ...p,
      createdAt: p.createdAt instanceof Date ? Timestamp.fromDate(p.createdAt) : p.createdAt,
      completedAt: p.completedAt instanceof Date ? Timestamp.fromDate(p.completedAt) : (p.completedAt || null),
    }))
  });
  
  console.log('Payment added to user payment history');

  // Call the payment API to initiate real ZenoPay payment
  try {
    const response = await fetch('/api/payment/initiate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        packageType,
        phoneNumber
      })
    });

    const result = await response.json();

    if (result.success) {
      // Update payment with order ID and USSD code
      await updateDoc(doc(db, 'payments', payment.id), {
        orderId: result.orderId,
        ussdCode: result.ussdCode || '*150*00#',
        status: 'pending'
      });

      return {
        ...payment,
        orderId: result.orderId,
        ussdCode: result.ussdCode || '*150*00#'
      };
    } else {
      throw new Error(result.message || 'Payment initiation failed');
    }
  } catch (error) {
    console.error('Payment initiation error:', error);
    throw error;
  }
};

// Game payment integration with ZenoPay
export const initiateGamePayment = async (
  user: User,
  gameId: string,
  phoneNumber: string,
  amount: number
): Promise<PaymentRequest> => {
  const paymentRequest: Omit<PaymentRequest, 'id'> = {
    userId: user.uid,
    gameId,
    amount,
    phoneNumber,
    status: 'pending',
    createdAt: new Date(),
    isManuallyCompleted: false,
    paymentType: 'game'
  };

  // Add to Firestore
  const docRef = await addDoc(collection(db, 'payments'), {
    ...paymentRequest,
    createdAt: Timestamp.fromDate(paymentRequest.createdAt)
  });

  const payment: PaymentRequest = {
    ...paymentRequest,
    id: docRef.id
  };

  // Add payment to user's payment history immediately
  const userRef = doc(db, 'users', user.uid);
  const updatedPaymentHistory = [...(user.paymentHistory || []), payment];
  
  await updateDoc(userRef, {
    paymentHistory: updatedPaymentHistory.map(p => ({
      ...p,
      createdAt: p.createdAt instanceof Date ? Timestamp.fromDate(p.createdAt) : p.createdAt,
      completedAt: p.completedAt instanceof Date ? Timestamp.fromDate(p.completedAt) : (p.completedAt || null),
    }))
  });
  
  console.log('Game payment added to user payment history');

  // Call the game payment API to initiate real ZenoPay payment
  try {
    const response = await fetch('/api/payment/initiate-game', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        gameId,
        amount,
        phoneNumber
      })
    });

    const result = await response.json();

    if (result.success) {
      // Update payment with order ID and USSD code
      await updateDoc(doc(db, 'payments', payment.id), {
        orderId: result.orderId,
        ussdCode: result.ussdCode || '*150*00#',
        status: 'pending'
      });

      return {
        ...payment,
        orderId: result.orderId,
        ussdCode: result.ussdCode || '*150*00#'
      };
    } else {
      throw new Error(result.message || 'Game payment initiation failed');
    }
  } catch (error) {
    console.error('Game payment initiation error:', error);
    throw error;
  }
};

// Check payment status with ZenoPay
export const checkPaymentStatus = async (orderId: string): Promise<{
  status: 'success' | 'error';
  payment_status?: 'PENDING' | 'COMPLETED' | 'FAILED';
  message?: string;
}> => {
  try {
    const response = await fetch(`/api/payment/status?order_id=${orderId}`);
    const result = await response.json();
    
    return {
      status: result.status,
      payment_status: result.payment_status,
      message: result.message
    };
  } catch (error) {
    console.error('Payment status check error:', error);
    return {
      status: 'error',
      message: 'Failed to check payment status'
    };
  }
};

export const completePayment = async (
  paymentId: string,
  isManuallyCompleted: boolean = false,
  completedBy?: string
): Promise<void> => {
  console.log('Starting payment completion process:', { paymentId, isManuallyCompleted, completedBy });
  
  const paymentRef = doc(db, 'payments', paymentId);
  
  // First, update the payment status
  await updateDoc(paymentRef, {
    status: 'completed',
    completedAt: Timestamp.now(),
    isManuallyCompleted,
    completedBy: completedBy || null
  });

  console.log('Payment status updated to completed');

  // Get payment details and process subscription or game access
  const paymentDoc = await getDoc(paymentRef);
  
  if (paymentDoc.exists()) {
    const payment = paymentDoc.data() as PaymentRequest;
    console.log('Payment data retrieved:', payment);
    
    // Try to get user by userId first
    let user: User | null = null;
    const userRef = doc(db, 'users', payment.userId);
    const userDoc = await getDoc(userRef);
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      user = {
        ...userData,
        uid: userData.uid || userDoc.id,
        createdAt: userData.createdAt?.toDate ? userData.createdAt.toDate() : new Date(),
        lastLoginAt: userData.lastLoginAt?.toDate ? userData.lastLoginAt.toDate() : new Date(),
        subscription: userData.subscription ? {
          ...userData.subscription,
          startDate: userData.subscription.startDate?.toDate ? userData.subscription.startDate.toDate() : new Date(),
          endDate: userData.subscription.endDate?.toDate ? userData.subscription.endDate.toDate() : new Date(),
          createdAt: userData.subscription.createdAt?.toDate ? userData.subscription.createdAt.toDate() : new Date(),
        } : null,
        subscriptionHistory: userData.subscriptionHistory?.map((sub: any) => ({
          ...sub,
          startDate: sub.startDate?.toDate ? sub.startDate.toDate() : new Date(),
          endDate: sub.endDate?.toDate ? sub.endDate.toDate() : new Date(),
          createdAt: sub.createdAt?.toDate ? sub.createdAt.toDate() : new Date(),
        })) || [],
        paymentHistory: userData.paymentHistory?.map((payment: any) => ({
          ...payment,
          createdAt: payment.createdAt?.toDate ? payment.createdAt.toDate() : new Date(),
          completedAt: payment.completedAt?.toDate ? payment.completedAt.toDate() : null,
        })) || [],
      } as User;
      console.log('User found by userId:', user.uid);
    } else {
      // If user not found by userId, try to find by phone number
      console.log('User not found by userId, trying to find by phone number:', payment.phoneNumber);
      const { getUserByPhoneNumber } = await import('./admin');
      
      // Try to find user by phone number (normalized)
      user = await getUserByPhoneNumber(payment.phoneNumber);
      
      if (user) {
        console.log('User found by phone number:', user.uid);
        // Update the payment record with the correct userId
        await updateDoc(paymentRef, {
          userId: user.uid
        });
        console.log('Payment userId updated to:', user.uid);
      } else {
        console.error('User not found by phone number either:', payment.phoneNumber);
        // Log normalized phone number for debugging
        const { normalizePhoneNumber } = await import('./admin');
        const normalizedPhone = normalizePhoneNumber(payment.phoneNumber);
        console.error('Normalized phone number:', normalizedPhone);
        throw new Error(`User not found for phone number: ${payment.phoneNumber} (normalized: ${normalizedPhone})`);
      }
    }
    
    if (user) {
      console.log('User data retrieved:', { uid: user.uid, currentSubscription: user.subscription });
      
      // Add payment to user's payment history
      const updatedPaymentHistory = [...(user.paymentHistory || []), {
        ...payment,
        createdAt: payment.createdAt instanceof Date ? payment.createdAt : new Date(),
        completedAt: new Date(),
      }];
      
      // Update user's payment history
      await updateDoc(userRef, {
        paymentHistory: updatedPaymentHistory.map(p => ({
          ...p,
          createdAt: p.createdAt instanceof Date ? Timestamp.fromDate(p.createdAt) : p.createdAt,
          completedAt: p.completedAt instanceof Date ? Timestamp.fromDate(p.completedAt) : (p.completedAt || null),
        }))
      });
      
      console.log('Payment added to user payment history');
      
      // Check if this is a game payment or subscription payment
      if (payment.paymentType === 'game' || payment.gameId) {
        // Process game access
        console.log('Processing game payment:', { gameId: payment.gameId });
        if (!payment.gameId) {
          throw new Error('Game ID is required for game payments');
        }
        
        // Import game access functions
        const { createGameAccess } = await import('./games');
        
        // Get the game to determine duration based on required package
        const { getGameById } = await import('./games');
        const gameResult = await getGameById(payment.gameId);
        
        if (!gameResult.success || !gameResult.data) {
          throw new Error('Game not found');
        }
        
        const game = gameResult.data;
        
        // Determine duration based on payment amount or game packages
        // Game packages (KITONGA, SWALA, ZEBRA, SIMBA) get 365 days (1 year) access
        let durationDays = 365; // Default duration for game packages
        
        // Check if payment amount matches a game package
        const gamePackages = ['KITONGA', 'ZEBRA', 'SIMBA', 'SWALA'];
        const isGamePackage = payment.packageType && gamePackages.includes(payment.packageType);
        
        if (isGamePackage) {
          // Game packages get 365 days access
          durationDays = 365;
        } else if (game.requiredPackages && game.requiredPackages.length > 0) {
          // For regular packages, use the highest package duration
          const hierarchy = await getPackageHierarchy();
          const regularPackages = game.requiredPackages.filter(pkg => hierarchy.includes(pkg));
          
          if (regularPackages.length > 0) {
            const highestPackage = regularPackages.reduce((highest, pkg) => {
              const highestIndex = hierarchy.indexOf(highest);
              const currentIndex = hierarchy.indexOf(pkg);
              return currentIndex > highestIndex ? pkg : highest;
            }, regularPackages[0]);
            
            const highestPkgConfig = await getPackageConfig(highestPackage);
            durationDays = highestPkgConfig.days;
          }
        }
        
        // Create game access
        const accessResult = await createGameAccess(
          user.uid,
          payment.gameId,
          paymentId,
          durationDays
        );
        
        if (!accessResult.success) {
          throw new Error(accessResult.error || 'Failed to create game access');
        }
        
        console.log('Game access created successfully:', accessResult.id);
      } else if (payment.packageType) {
        // Normalize packageType from payment (safety measure - should already be normalized, but handle legacy data)
        const normalizedPackageType = (payment.packageType || '').toUpperCase().trim() as SubscriptionPackage;
        // Process the subscription
        const newSubscription = await processSubscription(user, normalizedPackageType, paymentId, isManuallyCompleted, completedBy);
        console.log('Subscription processed successfully:', newSubscription);
      } else {
        console.error('Invalid payment - no package type or game ID');
        throw new Error('Invalid payment type');
      }
    } else {
      console.error('User document not found for payment:', payment.userId);
      throw new Error('User not found');
    }
  } else {
    console.error('Payment document not found:', paymentId);
    throw new Error('Payment not found');
  }
};

export const failPayment = async (
  paymentId: string,
  reason: string
): Promise<void> => {
  // Update payment status
  await updateDoc(doc(db, 'payments', paymentId), {
    status: 'failed',
    failureReason: reason,
    completedAt: Timestamp.now()
  });

  // Get payment details and add to user's payment history
  const paymentDoc = await getDoc(doc(db, 'payments', paymentId));
  
  if (paymentDoc.exists()) {
    const payment = paymentDoc.data() as PaymentRequest;
    
    // Try to get user by userId first
    let user: User | null = null;
    const userRef = doc(db, 'users', payment.userId);
    const userDoc = await getDoc(userRef);
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      user = {
        ...userData,
        uid: userData.uid || userDoc.id,
        createdAt: userData.createdAt?.toDate ? userData.createdAt.toDate() : new Date(),
        lastLoginAt: userData.lastLoginAt?.toDate ? userData.lastLoginAt.toDate() : new Date(),
        subscription: userData.subscription ? {
          ...userData.subscription,
          startDate: userData.subscription.startDate?.toDate ? userData.subscription.startDate.toDate() : new Date(),
          endDate: userData.subscription.endDate?.toDate ? userData.subscription.endDate.toDate() : new Date(),
          createdAt: userData.subscription.createdAt?.toDate ? userData.subscription.createdAt.toDate() : new Date(),
        } : null,
        subscriptionHistory: userData.subscriptionHistory?.map((sub: any) => ({
          ...sub,
          startDate: sub.startDate?.toDate ? sub.startDate.toDate() : new Date(),
          endDate: sub.endDate?.toDate ? sub.endDate.toDate() : new Date(),
          createdAt: sub.createdAt?.toDate ? sub.createdAt.toDate() : new Date(),
        })) || [],
        paymentHistory: userData.paymentHistory?.map((payment: any) => ({
          ...payment,
          createdAt: payment.createdAt?.toDate ? payment.createdAt.toDate() : new Date(),
          completedAt: payment.completedAt?.toDate ? payment.completedAt.toDate() : null,
        })) || [],
      } as User;
    } else {
      // If user not found by userId, try to find by phone number
      const { getUserByPhoneNumber } = await import('./admin');
      user = await getUserByPhoneNumber(payment.phoneNumber);
    }

    if (user) {
      // Add failed payment to user's payment history
      const updatedPaymentHistory = [...(user.paymentHistory || []), {
        ...payment,
        createdAt: payment.createdAt instanceof Date ? payment.createdAt : new Date(),
        completedAt: new Date(),
      }];
      
      // Update user's payment history
      await updateDoc(userRef, {
        paymentHistory: updatedPaymentHistory.map(p => ({
          ...p,
          createdAt: p.createdAt instanceof Date ? Timestamp.fromDate(p.createdAt) : p.createdAt,
          completedAt: p.completedAt instanceof Date ? Timestamp.fromDate(p.completedAt) : (p.completedAt || null),
        }))
      });
      
      console.log('Failed payment added to user payment history');
    }
  }
};
