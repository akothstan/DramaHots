'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePlatformControls } from '@/contexts/PlatformControlContext';
import { 
  CreditCard, 
  Search, 
  Filter, 
  CheckCircle,
  XCircle,
  Clock,
  DollarSign,
  User,
  Phone,
  Calendar,
  MoreVertical,
  Eye,
  Check,
  X,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import LiveTimer from '@/components/ui/LiveTimer';
import { Loading } from '@/components/ui/Loading';

interface Payment {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  packageType: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  phoneNumber: string;
  transactionId?: string;
  createdAt: string;
  completedAt?: string;
  failureReason?: string;
  isManuallyCompleted: boolean;
  completedBy?: string;
}

export default function AdminPaymentsPage() {
  const { t } = useLanguage();
  const { adminUser } = useAuth();
  const { toggles: platformToggles, loading: platformToggleLoading } = usePlatformControls();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [filteredPayments, setFilteredPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'failed' | 'cancelled'>('all');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const manualPaymentsEnabled = platformToggles.manualPayments;
  const manualActionsDisabled = platformToggleLoading || !manualPaymentsEnabled;
  const manualActionBlockedMessage = platformToggleLoading
    ? 'Platform controls are syncing. Please try again shortly.'
    : 'Manual payment approvals are disabled in System Settings.';
  const manualBannerDescription = platformToggleLoading
    ? 'Manual payment actions are temporarily paused while platform controls sync. Please try again in a moment.'
    : 'Manual payment approvals are turned off in System Settings. Enable them to allow admins to complete or cancel payments manually.';

  // Load payments from database
  const loadPayments = async () => {
    try {
      const response = await fetch('/api/admin/payments');
      if (response.ok) {
        const data = await response.json();
        console.log('Loaded payments:', data.payments);
        setPayments(data.payments || []);
      } else {
        console.error('Failed to load payments:', response.statusText);
        setPayments([]);
      }
    } catch (error) {
      console.error('Error loading payments:', error);
      setPayments([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  // Auto-refresh every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      loadPayments();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    filterPayments();
  }, [payments, searchQuery, statusFilter]);

  const filterPayments = () => {
    let filtered = [...payments];

    // Search filter
    if (searchQuery.trim()) {
      const searchTerm = searchQuery.toLowerCase();
      filtered = filtered.filter(payment =>
        payment.userName.toLowerCase().includes(searchTerm) ||
        payment.userPhone.includes(searchTerm) ||
        payment.phoneNumber.includes(searchTerm) ||
        payment.transactionId?.toLowerCase().includes(searchTerm)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(payment => payment.status === statusFilter);
    }

    setFilteredPayments(filtered);
  };

  const handleCompletePayment = async (paymentId: string): Promise<boolean> => {
    if (manualActionsDisabled) {
      alert(manualActionBlockedMessage);
      return false;
    }

    if (!adminUser?.uid) {
      alert('Admin session not detected. Please sign in again to approve payments.');
      return false;
    }

    setActionLoading(paymentId);
    try {
      const response = await fetch(`/api/admin/payments/${paymentId}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ adminId: adminUser.uid })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Payment completion result:', result);
        
        // Update the payment in the local state
        setPayments(prev => prev.map(payment => 
          payment.id === paymentId 
            ? { ...payment, status: 'completed' as const, completedAt: new Date().toISOString(), isManuallyCompleted: true }
            : payment
        ));
        
        // Show success message
        alert(t('paymentCompletedSuccessfully'));
        
        // Refresh payments list immediately
        loadPayments();
        return true;
      } else {
        let errorMessage = response.statusText;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          console.warn('Unable to parse complete payment error response', parseError);
        }
        console.error('Failed to complete payment:', errorMessage);
        alert(`${t('paymentFailedGeneric')}: ${errorMessage}`);
      }
    } catch (error) {
      console.error('Error completing payment:', error);
      alert(t('paymentFailedGeneric'));
      return false;
    } finally {
      setActionLoading(null);
    }

    return false;
  };

  const handleCancelPayment = async (paymentId: string): Promise<boolean> => {
    if (manualActionsDisabled) {
      alert(manualActionBlockedMessage);
      return false;
    }

    setActionLoading(paymentId);
    try {
      const response = await fetch(`/api/admin/payments/${paymentId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: 'Cancelled by admin' })
      });

      if (response.ok) {
        setPayments(prev => prev.map(payment => 
          payment.id === paymentId 
            ? { ...payment, status: 'cancelled' as const }
            : payment
        ));
        loadPayments();
        return true;
      } else {
        let errorMessage = response.statusText;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          console.warn('Unable to parse cancel payment error response', parseError);
        }
        console.error('Failed to cancel payment:', errorMessage);
        alert(`${t('paymentFailedGeneric')}: ${errorMessage}`);
      }
    } catch (error) {
      console.error('Error cancelling payment:', error);
      alert(t('paymentFailedGeneric'));
      return false;
    } finally {
      setActionLoading(null);
    }

    return false;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-400 bg-green-500/20';
      case 'pending': return 'text-yellow-400 bg-yellow-500/20';
      case 'failed': return 'text-red-400 bg-red-500/20';
      case 'cancelled': return 'text-gray-400 bg-gray-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return CheckCircle;
      case 'pending': return Clock;
      case 'failed': return XCircle;
      case 'cancelled': return X;
      default: return Clock;
    }
  };

  const totalRevenue = payments
    .filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingPayments = payments.filter(p => p.status === 'pending').length;
  const completedPayments = payments.filter(p => p.status === 'completed').length;
  const failedPayments = payments.filter(p => p.status === 'failed').length;

  if (loading) {
    return (
      <ProtectedRoute requireAdmin>
        <AdminLayout>
          <div className="container-mobile flex items-center justify-center min-h-96">
            <div className="text-center">
              <div className="relative">
                <div className="absolute inset-0 water-ripple"></div>
                <Loading size="lg" text="Loading payments..." variant="splash" />
              </div>
            </div>
          </div>
        </AdminLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <div className="container-mobile space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between py-4">
            <div>
              <h1 className="text-responsive-2xl font-bold text-gradient">
                Payment Management
              </h1>
              <p className="text-dark-400">
                Monitor and manage payment transactions
              </p>
            </div>
            <button
              onClick={() => {
                setRefreshing(true);
                loadPayments();
              }}
              disabled={refreshing}
              className="flex items-center space-x-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors disabled:opacity-50"
            >
              <RefreshCw size={20} className={refreshing ? 'animate-spin' : ''} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>

          {(platformToggleLoading || !manualPaymentsEnabled) && (
            <div className="glass-effect rounded-lg p-4 border border-yellow-500/30 flex items-start space-x-3">
              <div className="w-10 h-10 rounded-full bg-yellow-500/20 text-yellow-300 flex items-center justify-center">
                <AlertCircle size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold text-yellow-200">
                  {platformToggleLoading ? 'Syncing platform controls…' : 'Manual payment approvals disabled'}
                </p>
                <p className="text-xs text-yellow-100/90 mt-1">
                  {manualBannerDescription}
                </p>
              </div>
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-effect rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                  <DollarSign size={20} className="text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-dark-100">
                    TSH {totalRevenue.toLocaleString()}
                  </p>
                  <p className="text-sm text-dark-400">Total Revenue</p>
                </div>
              </div>
            </div>

            <div className="glass-effect rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                  <Clock size={20} className="text-yellow-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-dark-100">{pendingPayments}</p>
                  <p className="text-sm text-dark-400">Pending</p>
                </div>
              </div>
            </div>

            <div className="glass-effect rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                  <CheckCircle size={20} className="text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-dark-100">{completedPayments}</p>
                  <p className="text-sm text-dark-400">Completed</p>
                </div>
              </div>
            </div>

            <div className="glass-effect rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
                  <XCircle size={20} className="text-red-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-dark-100">{failedPayments}</p>
                  <p className="text-sm text-dark-400">Failed</p>
                </div>
              </div>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="glass-effect rounded-lg p-4 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" size={20} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-400 focus-ring"
                  placeholder="Search by user, phone, or transaction ID..."
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="bg-dark-800 border border-dark-600 rounded-lg px-4 py-3 text-dark-100"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Payments List */}
          {filteredPayments.length === 0 ? (
            <div className="glass-effect rounded-lg p-8 text-center">
              <CreditCard size={48} className="mx-auto text-dark-600 mb-4" />
              <h3 className="text-lg font-semibold text-dark-300 mb-2">
                No payments found
              </h3>
              <p className="text-dark-400">
                Try adjusting your search criteria
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPayments.map((payment, index) => {
                const StatusIcon = getStatusIcon(payment.status);
                
                return (
                  <motion.div
                    key={payment.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="glass-effect rounded-lg p-6"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-start space-x-4 flex-1">
                        {/* Status Icon */}
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${getStatusColor(payment.status).split(' ')[1]}`}>
                          <StatusIcon size={24} className={getStatusColor(payment.status).split(' ')[0]} />
                        </div>

                        {/* Payment Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="text-lg font-semibold text-dark-100">
                              {payment.userName}
                            </h3>
                            <span className={`text-xs px-2 py-1 rounded ${getStatusColor(payment.status)}`}>
                              {t(payment.status)}
                            </span>
                            {payment.isManuallyCompleted && (
                              <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">
{t('manual')}
                              </span>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-sm text-dark-400 mb-3">
                            <div className="flex items-center space-x-1">
                              <Phone size={14} />
                              <span>{payment.userPhone}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <CreditCard size={14} />
                              <span>{payment.packageType}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <DollarSign size={14} />
                              <span>TSH {payment.amount.toLocaleString()}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Calendar size={14} />
                              <span>{new Date(payment.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>

                          {payment.transactionId && (
                            <div className="text-xs text-dark-500 mb-2">
                              Transaction ID: {payment.transactionId}
                            </div>
                          )}

                          {payment.failureReason && (
                            <div className="text-xs text-red-400 bg-red-500/20 px-2 py-1 rounded">
                              {payment.failureReason}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center space-x-2 flex-shrink-0">
                        <button
                          onClick={() => {
                            setSelectedPayment(payment);
                            setShowPaymentModal(true);
                          }}
                          className="touch-button text-dark-400 hover:text-primary-400 transition-colors duration-200"
                          title="View Details"
                        >
                          <Eye size={20} />
                        </button>

                        {payment.status === 'pending' && (
                          <>
                            <button
                              onClick={async () => {
                                await handleCompletePayment(payment.id);
                              }}
                              disabled={manualActionsDisabled || actionLoading === payment.id}
                              className="touch-button text-green-400 hover:text-green-300 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Complete Payment"
                            >
                              <Check size={20} />
                            </button>
                            <button
                              onClick={async () => {
                                await handleCancelPayment(payment.id);
                              }}
                              disabled={manualActionsDisabled || actionLoading === payment.id}
                              className="touch-button text-red-400 hover:text-red-300 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Cancel Payment"
                            >
                              <X size={20} />
                            </button>
                          </>
                        )}

                        {actionLoading === payment.id && (
                          <RefreshCw size={20} className="animate-spin text-primary-400" />
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Payment Details Modal */}
          <AnimatePresence>
            {showPaymentModal && selectedPayment && (
              <div className="modal-overlay">
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="modal-content max-w-2xl"
                >
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-dark-100">
                      Payment Details
                    </h3>
                    <button
                      onClick={() => setShowPaymentModal(false)}
                      className="text-dark-400 hover:text-dark-100"
                    >
                      <X size={24} />
                    </button>
                  </div>

                  <div className="space-y-6">
                    {/* Payment Info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="form-label">User Name</label>
                        <div className="form-input bg-dark-900">{selectedPayment.userName}</div>
                      </div>
                      <div>
                        <label className="form-label">Phone Number</label>
                        <div className="form-input bg-dark-900">{selectedPayment.userPhone}</div>
                      </div>
                      <div>
                        <label className="form-label">Package Type</label>
                        <div className="form-input bg-dark-900">{selectedPayment.packageType}</div>
                      </div>
                      <div>
                        <label className="form-label">Amount</label>
                        <div className="form-input bg-dark-900">TSH {selectedPayment.amount.toLocaleString()}</div>
                      </div>
                      <div>
                        <label className="form-label">Status</label>
                        <div className={`form-input ${getStatusColor(selectedPayment.status).split(' ')[0]}`}>
                          {selectedPayment.status.toUpperCase()}
                        </div>
                      </div>
                      <div>
                        <label className="form-label">Created At</label>
                        <div className="form-input bg-dark-900">
                          {new Date(selectedPayment.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {selectedPayment.transactionId && (
                      <div>
                        <label className="form-label">Transaction ID</label>
                        <div className="form-input bg-dark-900">{selectedPayment.transactionId}</div>
                      </div>
                    )}

                    {selectedPayment.completedAt && (
                      <div>
                        <label className="form-label">Completed At</label>
                        <div className="form-input bg-dark-900">
                          {new Date(selectedPayment.completedAt).toLocaleString()}
                        </div>
                      </div>
                    )}

                    {selectedPayment.failureReason && (
                      <div>
                        <label className="form-label">Failure Reason</label>
                        <div className="form-input bg-red-500/20 text-red-400">
                          {selectedPayment.failureReason}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex space-x-3 mt-6">
                    <button
                      onClick={() => setShowPaymentModal(false)}
                      className="button-secondary flex-1"
                    >
                      Close
                    </button>
                    {selectedPayment.status === 'pending' && (
                      <>
                        <button
                          onClick={async () => {
                            const success = await handleCompletePayment(selectedPayment.id);
                            if (success) {
                              setShowPaymentModal(false);
                            }
                          }}
                          disabled={manualActionsDisabled || actionLoading === selectedPayment.id}
                          className="button-primary flex-1 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          Complete Payment
                        </button>
                      </>
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}
