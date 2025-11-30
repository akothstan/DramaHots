'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import MainLayout from '@/components/MainLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { 
  Crown, 
  Calendar, 
  CreditCard, 
  CheckCircle, 
  XCircle, 
  Clock,
  Download,
  Smartphone,
  User
} from 'lucide-react';
import { 
  getUserSubscriptionStatus, 
  initiatePayment,
  checkPaymentStatus,
  completePayment
} from '@/lib/subscriptions';
import { getAllPackages, subscribeToPackages, PackageConfig } from '@/lib/package-management';
import { SubscriptionPackage, PaymentRequest } from '@/types';
import { motion } from 'framer-motion';
import LiveTimer from '@/components/ui/LiveTimer';

export default function SubscriptionsPage() {
  const { user, refreshUserData, signInWithPhone } = useAuth();
  const { t } = useLanguage();
  const [selectedPackage, setSelectedPackage] = useState<SubscriptionPackage | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentRequest, setPaymentRequest] = useState<PaymentRequest | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'checking' | 'completed' | 'failed'>('pending');
  const [statusMessage, setStatusMessage] = useState('');
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showTestUserModal, setShowTestUserModal] = useState(false);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const modalPhoneInputRef = useRef<HTMLInputElement>(null);
  const [packages, setPackages] = useState<PackageConfig[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(true);

  const subscriptionStatus = getUserSubscriptionStatus(user);

  // Initialize phone number with default for testing (users can enter any number)
  useEffect(() => {
    // Default for testing when no user is logged in
    if (!user) {
      setPhoneNumber('0788672140');
    } else if (user.phoneNumber) {
      // Pre-fill with user's phone number if available
      setPhoneNumber(user.phoneNumber.replace(/^\+255/, '0'));
    }
  }, [user]);

  const createTestUser = async () => {
    try {
      await signInWithPhone('+255788672140', 'testuser', 'Test User');
      setShowTestUserModal(false);
      alert(t('testUserCreated'));
    } catch (error) {
      console.error('Error creating test user:', error);
      alert(t('errorCreatingTestUser'));
    }
  };

  // Load packages from Firestore
  useEffect(() => {
    const loadPackages = async () => {
      try {
        setPackagesLoading(true);
        const allPackages = await getAllPackages();
        // Filter only subscription packages (with days > 0) and active
        const subscriptionPackages = allPackages
          .filter(pkg => pkg.isActive && pkg.days > 0)
          .sort((a, b) => a.order - b.order);
        setPackages(subscriptionPackages);
      } catch (error) {
        console.error('Error loading packages:', error);
        // Fallback to empty array
        setPackages([]);
      } finally {
        setPackagesLoading(false);
      }
    };
    loadPackages();

    // Subscribe to real-time package updates
    const unsubscribe = subscribeToPackages((updatedPackages) => {
      const subscriptionPackages = updatedPackages
        .filter(pkg => pkg.isActive && pkg.days > 0)
        .sort((a, b) => a.order - b.order);
      setPackages(subscriptionPackages);
    });

    return () => unsubscribe();
  }, []);

  // Phone number validation function
  const validatePhoneNumber = (phone: string): boolean => {
    const phoneRegex = /^0[67][0-9]{8}$/;
    return phoneRegex.test(phone);
  };

  // Format phone number to ensure correct format
  const formatPhoneNumber = (phone: string): string => {
    // Remove any non-digit characters
    let cleaned = phone.replace(/\D/g, '');
    
    // If it starts with 255, replace with 0
    if (cleaned.startsWith('255')) {
      cleaned = '0' + cleaned.substring(3);
    }
    
    // If it doesn't start with 0, add it
    if (!cleaned.startsWith('0')) {
      cleaned = '0' + cleaned;
    }
    
    return cleaned;
  };

  const handleSubscribe = async (packageType: SubscriptionPackage) => {
    // Check if user has active subscription and show warning
    if (user && user.subscription && user.subscription.isActive) {
      const remainingDays = Math.ceil((user.subscription.endDate.getTime() - new Date().getTime()) / (24 * 60 * 60 * 1000));
      const packageConfig = packages.find(p => p.id === packageType);
      
      if (!packageConfig) {
        alert('Package not found. Please refresh the page.');
        return;
      }
      
      let warningMessage = '';
      if (user.subscription.packageType === packageType) {
        warningMessage = `You have ${remainingDays} days left on your current ${packageType} subscription. Renewing will double your duration to ${packageConfig.days * 2} days. Continue?`;
      } else {
        warningMessage = `You have ${remainingDays} days left on your current ${user.subscription.packageType} subscription. This will be added to your new ${packageType} subscription (${packageConfig.days} days). Total: ${remainingDays + packageConfig.days} days. Continue?`;
      }
      
      if (!confirm(warningMessage)) {
        return;
      }
    }

    // Check if user is authenticated
    if (!user) {
      alert(t('pleaseLogInFirst'));
      window.location.href = '/auth';
      return;
    }

    // Format and validate phone number
    const formattedPhone = formatPhoneNumber(phoneNumber);
    if (!validatePhoneNumber(formattedPhone)) {
      alert(t('validPhoneNumber'));
      // Focus on phone input field
      setTimeout(() => {
        phoneInputRef.current?.focus();
        phoneInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
      return;
    }

    // Open payment modal first (don't initiate payment yet)
    setSelectedPackage(packageType);
    setShowPaymentModal(true);
    setPaymentRequest(null);
    setPaymentStatus('pending');
    setStatusMessage('');
    
    // Focus on modal phone input
    setTimeout(() => {
      modalPhoneInputRef.current?.focus();
    }, 100);
  };

  const handleConfirmPayment = async () => {
    if (!user || !selectedPackage) return;

    setLoading(true);

    try {
      // Use phone number from modal input or fallback to main input
      const phoneToUse = phoneNumber || (user.phoneNumber || '');
      const formattedPhone = formatPhoneNumber(phoneToUse);
      
      if (!validatePhoneNumber(formattedPhone)) {
        alert(t('validPhoneNumber'));
        setTimeout(() => {
          modalPhoneInputRef.current?.focus();
        }, 100);
        setLoading(false);
        return;
      }

      const payment = await initiatePayment(user, selectedPackage, formattedPhone);
      setPaymentRequest(payment);
      setPaymentStatus('pending');
      setStatusMessage(t('paymentRequestSent'));
      
      // Start automatic polling for payment status
      startPaymentPolling(payment.orderId!);
    } catch (error) {
      console.error('Payment initiation failed:', error);
      alert(t('paymentInitiationFailed'));
      setLoading(false);
    }
  };

  const closePaymentModal = () => {
    // Stop polling if active
    if (pollingInterval) {
      clearInterval(pollingInterval);
      setPollingInterval(null);
    }
    
    setShowPaymentModal(false);
    setPaymentRequest(null);
    setSelectedPackage(null);
    setPaymentStatus('pending');
    setStatusMessage('');
  };

  const handleCheckStatus = async () => {
    if (!paymentRequest?.orderId) return;

    setPaymentStatus('checking');
    setStatusMessage(t('checkingPaymentStatus'));

    try {
      const result = await checkPaymentStatus(paymentRequest.orderId);
      
      if (result.status === 'success' && result.payment_status === 'COMPLETED') {
        setPaymentStatus('completed');
        setStatusMessage(t('paymentCompletedSuccessfully'));
        
        try {
          // Complete the payment in the database
          await completePayment(paymentRequest.id, false, 'user-completion');
          console.log('✅ Payment completed and subscription activated');
          
          // Refresh user data to show updated subscription status
          await refreshUserData();
          
          // Show success message
          setStatusMessage(t('paymentCompletedSuccessfully'));
          
          // Force a page refresh to ensure all components get updated data
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        } catch (error) {
          console.error('❌ Error completing payment:', error);
          setStatusMessage('Payment completed but there was an error activating subscription. Please contact support.');
        }
      } else if (result.status === 'success' && result.payment_status === 'FAILED') {
        setPaymentStatus('failed');
        setStatusMessage(t('paymentFailedGeneric'));
      } else {
        setPaymentStatus('pending');
        setStatusMessage(t('paymentRequestSent'));
      }
    } catch (error) {
      console.error('Status check error:', error);
      setPaymentStatus('failed');
      setStatusMessage(t('paymentFailedGeneric'));
    }
  };

  // Automatic payment status polling
  const startPaymentPolling = (orderId: string) => {
    let pollCount = 0;
    const maxPolls = 60; // 5 minutes (5 seconds × 60)
    
    const interval = setInterval(async () => {
      pollCount++;
      
      try {
        const result = await checkPaymentStatus(orderId);
        
        if (result.status === 'success' && result.payment_status === 'COMPLETED') {
          // Payment successful!
          clearInterval(interval);
          setPollingInterval(null);
          setPaymentStatus('completed');
          setStatusMessage('Payment completed successfully! Your subscription is now active.');
          
          // Complete the payment in the database
          if (paymentRequest) {
            await completePayment(paymentRequest.id);
          }
          
          // Refresh the page to show updated subscription status
          setTimeout(() => {
            window.location.reload();
          }, 3000);
          
        } else if (result.status === 'success' && result.payment_status === 'FAILED') {
          // Payment failed
          clearInterval(interval);
          setPollingInterval(null);
          setPaymentStatus('failed');
          setStatusMessage('Payment failed. Please try again.');
          
        } else if (pollCount >= maxPolls) {
          // Timeout
          clearInterval(interval);
          setPollingInterval(null);
          setPaymentStatus('failed');
          setStatusMessage('Payment timeout. Please try again.');
        }
        
      } catch (error) {
        console.error('Polling error:', error);
        if (pollCount >= maxPolls) {
          clearInterval(interval);
          setPollingInterval(null);
          setPaymentStatus('failed');
          setStatusMessage('Failed to check payment status. Please try again.');
        }
      }
    }, 5000); // Check every 5 seconds
    
    setPollingInterval(interval);
  };

  // Cleanup polling on component unmount
  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [pollingInterval]);

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="container-mobile space-y-6">
          {/* Header */}
          <div className="text-center py-6">
            <h1 className="text-responsive-2xl font-bold text-gradient mb-2">
              {t('subscriptionPlans')}
            </h1>
            <p className="text-responsive-base text-dark-300">
              {t('choosePerfectPlan')}
            </p>
          </div>

          {/* Phone Number Display/Input */}
            <div className="glass-effect rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-dark-100 mb-4">
              {user ? 'Enter Payment Phone Number' : 'Test Mode - Enter Phone Number'}
            </h3>
              <div className="flex space-x-3">
                <input
                  ref={phoneInputRef}
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Enter phone number (06XXXXXXXX or 07XXXXXXXX)"
                  className="flex-1 px-4 py-2 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500"
                />
              {!user && (
                <button
                  onClick={() => setPhoneNumber('0788672140')}
                  className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                >
                  Reset
                </button>
              )}
              </div>
            {!user && (
              <p className="text-sm text-dark-400 mt-2">
                This is for testing purposes. In production, users will be authenticated.
              </p>
            )}
            </div>

          {/* Current Subscription Status */}
          {subscriptionStatus.isActive && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-lg p-6"
            >
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                  <CheckCircle size={24} className="text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-dark-100">
                    Active Subscription
                  </h3>
                  <p className="text-dark-400">
                    {subscriptionStatus.packageType} Package
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-dark-800/50 rounded-lg">
                  <Calendar className="w-6 h-6 mx-auto mb-2 text-primary-400" />
                  <p className="text-sm text-dark-400">{t('daysRemaining')}</p>
                  <p className="text-xl font-bold text-primary-400">
                    {subscriptionStatus.daysRemaining}
                  </p>
                </div>
                <div className="text-center p-4 bg-dark-800/50 rounded-lg">
                  <Clock className="w-6 h-6 mx-auto mb-2 text-primary-400" />
                  <p className="text-sm text-dark-400">{t('expiresOn')}</p>
                  <p className="text-sm font-semibold text-dark-100">
                    {subscriptionStatus.endDate?.toLocaleDateString('en-GB')}
                  </p>
                </div>
              </div>
              
              {/* Live Countdown Timer */}
              {subscriptionStatus.endDate && (
                <div className="mt-4 p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-lg">
                  <div className="text-center mb-3">
                    <h4 className="text-sm font-semibold text-blue-400 mb-2">
                      ⏰ {t('liveCountdown')}
                    </h4>
                  </div>
                  <LiveTimer 
                    endDate={subscriptionStatus.endDate} 
                    variant="detailed"
                    className="text-center"
                    showFullTimestamp={true}
                  />
                </div>
              )}
            </motion.div>
          )}

          {/* Subscription Packages */}
          {packagesLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
              <p className="text-dark-400 mt-4">Loading packages...</p>
            </div>
          ) : packages.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-dark-400">No subscription packages available</p>
            </div>
          ) : (
            <div className="space-y-4">
              {packages.map((pkg, index) => (
              <motion.div
                key={pkg.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`glass-effect rounded-lg p-6 ${
                  subscriptionStatus.packageType === pkg.id 
                    ? 'ring-2 ring-primary-500' 
                    : ''
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-4">
                    <div className={`w-16 h-16 bg-gradient-to-br ${pkg.color} rounded-full flex items-center justify-center text-2xl`}>
                      {pkg.icon}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-dark-100">
                        {pkg.name}
                      </h3>
                      <p className="text-dark-400">
                        {pkg.days > 0 ? `${pkg.days} ${pkg.days === 1 ? 'Day' : 'Days'}` : 'Game Package'}
                      </p>
                      <p className="text-2xl font-bold text-primary-400">
                        TSH {pkg.price.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  
                  {subscriptionStatus.packageType === pkg.id && subscriptionStatus.isActive ? (
                    <div className="flex items-center space-x-2 text-green-400">
                      <CheckCircle size={20} />
                      <span className="text-sm font-medium">Active</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleSubscribe(pkg.id)}
                      disabled={loading && selectedPackage === pkg.id}
                      className="button-primary px-6 py-2"
                    >
                      {loading && selectedPackage === pkg.id ? t('loading') : t('subscribe')}
                    </button>
                  )}
                </div>

                {pkg.description && (
                  <div className="mt-4 p-3 bg-dark-800/50 rounded-lg">
                    <p className="text-sm text-dark-300">{pkg.description}</p>
                  </div>
                )}
                {!pkg.description && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-4">
                    <div className="flex items-center space-x-2 text-sm text-dark-300">
                      <CheckCircle size={16} className="text-green-400 flex-shrink-0" />
                      <span>All Content</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-dark-300">
                      <CheckCircle size={16} className="text-green-400 flex-shrink-0" />
                      <span>Mobile Access</span>
                    </div>
                    {pkg.days > 0 && (
                      <div className="flex items-center space-x-2 text-sm text-dark-300">
                        <CheckCircle size={16} className="text-green-400 flex-shrink-0" />
                        <span>{pkg.days} Days Access</span>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
              ))}
            </div>
          )}

          {/* Payment History Link */}
          <div className="text-center pt-6 space-y-3">
            <button
              onClick={() => window.location.href = '/subscriptions/history'}
              className="button-secondary"
            >
              <CreditCard size={20} className="mr-2" />
{t('viewPaymentHistory')}
            </button>
            
            {!user && (
              <div className="text-center">
                <p className="text-sm text-dark-400 mb-3">{t('needToTestPayments')}</p>
                <button
                  onClick={() => setShowTestUserModal(true)}
                  className="button-primary text-sm px-4 py-2"
                >
                  {t('createTestUser')}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Payment Modal */}
        {showPaymentModal && selectedPackage && (
          <div className="modal-overlay">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="modal-content"
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-primary-gradient rounded-full flex items-center justify-center mx-auto mb-4">
                  <Smartphone size={32} className="text-white" />
                </div>
                <h3 className="text-xl font-bold text-dark-100 mb-2">
                  {paymentRequest ? 'Complete Payment' : 'Confirm Payment'}
                </h3>
                <p className="text-dark-400">
                  {selectedPackage} Package - TSH {packages.find(p => p.id === selectedPackage)?.price.toLocaleString() || '0'}
                </p>
              </div>

              <div className="space-y-4 mb-6">
                {/* Phone Number Input/Display */}
                {paymentRequest ? (
                  <div className="p-4 bg-dark-800/50 rounded-lg">
                    <p className="text-sm text-dark-400 mb-2">{t('phoneNumberLabel')}</p>
                    <p className="text-dark-100 font-semibold">{paymentRequest.phoneNumber}</p>
                  </div>
                ) : (
                  <div className="p-4 bg-dark-800/50 rounded-lg">
                    <label className="text-sm text-dark-400 mb-2 block">{t('phoneNumberLabel')}</label>
                    <input
                      ref={modalPhoneInputRef}
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="Enter phone number (06XXXXXXXX or 07XXXXXXXX)"
                      className="w-full px-4 py-2 bg-dark-900 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500"
                    />
                  </div>
                )}

                {/* Payment Operators Section */}
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-sm text-dark-300 font-semibold tracking-wide">{t('supportedPaymentMethods')}</p>
                    <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-primary-500 to-transparent mx-auto mt-2"></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="group p-4 bg-gradient-to-br from-dark-800/60 to-dark-900/60 rounded-xl border border-dark-600 hover:border-primary-400/60 hover:shadow-lg hover:shadow-primary-500/10 transition-all duration-300 cursor-pointer">
                      <div className="flex items-center justify-center h-16">
                        <Image 
                          src="https://i.ibb.co/tTZKCGSm/x.jpg" 
                          alt="M-Pesa" 
                          width={120}
                          height={48}
                          className="max-h-12 max-w-full object-contain filter brightness-110 group-hover:scale-105 transition-transform duration-300" 
                        />
                      </div>
                    </div>
                    <div className="group p-4 bg-gradient-to-br from-dark-800/60 to-dark-900/60 rounded-xl border border-dark-600 hover:border-primary-400/60 hover:shadow-lg hover:shadow-primary-500/10 transition-all duration-300 cursor-pointer">
                      <div className="flex items-center justify-center h-16">
                        <Image 
                          src="https://i.ibb.co/20hFzW4v/x.jpg" 
                          alt="Airtel Money" 
                          width={120}
                          height={48}
                          className="max-h-12 max-w-full object-contain filter brightness-110 group-hover:scale-105 transition-transform duration-300" 
                        />
                      </div>
                    </div>
                    <div className="group p-4 bg-gradient-to-br from-dark-800/60 to-dark-900/60 rounded-xl border border-dark-600 hover:border-primary-400/60 hover:shadow-lg hover:shadow-primary-500/10 transition-all duration-300 cursor-pointer">
                      <div className="flex items-center justify-center h-16">
                        <Image 
                          src="https://i.imgur.com/kkIOCWr.png" 
                          alt="HaloPesa" 
                          width={120}
                          height={48}
                          className="max-h-12 max-w-full object-contain filter brightness-110 group-hover:scale-105 transition-transform duration-300" 
                        />
                      </div>
                    </div>
                    <div className="group p-4 bg-gradient-to-br from-dark-800/60 to-dark-900/60 rounded-xl border border-dark-600 hover:border-primary-400/60 hover:shadow-lg hover:shadow-primary-500/10 transition-all duration-300 cursor-pointer">
                      <div className="flex items-center justify-center h-16">
                        <Image 
                          src="https://i.ibb.co/v67xwCzR/x.jpg" 
                          alt="Mixx by Yas" 
                          width={120}
                          height={48}
                          className="max-h-12 max-w-full object-contain filter brightness-110 group-hover:scale-105 transition-transform duration-300" 
                        />
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-dark-400 text-center italic font-medium">All major mobile money operators supported</p>
                </div>

                {/* Amount Info */}
                <div className="p-4 bg-dark-800/30 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-dark-300 font-medium">{selectedPackage} Package</span>
                    <span className="text-primary-400 font-bold text-lg">TSH {selectedPackage ? (packages.find(p => p.id === selectedPackage)?.price.toLocaleString() || '0') : '0'}</span>
                  </div>
                </div>


                {/* Payment Status */}
                {statusMessage && (
                  <div className={`p-4 rounded-lg ${
                    paymentStatus === 'completed' ? 'bg-green-500/20 border border-green-500/50' :
                    paymentStatus === 'failed' ? 'bg-red-500/20 border border-red-500/50' :
                    paymentStatus === 'checking' ? 'bg-blue-500/20 border border-blue-500/50' :
                    'bg-yellow-500/20 border border-yellow-500/50'
                  }`}>
                    <p className={`text-sm ${
                      paymentStatus === 'completed' ? 'text-green-400' :
                      paymentStatus === 'failed' ? 'text-red-400' :
                      paymentStatus === 'checking' ? 'text-blue-400' :
                      'text-yellow-400'
                    }`}>
                      {statusMessage}
                    </p>
                  </div>
                )}

                {/* Payment Warnings - Only show minimum amount warning, not phone number warning */}
                {paymentRequest && (
                  <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 mb-4">
                    <div className="flex items-start space-x-3">
                      <span className="text-lg">💰</span>
                      <div className="text-sm text-yellow-800 dark:text-yellow-200">
                        <strong>{t('minimumAmountWarning')}</strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* Payment Instructions - Only show after payment is initiated */}
                {paymentRequest && (
                  <div className="text-center text-sm text-dark-400">
                    <div className="space-y-2">
                      <p>📱 {t('checkPhonePrompt')}</p>
                      <p>💳 {t('enterPinPrompt')}</p>
                      <p>⏳ {t('waitForConfirmation')}</p>
                    </div>
                    <p className="mt-3 text-xs text-dark-500">{t('subscriptionWillActivate')}</p>
                    {pollingInterval && (
                      <div className="mt-3 flex items-center justify-center space-x-2 text-primary-400">
                        <div className="w-4 h-4 border-2 border-primary-400 border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-xs">{t('checkingPaymentStatusAuto')}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex space-x-3">
                {paymentRequest ? (
                  <>
                    <button
                      onClick={closePaymentModal}
                      className="button-secondary flex-1"
                    >
                      Close
                    </button>
                    <button
                      onClick={handleCheckStatus}
                      disabled={paymentStatus === 'checking' || paymentStatus === 'completed'}
                      className="button-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {paymentStatus === 'checking' ? 'Checking...' : 'Check Status'}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={closePaymentModal}
                      className="button-secondary flex-1"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleConfirmPayment}
                      disabled={loading}
                      className="button-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                          Processing...
                        </>
                      ) : (
                        'Confirm & Pay'
                      )}
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {/* Test User Modal */}
        {showTestUserModal && (
          <div className="modal-overlay">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="modal-content"
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-primary-gradient rounded-full flex items-center justify-center mx-auto mb-4">
                  <User size={32} className="text-white" />
                </div>
                <h3 className="text-xl font-bold text-dark-100 mb-2">
                  Create Test User
                </h3>
                <p className="text-dark-400">
                  This will create a test user for development purposes
                </p>
              </div>

              <div className="space-y-4 mb-6">
                <div className="p-4 bg-dark-800/50 rounded-lg">
                  <p className="text-sm text-dark-400 mb-2">{t('testUserDetails')}</p>
                  <p className="text-dark-100 font-semibold">Phone: +255788672140</p>
                  <p className="text-dark-100 font-semibold">Username: testuser</p>
                  <p className="text-dark-100 font-semibold">Name: Test User</p>
                </div>

                <div className="text-center text-sm text-dark-400">
                  <p>This user will be created in the database and you can use it to test payments.</p>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setShowTestUserModal(false)}
                  className="button-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={createTestUser}
                  className="button-primary flex-1"
                >
                  Create Test User
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </MainLayout>
    </ProtectedRoute>
  );
}
