'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  Calendar,
  Tag,
  Sparkles
} from 'lucide-react';
import {
  getAllPackages,
  savePackage,
  deletePackage,
  subscribeToPackages,
  PackageConfig,
  getPackageIcon,
  getPackageColor,
  initializeDefaultPackages
} from '@/lib/package-management';
import { SubscriptionPackage } from '@/types';

interface PackageManagementProps {
  adminId: string;
}

export default function PackageManagement({ adminId }: PackageManagementProps) {
  const [packages, setPackages] = useState<PackageConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    price: 0,
    days: 0,
    description: '',
    isActive: true,
    order: 0,
    icon: ''
  });

  useEffect(() => {
    // Initialize default packages if needed
    const init = async () => {
      try {
        await initializeDefaultPackages();
      } catch (error) {
        console.error('Error initializing packages:', error);
      }
    };
    init();

    // Subscribe to real-time package updates
    const unsubscribe = subscribeToPackages((updatedPackages) => {
      setPackages(updatedPackages.sort((a, b) => a.order - b.order));
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleEdit = (pkg: PackageConfig) => {
    setEditingId(pkg.id);
    setFormData({
      id: pkg.id,
      name: pkg.name,
      price: pkg.price,
      days: pkg.days,
      description: pkg.description || '',
      isActive: pkg.isActive,
      order: pkg.order,
      icon: pkg.icon || getPackageIcon(pkg.name || pkg.id)
    });
    setShowAddForm(false);
  };

  const handleAdd = () => {
    setEditingId(null);
    setFormData({
      id: '',
      name: '',
      price: 0,
      days: 0,
      description: '',
      isActive: true,
      order: packages.length + 1,
      icon: ''
    });
    setShowAddForm(true);
  };

  const handleCancel = () => {
    setEditingId(null);
    setShowAddForm(false);
    setFormData({
      id: '',
      name: '',
      price: 0,
      days: 0,
      description: '',
      isActive: true,
      order: 0,
      icon: ''
    });
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      setStatusMessage('Package name is required');
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }

    if (formData.price <= 0) {
      setStatusMessage('Price must be greater than 0');
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }

    if (formData.days < 0) {
      setStatusMessage('Days cannot be negative');
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }

    setSaving(true);
    setStatusMessage(null);

    try {
      const packageId = formData.id.toUpperCase() || formData.name.toUpperCase().replace(/\s+/g, '_');
      
      await savePackage({
        id: packageId,
        name: formData.name.trim(),
        price: formData.price,
        days: formData.days,
        description: formData.description.trim(),
        isActive: formData.isActive,
        order: formData.order || packages.length + 1,
        icon: formData.icon.trim() || getPackageIcon(formData.name.trim() || packageId)
      });

      setStatusMessage('Package saved successfully! ✅');
      setTimeout(() => setStatusMessage(null), 5000);
      handleCancel();
    } catch (error: any) {
      console.error('Error saving package:', error);
      setStatusMessage(`Error: ${error.message || 'Failed to save package'}`);
      setTimeout(() => setStatusMessage(null), 5000);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (packageId: string) => {
    if (!confirm(`Are you sure you want to delete package "${packageId}"? This action cannot be undone.`)) {
      return;
    }

    setDeleting(packageId);
    try {
      await deletePackage(packageId);
      setStatusMessage('Package deleted successfully! ✅');
      setTimeout(() => setStatusMessage(null), 5000);
    } catch (error: any) {
      console.error('Error deleting package:', error);
      setStatusMessage(`Error: ${error.message || 'Failed to delete package'}`);
      setTimeout(() => setStatusMessage(null), 5000);
    } finally {
      setDeleting(null);
    }
  };

  const previewIcon = getPackageIcon(formData.name || formData.id);
  const previewColor = getPackageColor(formData.name || formData.id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gradient flex items-center gap-3">
            <Package size={28} className="text-primary-400" />
            Subscription Packages
          </h2>
          <p className="text-dark-300 mt-2">
            Manage subscription packages, prices, and durations. Changes take effect immediately.
          </p>
        </div>
        <button
          onClick={handleAdd}
          className="button-primary flex items-center justify-center gap-2 w-full sm:w-auto"
          disabled={showAddForm || editingId !== null}
        >
          <Plus size={18} />
          <span>Add Package</span>
        </button>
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

      {/* Add/Edit Form */}
      <AnimatePresence>
        {(showAddForm || editingId) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-3xl border border-primary-500/30 bg-primary-500/10 p-6 sm:p-8 overflow-hidden"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-primary-200 flex items-center gap-2">
                  <Sparkles size={20} />
                  {editingId ? 'Edit Package' : 'Add New Package'}
                </h3>
                <button
                  onClick={handleCancel}
                  className="text-dark-400 hover:text-dark-100 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Preview */}
              <div className="flex items-center gap-4 p-4 bg-dark-900/50 rounded-2xl">
                <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${previewColor} flex items-center justify-center text-3xl shadow-lg`}>
                  {formData.icon || previewIcon}
                </div>
                <div className="flex-1">
                  <p className="text-sm text-dark-400">Preview</p>
                  <p className="text-lg font-semibold text-dark-100">
                    {formData.name || 'Package Name'}
                  </p>
                  <p className="text-sm text-dark-300">
                    {formData.days > 0 ? `${formData.days} Days` : 'Game Package'} • TSH {formData.price.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label flex items-center gap-2">
                    <Tag size={16} />
                    <span>Package ID</span>
                  </label>
                  <input
                    type="text"
                    value={formData.id}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value.toUpperCase() })}
                    className="form-input"
                    placeholder="FEDHA, CHUMA, etc."
                    disabled={!!editingId}
                  />
                  <p className="text-xs text-dark-500 mt-1">
                    {editingId ? 'ID cannot be changed' : 'Auto-generated from name if empty'}
                  </p>
                </div>

                <div>
                  <label className="form-label flex items-center gap-2">
                    <Tag size={16} />
                    <span>Package Name *</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => {
                      const newName = e.target.value;
                      setFormData({ 
                        ...formData, 
                        name: newName,
                        // Auto-suggest icon if icon is empty or matches the old suggested icon
                        icon: formData.icon === getPackageIcon(formData.name || formData.id) || !formData.icon
                          ? getPackageIcon(newName || formData.id)
                          : formData.icon
                      });
                    }}
                    className="form-input"
                    placeholder="Enter package name"
                    required
                  />
                  <p className="text-xs text-dark-500 mt-1">
                    Icon auto-suggested based on name (you can edit it below)
                  </p>
                </div>

                <div>
                  <label className="form-label flex items-center gap-2">
                    <Sparkles size={16} />
                    <span>Icon (Emoji)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={formData.icon}
                      onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                      className="form-input flex-1"
                      placeholder="🥉 🥈 🥇 💎 👑 🦁 etc."
                      maxLength={2}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const suggested = getPackageIcon(formData.name || formData.id);
                        setFormData({ ...formData, icon: suggested });
                      }}
                      className="px-4 py-2 bg-dark-700 hover:bg-dark-600 text-dark-200 rounded-lg text-sm font-medium transition-colors"
                      title="Use suggested icon based on name"
                    >
                      Auto
                    </button>
                  </div>
                  <p className="text-xs text-dark-500 mt-1">
                    Enter an emoji (1-2 characters). Suggested: {getPackageIcon(formData.name || formData.id)}
                  </p>
                </div>

                <div>
                  <label className="form-label flex items-center gap-2">
                    <DollarSign size={16} />
                    <span>Price (TSH) *</span>
                  </label>
                  <input
                    type="number"
                    value={formData.price || ''}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    className="form-input"
                    placeholder="2000"
                    min="0"
                    step="100"
                    required
                  />
                </div>

                <div>
                  <label className="form-label flex items-center gap-2">
                    <Calendar size={16} />
                    <span>Duration (Days) *</span>
                  </label>
                  <input
                    type="number"
                    value={formData.days || ''}
                    onChange={(e) => setFormData({ ...formData, days: parseInt(e.target.value) || 0 })}
                    className="form-input"
                    placeholder="3, 7, 30, etc."
                    min="0"
                    required
                  />
                  <p className="text-xs text-dark-500 mt-1">
                    Use 0 for game packages (no time limit)
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="form-label">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="form-input min-h-[80px]"
                    placeholder="Package description (optional)"
                  />
                </div>

                <div>
                  <label className="form-label">Display Order</label>
                  <input
                    type="number"
                    value={formData.order || ''}
                    onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
                    className="form-input"
                    placeholder="1, 2, 3..."
                    min="0"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="w-5 h-5 rounded border-dark-600 bg-dark-800 text-primary-500 focus:ring-2 focus:ring-primary-500"
                    />
                    <span className="text-dark-200">Active</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="button-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save size={18} />
                      <span>Save Package</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleCancel}
                  disabled={saving}
                  className="button-secondary flex-1 sm:flex-none sm:px-6 disabled:opacity-50"
                >
                  <X size={18} className="sm:mr-2" />
                  <span className="hidden sm:inline">Cancel</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Packages List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 size={32} className="animate-spin text-primary-500" />
        </div>
      ) : packages.length === 0 ? (
        <div className="text-center py-12 rounded-3xl border border-dark-700/40 bg-dark-900/70">
          <Package size={48} className="text-dark-500 mx-auto mb-4" />
          <p className="text-dark-400">No packages found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {packages.map((pkg, index) => (
            <motion.div
              key={pkg.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`rounded-3xl border ${
                pkg.isActive
                  ? 'border-dark-700/40 bg-dark-900/70'
                  : 'border-dark-800/40 bg-dark-950/70 opacity-60'
              } p-6 glass-effect`}
            >
              <div className="space-y-4">
                {/* Package Header */}
                <div className="flex items-start justify-between">
                  <div className={`w-14 h-14 rounded-full bg-gradient-to-br ${pkg.color} flex items-center justify-center text-2xl shadow-lg`}>
                    {pkg.icon}
                  </div>
                  <div className="flex items-center gap-2">
                    {!pkg.isActive && (
                      <span className="text-xs px-2 py-1 rounded-full bg-dark-800 text-dark-400">
                        Inactive
                      </span>
                    )}
                    <button
                      onClick={() => handleEdit(pkg)}
                      className="p-2 text-dark-400 hover:text-primary-400 transition-colors rounded-lg hover:bg-dark-800"
                      title="Edit"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(pkg.id)}
                      className="p-2 text-dark-400 hover:text-red-400 transition-colors rounded-lg hover:bg-dark-800"
                      title="Delete"
                      disabled={deleting === pkg.id}
                    >
                      {deleting === pkg.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Package Info */}
                <div>
                  <h3 className="text-xl font-bold text-dark-100 mb-1">{pkg.name}</h3>
                  <p className="text-sm text-dark-400 mb-3">{pkg.id}</p>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-dark-400 flex items-center gap-2">
                        <DollarSign size={14} />
                        Price
                      </span>
                      <span className="font-semibold text-primary-400">
                        TSH {pkg.price.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-dark-400 flex items-center gap-2">
                        <Calendar size={14} />
                        Duration
                      </span>
                      <span className="font-semibold text-dark-200">
                        {pkg.days > 0 ? `${pkg.days} Days` : 'Game Package'}
                      </span>
                    </div>
                    {pkg.description && (
                      <p className="text-xs text-dark-500 mt-2 line-clamp-2">
                        {pkg.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

