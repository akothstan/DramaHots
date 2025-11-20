'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Game, SubscriptionPackage } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';

interface GameFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  editData?: Game | null;
  loading?: boolean;
}

// Regular subscription packages
const REGULAR_PACKAGES: SubscriptionPackage[] = ['FEDHA', 'CHUMA', 'DHAHABU', 'ALMASI', 'MALKIA'];
// Game-specific packages
const GAME_PACKAGES: SubscriptionPackage[] = ['KITONGA', 'ZEBRA', 'SIMBA', 'SWALA'];
// All packages available for games
const SUBSCRIPTION_PACKAGES: SubscriptionPackage[] = [...REGULAR_PACKAGES, ...GAME_PACKAGES];

export default function GameForm({ isOpen, onClose, onSubmit, editData, loading = false }: GameFormProps) {
  const { t } = useLanguage();
  const [formData, setFormData] = useState<any>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editData) {
      setFormData(editData);
    } else {
      setFormData({
        title: '',
        description: '',
        thumbnailUrl: '',
        howToSetVideoLink: '',
        downloadLink: '',
        requiredPackages: [],
        language: 'en',
        genre: [],
        isActive: true
      });
    }
    setErrors({});
  }, [editData, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.title?.trim()) {
      newErrors.title = t('gameTitle') + ' is required';
    }

    if (!formData.description?.trim()) {
      newErrors.description = t('gameDescription') + ' is required';
    }

    if (!formData.thumbnailUrl?.trim()) {
      newErrors.thumbnailUrl = t('gameThumbnail') + ' is required';
    }

    if (!formData.howToSetVideoLink?.trim()) {
      newErrors.howToSetVideoLink = t('howToSetVideo') + ' is required';
    }

    if (!formData.downloadLink?.trim()) {
      newErrors.downloadLink = t('downloadLink') + ' is required';
    }

    if (!formData.requiredPackages?.length) {
      newErrors.requiredPackages = 'At least one subscription package is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          onClick={onClose}
        />
        
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto glass-effect rounded-xl p-6 z-10"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gradient">
              {editData ? t('editGame') : t('addGame')}
            </h2>
            <button
              onClick={onClose}
              className="touch-button text-dark-400 hover:text-dark-100 transition-colors"
            >
              <X size={24} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                {t('gameTitle')} *
              </label>
              <input
                type="text"
                value={formData.title || ''}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder={t('gameTitle')}
              />
              {errors.title && <p className="text-red-400 text-sm mt-1">{errors.title}</p>}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                {t('gameDescription')} *
              </label>
              <textarea
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder={t('gameDescription')}
              />
              {errors.description && <p className="text-red-400 text-sm mt-1">{errors.description}</p>}
            </div>

            {/* Thumbnail URL */}
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                {t('gameThumbnail')} *
              </label>
              <input
                type="url"
                value={formData.thumbnailUrl || ''}
                onChange={(e) => setFormData({ ...formData, thumbnailUrl: e.target.value })}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="https://example.com/thumbnail.jpg"
              />
              {errors.thumbnailUrl && <p className="text-red-400 text-sm mt-1">{errors.thumbnailUrl}</p>}
            </div>

            {/* How to Set Video Link */}
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                {t('howToSetVideo')} *
              </label>
              <input
                type="url"
                value={formData.howToSetVideoLink || ''}
                onChange={(e) => setFormData({ ...formData, howToSetVideoLink: e.target.value })}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="https://example.com/video.mp4 or YouTube link"
              />
              {errors.howToSetVideoLink && <p className="text-red-400 text-sm mt-1">{errors.howToSetVideoLink}</p>}
            </div>

            {/* Download Link */}
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                {t('downloadLink')} *
              </label>
              <input
                type="url"
                value={formData.downloadLink || ''}
                onChange={(e) => setFormData({ ...formData, downloadLink: e.target.value })}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="https://example.com/download"
              />
              {errors.downloadLink && <p className="text-red-400 text-sm mt-1">{errors.downloadLink}</p>}
            </div>

            {/* Required Packages */}
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                Required Subscription Packages *
              </label>
              <p className="text-xs text-dark-400 mb-3">
                Select which subscription packages can access this game
              </p>
              
              {/* Regular Packages */}
              <div className="mb-4">
                <p className="text-xs font-medium text-dark-300 mb-2">Regular Packages:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {REGULAR_PACKAGES.map((pkg) => (
                    <label
                      key={pkg}
                      className="flex items-center justify-between p-3 bg-dark-800 border border-dark-600 rounded-lg cursor-pointer hover:bg-dark-700 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          checked={formData.requiredPackages?.includes(pkg) || false}
                          onChange={(e) => {
                            const current = formData.requiredPackages || [];
                            if (e.target.checked) {
                              setFormData({ ...formData, requiredPackages: [...current, pkg] });
                            } else {
                              setFormData({ ...formData, requiredPackages: current.filter((p: SubscriptionPackage) => p !== pkg) });
                            }
                          }}
                          className="w-4 h-4 text-primary-500 bg-dark-800 border-dark-600 rounded focus:ring-primary-500"
                        />
                        <span className="text-sm text-dark-200">{pkg}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Game-Specific Packages */}
              <div>
                <p className="text-xs font-medium text-dark-300 mb-2">Game Packages:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { pkg: 'KITONGA' as SubscriptionPackage, price: 1000 },
                    { pkg: 'SWALA' as SubscriptionPackage, price: 5000 },
                    { pkg: 'ZEBRA' as SubscriptionPackage, price: 8000 },
                    { pkg: 'SIMBA' as SubscriptionPackage, price: 9000 },
                  ].map(({ pkg, price }) => (
                    <label
                      key={pkg}
                      className="flex items-center justify-between p-3 bg-dark-800 border border-dark-600 rounded-lg cursor-pointer hover:bg-dark-700 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          checked={formData.requiredPackages?.includes(pkg) || false}
                          onChange={(e) => {
                            const current = formData.requiredPackages || [];
                            if (e.target.checked) {
                              setFormData({ ...formData, requiredPackages: [...current, pkg] });
                            } else {
                              setFormData({ ...formData, requiredPackages: current.filter((p: SubscriptionPackage) => p !== pkg) });
                            }
                          }}
                          className="w-4 h-4 text-primary-500 bg-dark-800 border-dark-600 rounded focus:ring-primary-500"
                        />
                        <span className="text-sm text-dark-200">{pkg}</span>
                      </div>
                      <span className="text-xs text-primary-400 font-medium">TSH {price.toLocaleString()}</span>
                    </label>
                  ))}
                </div>
              </div>
              {errors.requiredPackages && <p className="text-red-400 text-sm mt-1">{errors.requiredPackages}</p>}
            </div>

            {/* Language */}
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                {t('language')}
              </label>
              <select
                value={formData.language || 'en'}
                onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="en">English</option>
                <option value="sw">Swahili</option>
              </select>
            </div>

            {/* Active Status */}
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="isActive"
                checked={formData.isActive !== false}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="w-4 h-4 text-primary-500 bg-dark-800 border-dark-600 rounded focus:ring-primary-500"
              />
              <label htmlFor="isActive" className="text-sm font-medium text-dark-200">
                {t('active')}
              </label>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-4 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 bg-dark-800 text-dark-200 rounded-lg hover:bg-dark-700 transition-colors"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || loading}
                className="px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting || loading ? t('loading') : t('save')}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

