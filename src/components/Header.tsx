'use client';

import React, { useState, useEffect } from 'react';
import { Menu, User, Download, Sun, Moon, Monitor, Search } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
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
  const { theme, setTheme } = useTheme();
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  useEffect(() => {
    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches || 
        (window.navigator as any).standalone === true) {
      setIsInstalled(true);
      return;
    }

    // Listen for beforeinstallprompt event
    // Note: We only store the prompt here, PWAInstaller component handles the actual prompt
    // Don't prevent default here to avoid conflicts with PWAInstaller
    const handleBeforeInstallPrompt = (e: Event) => {
      // Only prevent if PWAInstaller isn't handling it
      // Check if PWAInstaller is mounted (it will handle the prompt)
      const pwaInstallerExists = document.querySelector('[data-pwa-installer]');
      if (!pwaInstallerExists) {
        e.preventDefault();
        setDeferredPrompt(e as BeforeInstallPromptEvent);
      }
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
            <Link href="/" className="flex items-center space-x-3 group">
              <div className="w-12 h-12 relative flex items-center justify-center">
                <Image
                  src="/Hotstream.png"
                  alt="HotStream"
                  width={48}
                  height={48}
                  className="w-12 h-12 object-contain drop-shadow-lg group-hover:scale-105 transition-transform duration-300"
                  priority
                  onError={(e) => {
                    // Fallback if logo fails to load
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                  }}
                />
                <div className="w-12 h-12 bg-primary-gradient rounded-lg flex items-center justify-center text-white font-bold text-lg hidden">
                  H
                </div>
              </div>
              <span className="text-xl font-bold text-gradient hidden sm:block group-hover:text-primary-400 transition-colors">
                HotStream
              </span>
            </Link>

            {/* Right Side Actions */}
            <div className="flex items-center space-x-2">
              {/* Search Icon */}
              <Link
                href="/search"
                className="touch-button text-dark-100 hover:text-primary-400 transition-colors duration-200 focus-ring rounded-lg"
                aria-label={t('search')}
              >
                <Search size={20} />
              </Link>

              {/* Theme Switcher */}
              <div className="relative">
                <button
                  onClick={() => setShowThemeMenu(!showThemeMenu)}
                  className="touch-button text-dark-100 hover:text-primary-400 transition-colors duration-200 focus-ring rounded-lg relative"
                  aria-label={t('appearance')}
                >
                  {theme === 'light' ? (
                    <Sun size={20} />
                  ) : theme === 'dark' ? (
                    <Moon size={20} />
                  ) : (
                    <Monitor size={20} />
                  )}
                </button>

                {/* Theme Dropdown Menu */}
                {showThemeMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowThemeMenu(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 w-40 glass-effect rounded-lg shadow-xl border border-dark-700/50 z-50 overflow-hidden">
                      <button
                        onClick={() => {
                          setTheme('light');
                          setShowThemeMenu(false);
                        }}
                        className={`w-full px-4 py-3 flex items-center space-x-3 text-left transition-colors duration-200 ${
                          theme === 'light'
                            ? 'bg-primary-500/20 text-primary-400'
                            : 'text-dark-100 hover:bg-dark-800/50'
                        }`}
                      >
                        <Sun size={18} />
                        <span className="text-sm font-medium">{t('light')}</span>
                        {theme === 'light' && (
                          <div className="ml-auto w-2 h-2 bg-primary-400 rounded-full"></div>
                        )}
                      </button>
                      <button
                        onClick={() => {
                          setTheme('dark');
                          setShowThemeMenu(false);
                        }}
                        className={`w-full px-4 py-3 flex items-center space-x-3 text-left transition-colors duration-200 border-t border-dark-700/50 ${
                          theme === 'dark'
                            ? 'bg-primary-500/20 text-primary-400'
                            : 'text-dark-100 hover:bg-dark-800/50'
                        }`}
                      >
                        <Moon size={18} />
                        <span className="text-sm font-medium">{t('dark')}</span>
                        {theme === 'dark' && (
                          <div className="ml-auto w-2 h-2 bg-primary-400 rounded-full"></div>
                        )}
                      </button>
                      <button
                        onClick={() => {
                          setTheme('system');
                          setShowThemeMenu(false);
                        }}
                        className={`w-full px-4 py-3 flex items-center space-x-3 text-left transition-colors duration-200 border-t border-dark-700/50 ${
                          theme === 'system'
                            ? 'bg-primary-500/20 text-primary-400'
                            : 'text-dark-100 hover:bg-dark-800/50'
                        }`}
                      >
                        <Monitor size={18} />
                        <span className="text-sm font-medium">{t('system')}</span>
                        {theme === 'system' && (
                          <div className="ml-auto w-2 h-2 bg-primary-400 rounded-full"></div>
                        )}
                      </button>
                    </div>
                  </>
                )}
              </div>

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
