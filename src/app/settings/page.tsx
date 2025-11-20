'use client';

import React, { useState } from 'react';
import MainLayout from '@/components/MainLayout';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Globe, LogOut, User, Sun, Moon, Monitor } from 'lucide-react';
import Link from 'next/link';

export default function SettingsPage() {
  const { t, language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const [showThemeOptions, setShowThemeOptions] = useState(false);

  const settingsItems = [
    {
      icon: User,
      label: t('profile'),
      description: language === 'sw' ? 'Hariri taarifa za wasifu wako' : 'Edit your profile information',
      href: '/profile',
    },
    {
      icon: Globe,
      label: t('language'),
      description: language === 'sw' ? 'Badilisha lugha ya programu' : 'Change application language',
      action: () => setLanguage(language === 'en' ? 'sw' : 'en'),
    },
  ];

  const themeOptions = [
    { value: 'light' as const, icon: Sun, label: t('light'), description: language === 'sw' ? 'Muonekano wa mwanga' : 'Light theme' },
    { value: 'dark' as const, icon: Moon, label: t('dark'), description: language === 'sw' ? 'Muonekano wa giza' : 'Dark theme' },
    { value: 'system' as const, icon: Monitor, label: t('system'), description: t('systemDescription') },
  ];

  return (
    <MainLayout>
      <div className="container-mobile space-y-6">
        {/* Settings Header */}
        <div className="text-center py-6">
          <h1 className="text-responsive-2xl font-bold text-gradient mb-2">
            {t('settings')}
          </h1>
          <p className="text-responsive-base text-dark-300">
            Dhibiti mipangilio ya programu
          </p>
        </div>

        {/* Settings List */}
        <div className="space-y-4">
          {settingsItems.map((item, index) => {
            const Icon = item.icon;
            const content = (
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-primary-gradient rounded-lg flex items-center justify-center flex-shrink-0">
                  <Icon size={24} className="text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-dark-100 mb-1">
                    {item.label}
                  </h3>
                  <p className="text-sm text-dark-400">
                    {item.description}
                  </p>
                </div>
                <div className="text-dark-400">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              </div>
            );

            return (
              <div key={index} className="glass-effect rounded-lg">
                {item.href ? (
                  <Link
                    href={item.href}
                    className="block w-full p-6 text-left hover:bg-dark-800/30 transition-colors duration-200 rounded-lg"
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    onClick={item.action}
                    className="w-full p-6 text-left hover:bg-dark-800/30 transition-colors duration-200 rounded-lg"
                  >
                    {content}
                  </button>
                )}
              </div>
            );
          })}

          {/* Appearance/Theme Toggle */}
          <div className="glass-effect rounded-lg">
            <button
              onClick={() => setShowThemeOptions(!showThemeOptions)}
              className="w-full p-6 text-left hover:bg-dark-800/30 transition-colors duration-200 rounded-lg"
            >
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-primary-gradient rounded-lg flex items-center justify-center flex-shrink-0">
                  {theme === 'light' ? (
                    <Sun size={24} className="text-white" />
                  ) : theme === 'dark' ? (
                    <Moon size={24} className="text-white" />
                  ) : (
                    <Monitor size={24} className="text-white" />
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-dark-100 mb-1">
                    {t('appearance')}
                  </h3>
                  <p className="text-sm text-dark-400">
                    {t('appearanceDescription')}
                  </p>
                </div>
                <div className="text-dark-400">
                  <svg
                    className={`w-5 h-5 transition-transform duration-200 ${showThemeOptions ? 'rotate-90' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              </div>
            </button>

            {/* Theme Options */}
            {showThemeOptions && (
              <div className="px-6 pb-4 space-y-2 border-t border-dark-700 pt-4">
                {themeOptions.map((option) => {
                  const OptionIcon = option.icon;
                  const isSelected = theme === option.value;
                  return (
                    <button
                      key={option.value}
                      onClick={() => {
                        setTheme(option.value);
                        setShowThemeOptions(false);
                      }}
                      className={`w-full p-4 rounded-lg transition-all duration-200 text-left ${
                        isSelected
                          ? 'bg-primary-500/20 border-2 border-primary-500'
                          : 'bg-dark-800/50 border-2 border-transparent hover:bg-dark-800/70'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          isSelected ? 'bg-primary-gradient' : 'bg-dark-700'
                        }`}>
                          <OptionIcon size={20} className={isSelected ? 'text-white' : 'text-dark-300'} />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h4 className={`font-semibold ${isSelected ? 'text-primary-400' : 'text-dark-100'}`}>
                              {option.label}
                            </h4>
                            {isSelected && (
                              <div className="w-2 h-2 bg-primary-400 rounded-full"></div>
                            )}
                          </div>
                          <p className="text-xs text-dark-400 mt-0.5">
                            {option.description}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* App Info */}
        <div className="glass-effect rounded-lg p-6 text-center">
          <h3 className="font-semibold text-dark-100 mb-2">RahaPremium</h3>
          <p className="text-sm text-dark-400 mb-4">
            Toleo 1.0.0 | Premium Entertainment Platform
          </p>
          <p className="text-xs text-dark-500">
            &copy; 2025 RahaPremium. Haki zote zimehifadhiwa.
          </p>
        </div>

        {/* Logout Button */}
        <div className="pt-4">
          <button className="w-full glass-effect rounded-lg p-4 flex items-center justify-center space-x-2 text-red-400 hover:bg-red-500/10 transition-colors duration-200">
            <LogOut size={20} />
            <span className="font-medium">{t('logout')}</span>
          </button>
        </div>
      </div>
    </MainLayout>
  );
}
