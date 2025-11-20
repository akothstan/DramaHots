'use client';

import React, { useState, useEffect } from 'react';
import { Home, Search, Settings, AlertTriangle, Gamepad2, MessageSquare } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePlatformControls } from '@/contexts/PlatformControlContext';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function BottomNavigation() {
  const { t } = useLanguage();
  const { user, adminUser, loading: authLoading } = useAuth();
  const { toggles, loading: togglesLoading } = usePlatformControls();
  const pathname = usePathname();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Determine if feedback icon should be visible
  // Only show when feedback is enabled AND toggles have finished loading (to prevent flicker)
  const shouldShowFeedbackIcon = !togglesLoading && toggles.feedbackEnabled;

  // Determine if adult content icon should be visible
  // Only show when auth has finished loading, on client, AND user has verified age (to prevent flicker)
  const shouldShowAdultIcon = !authLoading && isClient && user && user.isAdult;

  const navItems = [
    { icon: Settings, label: t('settings'), href: '/settings', requireAuth: true },
    { icon: Search, label: t('search'), href: '/search', requireAuth: true },
    { icon: Home, label: t('home'), href: '/' },
    ...(shouldShowFeedbackIcon ? [{ icon: MessageSquare, label: 'Feedback', href: '/feedback' }] : []),
    { icon: Gamepad2, label: t('games'), href: '/games', requireAuth: true },
    ...(shouldShowAdultIcon ? [{ icon: AlertTriangle, label: t('adultContentShort'), href: '/adult', requireAuth: true, adultOnly: true, warning: true }] : []),
  ];

  return (
    <nav className="mobile-nav">
      <div className="flex">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          const shouldRedirectToAuth = item.requireAuth && !user && !adminUser;
          
          // Adult content items are already filtered out in navItems array, so no need to check here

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
