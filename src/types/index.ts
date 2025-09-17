// User types
export interface User {
  uid: string;
  phoneNumber: string;
  displayName: string;
  username: string;
  profilePhotoURL?: string | null;
  subscription?: UserSubscription | null;
  createdAt: Date;
  lastLoginAt: Date;
  isBlocked: boolean;
  isAdult: boolean;
  subscriptionHistory: UserSubscription[];
  paymentHistory: PaymentRequest[];
}

export interface UserSubscription {
  id: string;
  packageType: SubscriptionPackage;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  transactionId: string;
  amount: number;
  isRenewal: boolean;
  isUpgrade: boolean;
  previousPackage?: SubscriptionPackage | null;
  createdAt: Date;
}

export type SubscriptionPackage = 'FEDHA' | 'CHUMA' | 'DHAHABU' | 'ALMASI' | 'MALKIA';

export interface SubscriptionPlan {
  id: SubscriptionPackage;
  name: string;
  duration: number; // in days
  price: number; // in TSH
  description: string;
}

// Content types
export interface Movie {
  id: string;
  title: string;
  description: string;
  googleDriveUrl: string;
  thumbnailUrl: string;
  duration: number; // in minutes
  releaseDate: Date;
  genre: string[];
  language: 'en' | 'sw';
  quality: VideoQuality[];
  requiredPackages: SubscriptionPackage[];
  createdAt: Date;
  updatedAt: Date;
  views: number;
  isActive: boolean;
  isAdult: boolean;
  rating: number; // 1-5 stars
  cast: string[];
  director: string;
}

export interface Series {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  genre: string[];
  language: 'en' | 'sw';
  totalSeasons: number;
  requiredPackages: SubscriptionPackage[];
  createdAt: Date;
  updatedAt: Date;
  views: number;
  isActive: boolean;
  isAdult: boolean;
  rating: number;
  cast: string[];
  seasons: Season[];
}

export interface Season {
  id: string;
  seriesId: string;
  seasonNumber: number;
  title: string;
  description: string;
  googleDriveUrl?: string;
  thumbnailUrl?: string;
  totalEpisodes: number;
  episodes: Episode[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Episode {
  id: string;
  seriesId: string;
  seasonId: string;
  episodeNumber: number;
  title: string;
  description: string;
  googleDriveUrl: string;
  thumbnailUrl: string;
  duration: number; // in minutes
  quality: VideoQuality[];
  requiredPackages: SubscriptionPackage[];
  isAdult: boolean;
  createdAt: Date;
  updatedAt: Date;
  views: number;
}

export interface Story {
  id: string;
  title: string;
  content: string;
  author: string;
  genre: string[];
  language: 'en' | 'sw';
  estimatedReadTime: number; // in minutes
  thumbnailUrl: string;
  requiredPackages: SubscriptionPackage[];
  createdAt: Date;
  updatedAt: Date;
  views: number;
  isActive: boolean;
  isAdult: boolean;
  rating: number;
}

export type VideoQuality = 'SD' | 'HD' | 'FHD' | '4K';

// Admin types
export interface AdminUser {
  uid: string;
  email: string;
  displayName: string;
  profilePhotoURL?: string | null;
  role: 'admin' | 'moderator';
  permissions: AdminPermission[];
  createdAt: Date;
  lastLoginAt: Date;
  isActive: boolean;
}

export type AdminPermission = 
  | 'manage_content' 
  | 'manage_users' 
  | 'view_analytics' 
  | 'manage_subscriptions'
  | 'moderate_content';

// Payment types
export interface PaymentRequest {
  id: string;
  userId: string;
  packageType: SubscriptionPackage;
  amount: number;
  phoneNumber: string;
  status: PaymentStatus;
  orderId?: string;
  zenoPayTransactionId?: string;
  ussdCode?: string;
  failureReason?: string;
  receiptUrl?: string;
  createdAt: Date;
  completedAt?: Date;
  isManuallyCompleted: boolean;
  completedBy?: string; // admin uid who completed manually
}

export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'cancelled';

// Language support
export type Language = 'en' | 'sw';

export interface LanguageStrings {
  [key: string]: {
    en: string;
    sw: string;
  };
}

// Navigation types
export interface NavigationItem {
  id: string;
  label: LanguageStrings;
  href: string;
  icon: string;
  requiresAuth?: boolean;
  adminOnly?: boolean;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Context types
export interface AuthContextType {
  user: User | null;
  adminUser: AdminUser | null;
  loading: boolean;
  signInWithPhone: (phoneNumber: string, username?: string, displayName?: string) => Promise<{ isNewUser: boolean; user: User }>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUserProfile: (data: Partial<User>) => Promise<void>;
  checkPhoneExists: (phoneNumber: string) => Promise<boolean>;
  checkUsernameExists: (username: string) => Promise<boolean>;
  refreshUserData: () => Promise<void>;
}

export interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}
