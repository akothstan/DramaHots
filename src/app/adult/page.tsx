'use client';

import React, { useState, useEffect } from 'react';
import MainLayout from '@/components/MainLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { 
  Shield, 
  Calendar, 
  AlertTriangle,
  CheckCircle,
  X,
  XCircle,
  Play,
  BookOpen,
  Tv,
  Lock,
  Star,
  Clock,
  Eye,
  Search,
  Filter,
  Grid,
  List
} from 'lucide-react';
import { 
  subscribeToMovies, 
  subscribeToSeries, 
  subscribeToStories
} from '@/lib/content-management';
import { Movie, Series, Story } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { Loading } from '@/components/ui/Loading';
import { getUserSubscriptionStatus, hasAccessToContent } from '@/lib/subscriptions';
import { useRouter } from 'next/navigation';

export default function AdultContentPage() {
  const { user, updateUserProfile } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [showAgeVerification, setShowAgeVerification] = useState(false);
  const [birthDate, setBirthDate] = useState('');
  const [ageVerificationError, setAgeVerificationError] = useState('');
  const [loading, setLoading] = useState(true);
  const [adultContent, setAdultContent] = useState<{
    movies: Movie[];
    series: Series[];
    stories: Story[];
  }>({ movies: [], series: [], stories: [] });
  const [searchQuery, setSearchQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState<'movies' | 'series' | 'stories'>('movies');

  const subscriptionStatus = getUserSubscriptionStatus(user);

  useEffect(() => {
    checkAgeVerification();
  }, [user]);

  useEffect(() => {
    if (user?.isAdult) {
      const cleanup = loadAdultContent();
      return cleanup;
    }
  }, [user?.isAdult]);

  const checkAgeVerification = () => {
    if (!user) return;

    if (!user.isAdult) {
      setShowAgeVerification(true);
    }
    setLoading(false);
  };

  const loadAdultContent = () => {
    setLoading(true);
    
    // Subscribe to real-time adult content updates
    const unsubscribeMovies = subscribeToMovies((data) => {
      const adultMovies = data.filter(movie => movie.isAdult && movie.isActive);
      setAdultContent(prev => ({ ...prev, movies: adultMovies }));
      setLoading(false);
    });

    const unsubscribeSeries = subscribeToSeries((data) => {
      const adultSeries = data.filter(series => series.isAdult && series.isActive);
      setAdultContent(prev => ({ ...prev, series: adultSeries }));
    });

    const unsubscribeStories = subscribeToStories((data) => {
      const adultStories = data.filter(story => story.isAdult && story.isActive);
      setAdultContent(prev => ({ ...prev, stories: adultStories }));
    });

    // Return cleanup function
    return () => {
      unsubscribeMovies();
      unsubscribeSeries();
      unsubscribeStories();
    };
  };

  const calculateAge = (birthDate: string): number => {
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age;
  };

  const handleAgeVerification = async () => {
    setAgeVerificationError('');

    if (!birthDate) {
      setAgeVerificationError('Please enter your birth date');
      return;
    }

    const age = calculateAge(birthDate);
    
    if (age < 18) {
      setAgeVerificationError('You must be 18 years or older to access adult content');
      return;
    }

    try {
      await updateUserProfile({ isAdult: true });
      setShowAgeVerification(false);
      loadAdultContent();
    } catch (error) {
      setAgeVerificationError('Failed to verify age. Please try again.');
    }
  };

  const closeAgeVerification = () => {
    setShowAgeVerification(false);
    // Redirect to home page
    window.location.href = '/';
  };

  // Filter content based on search and genre
  const getFilteredContent = (content: (Movie | Series | Story)[]) => {
    let filtered = [...content];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ('description' in item ? item.description.toLowerCase().includes(searchQuery.toLowerCase()) : 
         'content' in item ? item.content.toLowerCase().includes(searchQuery.toLowerCase()) : false) ||
        item.genre.some(g => g.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Genre filter
    if (genreFilter !== 'all') {
      filtered = filtered.filter(item =>
        item.genre.some(g => g.toLowerCase() === genreFilter.toLowerCase())
      );
    }

    return filtered;
  };

  // Get current content based on active tab
  const getCurrentContent = () => {
    switch (activeTab) {
      case 'movies':
        return getFilteredContent(adultContent.movies);
      case 'series':
        return getFilteredContent(adultContent.series);
      case 'stories':
        return getFilteredContent(adultContent.stories);
      default:
        return [];
    }
  };

  // Get unique genres for filter
  const getAllGenres = () => {
    const allContent = [...adultContent.movies, ...adultContent.series, ...adultContent.stories];
    return Array.from(new Set(allContent.flatMap(item => item.genre)));
  };

  const handleContentClick = (item: Movie | Series | Story) => {
    const hasAccess = hasAccessToContent(user, item.requiredPackages || []);
    
    if (!hasAccess) {
      router.push('/subscriptions');
      return;
    }

    const contentType = 'duration' in item ? 'movies' : 'totalSeasons' in item ? 'series' : 'stories';
    router.push(`/${contentType}/${item.id}`);
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="container-mobile flex items-center justify-center min-h-96">
            <div className="relative">
              <div className="absolute inset-0 water-ripple"></div>
              <Loading size="lg" text="Loading adult content..." variant="splash" />
            </div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="container-mobile space-y-6">
          {/* Adult Content Header */}
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-red-500/25">
              <AlertTriangle size={32} className="text-white" />
            </div>
            <h1 className="text-responsive-2xl font-bold text-gradient mb-2">
              {t('adultContent')}
            </h1>
            <p className="text-responsive-base text-dark-300 max-w-2xl mx-auto">
              {t('matureContentForAdults')}
            </p>
          </div>

          {/* Age Verification Warning */}
          <div className="glass-effect rounded-lg p-6 border border-red-500/50 bg-red-500/5">
            <div className="flex items-start space-x-4">
              <AlertTriangle size={24} className="text-red-400 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-lg font-semibold text-red-400 mb-2">
                  {t('ageRestrictedContent')}
                </h3>
                <p className="text-dark-300 text-sm">
                  {t('adultContentWarning')}
                </p>
              </div>
            </div>
          </div>

          {user?.isAdult ? (
            <>
              {/* Search and Filter Controls */}
              <div className="space-y-4">
                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" size={20} />
                  <input
                    type="text"
                    placeholder={t('searchAdultContent')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-400 focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                  />
                </div>

                {/* Genre Filter */}
                <div className="flex items-center space-x-2 overflow-x-auto pb-2">
                  <button
                    onClick={() => setGenreFilter('all')}
                    className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                      genreFilter === 'all'
                        ? 'bg-red-500 text-white'
                        : 'bg-dark-800 text-dark-300 hover:bg-dark-700'
                    }`}
                  >
                    {t('allGenres')}
                  </button>
                  {getAllGenres().map((genre) => (
                    <button
                      key={genre}
                      onClick={() => setGenreFilter(genre)}
                      className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                        genreFilter === genre
                          ? 'bg-red-500 text-white'
                          : 'bg-dark-800 text-dark-300 hover:bg-dark-700'
                      }`}
                    >
                      {genre}
                    </button>
                  ))}
                </div>

                {/* View Mode Toggle */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-2 rounded-lg transition-all duration-200 ${
                        viewMode === 'grid'
                          ? 'bg-red-500 text-white'
                          : 'bg-dark-800 text-dark-300 hover:bg-dark-700'
                      }`}
                    >
                      <Grid size={20} />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-2 rounded-lg transition-all duration-200 ${
                        viewMode === 'list'
                          ? 'bg-red-500 text-white'
                          : 'bg-dark-800 text-dark-300 hover:bg-dark-700'
                      }`}
                    >
                      <List size={20} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Content Tabs */}
              <div className="flex space-x-1 bg-dark-800 p-1 rounded-lg">
                {[
                  { key: 'movies', label: 'Movies', icon: Play, count: adultContent.movies.length },
                  { key: 'series', label: 'Series', icon: Tv, count: adultContent.series.length },
                  { key: 'stories', label: 'Stories', icon: BookOpen, count: adultContent.stories.length },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key as any)}
                      className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-md transition-all duration-200 ${
                        activeTab === tab.key
                          ? 'bg-red-500 text-white'
                          : 'text-dark-300 hover:text-white hover:bg-dark-700'
                      }`}
                    >
                      <Icon size={18} />
                      <span className="font-medium">{tab.label}</span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        activeTab === tab.key
                          ? 'bg-red-600 text-white'
                          : 'bg-dark-600 text-dark-300'
                      }`}>
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Content Grid/List */}
              <div className={`${
                viewMode === 'grid' 
                  ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'
                  : 'space-y-4'
              }`}>
                {getCurrentContent().map((item) => {
                  const hasAccess = hasAccessToContent(user, item.requiredPackages || []);
                  const isMovie = 'duration' in item;
                  const isSeries = 'totalSeasons' in item;
                  
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className={`group cursor-pointer ${
                        viewMode === 'list' ? 'flex space-x-4' : ''
                      }`}
                      onClick={() => handleContentClick(item)}
                    >
                      <div className={`relative overflow-hidden rounded-lg bg-dark-800 ${
                        viewMode === 'list' ? 'w-32 h-20 flex-shrink-0' : 'aspect-[3/4]'
                      }`}>
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-red-500/20 to-pink-500/20">
                            {isMovie && <Play size={24} className="text-red-400" />}
                            {isSeries && <Tv size={24} className="text-red-400" />}
                            {!isMovie && !isSeries && <BookOpen size={24} className="text-red-400" />}
                          </div>
                        )}
                        
                        {/* 18+ Badge */}
                        <div className="absolute top-2 left-2 bg-red-600 text-white text-xs px-2 py-1 rounded-full font-bold">
                          18+
                        </div>
                        
                        {/* Access Status */}
                        {!hasAccess && (
                          <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                            <Lock size={24} className="text-white" />
                          </div>
                        )}
                        
                        {/* Duration/Seasons */}
                        <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                          {isMovie && `${Math.floor(item.duration / 60)}h ${item.duration % 60}m`}
                          {isSeries && `${item.totalSeasons} season${item.totalSeasons > 1 ? 's' : ''}`}
                          {!isMovie && !isSeries && `${item.estimatedReadTime} min read`}
                        </div>
                        
                        {/* Play Button Overlay */}
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center">
                            <Play size={20} className="text-white ml-1" />
                          </div>
                        </div>
                      </div>
                      
                      <div className={`${viewMode === 'list' ? 'flex-1' : 'mt-3'}`}>
                        <h3 className="font-semibold text-dark-100 text-sm line-clamp-2 mb-1">
                          {item.title}
                        </h3>
                        <p className="text-dark-400 text-xs line-clamp-2 mb-2">
                          {'description' in item ? item.description : 'content' in item ? item.content.substring(0, 100) + '...' : ''}
                        </p>
                        
                        {/* Genres */}
                        <div className="flex flex-wrap gap-1 mb-2">
                          {item.genre.slice(0, 2).map((genre, idx) => (
                            <span key={idx} className="bg-red-500/20 text-red-400 text-xs px-2 py-1 rounded-full">
                              {genre}
                            </span>
                          ))}
                        </div>
                        
                        {/* Rating */}
                        <div className="flex items-center space-x-1 text-xs text-dark-400">
                          <Star size={12} className="text-yellow-400" />
                          <span>{item.rating || 0}/5</span>
                          <Eye size={12} className="ml-2" />
                          <span>{item.views.toLocaleString()}</span>
                        </div>
                        
                        {/* Access Required Message */}
                        {!hasAccess && (
                          <div className="mt-2 text-xs text-red-400 font-medium">
                            Subscription Required
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* No Content Message */}
              {getCurrentContent().length === 0 && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-dark-800 rounded-full flex items-center justify-center mx-auto mb-4">
                    <AlertTriangle size={24} className="text-dark-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-dark-200 mb-2">
                    {t('noAdultContentFound')}
                  </h3>
                  <p className="text-dark-400">
                    {searchQuery || genreFilter !== 'all' 
                      ? t('tryAdjustingSearch')
                      : t('noAdultContentAvailable')}
                  </p>
                </div>
              )}
            </>
          ) : (
            /* Age Verification Required */
            <div className="glass-effect rounded-lg p-8 text-center">
              <Shield size={64} className="mx-auto text-red-400 mb-6" />
              <h3 className="text-xl font-semibold text-dark-100 mb-4">
                {t('ageVerificationRequired')}
              </h3>
              <p className="text-dark-400 mb-6">
                {t('ageVerificationDescription')}
              </p>
              <button
                onClick={() => setShowAgeVerification(true)}
                className="button-primary px-6 py-3"
              >
                {t('verifyAge')}
              </button>
            </div>
          )}
        </div>

        {/* Age Verification Modal */}
        <AnimatePresence>
          {showAgeVerification && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                transition={{ type: "spring", duration: 0.5 }}
                className="relative w-full max-w-md glass-effect rounded-2xl overflow-hidden shadow-2xl border border-red-500/30"
              >
                {/* Decorative gradient background */}
                <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 via-pink-500/10 to-orange-500/10"></div>
                
                {/* Close button */}
                <button
                  onClick={closeAgeVerification}
                  className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-dark-800/80 hover:bg-dark-700 text-dark-300 hover:text-white transition-all duration-200"
                >
                  <X size={18} />
                </button>

                <div className="relative z-10 p-6 sm:p-8">
                  {/* Header */}
                  <div className="text-center mb-6">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2, type: "spring" }}
                      className="w-20 h-20 bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-red-500/30"
                    >
                      <Shield size={36} className="text-white" />
                    </motion.div>
                    <h3 className="text-2xl font-bold text-gradient mb-2">
                      {t('ageVerificationRequired')}
                    </h3>
                    <p className="text-dark-300 text-sm">
                      {t('ageVerificationDescription')}
                    </p>
                  </div>

                  {/* Error Message */}
                  {ageVerificationError && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-4 p-4 bg-red-500/20 border border-red-500/50 rounded-lg"
                    >
                      <div className="flex items-start space-x-2">
                        <XCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                        <p className="text-red-400 text-sm">{ageVerificationError}</p>
                      </div>
                    </motion.div>
                  )}

                  {/* Form */}
                  <div className="space-y-5 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-dark-200 mb-2">
                        {t('dateOfBirth') || 'Date of Birth'}
                      </label>
                      <input
                        type="date"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="w-full px-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                        max={new Date().toISOString().split('T')[0]}
                        required
                      />
                    </div>

                    {/* Warning Notice */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.3 }}
                      className="p-4 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/50 rounded-lg"
                    >
                      <div className="flex items-start space-x-3">
                        <AlertTriangle size={20} className="text-yellow-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-yellow-300 text-sm font-medium mb-1">
                            Important Notice
                          </p>
                          <p className="text-yellow-200/90 text-xs leading-relaxed">
                            By proceeding, you confirm that you are 18 years or older and 
                            wish to view adult content. This information is used solely 
                            for age verification purposes and will be kept confidential.
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={closeAgeVerification}
                      className="flex-1 px-6 py-3 bg-dark-800 hover:bg-dark-700 text-dark-200 rounded-lg font-medium transition-all duration-200 border border-dark-600 hover:border-dark-500"
                    >
                      {t('cancel') || 'Cancel'}
                    </button>
                    <button
                      onClick={handleAgeVerification}
                      className="flex-1 px-6 py-3 bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white rounded-lg font-medium transition-all duration-200 shadow-lg shadow-red-500/30 hover:shadow-red-500/50"
                    >
                      {t('verifyAge') || 'Verify Age'}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </MainLayout>
    </ProtectedRoute>
  );
}
