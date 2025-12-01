'use client';

import React, { useState, useEffect } from 'react';
import MainLayout from '@/components/MainLayout';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { User, Edit2, Camera, Phone, Globe, LogOut, Loader2, CheckCircle2, AlertCircle, Monitor, Smartphone } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { 
  subscribeToDeviceSessions, 
  deactivateDeviceSession,
  generateDeviceId,
  DeviceSession 
} from '@/lib/device-management';

export default function ProfilePage() {
  const { t, language, setLanguage } = useLanguage();
  const { user, adminUser, signOut, updateUserProfile, refreshUserData, loading } = useAuth();
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [editData, setEditData] = useState({
    displayName: '',
    username: '',
    profilePhotoURL: '',
  });
  const [deviceSessions, setDeviceSessions] = useState<DeviceSession[]>([]);
  const [deviceSessionsLoading, setDeviceSessionsLoading] = useState(true);
  const [currentDeviceId, setCurrentDeviceId] = useState<string | null>(null);

  // Update edit data when user data changes
  useEffect(() => {
    if (user) {
      setEditData({
        displayName: user.displayName || '',
        username: user.username || '',
        profilePhotoURL: user.profilePhotoURL || '',
      });
    }
  }, [user]);

  // Get current device ID
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const deviceId = generateDeviceId();
      setCurrentDeviceId(deviceId);
    }
  }, []);

  // Subscribe to device sessions for regular users
  useEffect(() => {
    if (!user) return;

    setDeviceSessionsLoading(true);
    const unsubscribe = subscribeToDeviceSessions(user.uid, (sessions) => {
      setDeviceSessions(sessions);
      setDeviceSessionsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    
    // Validate
    if (!editData.displayName.trim()) {
      setStatusMessage('Display name is required');
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }

    // Validate profile photo URL if provided
    const photoURL = editData.profilePhotoURL.trim();
    if (photoURL && !isValidUrl(photoURL)) {
      setStatusMessage('Please enter a valid URL for profile photo (must start with http:// or https://)');
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    
    try {
      const updatePayload: Partial<typeof user> = {
        displayName: editData.displayName.trim(),
        username: editData.username.trim() || user.username,
      };

      // Handle profile photo URL update
      const currentPhotoURL = user.profilePhotoURL || '';
      const newPhotoURL = photoURL;
      
      // Only update if it changed
      if (newPhotoURL !== currentPhotoURL) {
        if (newPhotoURL) {
          // User provided a new URL
          updatePayload.profilePhotoURL = newPhotoURL;
        } else if (currentPhotoURL) {
          // User cleared the field and there was an existing photo - remove it
          updatePayload.profilePhotoURL = null;
        }
        // If both are empty, don't include profilePhotoURL in update
      }

      await updateUserProfile(updatePayload);
      
      // Refresh user data to get updated info
      if (refreshUserData) {
        await refreshUserData();
      }
      
      setIsEditing(false);
      setStatusMessage('Profile updated successfully! ✅');
      setTimeout(() => setStatusMessage(null), 5000);
    } catch (error: any) {
      console.error('Error updating profile:', error);
      const errorMessage = error?.message || 'Failed to update profile. Please try again.';
      setStatusMessage(`Error: ${errorMessage}`);
      setTimeout(() => setStatusMessage(null), 5000);
    } finally {
      setSaving(false);
    }
  };

  const isValidUrl = (urlString: string): boolean => {
    try {
      const url = new URL(urlString);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleCancel = () => {
    if (user) {
      setEditData({
        displayName: user.displayName || '',
        username: user.username || '',
        profilePhotoURL: user.profilePhotoURL || '',
      });
    }
    setIsEditing(false);
  };

  const handleLogout = async () => {
    try {
      await signOut();
      router.push('/auth');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleLogoutDevice = async (deviceId: string) => {
    if (!user) return;
    
    try {
      await deactivateDeviceSession(user.uid, deviceId);
      setStatusMessage('Device logged out successfully! ✅');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (error) {
      console.error('Error logging out device:', error);
      setStatusMessage('Failed to log out device. Please try again.');
      setTimeout(() => setStatusMessage(null), 5000);
    }
  };

  const getDeviceType = (userAgent: string): string => {
    const ua = userAgent.toLowerCase();
    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
      return 'Mobile Device';
    }
    if (ua.includes('tablet') || ua.includes('ipad')) {
      return 'Tablet';
    }
    return 'Desktop/Laptop';
  };

  const getBrowserName = (userAgent: string): string => {
    const ua = userAgent.toLowerCase();
    if (ua.includes('chrome') && !ua.includes('edg')) {
      return 'Chrome Browser';
    }
    if (ua.includes('firefox')) {
      return 'Firefox Browser';
    }
    if (ua.includes('safari') && !ua.includes('chrome')) {
      return 'Safari Browser';
    }
    if (ua.includes('edg')) {
      return 'Edge Browser';
    }
    return 'Unknown Browser';
  };


  // Show loading state
  if (loading) {
    return (
      <MainLayout>
        <div className="container-mobile flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Loader2 size={48} className="animate-spin text-primary-500 mx-auto mb-4" />
            <p className="text-dark-300">Loading profile...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Redirect if not logged in
  if (!user && !adminUser) {
    router.push('/auth');
    return null;
  }

  // Use admin data if admin user, otherwise use regular user data
  const currentUser = adminUser || user;
  const isAdmin = !!adminUser;

  return (
    <MainLayout>
      <div className="container-mobile space-y-8">
        {/* Profile Header */}
        <div className="text-center py-8">
          <div className="w-20 h-20 bg-primary-gradient rounded-full flex items-center justify-center mx-auto mb-6">
            <User size={40} className="text-white" />
          </div>
          <h1 className="text-responsive-3xl font-bold text-gradient mb-3">
            {isAdmin ? 'Admin Profile' : t('profile')}
          </h1>
          <p className="text-responsive-lg text-dark-300">
            {isAdmin ? 'Administrator Account' : t('editProfile')}
          </p>
        </div>

        {/* Main Profile Information Card */}
        <div className="glass-effect rounded-xl p-8">
          {/* Status Message */}
          {statusMessage && (
            <div className={`mb-6 flex items-center space-x-3 rounded-2xl border px-4 py-3 text-sm ${
              statusMessage.includes('✅') || statusMessage.includes('successfully')
                ? 'border-green-500/40 bg-green-500/10 text-green-100'
                : 'border-red-500/40 bg-red-500/10 text-red-100'
            }`}>
              {statusMessage.includes('✅') || statusMessage.includes('successfully') ? (
                <CheckCircle2 size={18} className="text-green-300" />
              ) : (
                <AlertCircle size={18} className="text-red-300" />
              )}
              <p>{statusMessage}</p>
            </div>
          )}

          {/* Profile Photo Section */}
          <div className="flex flex-col items-center mb-10">
            <div className="relative mb-6">
              <div className="w-32 h-32 rounded-full bg-primary-gradient flex items-center justify-center overflow-hidden shadow-2xl">
                {!isAdmin && (user?.profilePhotoURL || (isEditing && editData.profilePhotoURL)) ? (
                  <Image
                    src={isEditing && editData.profilePhotoURL ? editData.profilePhotoURL : (user?.profilePhotoURL || '')}
                    alt={user?.displayName || 'User'}
                    width={128}
                    height={128}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // Fallback to default icon if image fails to load
                      const target = e.currentTarget as HTMLImageElement;
                      target.style.display = 'none';
                      const fallback = target.nextElementSibling as HTMLElement;
                      if (fallback) {
                        fallback.style.display = 'flex';
                      }
                    }}
                  />
                ) : null}
                <User 
                  size={60} 
                  className="text-white"
                  style={{ display: (!isAdmin && (user?.profilePhotoURL || (isEditing && editData.profilePhotoURL))) ? 'none' : 'flex' }}
                />
              </div>
              {isEditing && !isAdmin && (
                <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center text-white shadow-lg">
                  <Camera size={20} />
                </div>
              )}
            </div>

            {/* Profile Photo URL Input (only when editing) */}
            {isEditing && !isAdmin && (
              <div className="w-full max-w-md space-y-2">
                <label className="block text-sm font-medium text-dark-200 mb-2">
                  Profile Photo URL
                </label>
                <input
                  type="url"
                  value={editData.profilePhotoURL}
                  onChange={(e) => setEditData({ ...editData, profilePhotoURL: e.target.value })}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200"
                  placeholder="https://example.com/photo.jpg"
                  disabled={saving}
                />
                {editData.profilePhotoURL && (
                  <div className="text-xs text-dark-400">
                    Preview: <span className="text-primary-400 break-all">{editData.profilePhotoURL}</span>
                  </div>
                )}
                <p className="text-xs text-dark-400 text-center">
                  Enter a valid URL (http:// or https://) to your profile picture. Leave empty to remove existing photo.
                </p>
              </div>
            )}
          </div>

          {/* Profile Information Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column - Basic Info */}
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-dark-100 mb-6 flex items-center">
                <User size={20} className="mr-3 text-primary-400" />
                Basic Information
              </h3>

              {/* Name Field */}
              <div>
                <label className="block text-sm font-medium text-dark-200 mb-2">
                  {isAdmin ? 'Admin Name' : t('name')}
                </label>
                {isEditing && !isAdmin ? (
                  <input
                    type="text"
                    value={editData.displayName}
                    onChange={(e) => setEditData({ ...editData, displayName: e.target.value })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200"
                    placeholder="Enter your name"
                  />
                ) : (
                  <div className="w-full px-4 py-3 bg-dark-900 border border-dark-700 rounded-lg text-dark-300 cursor-not-allowed">
                    {currentUser?.displayName || 'Not set'}
                  </div>
                )}
              </div>

              {/* Username Field */}
              <div>
                <label className="block text-sm font-medium text-dark-200 mb-2">
                  {t('username')}
                </label>
                {isEditing && !isAdmin ? (
                  <input
                    type="text"
                    value={editData.username}
                    onChange={(e) => setEditData({ ...editData, username: e.target.value })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200"
                    placeholder="Enter username"
                  />
                ) : (
                  <div className="w-full px-4 py-3 bg-dark-900 border border-dark-700 rounded-lg text-dark-300 cursor-not-allowed">
                    @{!isAdmin ? user?.username || 'Not set' : 'Admin'}
                  </div>
                )}
              </div>

              {/* Phone Number Field (Read-only for users) */}
              {!isAdmin && (
                <div>
                  <label className="block text-sm font-medium text-dark-200 mb-2 flex items-center">
                    <Phone size={16} className="mr-2 text-primary-400" />
                    {t('phoneNumber')}
                  </label>
                  <div className="w-full px-4 py-3 bg-dark-900 border border-dark-700 rounded-lg text-dark-400 cursor-not-allowed">
                    {user?.phoneNumber || 'Not set'}
                    <span className="text-xs ml-2 text-dark-500">(Cannot be changed)</span>
                  </div>
                </div>
              )}

              {/* Email Field (for admin) */}
              {isAdmin && (
                <div>
                  <label className="block text-sm font-medium text-dark-200 mb-2">
                    Email
                  </label>
                  <div className="w-full px-4 py-3 bg-dark-900 border border-dark-700 rounded-lg text-dark-400 cursor-not-allowed">
                    {isAdmin ? adminUser?.email || 'Not set' : 'Not set'}
                    <span className="text-xs ml-2 text-dark-500">(Admin email)</span>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column - Settings & Preferences */}
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-dark-100 mb-6 flex items-center">
                <Globe size={20} className="mr-3 text-primary-400" />
                Settings & Preferences
              </h3>

              {/* Language Selection */}
              <div>
                <label className="block text-sm font-medium text-dark-200 mb-4">
                  {t('language')}
                </label>
                <div className="relative">
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as 'en' | 'sw')}
                    className="w-full px-4 py-4 bg-dark-800 border border-dark-600 rounded-xl text-dark-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 appearance-none cursor-pointer pr-12"
                  >
                    <option value="sw" className="bg-dark-800 text-dark-100">
                      🇹🇿 Kiswahili
                    </option>
                    <option value="en" className="bg-dark-800 text-dark-100">
                      🇺🇸 English
                    </option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                    <Globe size={20} className="text-primary-400" />
                  </div>
                </div>
                <p className="text-xs text-dark-400 mt-2">
                  Select your preferred language for the interface
                </p>
              </div>

            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mt-10 pt-8 border-t border-dark-700">
            {isEditing ? (
              <>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="button-primary flex-1 flex items-center justify-center space-x-2 py-4 text-lg font-semibold"
                >
                  {saving ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <span>{t('save')}</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleCancel}
                  disabled={saving}
                  className="button-secondary flex-1 py-4 text-lg font-semibold"
                >
                  {t('cancel')}
                </button>
              </>
            ) : (
              <>
                {!isAdmin && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="button-primary flex-1 flex items-center justify-center space-x-2 py-4 text-lg font-semibold"
                  >
                    <Edit2 size={20} />
                    <span>{t('editProfile')}</span>
                  </button>
                )}
                <button
                  onClick={handleLogout}
                  className="button-danger flex-1 flex items-center justify-center space-x-2 py-4 text-lg font-semibold"
                >
                  <LogOut size={20} />
                  <span>Logout</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Subscription Status */}
        {!isAdmin && (
          <div className="glass-effect rounded-xl p-8">
            <div className="flex items-center mb-6">
              <div className="w-12 h-12 bg-accent-gradient rounded-full flex items-center justify-center mr-4">
                <span className="text-white font-bold text-xl">S</span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-dark-100">
                  {t('currentPlan')}
                </h2>
                <p className="text-dark-400">Manage your subscription</p>
              </div>
            </div>
            
            <div className="text-center py-8">
              {user?.subscription ? (
                <div className="max-w-md mx-auto">
                  <div className="w-24 h-24 bg-accent-gradient rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl">
                    <span className="text-white font-bold text-2xl">
                      {user.subscription.packageType.charAt(0)}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-gradient mb-3">
                    {user.subscription.packageType}
                  </h3>
                  <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold mb-4 ${
                    user.subscription.isActive 
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                      : 'bg-red-500/20 text-red-400 border border-red-500/30'
                  }`}>
                    {user.subscription.isActive ? 'Active' : 'Expired'}
                  </div>
                  <p className="text-dark-300 mb-6">
                    {t('expiresOn')}: <span className="font-semibold text-dark-100">{user.subscription.endDate.toLocaleDateString()}</span>
                  </p>
                  <button className="button-primary px-8 py-3 text-lg font-semibold">
                    {t('renewPlan')}
                  </button>
                </div>
              ) : (
                <div className="max-w-md mx-auto">
                  <div className="w-24 h-24 bg-dark-700 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl">
                    <span className="text-dark-400 font-bold text-2xl">?</span>
                  </div>
                  <h3 className="text-2xl font-bold text-dark-300 mb-3">No Subscription</h3>
                  <p className="text-dark-400 mb-6">You don't have an active subscription</p>
                  <button className="button-primary px-8 py-3 text-lg font-semibold">
                    Get Subscription
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Device Management Section - For Regular Users */}
        {!isAdmin && user && (
          <div className="glass-effect rounded-xl p-8">
            <div className="flex items-center mb-6">
              <div className="w-12 h-12 bg-primary-gradient rounded-full flex items-center justify-center mr-4">
                <Monitor size={24} className="text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-dark-100">
                  Active Devices
                </h2>
                <p className="text-dark-400">Manage devices logged into your account</p>
              </div>
            </div>

            {deviceSessionsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 size={32} className="animate-spin text-primary-500" />
              </div>
            ) : deviceSessions.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-dark-400">No active devices found</p>
              </div>
            ) : (
              <div className="space-y-4">
                {deviceSessions.map((session) => {
                  const isCurrentDevice = session.deviceId === currentDeviceId;
                  const deviceType = getDeviceType(session.userAgent);
                  const browserName = getBrowserName(session.userAgent);
                  
                  return (
                    <div
                      key={session.deviceId}
                      className={`p-6 rounded-xl border ${
                        isCurrentDevice
                          ? 'border-primary-500/50 bg-primary-500/10'
                          : 'border-dark-700 bg-dark-900/50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            {deviceType.includes('Mobile') ? (
                              <Smartphone size={20} className="text-primary-400" />
                            ) : (
                              <Monitor size={20} className="text-primary-400" />
                            )}
                            <h3 className="font-semibold text-dark-100">
                              {deviceType}
                            </h3>
                            {isCurrentDevice && (
                              <span className="px-2 py-1 text-xs font-semibold bg-primary-500/20 text-primary-400 border border-primary-500/30 rounded-full">
                                Current Device
                              </span>
                            )}
                            {!session.isActive && (
                              <span className="px-2 py-1 text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/30 rounded-full">
                                Inactive
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-dark-400 mb-1">
                            {browserName}
                          </p>
                          <p className="text-xs text-dark-500">
                            Last active: {session.lastActiveAt.toLocaleString()}
                          </p>
                        </div>
                        {!isCurrentDevice && session.isActive && (
                          <button
                            onClick={() => handleLogoutDevice(session.deviceId)}
                            className="px-4 py-2 text-sm font-semibold bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/30 transition-colors"
                          >
                            Logout
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>
    </MainLayout>
  );
}
