'use client';

import React, { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export default function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const { user, adminUser, loading } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (requireAdmin && !adminUser) {
        router.push('/auth');
      } else if (!requireAdmin && !user && !adminUser) {
        router.push('/auth');
      }
    }
  }, [user, adminUser, loading, requireAdmin, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-main-gradient flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 loading-spinner"></div>
          <p className="text-dark-300">{t('loading')}</p>
        </div>
      </div>
    );
  }

  if (requireAdmin && !adminUser) {
    return null;
  }

  if (!requireAdmin && !user && !adminUser) {
    return null;
  }

  return <>{children}</>;
}
