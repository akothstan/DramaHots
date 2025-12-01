import { 
  collection, 
  doc, 
  getDoc, 
  getDocs,
  setDoc, 
  updateDoc, 
  deleteDoc,
  query, 
  where, 
  orderBy, 
  limit,
  Timestamp,
  writeBatch,
  onSnapshot
} from 'firebase/firestore';
import { db } from './firebase';

export interface DeviceSession {
  deviceId: string;
  userId: string;
  userAgent: string;
  ipAddress?: string;
  lastActiveAt: Date;
  createdAt: Date;
  isActive: boolean;
}

export interface DeviceLimitSettings {
  maxDevicesPerUser: number;
  enabled: boolean;
  updatedAt: Date;
  updatedBy: string;
}

// Generate a unique device ID based on browser fingerprint
export const generateDeviceId = (): string => {
  if (typeof window === 'undefined') return '';
  
  // Try to get from localStorage first
  let deviceId = localStorage.getItem('device_id');
  if (deviceId) return deviceId;
  
  // Generate a new device ID
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx?.fillText('Device fingerprint', 2, 2);
  const canvasFingerprint = canvas.toDataURL();
  
  const fingerprint = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    new Date().getTimezoneOffset(),
    canvasFingerprint
  ].join('|');
  
  // Simple hash function
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  
  deviceId = `device_${Math.abs(hash)}_${Date.now()}`;
  localStorage.setItem('device_id', deviceId);
  return deviceId;
};

// Get device limit settings
export const getDeviceLimitSettings = async (): Promise<DeviceLimitSettings | null> => {
  try {
    const settingsDoc = await getDoc(doc(db, 'settings', 'deviceLimits'));
    if (settingsDoc.exists()) {
      const data = settingsDoc.data();
      return {
        maxDevicesPerUser: data.maxDevicesPerUser || 1,
        enabled: data.enabled !== false,
        updatedAt: data.updatedAt?.toDate() || new Date(),
        updatedBy: data.updatedBy || ''
      };
    }
    return null;
  } catch (error) {
    console.error('Error getting device limit settings:', error);
    return null;
  }
};

// Update device limit settings
export const updateDeviceLimitSettings = async (
  maxDevices: number,
  enabled: boolean,
  updatedBy: string
): Promise<void> => {
  try {
    const settingsRef = doc(db, 'settings', 'deviceLimits');
    await setDoc(settingsRef, {
      maxDevicesPerUser: maxDevices,
      enabled,
      updatedAt: Timestamp.now(),
      updatedBy
    }, { merge: true });
  } catch (error) {
    console.error('Error updating device limit settings:', error);
    throw error;
  }
};

// Register a new device session
export const registerDeviceSession = async (
  userId: string,
  deviceId: string,
  userAgent: string,
  ipAddress?: string
): Promise<void> => {
  try {
    const sessionRef = doc(db, 'deviceSessions', `${userId}_${deviceId}`);
    await setDoc(sessionRef, {
      deviceId,
      userId,
      userAgent,
      ipAddress: ipAddress || null,
      lastActiveAt: Timestamp.now(),
      createdAt: Timestamp.now(),
      isActive: true
    }, { merge: true });
  } catch (error) {
    console.error('Error registering device session:', error);
    throw error;
  }
};

// Get active device sessions for a user
export const getActiveDeviceSessions = async (userId: string): Promise<DeviceSession[]> => {
  try {
    const q = query(
      collection(db, 'deviceSessions'),
      where('userId', '==', userId),
      where('isActive', '==', true),
      orderBy('lastActiveAt', 'asc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        deviceId: data.deviceId,
        userId: data.userId,
        userAgent: data.userAgent,
        ipAddress: data.ipAddress,
        lastActiveAt: data.lastActiveAt?.toDate() || new Date(),
        createdAt: data.createdAt?.toDate() || new Date(),
        isActive: data.isActive !== false
      };
    });
  } catch (error) {
    console.error('Error getting active device sessions:', error);
    return [];
  }
};

// Deactivate a device session
export const deactivateDeviceSession = async (userId: string, deviceId: string): Promise<void> => {
  try {
    const sessionRef = doc(db, 'deviceSessions', `${userId}_${deviceId}`);
    await updateDoc(sessionRef, {
      isActive: false,
      lastActiveAt: Timestamp.now()
    });
  } catch (error) {
    console.error('Error deactivating device session:', error);
    throw error;
  }
};

// Deactivate oldest device sessions when limit is reached
export const enforceDeviceLimit = async (userId: string, newDeviceId: string): Promise<void> => {
  try {
    const settings = await getDeviceLimitSettings();
    if (!settings || !settings.enabled) {
      // Device limits not enabled, allow all devices
      return;
    }

    const activeSessions = await getActiveDeviceSessions(userId);
    
    // Check if new device is already in active sessions
    const existingSession = activeSessions.find(s => s.deviceId === newDeviceId);
    if (existingSession) {
      // Update last active time for existing session
      await updateDoc(doc(db, 'deviceSessions', `${userId}_${newDeviceId}`), {
        lastActiveAt: Timestamp.now()
      });
      return;
    }

    // If we're at or over the limit, deactivate oldest devices
    if (activeSessions.length >= settings.maxDevicesPerUser) {
      const devicesToDeactivate = activeSessions.length - settings.maxDevicesPerUser + 1;
      const oldestDevices = activeSessions.slice(0, devicesToDeactivate);
      
      const batch = writeBatch(db);
      for (const device of oldestDevices) {
        const sessionRef = doc(db, 'deviceSessions', `${userId}_${device.deviceId}`);
        batch.update(sessionRef, {
          isActive: false,
          lastActiveAt: Timestamp.now()
        });
      }
      await batch.commit();
      
      console.log(`🔄 Deactivated ${devicesToDeactivate} oldest device(s) for user ${userId}`);
    }
  } catch (error) {
    console.error('Error enforcing device limit:', error);
    throw error;
  }
};

// Update last active time for current device
export const updateDeviceLastActive = async (userId: string, deviceId: string): Promise<void> => {
  try {
    const sessionRef = doc(db, 'deviceSessions', `${userId}_${deviceId}`);
    const sessionDoc = await getDoc(sessionRef);
    
    if (sessionDoc.exists()) {
      const data = sessionDoc.data();
      if (data.isActive) {
        await updateDoc(sessionRef, {
          lastActiveAt: Timestamp.now()
        });
      }
    }
  } catch (error) {
    console.error('Error updating device last active:', error);
    // Don't throw - this is a background operation
  }
};

// Check if current device is still active
export const isDeviceActive = async (userId: string, deviceId: string): Promise<boolean> => {
  try {
    const sessionRef = doc(db, 'deviceSessions', `${userId}_${deviceId}`);
    const sessionDoc = await getDoc(sessionRef);
    
    if (sessionDoc.exists()) {
      const data = sessionDoc.data();
      return data.isActive === true;
    }
    return false;
  } catch (error) {
    console.error('Error checking device status:', error);
    return true; // Default to active if check fails
  }
};

// Deactivate all sessions for a user (on logout)
export const deactivateAllUserSessions = async (userId: string): Promise<void> => {
  try {
    const activeSessions = await getActiveDeviceSessions(userId);
    const batch = writeBatch(db);
    
    for (const session of activeSessions) {
      const sessionRef = doc(db, 'deviceSessions', `${userId}_${session.deviceId}`);
      batch.update(sessionRef, {
        isActive: false,
        lastActiveAt: Timestamp.now()
      });
    }
    
    if (activeSessions.length > 0) {
      await batch.commit();
    }
  } catch (error) {
    console.error('Error deactivating all user sessions:', error);
    throw error;
  }
};

// Subscribe to device sessions for a user (real-time)
export const subscribeToDeviceSessions = (
  userId: string,
  callback: (sessions: DeviceSession[]) => void
): (() => void) => {
  // Try with orderBy first, fallback to without if index doesn't exist
  let q;
  try {
    q = query(
      collection(db, 'deviceSessions'),
      where('userId', '==', userId),
      orderBy('lastActiveAt', 'desc')
    );
  } catch (error) {
    // If orderBy fails (no index), use query without orderBy
    console.warn('OrderBy index not available, using query without orderBy:', error);
    q = query(
      collection(db, 'deviceSessions'),
      where('userId', '==', userId)
    );
  }
  
  return onSnapshot(q, (snapshot) => {
    const sessions: DeviceSession[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      sessions.push({
        deviceId: data.deviceId,
        userId: data.userId,
        userAgent: data.userAgent,
        ipAddress: data.ipAddress,
        lastActiveAt: data.lastActiveAt?.toDate() || new Date(),
        createdAt: data.createdAt?.toDate() || new Date(),
        isActive: data.isActive !== false
      });
    });
    
    // Sort in memory if orderBy wasn't used
    sessions.sort((a, b) => b.lastActiveAt.getTime() - a.lastActiveAt.getTime());
    
    console.log('📱 Device sessions updated:', {
      userId,
      totalSessions: sessions.length,
      activeSessions: sessions.filter(s => s.isActive).length,
      sessions: sessions.map(s => ({
        deviceId: s.deviceId,
        isActive: s.isActive,
        lastActiveAt: s.lastActiveAt
      }))
    });
    
    callback(sessions);
  }, (error) => {
    console.error('Error subscribing to device sessions:', error);
    // If orderBy fails, try without it
    if (error.code === 'failed-precondition') {
      console.log('Retrying without orderBy...');
      const qWithoutOrder = query(
        collection(db, 'deviceSessions'),
        where('userId', '==', userId)
      );
      return onSnapshot(qWithoutOrder, (snapshot) => {
        const sessions: DeviceSession[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          sessions.push({
            deviceId: data.deviceId,
            userId: data.userId,
            userAgent: data.userAgent,
            ipAddress: data.ipAddress,
            lastActiveAt: data.lastActiveAt?.toDate() || new Date(),
            createdAt: data.createdAt?.toDate() || new Date(),
            isActive: data.isActive !== false
          });
        });
        sessions.sort((a, b) => b.lastActiveAt.getTime() - a.lastActiveAt.getTime());
        callback(sessions);
      }, (retryError) => {
        console.error('Error in retry subscription:', retryError);
        callback([]);
      });
    }
    callback([]);
  });
};

// Subscribe to current device status (real-time)
export const subscribeToDeviceStatus = (
  userId: string,
  deviceId: string,
  callback: (isActive: boolean) => void
): (() => void) => {
  const sessionRef = doc(db, 'deviceSessions', `${userId}_${deviceId}`);
  
  return onSnapshot(sessionRef, (snapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.data();
      callback(data.isActive === true);
    } else {
      callback(false);
    }
  }, (error) => {
    console.error('Error subscribing to device status:', error);
    callback(false);
  });
};

