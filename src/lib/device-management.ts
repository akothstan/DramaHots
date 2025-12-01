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
// This ID should be unique per browser/device combination
export const generateDeviceId = (): string => {
  if (typeof window === 'undefined') return '';
  
  // Try to get from localStorage first (persistent across sessions)
  let deviceId = localStorage.getItem('device_id');
  if (deviceId) return deviceId;
  
  // Generate a new device ID based on browser fingerprint
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx?.fillText('Device fingerprint', 2, 2);
  const canvasFingerprint = canvas.toDataURL();
  
  // Include more browser-specific information for uniqueness
  const fingerprint = [
    navigator.userAgent, // Browser and OS info
    navigator.language,
    navigator.platform, // OS platform
    screen.width + 'x' + screen.height, // Screen resolution
    screen.colorDepth, // Color depth
    new Date().getTimezoneOffset(), // Timezone
    navigator.hardwareConcurrency || 0, // CPU cores
    navigator.maxTouchPoints || 0, // Touch support
    canvasFingerprint, // Canvas fingerprint
    // Add more browser-specific properties
    (navigator as any).deviceMemory || 0, // Device memory (if available)
    window.innerWidth + 'x' + window.innerHeight, // Viewport size
  ].join('|');
  
  // Create a more robust hash
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  
  // Use hash only (no timestamp) so same browser always gets same ID
  // Add a random component stored in localStorage for additional uniqueness
  const randomComponent = Math.random().toString(36).substring(2, 15);
  deviceId = `device_${Math.abs(hash)}_${randomComponent}`;
  localStorage.setItem('device_id', deviceId);
  
  console.log('🔑 Generated device ID:', deviceId.substring(0, 30) + '...');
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
    // Query without orderBy and isActive filter to avoid index requirement
    // We'll filter and sort in memory
    const q = query(
      collection(db, 'deviceSessions'),
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(q);
    const allSessions = snapshot.docs.map(doc => {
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
    
    // Filter active sessions and sort by lastActiveAt ascending (oldest first)
    const activeSessions = allSessions
      .filter(s => s.isActive)
      .sort((a, b) => a.lastActiveAt.getTime() - b.lastActiveAt.getTime());
    
    console.log('📱 Retrieved active device sessions:', {
      userId,
      totalSessions: allSessions.length,
      activeSessions: activeSessions.length,
      sessions: activeSessions.map(s => ({
        deviceId: s.deviceId.substring(0, 20) + '...',
        lastActiveAt: s.lastActiveAt.toISOString()
      }))
    });
    
    return activeSessions;
  } catch (error: any) {
    console.error('❌ Error getting active device sessions:', error);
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

// Check if new device can be registered (strict enforcement)
export const canRegisterNewDevice = async (userId: string, newDeviceId: string): Promise<boolean> => {
  try {
    const settings = await getDeviceLimitSettings();
    if (!settings || !settings.enabled) {
      // Device limits not enabled, allow all devices
      return true;
    }

    const activeSessions = await getActiveDeviceSessions(userId);
    
    // Check if new device is already in active sessions
    const existingSession = activeSessions.find(s => s.deviceId === newDeviceId);
    if (existingSession) {
      // Device already registered and active, allow it
      return true;
    }

    // STRICT: If we're at or over the limit, REJECT new device
    if (activeSessions.length >= settings.maxDevicesPerUser) {
      console.log(`❌ Device limit reached: ${activeSessions.length}/${settings.maxDevicesPerUser} active devices`);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error checking device limit:', error);
    // On error, allow registration to not block login
    return true;
  }
};

// Deactivate oldest device sessions when limit is reached (for existing devices)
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
        lastActiveAt: Timestamp.now(),
        isActive: true // Ensure it's active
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

// Deactivate only the current device session (on logout)
export const deactivateCurrentDeviceSession = async (userId: string, deviceId: string): Promise<void> => {
  try {
    const sessionRef = doc(db, 'deviceSessions', `${userId}_${deviceId}`);
    const sessionDoc = await getDoc(sessionRef);
    
    if (sessionDoc.exists()) {
      await updateDoc(sessionRef, {
        isActive: false,
        lastActiveAt: Timestamp.now()
      });
      console.log(`✅ Deactivated current device session for user ${userId}`);
    }
  } catch (error) {
    console.error('Error deactivating current device session:', error);
    throw error;
  }
};

// Deactivate all sessions for a user (on logout - for admin actions)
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
      console.log(`✅ Deactivated all ${activeSessions.length} device session(s) for user ${userId}`);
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
  console.log('🔔 Setting up device sessions subscription for user:', userId);
  
  // Start with query without orderBy to avoid index requirement
  // Firestore requires a composite index for where + orderBy queries
  const q = query(
    collection(db, 'deviceSessions'),
    where('userId', '==', userId)
  );
  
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
    
    // Sort in memory by lastActiveAt descending
    sessions.sort((a, b) => b.lastActiveAt.getTime() - a.lastActiveAt.getTime());
    
    console.log('📱 Device sessions updated:', {
      userId,
      totalSessions: sessions.length,
      activeSessions: sessions.filter(s => s.isActive).length,
      inactiveSessions: sessions.filter(s => !s.isActive).length,
      sessions: sessions.map(s => ({
        deviceId: s.deviceId.substring(0, 20) + '...',
        isActive: s.isActive,
        lastActiveAt: s.lastActiveAt.toISOString(),
        userAgent: s.userAgent.substring(0, 50)
      }))
    });
    
    callback(sessions);
  }, (error) => {
    console.error('❌ Error subscribing to device sessions:', error);
    console.error('Error details:', {
      code: error.code,
      message: error.message
    });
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

