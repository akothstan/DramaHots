'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { 
  User, 
  Edit2, 
  Mail, 
  Shield, 
  Save, 
  X, 
  Camera,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { updateAdminProfile } from '@/lib/admin';
import { AdminUser } from '@/types';

export default function AdminProfilePage() {
  const { adminUser, refreshAdminData } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [editData, setEditData] = useState({
    displayName: '',
    email: '',
    profilePhotoURL: ''
  });

  // Update edit data when admin user changes
  useEffect(() => {
    if (adminUser) {
      setEditData({
        displayName: adminUser.displayName || '',
        email: adminUser.email || '',
        profilePhotoURL: adminUser.profilePhotoURL || ''
      });
    }
  }, [adminUser]);

  const handleSave = async () => {
    if (!adminUser) return;
    
    // Validate
    if (!editData.displayName.trim()) {
      setStatusMessage('Display name is required');
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }

    // Validate profile photo URL if provided
    const photoURL = editData.profilePhotoURL.trim();
    if (photoURL && !isValidUrl(photoURL)) {
      setStatusMessage('Please enter a valid URL for profile photo');
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    
    try {
      const updatePayload: { displayName: string; profilePhotoURL?: string | null } = {
        displayName: editData.displayName.trim()
      };

      // Handle profile photo URL update - always include it to ensure it's saved
      const currentPhotoURL = adminUser.profilePhotoURL || '';
      const newPhotoURL = photoURL;
      
      // Always include profilePhotoURL in update to ensure changes are saved
      if (newPhotoURL) {
        // User provided a new URL
        updatePayload.profilePhotoURL = newPhotoURL;
      } else {
        // User cleared the field - explicitly set to null to remove photo
        updatePayload.profilePhotoURL = null;
      }

      console.log('📤 Sending profile update request:', {
        adminId: adminUser.uid,
        payload: updatePayload,
        currentData: {
          displayName: adminUser.displayName,
          profilePhotoURL: adminUser.profilePhotoURL
        }
      });
      
      await updateAdminProfile(adminUser.uid, updatePayload);
      console.log('✅ updateAdminProfile completed');
      
      // Wait a moment for Firestore to propagate
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Refresh admin data to get updated info
      if (refreshAdminData) {
        console.log('🔄 Refreshing admin data...');
        await refreshAdminData();
        console.log('✅ Admin data refreshed');
      }
      
      // Double-check the data was updated
      const { adminUser: updatedAdmin } = useAuth();
      console.log('📊 Final admin data after update:', {
        displayName: updatedAdmin?.displayName,
        profilePhotoURL: updatedAdmin?.profilePhotoURL
      });
      
      setIsEditing(false);
      setStatusMessage('Profile updated successfully! ✅');
      setTimeout(() => setStatusMessage(null), 5000);
    } catch (error: any) {
      console.error('Error updating admin profile:', error);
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
    if (adminUser) {
      setEditData({
        displayName: adminUser.displayName || '',
        email: adminUser.email || '',
        profilePhotoURL: adminUser.profilePhotoURL || ''
      });
    }
    setIsEditing(false);
    setStatusMessage(null);
  };

  if (!adminUser) {
    return (
      <ProtectedRoute requireAdmin>
        <AdminLayout>
          <div className="container-mobile flex items-center justify-center min-h-96">
            <div className="text-center">
              <AlertCircle className="w-16 h-16 text-dark-500 mx-auto mb-4" />
              <p className="text-dark-300">Admin user not found</p>
            </div>
          </div>
        </AdminLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <div className="container-mobile space-y-6 pb-12">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="relative overflow-hidden rounded-3xl border border-dark-700/40 bg-gradient-to-br from-primary-500/10 via-purple-500/5 to-transparent p-6 sm:p-8 glass-effect"
          >
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute -top-24 -right-10 h-48 w-48 rounded-full bg-primary-500/20 blur-3xl" />
              <div className="absolute -bottom-20 -left-10 h-60 w-60 rounded-full bg-accent-500/10 blur-3xl" />
            </div>
            <div className="relative space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-2">
                  <div className="inline-flex items-center space-x-2 rounded-full bg-dark-900/60 px-3 py-1 text-xs uppercase tracking-wide text-dark-400">
                    <User size={14} className="text-primary-400" />
                    <span>Admin Profile</span>
                  </div>
                  <h1 className="text-responsive-2xl font-bold text-gradient">
                    Profile Settings
                  </h1>
                  <p className="max-w-2xl text-sm text-dark-300 sm:text-base">
                    Manage your admin profile information. Changes will reflect across all admin panels and activity logs.
                  </p>
                </div>
                {!isEditing && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="button-primary flex items-center justify-center gap-2 w-full sm:w-auto"
                  >
                    <Edit2 size={18} />
                    <span>Edit Profile</span>
                  </button>
                )}
              </div>

              {/* Status Message */}
              {statusMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className={`flex items-center space-x-3 rounded-2xl border px-4 py-3 text-sm ${
                    statusMessage.includes('✅') || statusMessage.includes('successfully')
                      ? 'border-green-500/40 bg-green-500/10 text-green-100'
                      : 'border-red-500/40 bg-red-500/10 text-red-100'
                  }`}
                >
                  {statusMessage.includes('✅') || statusMessage.includes('successfully') ? (
                    <CheckCircle2 size={18} className="text-green-300" />
                  ) : (
                    <AlertCircle size={18} className="text-red-300" />
                  )}
                  <p>{statusMessage}</p>
                </motion.div>
              )}
            </div>
          </motion.div>

          {/* Profile Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="rounded-3xl border border-dark-700/40 bg-dark-900/70 p-6 sm:p-8 glass-effect"
          >
            <div className="space-y-6">
              {/* Profile Picture Section */}
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                <div className="relative">
                  <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white text-3xl sm:text-4xl font-bold shadow-lg">
                    {adminUser.profilePhotoURL ? (
                      <img
                        src={adminUser.profilePhotoURL}
                        alt={adminUser.displayName}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span>{adminUser.displayName?.charAt(0).toUpperCase() || 'A'}</span>
                    )}
                  </div>
                  {isEditing && (
                    <button
                      className="absolute bottom-0 right-0 w-8 h-8 sm:w-10 sm:h-10 bg-primary-500 rounded-full flex items-center justify-center text-white shadow-lg hover:bg-primary-600 transition-colors"
                      title="Change photo"
                    >
                      <Camera size={16} className="sm:w-4 sm:h-4" />
                    </button>
                  )}
                </div>
                <div className="flex-1 text-center sm:text-left space-y-2">
                  <h2 className="text-2xl sm:text-3xl font-bold text-dark-100">
                    {adminUser.displayName || 'Administrator'}
                  </h2>
                  <p className="text-dark-400 flex items-center justify-center sm:justify-start gap-2">
                    <Mail size={16} />
                    <span>{adminUser.email}</span>
                  </p>
                  <div className="flex items-center justify-center sm:justify-start gap-2">
                    <Shield size={16} className="text-primary-400" />
                    <span className="text-sm text-dark-300 capitalize">{adminUser.role}</span>
                  </div>
                </div>
              </div>

              {/* Profile Information Form */}
              <div className="space-y-4 pt-6 border-t border-dark-700/50">
                <div>
                  <label className="form-label flex items-center gap-2">
                    <User size={16} />
                    <span>Display Name</span>
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editData.displayName}
                      onChange={(e) => setEditData({ ...editData, displayName: e.target.value })}
                      className="form-input"
                      placeholder="Enter your display name"
                      disabled={saving}
                      maxLength={50}
                    />
                  ) : (
                    <div className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg text-dark-200">
                      {adminUser.displayName || 'Not set'}
                    </div>
                  )}
                  <p className="mt-1 text-xs text-dark-500">
                    This name will appear in activity logs and across all admin panels
                  </p>
                </div>

                <div>
                  <label className="form-label flex items-center gap-2">
                    <Mail size={16} />
                    <span>Email Address</span>
                  </label>
                  <div className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg text-dark-400 cursor-not-allowed">
                    {adminUser.email}
                  </div>
                  <p className="mt-1 text-xs text-dark-500">
                    Email cannot be changed. Contact system administrator to update email.
                  </p>
                </div>

                <div>
                  <label className="form-label flex items-center gap-2">
                    <Camera size={16} />
                    <span>Profile Photo URL</span>
                  </label>
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="url"
                        value={editData.profilePhotoURL}
                        onChange={(e) => setEditData({ ...editData, profilePhotoURL: e.target.value })}
                        className="form-input"
                        placeholder="https://example.com/photo.jpg"
                        disabled={saving}
                      />
                      {editData.profilePhotoURL && (
                        <div className="text-xs text-dark-400">
                          Preview: <span className="text-primary-400 break-all">{editData.profilePhotoURL}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg text-dark-400">
                      {adminUser.profilePhotoURL ? (
                        <a 
                          href={adminUser.profilePhotoURL} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary-400 hover:underline break-all"
                        >
                          {adminUser.profilePhotoURL}
                        </a>
                      ) : (
                        'No profile photo'
                      )}
                    </div>
                  )}
                  <p className="mt-1 text-xs text-dark-500">
                    Enter a valid URL (http:// or https://) to your profile picture. Leave empty to remove existing photo.
                  </p>
                </div>

                <div>
                  <label className="form-label flex items-center gap-2">
                    <Shield size={16} />
                    <span>Role</span>
                  </label>
                  <div className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg text-dark-300 capitalize">
                    {adminUser.role}
                  </div>
                  <p className="mt-1 text-xs text-dark-500">
                    Role is managed by system administrators
                  </p>
                </div>

                {/* Action Buttons */}
                {isEditing && (
                  <div className="flex flex-col sm:flex-row gap-3 pt-4">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="button-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {saving ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save size={18} />
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={handleCancel}
                      disabled={saving}
                      className="button-secondary flex-1 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <X size={18} />
                      <span>Cancel</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* Info Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="rounded-3xl border border-primary-500/30 bg-primary-500/10 p-6 sm:p-8"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-primary-500/20 text-primary-300 flex items-center justify-center flex-shrink-0">
                <AlertCircle size={20} className="sm:w-6 sm:h-6" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg sm:text-xl font-semibold text-primary-200">
                  Profile Updates
                </h3>
                <ul className="text-sm sm:text-base text-primary-100/90 space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-primary-400 mt-1">•</span>
                    <span>Your display name will update across all admin panels and activity logs</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary-400 mt-1">•</span>
                    <span>Profile photo changes will be visible immediately</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary-400 mt-1">•</span>
                    <span>Email and role changes require system administrator approval</span>
                  </li>
                </ul>
              </div>
            </div>
          </motion.div>
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}

