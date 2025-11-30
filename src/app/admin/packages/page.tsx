'use client';

import React from 'react';
import { motion } from 'framer-motion';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import PackageManagement from '@/components/admin/PackageManagement';
import { Package } from 'lucide-react';

export default function AdminPackagesPage() {
  const { adminUser } = useAuth();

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
                    <Package size={14} className="text-primary-400" />
                    <span>Package Management</span>
                  </div>
                  <h1 className="text-responsive-2xl font-bold text-gradient">
                    Subscription Packages
                  </h1>
                  <p className="max-w-2xl text-sm text-dark-300 sm:text-base">
                    Manage subscription packages, prices, and durations. Changes take effect immediately across the entire platform.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Package Management Component */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="rounded-3xl border border-dark-700/40 bg-dark-900/70 p-6 sm:p-8 glass-effect"
          >
            <PackageManagement adminId={adminUser?.uid || ''} />
          </motion.div>
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}

