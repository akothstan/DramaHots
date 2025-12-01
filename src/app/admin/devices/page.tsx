'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { 
  Monitor, 
  Smartphone, 
  Laptop, 
  Tablet,
  LogOut,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Clock,
  Settings,
  User as UserIcon
} from 'lucide-react';
import { 
  getDeviceLimitSettings, 
  updateDeviceLimitSettings, 
  DeviceLimitSettings,
  subscribeToDeviceSessions,
  DeviceSession,
  deactivateDeviceSession
} from '@/lib/device-management';
import { motion } from 'framer-motion';
import { Loading } from '@/components/ui/Loading';

const formatRelativeTime = (date: Date) => {
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.round(diffMs / 60000);

  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes} min ago`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hr${diffHours === 1 ? '' : 's'} ago`;

  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 7) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;

  return date.toLocaleDateString();
};

const getDeviceIcon = (userAgent: string) => {
  const ua = userAgent.toLowerCase();
  if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
    return Smartphone;
  }
  if (ua.includes('tablet') || ua.includes('ipad')) {
    return Tablet;
  }
  if (ua.includes('laptop') || ua.includes('macintosh')) {
    return Laptop;
  }
  return Monitor;
};

const getDeviceName = (userAgent: string) => {
  const ua = userAgent.toLowerCase();
  if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
    return 'Mobile Device';
  }
  if (ua.includes('tablet') || ua.includes('ipad')) {
    return 'Tablet';
  }
  if (ua.includes('chrome')) {
    return 'Chrome Browser';
  }
  if (ua.includes('firefox')) {
    return 'Firefox Browser';
  }
  if (ua.includes('safari')) {
    return 'Safari Browser';
  }
  if (ua.includes('edge')) {
    return 'Edge Browser';
  }
  return 'Device';
};

export default function DeviceManagementPage() {
  const { adminUser } = useAuth();
  const { t } = useLanguage();
  const [deviceLimitSettings, setDeviceLimitSettings] = useState<DeviceLimitSettings | null>(null);
  const [deviceLimitLoading, setDeviceLimitLoading] = useState(true);
  const [deviceLimitSaving, setDeviceLimitSaving] = useState(false);
  const [maxDevices, setMaxDevices] = useState(1);
  const [deviceLimitEnabled, setDeviceLimitEnabled] = useState(false);
  const [activeSessions, setActiveSessions] = useState<DeviceSession[]>([]);
  const [allSessions, setAllSessions] = useState<DeviceSession[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Load device limit settings
  useEffect(() => {
    const loadSettings = async () => {
      setDeviceLimitLoading(true);
      try {
        const settings = await getDeviceLimitSettings();
        if (settings) {
          setDeviceLimitSettings(settings);
          setMaxDevices(settings.maxDevicesPerUser);
          setDeviceLimitEnabled(settings.enabled);
        } else {
          setMaxDevices(1);
          setDeviceLimitEnabled(false);
        }
      } catch (error) {
        console.error('Error loading device limit settings:', error);
      } finally {
        setDeviceLimitLoading(false);
      }
    };

    if (adminUser) {
      loadSettings();
    }
  }, [adminUser]);

  // Subscribe to device sessions for current admin
  useEffect(() => {
    if (!adminUser) return;

    console.log('🔔 Subscribing to device sessions for admin:', adminUser.uid);
    
    const unsubscribe = subscribeToDeviceSessions(adminUser.uid, (sessions) => {
      console.log('📱 Received device sessions update:', {
        total: sessions.length,
        active: sessions.filter(s => s.isActive).length,
        sessions: sessions.map(s => ({
          deviceId: s.deviceId,
          isActive: s.isActive,
          userAgent: s.userAgent.substring(0, 50)
        }))
      });
      
      setAllSessions(sessions);
      setActiveSessions(sessions.filter(s => s.isActive));
      setLoading(false);
    });

    return () => {
      console.log('🔕 Unsubscribing from device sessions');
      unsubscribe();
    };
  }, [adminUser]);

  const handleSaveDeviceLimits = async () => {
    if (!adminUser) return;
    
    setDeviceLimitSaving(true);
    try {
      await updateDeviceLimitSettings(
        maxDevices,
        deviceLimitEnabled,
        adminUser.uid
      );
      setDeviceLimitSettings({
        maxDevicesPerUser: maxDevices,
        enabled: deviceLimitEnabled,
        updatedAt: new Date(),
        updatedBy: adminUser.uid
      });
      setStatusMessage('Device limit settings saved successfully! ✅');
      setTimeout(() => setStatusMessage(null), 5000);
    } catch (error) {
      console.error('Error saving device limit settings:', error);
      setStatusMessage('Failed to save device limit settings. Please try again.');
      setTimeout(() => setStatusMessage(null), 5000);
    } finally {
      setDeviceLimitSaving(false);
    }
  };

  const handleLogoutDevice = async (deviceId: string) => {
    if (!adminUser) return;
    
    try {
      await deactivateDeviceSession(adminUser.uid, deviceId);
      setStatusMessage('Device logged out successfully! ✅');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (error) {
      console.error('Error logging out device:', error);
      setStatusMessage('Failed to log out device. Please try again.');
      setTimeout(() => setStatusMessage(null), 5000);
    }
  };

  if (loading && deviceLimitLoading) {
    return (
      <ProtectedRoute requireAdmin>
        <AdminLayout>
          <div className="container-mobile flex items-center justify-center min-h-96">
            <Loading size="lg" text="Loading device management..." />
          </div>
        </AdminLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <div className="container-mobile py-6 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-dark-50 flex items-center gap-2">
                <Monitor size={28} className="text-primary-400" />
                Device Management
              </h1>
              <p className="text-sm text-dark-400 mt-1">
                Manage device login limits and monitor active sessions
              </p>
            </div>
          </div>

          {/* Status Message */}
          {statusMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-primary-500/40 bg-primary-500/10 px-4 py-3 text-sm text-primary-200"
            >
              {statusMessage}
            </motion.div>
          )}

          {/* Device Limit Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-dark-700/40 bg-dark-900/70 p-6 glass-effect"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-dark-50 flex items-center gap-2">
                  <Settings size={20} className="text-primary-400" />
                  Device Login Limits
                </h2>
                <p className="text-sm text-dark-400 mt-1">
                  Control how many devices users can be logged in to simultaneously
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Enable/Disable Toggle */}
              <div className="flex items-center justify-between rounded-2xl border border-dark-700/50 bg-dark-900/70 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500/10 text-primary-200">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <p className="font-semibold text-dark-100">Enable Device Limits</p>
                    <p className="text-xs text-dark-400">
                      Restrict users to a maximum number of simultaneous device logins
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setDeviceLimitEnabled(!deviceLimitEnabled)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    deviceLimitEnabled ? 'bg-primary-500' : 'bg-dark-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      deviceLimitEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Device Limit Selector */}
              {deviceLimitEnabled && (
                <>
                  <div className="rounded-2xl border border-dark-700/50 bg-dark-900/70 p-4">
                    <label className="block text-sm font-semibold text-dark-100 mb-3">
                      Maximum Devices Per User
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                        <button
                          key={num}
                          onClick={() => setMaxDevices(num)}
                          className={`rounded-xl border p-3 text-center transition-all ${
                            maxDevices === num
                              ? 'border-primary-500 bg-primary-500/10 text-primary-200'
                              : 'border-dark-700 bg-dark-900/70 text-dark-300 hover:border-dark-600'
                          }`}
                        >
                          <div className="text-lg font-bold">{num}</div>
                          <div className="text-xs text-dark-400 mt-1">
                            {num === 1 ? 'device' : 'devices'}
                          </div>
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-dark-400">
                      <AlertCircle size={14} />
                      <span>
                        When limit is reached, oldest device will be automatically logged out
                      </span>
                    </div>
                  </div>

                  {/* Custom Limit Input */}
                  <div className="rounded-2xl border border-dark-700/50 bg-dark-900/70 p-4">
                    <label className="block text-sm font-semibold text-dark-100 mb-2">
                      Or Set Custom Limit
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={maxDevices}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 1;
                          setMaxDevices(Math.max(1, Math.min(20, val)));
                        }}
                        className="flex-1 rounded-lg border border-dark-700 bg-dark-900 px-4 py-2 text-dark-100 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                        placeholder="Enter number of devices"
                      />
                      <span className="text-sm text-dark-400 whitespace-nowrap">devices</span>
                    </div>
                  </div>
                </>
              )}

              {/* Current Settings Display */}
              {deviceLimitSettings && (
                <div className="rounded-2xl border border-dark-700/50 bg-dark-900/70 p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-dark-400">Current Setting:</span>
                    <span className="font-semibold text-dark-100">
                      {deviceLimitSettings.enabled
                        ? `${deviceLimitSettings.maxDevicesPerUser} device${deviceLimitSettings.maxDevicesPerUser === 1 ? '' : 's'}`
                        : 'Unlimited'}
                    </span>
                  </div>
                  {deviceLimitSettings.updatedAt && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-dark-500">
                      <Clock size={12} />
                      <span>
                        Last updated: {formatRelativeTime(deviceLimitSettings.updatedAt)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Save Button */}
              <button
                onClick={handleSaveDeviceLimits}
                disabled={deviceLimitSaving || deviceLimitLoading}
                className="w-full button-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {deviceLimitSaving ? (
                  <>
                    <RefreshCw className="animate-spin" size={18} />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} />
                    <span>Save Device Limit Settings</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>

          {/* Active Devices */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-dark-700/40 bg-dark-900/70 p-6 glass-effect"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-dark-50 flex items-center gap-2">
                  <CheckCircle2 size={20} className="text-green-400" />
                  Active Devices ({activeSessions.length})
                </h2>
                <p className="text-sm text-dark-400 mt-1">
                  Devices currently logged in to your account
                </p>
              </div>
            </div>

            {activeSessions.length === 0 ? (
              <div className="rounded-2xl border border-dark-700/50 bg-dark-900/70 p-8 text-center">
                <Monitor size={32} className="mx-auto mb-3 text-dark-500" />
                <p className="text-sm text-dark-400">No active devices</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeSessions.map((session) => {
                  const DeviceIcon = getDeviceIcon(session.userAgent);
                  const isCurrentDevice = typeof window !== 'undefined' && 
                    localStorage.getItem('device_id') === session.deviceId;
                  
                  return (
                    <div
                      key={session.deviceId}
                      className={`rounded-2xl border p-4 transition-all ${
                        isCurrentDevice
                          ? 'border-primary-500/40 bg-primary-500/10'
                          : 'border-dark-700/50 bg-dark-900/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 flex-1">
                          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                            isCurrentDevice
                              ? 'bg-primary-500/20 text-primary-200'
                              : 'bg-dark-800 text-dark-300'
                          }`}>
                            <DeviceIcon size={20} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold text-dark-100">
                                {getDeviceName(session.userAgent)}
                              </p>
                              {isCurrentDevice && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-primary-500/20 text-primary-200">
                                  Current
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-dark-400 truncate mb-1">
                              {session.userAgent}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-dark-500">
                              <Clock size={12} />
                              <span>Active {formatRelativeTime(session.lastActiveAt)}</span>
                            </div>
                          </div>
                        </div>
                        {!isCurrentDevice && (
                          <button
                            onClick={() => handleLogoutDevice(session.deviceId)}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-red-500/40 bg-red-500/10 text-red-200 hover:bg-red-500/20 transition-colors text-sm"
                          >
                            <LogOut size={16} />
                            <span>Logout</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>

          {/* All Device Sessions (Including Inactive) */}
          {allSessions.length > activeSessions.length && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-dark-700/40 bg-dark-900/70 p-6 glass-effect"
            >
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-dark-50 flex items-center gap-2">
                  <Clock size={20} className="text-dark-400" />
                  Recent Sessions ({allSessions.length - activeSessions.length} inactive)
                </h2>
                <p className="text-sm text-dark-400 mt-1">
                  Previously logged in devices
                </p>
              </div>

              <div className="space-y-3">
                {allSessions
                  .filter(s => !s.isActive)
                  .slice(0, 10)
                  .map((session) => {
                    const DeviceIcon = getDeviceIcon(session.userAgent);
                    return (
                      <div
                        key={session.deviceId}
                        className="rounded-2xl border border-dark-700/50 bg-dark-900/70 p-4 opacity-60"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-dark-800 text-dark-400">
                            <DeviceIcon size={20} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-dark-300 text-sm">
                              {getDeviceName(session.userAgent)}
                            </p>
                            <p className="text-xs text-dark-500 truncate mb-1">
                              {session.userAgent}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-dark-500">
                              <LogOut size={12} />
                              <span>Logged out {formatRelativeTime(session.lastActiveAt)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </motion.div>
          )}
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}

