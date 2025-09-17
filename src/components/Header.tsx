'use client';

import React, { useState, useEffect } from 'react';
import { Menu, User, Download } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import Image from 'next/image';
import Link from 'next/link';
import SideMenu from './SideMenu';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export default function Header() {
  const { t } = useLanguage();
  const { user, adminUser } = useAuth();
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches || 
        (window.navigator as any).standalone === true) {
      setIsInstalled(true);
      return;
    }

    // Listen for beforeinstallprompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Listen for app installed event
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
    }
    
    setDeferredPrompt(null);
  };

  return (
    <>
      <header className="header-mobile">
        <div className="container-mobile">
          <div className="flex items-center justify-between h-16">
            {/* Hamburger Menu */}
            <button
              onClick={() => setIsSideMenuOpen(true)}
              className="touch-button text-dark-100 hover:text-primary-400 transition-colors duration-200 focus-ring rounded-lg"
              aria-label={t('open')}
            >
              <Menu size={24} />
            </button>

            {/* Logo */}
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 relative">
                <Image
                  src="/logo.png"
                  alt="RahaPremium"
                  width={32}
                  height={32}
                  className="w-8 h-8 object-contain"
                  priority
                  onError={(e) => {
                    // Fallback if logo fails to load
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                  }}
                />
                <div className="w-8 h-8 bg-primary-gradient rounded-lg flex items-center justify-center text-white font-bold text-lg hidden">
                  R
                </div>
              </div>
              <span className="text-xl font-bold text-gradient hidden sm:block">
                RahaPremium
              </span>
            </Link>

            {/* Install Button (if available) */}
            {deferredPrompt && !isInstalled && (
              <button
                onClick={handleInstallClick}
                className="touch-button bg-primary-gradient text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:shadow-lg transition-all duration-200 focus-ring"
                aria-label="Install App"
              >
                <Download size={16} className="inline mr-1" />
                Install
              </button>
            )}

            {/* Profile Icon/Photo */}
            <Link
              href={user || adminUser ? "/profile" : "/auth"}
              className="touch-button hover:scale-105 transition-all duration-200 focus-ring rounded-lg"
              aria-label={user || adminUser ? t('profile') : t('login')}
            >
              {user?.profilePhotoURL ? (
                <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-primary-400">
                  <Image
                    src={user.profilePhotoURL}
                    alt={user.displayName || 'Profile'}
                    width={32}
                    height={32}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-8 h-8 bg-primary-gradient rounded-full flex items-center justify-center">
                  {user ? (
                    <span className="text-white text-sm font-semibold">
                      {user.displayName.charAt(0).toUpperCase()}
                    </span>
                  ) : adminUser ? (
                    <span className="text-white text-sm font-semibold">
                      {adminUser.displayName.charAt(0).toUpperCase()}
                    </span>
                  ) : (
                    <User size={20} className="text-white" />
                  )}
                </div>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Side Menu */}
      <SideMenu 
        isOpen={isSideMenuOpen} 
        onClose={() => setIsSideMenuOpen(false)} 
      />
    </>
  );
}
