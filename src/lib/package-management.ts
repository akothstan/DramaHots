import { 
  collection, 
  doc, 
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  Timestamp,
  onSnapshot,
  writeBatch
} from 'firebase/firestore';
import { db } from './firebase';
import { SubscriptionPackage } from '@/types';
import { invalidatePackageCache } from './subscriptions';

export interface PackageConfig {
  id: string; // Package ID (e.g., 'FEDHA', 'CHUMA', etc.)
  name: string; // Display name
  price: number; // Price in TSH
  days: number; // Duration in days (0 for game packages)
  icon?: string; // Emoji icon (auto-selected if not provided)
  color?: string; // Color gradient class
  description?: string; // Package description
  isActive: boolean; // Whether package is active
  createdAt: Date;
  updatedAt: Date;
  order: number; // Display order
}

// Auto-select icon based on package name
export const getPackageIcon = (packageName: string): string => {
  const name = packageName.toUpperCase();
  
  // Subscription packages
  if (name.includes('FEDHA') || name.includes('SILVER')) return '🥉';
  if (name.includes('CHUMA') || name.includes('IRON') || name.includes('BRONZE')) return '🥈';
  if (name.includes('DHAHABU') || name.includes('GOLD')) return '🥇';
  if (name.includes('ALMASI') || name.includes('DIAMOND')) return '💎';
  if (name.includes('MALKIA') || name.includes('QUEEN') || name.includes('ROYAL')) return '👑';
  
  // Game packages (animal names)
  if (name.includes('KITONGA') || name.includes('ANTELOPE')) return '🦌';
  if (name.includes('SWALA') || name.includes('GAZELLE')) return '🦌';
  if (name.includes('ZEBRA')) return '🦓';
  if (name.includes('SIMBA') || name.includes('LION')) return '🦁';
  if (name.includes('TEMBO') || name.includes('ELEPHANT')) return '🐘';
  if (name.includes('CHUI') || name.includes('LEOPARD')) return '🐆';
  if (name.includes('FARASI') || name.includes('HORSE')) return '🐴';
  if (name.includes('NGOMBE') || name.includes('COW')) return '🐄';
  if (name.includes('MBUZI') || name.includes('GOAT')) return '🐐';
  
  // Default icons based on keywords
  if (name.includes('PREMIUM') || name.includes('PRO')) return '⭐';
  if (name.includes('BASIC') || name.includes('STARTER')) return '🔰';
  if (name.includes('ULTIMATE') || name.includes('MAX')) return '🔥';
  
  // Default
  return '📦';
};

// Auto-select color gradient based on package name
export const getPackageColor = (packageName: string): string => {
  const name = packageName.toUpperCase();
  
  if (name.includes('FEDHA') || name.includes('SILVER')) return 'from-yellow-500 to-yellow-600';
  if (name.includes('CHUMA') || name.includes('IRON') || name.includes('BRONZE')) return 'from-gray-400 to-gray-600';
  if (name.includes('DHAHABU') || name.includes('GOLD')) return 'from-yellow-400 to-yellow-600';
  if (name.includes('ALMASI') || name.includes('DIAMOND')) return 'from-blue-400 to-blue-600';
  if (name.includes('MALKIA') || name.includes('QUEEN') || name.includes('ROYAL')) return 'from-purple-500 to-purple-700';
  
  // Default gradient
  return 'from-primary-500 to-accent-500';
};

const packagesCollection = () => collection(db, 'subscriptionPackages');

// Get all packages
export const getAllPackages = async (): Promise<PackageConfig[]> => {
  try {
    const q = query(packagesCollection(), orderBy('order', 'asc'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name || doc.id,
        price: data.price || 0,
        days: data.days || 0,
        icon: data.icon || getPackageIcon(data.name || doc.id),
        color: data.color || getPackageColor(data.name || doc.id),
        description: data.description || '',
        isActive: data.isActive !== false,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt),
        order: data.order || 0
      };
    });
  } catch (error) {
    console.error('Error fetching packages:', error);
    throw error;
  }
};

// Get a single package
export const getPackage = async (packageId: string): Promise<PackageConfig | null> => {
  try {
    const docRef = doc(db, 'subscriptionPackages', packageId);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) {
      return null;
    }
    
    const data = docSnap.data();
    return {
      id: docSnap.id,
      name: data.name || docSnap.id,
      price: data.price || 0,
      days: data.days || 0,
      icon: data.icon || getPackageIcon(data.name || docSnap.id),
      color: data.color || getPackageColor(data.name || docSnap.id),
      description: data.description || '',
      isActive: data.isActive !== false,
      createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
      updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt),
      order: data.order || 0
    };
  } catch (error) {
    console.error('Error fetching package:', error);
    throw error;
  }
};

// Create or update a package
export const savePackage = async (
  packageData: Omit<PackageConfig, 'createdAt' | 'updatedAt' | 'icon' | 'color'> & {
    icon?: string;
    color?: string;
  }
): Promise<void> => {
  try {
    const packageId = packageData.id.toUpperCase();
    const docRef = doc(db, 'subscriptionPackages', packageId);
    
    // Auto-select icon and color if not provided
    const icon = packageData.icon || getPackageIcon(packageData.name || packageId);
    const color = packageData.color || getPackageColor(packageData.name || packageId);
    
    // Check if package exists
    const existingDoc = await getDoc(docRef);
    const now = Timestamp.now();
    
    const packageDoc = {
      id: packageId,
      name: packageData.name || packageId,
      price: packageData.price,
      days: packageData.days || 0,
      icon,
      color,
      description: packageData.description || '',
      isActive: packageData.isActive !== false,
      order: packageData.order || 0,
      updatedAt: now,
      ...(existingDoc.exists() ? {} : { createdAt: now })
    };
    
    await setDoc(docRef, packageDoc, { merge: true });
    
    // Invalidate package cache to ensure updates take effect immediately
    invalidatePackageCache();
    
    console.log(`✅ Package ${packageId} saved successfully`);
  } catch (error) {
    console.error('Error saving package:', error);
    throw error;
  }
};

// Delete a package
export const deletePackage = async (packageId: string): Promise<void> => {
  try {
    const docRef = doc(db, 'subscriptionPackages', packageId.toUpperCase());
    await deleteDoc(docRef);
    
    // Invalidate package cache to ensure updates take effect immediately
    invalidatePackageCache();
    
    console.log(`✅ Package ${packageId} deleted successfully`);
  } catch (error) {
    console.error('Error deleting package:', error);
    throw error;
  }
};

// Subscribe to packages (real-time updates)
export const subscribeToPackages = (
  callback: (packages: PackageConfig[]) => void
): (() => void) => {
  const q = query(packagesCollection(), orderBy('order', 'asc'));
  
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const packages = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name || doc.id,
        price: data.price || 0,
        days: data.days || 0,
        icon: data.icon || getPackageIcon(data.name || doc.id),
        color: data.color || getPackageColor(data.name || doc.id),
        description: data.description || '',
        isActive: data.isActive !== false,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt),
        order: data.order || 0
      };
    });
    callback(packages);
  }, (error) => {
    console.error('Error in packages subscription:', error);
  });
  
  return unsubscribe;
};

// Initialize default packages if collection is empty
export const initializeDefaultPackages = async (): Promise<void> => {
  try {
    const existingPackages = await getAllPackages();
    if (existingPackages.length > 0) {
      console.log('Packages already initialized');
      return;
    }
    
    const defaultPackages: Omit<PackageConfig, 'createdAt' | 'updatedAt'>[] = [
      { id: 'FEDHA', name: 'FEDHA', price: 2000, days: 3, isActive: true, order: 1 },
      { id: 'CHUMA', name: 'CHUMA', price: 4000, days: 7, isActive: true, order: 2 },
      { id: 'DHAHABU', name: 'DHAHABU', price: 5000, days: 14, isActive: true, order: 3 },
      { id: 'ALMASI', name: 'ALMASI', price: 10000, days: 30, isActive: true, order: 4 },
      { id: 'MALKIA', name: 'MALKIA', price: 15000, days: 180, isActive: true, order: 5 },
      { id: 'KITONGA', name: 'KITONGA', price: 1000, days: 0, isActive: true, order: 6 },
      { id: 'SWALA', name: 'SWALA', price: 5000, days: 0, isActive: true, order: 7 },
      { id: 'ZEBRA', name: 'ZEBRA', price: 8000, days: 0, isActive: true, order: 8 },
      { id: 'SIMBA', name: 'SIMBA', price: 9000, days: 0, isActive: true, order: 9 }
    ];
    
    const batch = writeBatch(db);
    const now = Timestamp.now();
    
    defaultPackages.forEach(pkg => {
      const docRef = doc(db, 'subscriptionPackages', pkg.id);
      batch.set(docRef, {
        ...pkg,
        icon: getPackageIcon(pkg.name),
        color: getPackageColor(pkg.name),
        createdAt: now,
        updatedAt: now
      });
    });
    
    await batch.commit();
    console.log('✅ Default packages initialized');
  } catch (error) {
    console.error('Error initializing default packages:', error);
    throw error;
  }
};

