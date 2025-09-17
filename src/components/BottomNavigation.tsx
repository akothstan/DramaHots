'use client';

import React, { useState, useEffect } from 'react';
import { Home, Search, Settings, AlertTriangle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function BottomNavigation() {
  const { t } = useLanguage();
  const { user, adminUser } = useAuth();
  const pathname = usePathname();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const navItems = [
    { icon: Settings, label: t('settings'), href: '/settings', requireAuth: true },
    { icon: Search, label: t('search'), href: '/search', requireAuth: true },
    { icon: Home, label: t('home'), href: '/' },
    { icon: AlertTriangle, label: t('adultContentShort'), href: '/adult', requireAuth: true, adultOnly: true, warning: true },
  ];

  return (
    <nav className="mobile-nav">
      <div className="flex">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          const shouldRedirectToAuth = item.requireAuth && !user && !adminUser;
          
          // Skip adult content if user hasn't verified age (only on client)
          if (isClient && item.adultOnly && (!user || !user.isAdult)) {
            return null;
          }

          // Build className string consistently
          const baseClass = 'mobile-nav-item';
          const activeClass = isActive ? ' active' : '';
          const warningClass = item.warning ? ' text-red-400 hover:text-red-300' : '';
          const className = `${baseClass}${activeClass}${warningClass}`;

          return (
            <Link
              key={item.href}
              href={shouldRedirectToAuth ? '/auth' : item.href}
              className={className}
            >
              <Icon size={20} className="mb-1" />
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
