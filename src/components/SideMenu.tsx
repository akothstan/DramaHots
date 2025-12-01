'use client';

import React from 'react';
import { X, Home, Film, Tv, BookOpen, CreditCard, Settings, Shield, AlertTriangle, Gamepad2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

interface SideMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SideMenu({ isOpen, onClose }: SideMenuProps) {
  const { t } = useLanguage();
  const { user, adminUser, loading: authLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  // Determine if adult content icon should be visible
  // Only show when auth has finished loading AND user has verified age (to prevent flicker)
  const shouldShowAdultIcon = !authLoading && user && user.isAdult;

  const menuItems = [
    { icon: Home, label: t('home'), href: '/' },
    { icon: Film, label: t('movies'), href: '/movies' },
    { icon: Tv, label: t('series'), href: '/series' },
    { icon: BookOpen, label: t('stories'), href: '/stories' },
    { icon: Gamepad2, label: t('games'), href: '/games' },
    ...(shouldShowAdultIcon ? [{ icon: AlertTriangle, label: t('adultContent'), href: '/adult', adultOnly: true, warning: true }] : []),
    { icon: CreditCard, label: t('subscriptions'), href: '/subscriptions' },
    { icon: Shield, label: t('admin'), href: '/admin', adminOnly: true },
    { icon: Settings, label: t('settings'), href: '/settings' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Side Menu */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed left-0 top-0 bottom-0 z-50 w-80 max-w-[85vw] glass-effect border-r border-dark-700/50"
          >
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-dark-700/50">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 relative flex items-center justify-center">
                    <Image
                      src="/Hotstream.png"
                      alt="HotStream"
                      width={40}
                      height={40}
                      className="w-10 h-10 object-contain drop-shadow-lg"
                      priority
                    />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gradient">HotStream</h2>
                    <p className="text-sm text-dark-400">Premium Entertainment</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="touch-button text-dark-400 hover:text-dark-100 transition-colors duration-200 focus-ring rounded-lg"
                  aria-label={t('close')}
                >
                  <X size={24} />
                </button>
              </div>

              {/* Menu Items */}
              <div className="flex-1 py-6">
                <nav className="space-y-2 px-4">
                  {menuItems.map((item) => {
                    const Icon = item.icon;
                    
                    // Skip admin items if not admin
                    if (item.adminOnly && !adminUser) {
                      return null;
                    }

                    // Adult content items are already filtered out in menuItems array, so no need to check here

                    // For protected routes, redirect to auth if not logged in
                    const isProtectedRoute = ['/movies', '/series', '/stories', '/games', '/subscriptions', '/settings'].includes(item.href);
                    const shouldRedirectToAuth = isProtectedRoute && !user && !adminUser;

                    // Handle category selection for home page
                    const handleCategoryClick = (e: React.MouseEvent) => {
                      e.preventDefault();
                      
                      // For category items (movies, series, stories, games), navigate to home with category
                      if (['/movies', '/series', '/stories', '/games'].includes(item.href)) {
                        const category = item.href.replace('/', '');
                        router.push(`/?category=${category}`);
                        onClose();
                        return;
                      }
                      
                      // For home, go to home without category (defaults to movies)
                      if (item.href === '/') {
                        router.push('/');
                        onClose();
                        return;
                      }
                      
                      // For other routes, navigate normally
                      if (shouldRedirectToAuth) {
                        router.push('/auth');
                      } else {
                        router.push(item.href);
                      }
                      onClose();
                    };

                    return (
                      <button
                        key={item.href}
                        onClick={handleCategoryClick}
                        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 group text-left ${
                          item.warning 
                            ? 'text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-red-500/20' 
                            : 'text-dark-200 hover:text-primary-400 hover:bg-dark-800/50'
                        }`}
                      >
                        <Icon 
                          size={20} 
                          className={`transition-colors duration-200 ${
                            item.warning 
                              ? 'group-hover:text-red-300' 
                              : 'group-hover:text-primary-400'
                          }`}
                        />
                        <span className="font-medium">{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Footer */}
              <div className="p-6 border-t border-dark-700/50">
                <div className="text-center text-sm text-dark-400">
                  <p>&copy; 2025 HotStream</p>
                  <p>Premium Entertainment Platform</p>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
