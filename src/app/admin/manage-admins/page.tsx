'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { 
  Users, 
  Plus, 
  Trash2, 
  Shield, 
  Mail,
  User,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { 
  collection, 
  getDocs, 
  addDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy,
  where,
  Timestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { AdminUser } from '@/types';
import { Loading } from '@/components/ui/Loading';

export default function ManageAdminsPage() {
  const { adminUser } = useAuth();
  const { t } = useLanguage();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newAdmin, setNewAdmin] = useState({
    email: '',
    displayName: '',
    password: '',
    role: 'admin'
  });
  const [addingAdmin, setAddingAdmin] = useState(false);

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    try {
      const q = query(collection(db, 'admins'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const adminsList = querySnapshot.docs.map(doc => ({
        ...doc.data(),
        uid: doc.id,
        createdAt: doc.data().createdAt.toDate(),
        lastLoginAt: doc.data().lastLoginAt.toDate()
      })) as AdminUser[];
      
      setAdmins(adminsList);
    } catch (error) {
      console.error('Error loading admins:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdmin.email || !newAdmin.displayName || !newAdmin.password) {
      alert('Please fill in all fields including password');
      return;
    }

    if (newAdmin.password.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }

    setAddingAdmin(true);

    try {
      // Call API to create admin in Firebase Auth and Firestore
      const response = await fetch('/api/admin/create-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: newAdmin.email,
          password: newAdmin.password,
          displayName: newAdmin.displayName,
          role: newAdmin.role,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to create admin');
      }

      // Reset form and reload
      setNewAdmin({ email: '', displayName: '', password: '', role: 'admin' });
      setShowAddForm(false);
      loadAdmins();
      
      alert(`Admin created successfully! ${newAdmin.email} can now login at /admin/login`);
    } catch (error: any) {
      console.error('Error adding admin:', error);
      alert(`Error adding admin: ${error.message || 'Please try again.'}`);
    } finally {
      setAddingAdmin(false);
    }
  };

  const handleDeleteAdmin = async (adminId: string, adminEmail: string) => {
    if (adminId === adminUser?.uid) {
      alert('You cannot delete your own admin account!');
      return;
    }

    if (!confirm(`Are you sure you want to delete admin: ${adminEmail}?`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'admins', adminId));
      loadAdmins();
      alert('Admin deleted successfully!');
    } catch (error) {
      console.error('Error deleting admin:', error);
      alert('Error deleting admin. Please try again.');
    }
  };

  if (loading) {
    return (
      <ProtectedRoute requireAdmin>
        <AdminLayout>
          <div className="container-mobile flex items-center justify-center min-h-96">
            <div className="text-center">
              <div className="relative">
                <div className="absolute inset-0 water-ripple"></div>
                <Loading size="lg" text="Loading admins..." variant="splash" />
              </div>
            </div>
          </div>
        </AdminLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <div className="container-mobile space-y-6">
          {/* Header */}
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-primary-gradient rounded-full flex items-center justify-center mx-auto mb-4">
              <Users size={32} className="text-white" />
            </div>
            <h1 className="text-responsive-2xl font-bold text-gradient mb-2">
              Manage Admins
            </h1>
            <p className="text-responsive-base text-dark-300">
              Add and manage administrator accounts
            </p>
          </div>

          {/* Add Admin Button */}
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-dark-100">Admin Users</h2>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="button-primary flex items-center space-x-2"
            >
              <Plus size={20} />
              <span>Add Admin</span>
            </button>
          </div>

          {/* Add Admin Form */}
          {showAddForm && (
            <div className="glass-effect rounded-lg p-6">
              <h3 className="text-lg font-semibold text-dark-100 mb-4">Add New Admin</h3>
              <form onSubmit={handleAddAdmin} className="space-y-4">
                <div>
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    value={newAdmin.email}
                    onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                    className="form-input"
                    placeholder="admin@example.com"
                    required
                    disabled={addingAdmin}
                  />
                  <p className="text-xs text-dark-400 mt-1">
                    This will create a Firebase Authentication account automatically
                  </p>
                </div>
                <div>
                  <label className="form-label">Display Name</label>
                  <input
                    type="text"
                    value={newAdmin.displayName}
                    onChange={(e) => setNewAdmin({ ...newAdmin, displayName: e.target.value })}
                    className="form-input"
                    placeholder="Admin Name"
                    required
                    disabled={addingAdmin}
                  />
                </div>
                <div>
                  <label className="form-label">Password</label>
                  <input
                    type="password"
                    value={newAdmin.password}
                    onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                    className="form-input"
                    placeholder="Set password for admin login"
                    required
                    disabled={addingAdmin}
                    minLength={6}
                  />
                  <p className="text-xs text-dark-400 mt-1">
                    Minimum 6 characters. Admin will use this to login at /admin/login
                  </p>
                </div>
                <div className="flex space-x-3">
                  <button 
                    type="submit" 
                    className="button-primary flex-1"
                    disabled={addingAdmin}
                  >
                    {addingAdmin ? 'Creating Admin...' : 'Create Admin'}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => {
                      setShowAddForm(false);
                      setNewAdmin({ email: '', displayName: '', password: '', role: 'admin' });
                    }}
                    className="button-secondary flex-1"
                    disabled={addingAdmin}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Admins List */}
          <div className="space-y-4">
            {admins.length === 0 ? (
              <div className="glass-effect rounded-lg p-8 text-center">
                <Shield size={48} className="mx-auto text-dark-600 mb-4" />
                <h3 className="text-lg font-semibold text-dark-300 mb-2">No Admins Found</h3>
                <p className="text-dark-400">Add your first admin user to get started.</p>
              </div>
            ) : (
              admins.map((admin) => (
                <div key={admin.uid} className="glass-effect rounded-lg p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-primary-gradient rounded-full flex items-center justify-center">
                        <User size={24} className="text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-dark-100">
                          {admin.displayName}
                        </h3>
                        <div className="flex items-center space-x-2 text-sm text-dark-400">
                          <Mail size={16} />
                          <span>{admin.email}</span>
                        </div>
                        <div className="flex items-center space-x-4 mt-2">
                          <span className={`text-xs px-2 py-1 rounded ${
                            admin.isActive 
                              ? 'bg-green-500/20 text-green-400' 
                              : 'bg-red-500/20 text-red-400'
                          }`}>
                            {admin.isActive ? 'Active' : 'Inactive'}
                          </span>
                          <span className="text-xs text-dark-500">
                            Role: {admin.role}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {admin.uid === adminUser?.uid && (
                        <span className="text-xs text-primary-400 font-medium">
                          (You)
                        </span>
                      )}
                      {admin.uid !== adminUser?.uid && (
                        <button
                          onClick={() => handleDeleteAdmin(admin.uid, admin.email)}
                          className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-colors"
                          title="Delete Admin"
                        >
                          <Trash2 size={20} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Instructions */}
          <div className="glass-effect rounded-lg p-6">
            <h3 className="text-lg font-semibold text-dark-100 mb-4">How to Add Admins</h3>
            <div className="space-y-3 text-sm text-dark-300">
              <div className="flex items-start space-x-3">
                <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                <p>Fill in the form above with email, display name, and password</p>
              </div>
              <div className="flex items-start space-x-3">
                <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                <p>Click "Create Admin" - this will automatically create the Firebase Authentication account and Firestore document</p>
              </div>
              <div className="flex items-start space-x-3">
                <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                <p>The admin can immediately login at <code className="bg-dark-800 px-2 py-1 rounded">/admin/login</code> with the email and password you set</p>
              </div>
            </div>
            <div className="mt-4 p-4 bg-blue-500/20 border border-blue-500/50 rounded-lg">
              <p className="text-sm text-blue-300">
                <strong>Note:</strong> Make sure to set the <code className="bg-dark-800 px-2 py-1 rounded">FIREBASE_ADMIN_PRIVATE_KEY</code> and <code className="bg-dark-800 px-2 py-1 rounded">FIREBASE_ADMIN_CLIENT_EMAIL</code> environment variables in Vercel for this feature to work.
              </p>
            </div>
          </div>
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}
