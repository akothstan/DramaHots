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
  gameAccesses?: GameAccess[]; // User's game access records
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

// SubscriptionPackage is now dynamic - packages are managed in Firestore via admin panel
// This type allows any string to support admin-created packages
export type SubscriptionPackage = string;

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
  videoUrl?: string; // Generic video URL (supports any iframe-embeddable URL)
  googleDriveUrl?: string; // Deprecated: kept for backward compatibility, use videoUrl instead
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
  searchKeywords?: string[];
  syncedAt?: Date | null;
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
  searchKeywords?: string[];
  syncedAt?: Date | null;
}

export interface Season {
  id: string;
  seriesId: string;
  seasonNumber: number;
  title: string;
  description: string;
  videoUrl?: string; // Generic video URL (supports any iframe-embeddable URL)
  googleDriveUrl?: string; // Deprecated: kept for backward compatibility, use videoUrl instead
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
  videoUrl?: string; // Generic video URL (supports any iframe-embeddable URL)
  googleDriveUrl?: string; // Deprecated: kept for backward compatibility, use videoUrl instead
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
  searchKeywords?: string[];
  syncedAt?: Date | null;
}

export type VideoQuality = 'SD' | 'HD' | 'FHD' | '4K';

// Game types
export interface Game {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  howToSetVideoLink: string; // Video link for "how to set" tutorial
  downloadLink: string; // External download link
  requiredPackages: SubscriptionPackage[]; // Required subscription packages to access game
  createdAt: Date;
  updatedAt: Date;
  views: number;
  isActive: boolean;
  language: 'en' | 'sw';
  genre?: string[];
  searchKeywords?: string[];
}

export interface GameAccess {
  id: string;
  userId: string;
  gameId: string;
  paymentId: string;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  createdAt: Date;
}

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
  packageType?: SubscriptionPackage; // Optional for game payments
  gameId?: string; // For game payments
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
  paymentType?: 'subscription' | 'game'; // Type of payment (optional for backward compatibility)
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
  refreshAdminData?: () => Promise<void>;
}

export interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

// Feedback types
export interface Feedback {
  id: string;
  userId: string;
  userName: string; // Display name (not username - username is confidential)
  userPhotoURL?: string | null;
  content: string;
  createdAt: Date;
  updatedAt?: Date;
  likes: string[]; // Array of user IDs who liked
  loves: string[]; // Array of user IDs who loved
  replies: FeedbackReply[];
  isEdited: boolean;
  isDeleted: boolean;
}

export interface FeedbackReply {
  id: string;
  feedbackId: string;
  userId: string;
  userName: string; // Display name (not username)
  userPhotoURL?: string | null;
  content: string;
  createdAt: Date;
  updatedAt?: Date;
  likes: string[]; // Array of user IDs who liked
  loves: string[]; // Array of user IDs who loved
  isEdited: boolean;
  isDeleted: boolean;
  isAdmin?: boolean; // Whether the reply is from an admin
}
