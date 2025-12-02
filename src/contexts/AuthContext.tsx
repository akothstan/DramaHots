'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  signInWithCustomToken, 
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  getDocFromServer,
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  onSnapshot,
  Timestamp
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { usePlatformControls } from './PlatformControlContext';
import { User, AdminUser, AuthContextType } from '@/types';
import { 
  generateDeviceId, 
  registerDeviceSession, 
  enforceDeviceLimit,
  canRegisterNewDevice,
  isDeviceActive,
  updateDeviceLastActive,
  deactivateCurrentDeviceSession,
  deactivateAllUserSessions,
  subscribeToDeviceStatus
} from '@/lib/device-management';

// Create a Firebase user with custom UID
const createFirebaseUser = async (uid: string, phoneNumber: string): Promise<void> => {
  // We'll use a simple approach: create a user with email/password
  // and then update the UID in Firestore to match our custom UID
  const tempEmail = `${uid}@temp.com`;
  const tempPassword = `temp_${Date.now()}`;
  
  try {
    // This is a workaround - in production, use Firebase Admin SDK
    // For now, we'll just store the UID in localStorage for persistence
    localStorage.setItem('firebase_uid', uid);
    localStorage.setItem('firebase_phone', phoneNumber);
  } catch (error) {
    console.warn('Could not store UID in localStorage:', error);
  }
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const { toggles: platformToggles, loading: platformControlsLoading } = usePlatformControls();

  useEffect(() => {
    let unsubscribeUser: (() => void) | undefined;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      try {
        console.log('🔐 Auth state changed:', firebaseUser ? 'User logged in' : 'User logged out');
        if (firebaseUser) {
          console.log('👤 Firebase user authenticated:', firebaseUser.uid, 'Email:', firebaseUser.email, 'Phone:', firebaseUser.phoneNumber);
        } else {
          console.log('❌ No Firebase user - checking localStorage for persistence...');
          // Check localStorage for user persistence
          const storedUid = localStorage.getItem('firebase_uid');
          const storedPhone = localStorage.getItem('firebase_phone');
          
          if (storedUid && storedPhone) {
            console.log('🔄 Found stored user info, attempting to restore session...');
            // Try to restore user from Firestore
            try {
              const userDoc = await getDoc(doc(db, 'users', storedUid));
              if (userDoc.exists()) {
                const userData = userDoc.data();
                const user: User = {
                  ...userData,
                  createdAt: userData.createdAt?.toDate ? userData.createdAt.toDate() : new Date(),
                  lastLoginAt: userData.lastLoginAt?.toDate ? userData.lastLoginAt.toDate() : new Date(),
                  subscription: userData.subscription ? {
                    ...userData.subscription,
                    startDate: userData.subscription.startDate?.toDate ? userData.subscription.startDate.toDate() : new Date(),
                    endDate: userData.subscription.endDate?.toDate ? userData.subscription.endDate.toDate() : new Date(),
                    createdAt: userData.subscription.createdAt?.toDate ? userData.subscription.createdAt.toDate() : new Date(),
                    previousPackage: userData.subscription.previousPackage || null,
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
                    completedAt: payment.completedAt?.toDate ? payment.completedAt.toDate() : undefined,
                  })) || [],
                } as User;
                
                setUser(user);
                setAdminUser(null);
                console.log('✅ User session restored from localStorage:', user.uid);
                setLoading(false);
                return;
              }
            } catch (error) {
              console.error('Error restoring user session:', error);
            }
          }
        }
        setLoading(true); // Set loading to true at the start
        
        if (firebaseUser) {
          
          // Check if user is admin - use getDocFromServer to bypass cache on initial load
          const adminDoc = await getDocFromServer(doc(db, 'admins', firebaseUser.uid));
          if (adminDoc.exists()) {
            const adminData = adminDoc.data();
            const adminUser: AdminUser = {
              uid: adminData.uid || firebaseUser.uid,
              email: adminData.email || firebaseUser.email || '',
              displayName: adminData.displayName || '',
              // Handle both null and empty string - preserve null if it's null, otherwise use value or null
              profilePhotoURL: adminData.profilePhotoURL === null 
                ? null 
                : (adminData.profilePhotoURL || null),
              role: adminData.role || 'admin',
              permissions: adminData.permissions || [],
              createdAt: adminData.createdAt?.toDate ? adminData.createdAt.toDate() : (adminData.createdAt ? new Date(adminData.createdAt) : new Date()),
              lastLoginAt: adminData.lastLoginAt?.toDate ? adminData.lastLoginAt.toDate() : (adminData.lastLoginAt ? new Date(adminData.lastLoginAt) : new Date()),
              isActive: adminData.isActive !== false
            };
            
            setAdminUser(adminUser);
            setUser(null);
            console.log('Admin user loaded from Firestore:', {
              uid: adminUser.uid,
              displayName: adminUser.displayName,
              profilePhotoURL: adminUser.profilePhotoURL,
              rawData: {
                displayName: adminData.displayName,
                profilePhotoURL: adminData.profilePhotoURL
              }
            });
            
            // Set up real-time listener for admin data updates
            const adminRef = doc(db, 'admins', firebaseUser.uid);
            const unsubscribeAdmin = onSnapshot(adminRef, (snapshot) => {
              if (snapshot.exists()) {
                const updatedAdminData = snapshot.data();
                const updatedAdmin: AdminUser = {
                  uid: updatedAdminData.uid || firebaseUser.uid,
                  email: updatedAdminData.email || firebaseUser.email || '',
                  displayName: updatedAdminData.displayName || '',
                  // Handle both null and empty string - preserve null if it's null, otherwise use value or null
                  profilePhotoURL: updatedAdminData.profilePhotoURL === null 
                    ? null 
                    : (updatedAdminData.profilePhotoURL || null),
                  role: updatedAdminData.role || 'admin',
                  permissions: updatedAdminData.permissions || [],
                  createdAt: updatedAdminData.createdAt?.toDate ? updatedAdminData.createdAt.toDate() : (updatedAdminData.createdAt ? new Date(updatedAdminData.createdAt) : new Date()),
                  lastLoginAt: updatedAdminData.lastLoginAt?.toDate ? updatedAdminData.lastLoginAt.toDate() : (updatedAdminData.lastLoginAt ? new Date(updatedAdminData.lastLoginAt) : new Date()),
                  isActive: updatedAdminData.isActive !== false
                };
                setAdminUser(updatedAdmin);
                console.log('🔄 Admin data updated in real-time:', {
                  displayName: updatedAdmin.displayName,
                  profilePhotoURL: updatedAdmin.profilePhotoURL,
                  rawData: updatedAdminData.profilePhotoURL
                });
              }
            }, (error) => {
              console.error('Error in admin data listener:', error);
            });
            
            // Store unsubscribe function for cleanup
            unsubscribeUser = unsubscribeAdmin;
          } else {
            // Regular user
            console.log('Looking up user document for UID:', firebaseUser.uid);
            const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
            console.log('User document exists:', userDoc.exists());
            if (userDoc.exists()) {
              const userData = userDoc.data();
              const user: User = {
                ...userData,
                createdAt: userData.createdAt?.toDate ? userData.createdAt.toDate() : new Date(),
                lastLoginAt: userData.lastLoginAt?.toDate ? userData.lastLoginAt.toDate() : new Date(),
                subscription: userData.subscription ? {
                  ...userData.subscription,
                  startDate: userData.subscription.startDate?.toDate ? userData.subscription.startDate.toDate() : new Date(),
                  endDate: userData.subscription.endDate?.toDate ? userData.subscription.endDate.toDate() : new Date(),
                  createdAt: userData.subscription.createdAt?.toDate ? userData.subscription.createdAt.toDate() : new Date(),
                  previousPackage: userData.subscription.previousPackage || null,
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
                  completedAt: payment.completedAt?.toDate ? payment.completedAt.toDate() : undefined,
                })) || [],
              } as User;
              
              setUser(user);
              setAdminUser(null);
              console.log('Regular user loaded:', user.uid);
              
              // Set up real-time listener for user data updates
              unsubscribeUser = onSnapshot(doc(db, 'users', firebaseUser.uid), (doc) => {
                if (doc.exists()) {
                  const userData = doc.data();
                  const updatedUser: User = {
                    ...userData,
                    createdAt: userData.createdAt?.toDate ? userData.createdAt.toDate() : new Date(),
                    lastLoginAt: userData.lastLoginAt?.toDate ? userData.lastLoginAt.toDate() : new Date(),
                    subscription: userData.subscription ? {
                      ...userData.subscription,
                      startDate: userData.subscription.startDate?.toDate ? userData.subscription.startDate.toDate() : new Date(),
                      endDate: userData.subscription.endDate?.toDate ? userData.subscription.endDate.toDate() : new Date(),
                      createdAt: userData.subscription.createdAt?.toDate ? userData.subscription.createdAt.toDate() : new Date(),
                      previousPackage: userData.subscription.previousPackage || null,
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
                  console.log('User data updated in real-time:', updatedUser.uid, 'Subscription:', updatedUser.subscription?.isActive ? 'Active' : 'None');
                  setUser(updatedUser);
                }
              });
            } else {
              console.log('User document not found for UID:', firebaseUser.uid);
              // Try to find user by phone number if available
              if (firebaseUser.phoneNumber) {
                console.log('Attempting to find user by phone number:', firebaseUser.phoneNumber);
                const q = query(collection(db, 'users'), where('phoneNumber', '==', firebaseUser.phoneNumber));
                const querySnapshot = await getDocs(q);
                if (!querySnapshot.empty) {
                  const userDoc = querySnapshot.docs[0];
                  const userData = userDoc.data();
                  console.log('Found user by phone number, updating UID');
                  // Update the user document with the correct UID
                  await updateDoc(doc(db, 'users', userDoc.id), {
                    uid: firebaseUser.uid,
                    lastLoginAt: Timestamp.now()
                  });
                  // Now try to load the user again
                  const updatedUserDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
                  if (updatedUserDoc.exists()) {
                    const updatedUserData = updatedUserDoc.data();
                    const user: User = {
                      ...updatedUserData,
                      createdAt: updatedUserData.createdAt?.toDate ? updatedUserData.createdAt.toDate() : new Date(),
                      lastLoginAt: updatedUserData.lastLoginAt?.toDate ? updatedUserData.lastLoginAt.toDate() : new Date(),
                      subscription: updatedUserData.subscription ? {
                        ...updatedUserData.subscription,
                        startDate: updatedUserData.subscription.startDate?.toDate ? updatedUserData.subscription.startDate.toDate() : new Date(),
                        endDate: updatedUserData.subscription.endDate?.toDate ? updatedUserData.subscription.endDate.toDate() : new Date(),
                        createdAt: updatedUserData.subscription.createdAt?.toDate ? updatedUserData.subscription.createdAt.toDate() : new Date(),
                        previousPackage: updatedUserData.subscription.previousPackage || null,
                      } : null,
                      subscriptionHistory: updatedUserData.subscriptionHistory?.map((sub: any) => ({
                        ...sub,
                        startDate: sub.startDate?.toDate ? sub.startDate.toDate() : new Date(),
                        endDate: sub.endDate?.toDate ? sub.endDate.toDate() : new Date(),
                        createdAt: sub.createdAt?.toDate ? sub.createdAt.toDate() : new Date(),
                      })) || [],
                      paymentHistory: updatedUserData.paymentHistory?.map((payment: any) => ({
                        ...payment,
                        createdAt: payment.createdAt?.toDate ? payment.createdAt.toDate() : new Date(),
                        completedAt: payment.completedAt?.toDate ? payment.completedAt.toDate() : null,
                      })) || [],
                    } as User;
                    
                    setUser(user);
                    setAdminUser(null);
                    console.log('User loaded after UID update:', user.uid);
                  }
                } else {
                  console.log('No user found by phone number either');
                  setUser(null);
                  setAdminUser(null);
                }
              } else {
                console.log('No phone number available for user lookup');
                setUser(null);
                setAdminUser(null);
              }
            }
          }
        } else {
          console.log('No Firebase user authenticated');
          setUser(null);
          setAdminUser(null);
        }
      } catch (error) {
        console.error('Error in auth state change:', error);
        setUser(null);
        setAdminUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (unsubscribeUser) {
        unsubscribeUser();
      }
    };
  }, []);

  // Set up real-time package listener to invalidate cache when packages change
  useEffect(() => {
    const { setupPackageRealtimeListener, cleanupPackageRealtimeListener } = require('@/lib/subscriptions');
    const unsubscribe = setupPackageRealtimeListener();
    
    return () => {
      cleanupPackageRealtimeListener();
    };
  }, []);

  // Periodic subscription expiry check (every minute)
  useEffect(() => {
    if (!user) return;

    const checkExpiry = async () => {
      if (user.subscription && user.subscription.isActive) {
        const now = new Date();
        const endDate = new Date(user.subscription.endDate);
        
        if (endDate <= now) {
          console.log('🕒 Subscription expired during periodic check, deactivating...');
          try {
            await updateDoc(doc(db, 'users', user.uid), {
              'subscription.isActive': false
            });
            
            // Update local state
            setUser(prev => prev ? {
              ...prev,
              subscription: prev.subscription ? { ...prev.subscription, isActive: false } : null
            } : null);
          } catch (error) {
            console.error('Error deactivating expired subscription:', error);
          }
        }
      }
    };

    // Check immediately
    checkExpiry();
    
    // Then check every minute
    const interval = setInterval(checkExpiry, 60000);
    
    return () => clearInterval(interval);
  }, [user]);

  const checkPhoneExists = async (phoneNumber: string): Promise<boolean> => {
    const q = query(collection(db, 'users'), where('phoneNumber', '==', phoneNumber));
    const querySnapshot = await getDocs(q);
    return !querySnapshot.empty;
  };

  const checkUsernameExists = async (username: string): Promise<boolean> => {
    const q = query(collection(db, 'users'), where('username', '==', username));
    const querySnapshot = await getDocs(q);
    return !querySnapshot.empty;
  };

  const signInWithPhone = async (phoneNumber: string, username?: string, displayName?: string) => {
    try {
      const phoneExists = await checkPhoneExists(phoneNumber);
      
      if (!phoneExists && (!username || !displayName)) {
        throw new Error('NEW_USER_NEEDS_INFO');
      }

      if (!phoneExists) {
        if (platformControlsLoading) {
          throw new Error('REGISTRATION_UNAVAILABLE');
        }

        if (!platformToggles.registrations) {
          throw new Error('REGISTRATION_DISABLED');
        }

        // New user registration
        if (!username || !displayName) {
          throw new Error('Username and display name are required for new users');
        }

        const usernameExists = await checkUsernameExists(username);
        if (usernameExists) {
          throw new Error('USERNAME_TAKEN');
        }

        // Create new user
        const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const newUser: User = {
          uid: userId,
          phoneNumber,
          displayName,
          username,
          profilePhotoURL: null, // Changed from empty string to null
          subscription: null, // Changed from undefined to null
          createdAt: new Date(),
          lastLoginAt: new Date(),
          isBlocked: false,
          isAdult: false,
          subscriptionHistory: [],
          paymentHistory: []
        };

        await setDoc(doc(db, 'users', userId), {
          ...newUser,
          createdAt: Timestamp.fromDate(newUser.createdAt),
          lastLoginAt: Timestamp.fromDate(newUser.lastLoginAt)
        });

        // Device management for new users
        if (typeof window !== 'undefined') {
          try {
            const deviceId = generateDeviceId();
            const userAgent = navigator.userAgent;
            
            // STRICT: Check device limit BEFORE registering
            const canRegister = await canRegisterNewDevice(userId, deviceId);
            if (!canRegister) {
              await firebaseSignOut(auth);
              throw new Error('DEVICE_LIMIT_REACHED');
            }
            
            // Register device session
            await registerDeviceSession(userId, deviceId, userAgent);
            // Enforce limit (will deactivate old devices if needed)
            await enforceDeviceLimit(userId, deviceId);
            
            // Double-check device is still active
            const deviceStillActive = await isDeviceActive(userId, deviceId);
            if (!deviceStillActive) {
              await firebaseSignOut(auth);
              throw new Error('DEVICE_LIMIT_REACHED');
            }
            
            // Set up real-time listener for device status
            const unsubscribeDevice = subscribeToDeviceStatus(userId, deviceId, (isActive) => {
              if (!isActive) {
                console.log('🔄 Device was deactivated, logging out user...');
                firebaseSignOut(auth).catch(console.error);
              }
            });
            
            // Store unsubscribe function
            (window as any).deviceUnsubscribe = unsubscribeDevice;
            
            // Update device last active time periodically
            const updateInterval = setInterval(() => {
              updateDeviceLastActive(userId, deviceId).catch(console.error);
            }, 60000);
            
            (window as any).deviceUpdateInterval = updateInterval;
          } catch (error: any) {
            if (error.message === 'DEVICE_LIMIT_REACHED') {
              throw new Error('You have reached the maximum number of devices. Please log out from another device first.');
            }
            console.error('Device management error:', error);
          }
        }

        // Store user info for persistence
        await createFirebaseUser(userId, phoneNumber);

        setUser(newUser);
        return { isNewUser: true, user: newUser };
      } else {
        // Existing user - need username to login
        if (!username) {
          throw new Error('USERNAME_REQUIRED');
        }

        const q = query(
          collection(db, 'users'), 
          where('phoneNumber', '==', phoneNumber),
          where('username', '==', username)
        );
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
          throw new Error('INVALID_CREDENTIALS');
        }

        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data();
        
        const user: User = {
          ...userData,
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
            completedAt: payment.completedAt?.toDate ? payment.completedAt.toDate() : undefined,
          })) || [],
        } as User;

        if (user.isBlocked) {
          throw new Error('ACCOUNT_BLOCKED');
        }

        // Update last login
        await updateDoc(doc(db, 'users', user.uid), {
          lastLoginAt: Timestamp.now()
        });

        // Device management - register device and enforce limits
        if (typeof window !== 'undefined') {
          try {
            const deviceId = generateDeviceId();
            const userAgent = navigator.userAgent;
            
            // STRICT: Check device limit BEFORE registering
            const canRegister = await canRegisterNewDevice(user.uid, deviceId);
            if (!canRegister) {
              await firebaseSignOut(auth);
              throw new Error('DEVICE_LIMIT_REACHED');
            }
            
            // Register this device session
            await registerDeviceSession(user.uid, deviceId, userAgent);
            
            // Enforce device limits (will deactivate old devices if needed)
            await enforceDeviceLimit(user.uid, deviceId);
            
            // Double-check device is still active
            const deviceStillActive = await isDeviceActive(user.uid, deviceId);
            if (!deviceStillActive) {
              // Device was logged out due to limit, sign out user
              await firebaseSignOut(auth);
              throw new Error('DEVICE_LIMIT_REACHED');
            }
            
            // Set up real-time listener for device status
            const unsubscribeDevice = subscribeToDeviceStatus(user.uid, deviceId, (isActive) => {
              if (!isActive) {
                console.log('🔄 Device was deactivated, logging out user...');
                firebaseSignOut(auth).catch(console.error);
              }
            });
            
            // Store unsubscribe function
            (window as any).deviceUnsubscribe = unsubscribeDevice;
            
            // Update device last active time periodically
            const updateInterval = setInterval(() => {
              updateDeviceLastActive(user.uid, deviceId).catch(console.error);
            }, 60000); // Every minute
            
            // Store interval ID to clear on logout
            (window as any).deviceUpdateInterval = updateInterval;
          } catch (error: any) {
            if (error.message === 'DEVICE_LIMIT_REACHED') {
              throw new Error('You have reached the maximum number of devices. Please log out from another device first.');
            }
            console.error('Device management error:', error);
            // Don't block login if device management fails
          }
        }

        // Store user info for persistence
        await createFirebaseUser(user.uid, user.phoneNumber);

        const updatedUser = { ...user, lastLoginAt: new Date() };
        setUser(updatedUser);
        return { isNewUser: false, user: updatedUser };
      }
    } catch (error: any) {
      console.error('Sign in error:', error);
      throw error;
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    try {
      console.log('Attempting to sign in with email:', email);
      
      // First, authenticate with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      console.log('Firebase Auth successful, UID:', firebaseUser.uid);

      // Check if admin document already exists in Firestore
      const adminRef = doc(db, 'admins', firebaseUser.uid);
      const adminDoc = await getDocFromServer(adminRef);
      
      if (adminDoc.exists()) {
        // Admin exists - only update lastLoginAt to preserve existing data
        console.log('✅ Admin document exists, preserving existing data');
        const existingData = adminDoc.data();
        console.log('📥 Existing admin data:', {
          displayName: existingData.displayName,
          profilePhotoURL: existingData.profilePhotoURL
        });
        
        // Only update lastLoginAt, preserve all other fields
        await updateDoc(adminRef, {
          lastLoginAt: Timestamp.now()
        });
        
        // Load the admin data from Firestore (already has the updated lastLoginAt from the listener)
        const adminData = adminDoc.data();
        const adminUser: AdminUser = {
          uid: adminData.uid || firebaseUser.uid,
          email: adminData.email || firebaseUser.email || email,
          displayName: adminData.displayName || firebaseUser.displayName || email.split('@')[0],
          profilePhotoURL: adminData.profilePhotoURL === null 
            ? null 
            : (adminData.profilePhotoURL || null),
          role: adminData.role || 'admin',
          permissions: adminData.permissions || ['manage_content', 'manage_users', 'view_analytics', 'manage_subscriptions'],
          createdAt: adminData.createdAt?.toDate ? adminData.createdAt.toDate() : (adminData.createdAt ? new Date(adminData.createdAt) : new Date()),
          lastLoginAt: new Date(),
          isActive: adminData.isActive !== false
        };
        
        // Device management for admin
        if (typeof window !== 'undefined') {
          try {
            const deviceId = generateDeviceId();
            const userAgent = navigator.userAgent;
            
            // STRICT: Check device limit BEFORE registering
            const canRegister = await canRegisterNewDevice(firebaseUser.uid, deviceId);
            if (!canRegister) {
              await firebaseSignOut(auth);
              throw new Error('DEVICE_LIMIT_REACHED');
            }
            
            // Register device session
            await registerDeviceSession(firebaseUser.uid, deviceId, userAgent);
            // Enforce limit (will deactivate old devices if needed)
            await enforceDeviceLimit(firebaseUser.uid, deviceId);
            
            // Double-check device is still active
            const deviceStillActive = await isDeviceActive(firebaseUser.uid, deviceId);
            if (!deviceStillActive) {
              await firebaseSignOut(auth);
              throw new Error('DEVICE_LIMIT_REACHED');
            }
            
            // Set up real-time listener for device status
            const unsubscribeDevice = subscribeToDeviceStatus(firebaseUser.uid, deviceId, (isActive) => {
              if (!isActive) {
                console.log('🔄 Device was deactivated, logging out admin...');
                firebaseSignOut(auth).catch(console.error);
              }
            });
            
            // Store unsubscribe function
            (window as any).deviceUnsubscribe = unsubscribeDevice;
            
            // Update device last active time periodically
            const updateInterval = setInterval(() => {
              updateDeviceLastActive(firebaseUser.uid, deviceId).catch(console.error);
            }, 60000);
            
            (window as any).deviceUpdateInterval = updateInterval;
          } catch (error: any) {
            if (error.message === 'DEVICE_LIMIT_REACHED') {
              throw new Error('You have reached the maximum number of devices. Please log out from another device first.');
            }
            console.error('Device management error:', error);
          }
        }
        
        setAdminUser(adminUser);
        console.log('✅ Admin login successful - existing data preserved:', {
          displayName: adminUser.displayName,
          profilePhotoURL: adminUser.profilePhotoURL
        });
      } else {
        // Admin doesn't exist - create new admin document
        console.log('📝 Creating new admin document');
        const newAdminData: AdminUser = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || email,
          displayName: firebaseUser.displayName || email.split('@')[0],
          profilePhotoURL: null,
          role: 'admin',
          permissions: ['manage_content', 'manage_users', 'view_analytics', 'manage_subscriptions'],
          createdAt: new Date(),
          lastLoginAt: new Date(),
          isActive: true
        };

        const firestoreData = {
          ...newAdminData,
          createdAt: Timestamp.now(),
          lastLoginAt: Timestamp.now()
        };
        await setDoc(adminRef, firestoreData);
        console.log('✅ Admin document created successfully');
        
        // Device management for new admin
        if (typeof window !== 'undefined') {
          try {
            const deviceId = generateDeviceId();
            const userAgent = navigator.userAgent;
            
            // STRICT: Check device limit BEFORE registering
            const canRegister = await canRegisterNewDevice(firebaseUser.uid, deviceId);
            if (!canRegister) {
              await firebaseSignOut(auth);
              throw new Error('DEVICE_LIMIT_REACHED');
            }
            
            // Register device session
            await registerDeviceSession(firebaseUser.uid, deviceId, userAgent);
            // Enforce limit (will deactivate old devices if needed)
            await enforceDeviceLimit(firebaseUser.uid, deviceId);
            
            // Double-check device is still active
            const deviceStillActive = await isDeviceActive(firebaseUser.uid, deviceId);
            if (!deviceStillActive) {
              await firebaseSignOut(auth);
              throw new Error('DEVICE_LIMIT_REACHED');
            }
            
            // Set up real-time listener for device status
            const unsubscribeDevice = subscribeToDeviceStatus(firebaseUser.uid, deviceId, (isActive) => {
              if (!isActive) {
                console.log('🔄 Device was deactivated, logging out...');
                firebaseSignOut(auth).catch(console.error);
              }
            });
            
            // Store unsubscribe function
            (window as any).deviceUnsubscribe = unsubscribeDevice;
            
            // Update device last active time periodically
            const updateInterval = setInterval(() => {
              updateDeviceLastActive(firebaseUser.uid, deviceId).catch(console.error);
            }, 60000);
            
            (window as any).deviceUpdateInterval = updateInterval;
          } catch (error: any) {
            if (error.message === 'DEVICE_LIMIT_REACHED') {
              throw new Error('You have reached the maximum number of devices. Please log out from another device first.');
            }
            console.error('Device management error:', error);
          }
        }
        
        setAdminUser({ ...newAdminData, lastLoginAt: new Date() });
        console.log('✅ Admin login successful - new admin created');
      }
      
    } catch (error: any) {
      console.error('Admin sign in error:', error);
      
      // Handle Firebase Auth errors
      if (error.code === 'auth/user-not-found') {
        throw new Error('ADMIN_NOT_FOUND');
      } else if (error.code === 'auth/wrong-password') {
        throw new Error('ADMIN_NOT_FOUND');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('ADMIN_NOT_FOUND');
      } else if (error.code === 'auth/user-disabled') {
        throw new Error('ADMIN_DEACTIVATED');
      }
      
      throw error;
    }
  };

  const signOut = async () => {
    try {
      // Get current device ID before clearing
      let currentDeviceId: string | null = null;
      if (typeof window !== 'undefined') {
        currentDeviceId = generateDeviceId();
        
        // Clear device update interval if exists
        if ((window as any).deviceUpdateInterval) {
          clearInterval((window as any).deviceUpdateInterval);
          delete (window as any).deviceUpdateInterval;
        }
        // Unsubscribe from device status listener
        if ((window as any).deviceUnsubscribe) {
          (window as any).deviceUnsubscribe();
          delete (window as any).deviceUnsubscribe;
        }
      }
      
      // Deactivate ONLY the current device session (not all devices)
      const currentUser = user || adminUser;
      if (currentUser && currentDeviceId) {
        try {
          await deactivateCurrentDeviceSession(currentUser.uid, currentDeviceId);
        } catch (error) {
          console.error('Error deactivating current device session:', error);
          // Don't block logout
        }
      }
      
      await firebaseSignOut(auth);
      // Clear localStorage
      localStorage.removeItem('firebase_uid');
      localStorage.removeItem('firebase_phone');
      setUser(null);
      setAdminUser(null);
      console.log('✅ User logged out and current device session deactivated');
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  };

  const refreshUserData = async () => {
    try {
      const firebaseUser = auth.currentUser;
      if (firebaseUser) {
        // Re-trigger the auth state change to refresh user data
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const updatedUser: User = {
            ...userData,
            uid: userData.uid || userDoc.id,
            createdAt: userData.createdAt?.toDate ? userData.createdAt.toDate() : new Date(),
            lastLoginAt: userData.lastLoginAt?.toDate ? userData.lastLoginAt.toDate() : new Date(),
            subscription: userData.subscription ? {
              ...userData.subscription,
              startDate: userData.subscription.startDate?.toDate ? userData.subscription.startDate.toDate() : new Date(),
              endDate: userData.subscription.endDate?.toDate ? userData.subscription.endDate.toDate() : new Date(),
              createdAt: userData.subscription.createdAt?.toDate ? userData.subscription.createdAt.toDate() : new Date(),
              previousPackage: userData.subscription.previousPackage || null,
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
              completedAt: payment.completedAt?.toDate ? payment.completedAt.toDate() : undefined,
            })) || [],
          } as User;
          
          // Check subscription expiry automatically
          if (updatedUser.subscription && updatedUser.subscription.isActive) {
            const now = new Date();
            const endDate = new Date(updatedUser.subscription.endDate);
            
            if (endDate <= now) {
              // Subscription expired, deactivate it
              console.log('🕒 Subscription expired, deactivating...');
              await updateDoc(doc(db, 'users', updatedUser.uid), {
                'subscription.isActive': false
              });
              
              // Update the local user object
              updatedUser.subscription.isActive = false;
            }
          }
          
          setUser(updatedUser);
          console.log('User data refreshed:', updatedUser);
        }
      }
    } catch (error) {
      console.error('Error refreshing user data:', error);
    }
  };

  const updateUserProfile = async (data: Partial<User>) => {
    if (!user) throw new Error('No user logged in');

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        ...data,
        updatedAt: Timestamp.now()
      });

      setUser({ ...user, ...data });
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    }
  };

  const refreshAdminData = async () => {
    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        console.warn('⚠️ No Firebase user found when refreshing admin data');
        return;
      }
      
      console.log('🔄 Refreshing admin data from Firestore for:', firebaseUser.uid);
      // Use getDocFromServer to force a server read and bypass cache
      const adminDoc = await getDocFromServer(doc(db, 'admins', firebaseUser.uid));
      
      if (adminDoc.exists()) {
        const adminData = adminDoc.data();
        console.log('📥 Raw admin data from Firestore:', {
          displayName: adminData.displayName,
          profilePhotoURL: adminData.profilePhotoURL,
          profilePhotoURLType: typeof adminData.profilePhotoURL,
          profilePhotoURLIsNull: adminData.profilePhotoURL === null,
          profilePhotoURLEmpty: adminData.profilePhotoURL === '',
          allFields: Object.keys(adminData)
        });
        
        const updatedAdmin: AdminUser = {
          uid: adminData.uid || adminDoc.id,
          email: adminData.email,
          displayName: adminData.displayName,
          // Handle both null and empty string - preserve null if it's null, otherwise use value or null
          profilePhotoURL: adminData.profilePhotoURL === null 
            ? null 
            : (adminData.profilePhotoURL || null),
          role: adminData.role || 'admin',
          permissions: adminData.permissions || [],
          createdAt: adminData.createdAt?.toDate ? adminData.createdAt.toDate() : new Date(adminData.createdAt),
          lastLoginAt: adminData.lastLoginAt?.toDate ? adminData.lastLoginAt.toDate() : new Date(adminData.lastLoginAt),
          isActive: adminData.isActive !== false
        };
        
        setAdminUser(updatedAdmin);
        console.log('✅ Admin data refreshed and set in context:', {
          displayName: updatedAdmin.displayName,
          profilePhotoURL: updatedAdmin.profilePhotoURL
        });
      } else {
        console.error('❌ Admin document does not exist in Firestore!');
      }
    } catch (error) {
      console.error('❌ Error refreshing admin data:', error);
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    adminUser,
    loading,
    signInWithPhone,
    signInWithEmail,
    signOut,
    updateUserProfile,
    checkPhoneExists,
    checkUsernameExists,
    refreshUserData,
    refreshAdminData,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
