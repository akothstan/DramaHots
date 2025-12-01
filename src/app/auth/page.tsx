'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Phone, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function AuthPage() {
  const { signInWithPhone, checkPhoneExists, checkUsernameExists } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  const [step, setStep] = useState<'phone' | 'username' | 'newUser'>('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    phoneNumber: '',
    username: '',
    displayName: ''
  });

  const validatePhoneNumber = (phone: string): boolean => {
    const tanzanianPhoneRegex = /^(\+255|0)(6|7)\d{8}$/;
    return tanzanianPhoneRegex.test(phone);
  };

  const formatPhoneNumber = (phone: string): string => {
    if (phone.startsWith('0')) {
      return `+255${phone.substring(1)}`;
    }
    return phone;
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!validatePhoneNumber(formData.phoneNumber)) {
        setError(t('validPhoneNumber'));
        return;
      }

      const formattedPhone = formatPhoneNumber(formData.phoneNumber);
      const phoneExists = await checkPhoneExists(formattedPhone);

      if (phoneExists) {
        setFormData({ ...formData, phoneNumber: formattedPhone });
        setStep('username');
      } else {
        setFormData({ ...formData, phoneNumber: formattedPhone });
        setStep('newUser');
      }
    } catch (error: any) {
      setError(t('failedCheckPhone'));
    } finally {
      setLoading(false);
    }
  };

  const handleUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signInWithPhone(formData.phoneNumber, formData.username);
      router.push('/');
    } catch (error: any) {
      if (error.message === 'INVALID_CREDENTIALS') {
        setError(t('invalidUsernameLogin'));
      } else if (error.message === 'ACCOUNT_BLOCKED') {
        setError(t('accountBlockedContact'));
      } else {
        setError(t('loginFailedRetry'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNewUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!formData.displayName.trim()) {
        setError(t('enterName'));
        return;
      }

      if (!formData.username.trim()) {
        setError(t('enterUsernameField'));
        return;
      }

      if (formData.username.length < 3) {
        setError(t('usernameMinLength'));
        return;
      }

      const usernameExists = await checkUsernameExists(formData.username);
      if (usernameExists) {
        setError(t('usernameAlreadyTaken'));
        return;
      }

      await signInWithPhone(formData.phoneNumber, formData.username, formData.displayName);
      router.push('/');
    } catch (error: any) {
      if (error.message === 'USERNAME_TAKEN') {
        setError(t('usernameAlreadyTaken'));
      } else {
        setError(t('registrationFailed'));
      }
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="min-h-screen bg-main-gradient flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="w-32 h-32 mx-auto mb-6 flex items-center justify-center relative">
            <div className="absolute inset-0 bg-primary-gradient rounded-full blur-xl opacity-30 animate-pulse"></div>
            <div className="relative z-10 bg-white rounded-2xl p-4 shadow-2xl">
              <Image
                src="/Hotstream.png"
                alt="HotStream"
                width={128}
                height={128}
                className="w-24 h-24 object-contain"
                priority
                onError={(e) => {
                  // Fallback if logo fails to load
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
              <div className="w-24 h-24 bg-primary-gradient rounded-lg flex items-center justify-center text-white font-bold text-4xl hidden absolute inset-0">
                H
              </div>
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gradient mb-2 tracking-tight">HotStream</h1>
          <p className="text-dark-300 mt-2 text-lg">{t('premiumEntertainment')}</p>
        </div>


        {/* Auth Form */}
        <div className="glass-effect rounded-lg p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Phone Number Step */}
          {step === 'phone' && (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold text-dark-100 mb-2">
                  {t('login')}
                </h2>
                <p className="text-dark-400 text-sm">
                  {t('enterPhoneNumber')}
                </p>
              </div>

              <div>
                <label className="form-label flex items-center space-x-2">
                  <Phone size={16} />
                  <span>{t('phoneNumber')}</span>
                </label>
                <input
                  type="tel"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  className="form-input"
                  placeholder="06XXXXXXXX or 07XXXXXXXX"
                  required
                />
                <p className="text-xs text-dark-500 mt-1">
                  {t('phoneFormat')}
                </p>
              </div>

              {/* Phone Number Warning */}
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 mb-4">
                <p className="text-xs text-yellow-400 leading-relaxed">
                  {t('phoneNumberWarning')}
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="button-primary w-full"
              >
                {loading ? t('loading') : t('continue')}
              </button>
            </form>
          )}

          {/* Username Step */}
          {step === 'username' && (
            <form onSubmit={handleUsernameSubmit} className="space-y-4">
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold text-dark-100 mb-2">
                  {t('welcomeBack')}
                </h2>
                <p className="text-dark-400 text-sm">
                  {t('phoneNumber')}: {formData.phoneNumber}
                </p>
                <p className="text-dark-400 text-sm">
                  {t('enterUsername')}
                </p>
              </div>

              <div>
                <label className="form-label flex items-center space-x-2">
                  <User size={16} />
                  <span>{t('username')}</span>
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="form-input"
                  placeholder="Enter your username"
                  required
                />
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="button-secondary flex-1"
                >
                  {t('back')}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="button-primary flex-1"
                >
                  {loading ? t('loading') : t('login')}
                </button>
              </div>
            </form>
          )}

          {/* New User Registration */}
          {step === 'newUser' && (
            <form onSubmit={handleNewUserSubmit} className="space-y-4">
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold text-dark-100 mb-2">
                  {t('createAccount')}
                </h2>
                <p className="text-dark-400 text-sm">
                  {t('phoneNumber')}: {formData.phoneNumber}
                </p>
                <p className="text-dark-400 text-sm">
                  {t('completeRegistration')}
                </p>
              </div>

              {/* Phone Number Warning for New Users */}
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 mb-4">
                <p className="text-xs text-yellow-400 leading-relaxed">
                  {t('phoneNumberWarning')}
                </p>
              </div>

              <div>
                <label className="form-label">
                  {t('name')} *
                </label>
                <input
                  type="text"
                  value={formData.displayName}
                  onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                  className="form-input"
                  placeholder={t('enterFullName')}
                  required
                />
              </div>

              <div>
                <label className="form-label">
                  {t('username')} *
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '') })}
                  className="form-input"
                  placeholder={t('chooseUsername')}
                  required
                />
                <p className="text-xs text-dark-500 mt-1">
                  {t('usernameNote')}
                </p>
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="button-secondary flex-1"
                >
                  {t('back')}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="button-primary flex-1"
                >
                  {loading ? t('loading') : t('createAccount')}
                </button>
              </div>
            </form>
          )}

        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-sm text-dark-500">
          <p>&copy; 2025 HotStream. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
