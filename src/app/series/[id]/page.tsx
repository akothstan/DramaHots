'use client';

import React, { useState, useEffect, use } from 'react';
import MainLayout from '@/components/MainLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Tv, Play, Star, Clock, Users, ArrowLeft, ChevronRight, ChevronDown, ChevronUp, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getSeriesById } from '@/lib/content';
import { Series, Season, Episode } from '@/types';
import Link from 'next/link';
import { Loading } from '@/components/ui/Loading';
import { useRouter } from 'next/navigation';
import { checkContentAccess } from '@/lib/content';
import { UniversalVideoPlayer } from '@/components/UniversalVideoPlayer';

export default function SeriesDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { t } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [series, setSeries] = useState<Series | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedSeasons, setExpandedSeasons] = useState<Set<string>>(new Set());
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
  const [allEpisodes, setAllEpisodes] = useState<Episode[]>([]);

  // Unwrap params
  const resolvedParams = use(params);

  // Load series data
  useEffect(() => {
    const loadSeries = async () => {
      try {
        setLoading(true);
        const seriesData = await getSeriesById(resolvedParams.id);
        
        if (!seriesData) {
          setError('Series not found');
          return;
        }

        setSeries(seriesData);
      } catch (err) {
        console.error('Error loading series:', err);
        setError('Failed to load series');
      } finally {
        setLoading(false);
      }
    };

    loadSeries();
  }, [resolvedParams.id]);

  // Real-time access check for currently playing episode
  // If user subscription changes while watching, close the player
  useEffect(() => {
    if (selectedEpisode && user) {
      const episodeRequiredPkgs = Array.isArray(selectedEpisode.requiredPackages) && selectedEpisode.requiredPackages.length > 0
        ? selectedEpisode.requiredPackages.map(p => (p || '').toUpperCase().trim())
        : [];
      const seriesRequiredPkgs = Array.isArray(series?.requiredPackages) && series.requiredPackages.length > 0
        ? series.requiredPackages.map(p => (p || '').toUpperCase().trim())
        : [];
      const requiredPackages = episodeRequiredPkgs.length > 0 ? episodeRequiredPkgs : seriesRequiredPkgs;
      
      const accessCheck = checkContentAccess(user, requiredPackages);
      if (!accessCheck.hasAccess) {
        console.log('❌ Access lost in real-time - closing episode player');
        alert('Your subscription has expired or been removed. Please subscribe to continue watching.');
        setSelectedEpisode(null);
        setAllEpisodes([]);
      }
    }
  }, [selectedEpisode, user, series]);

  const toggleSeasonExpansion = (seasonId: string) => {
    setExpandedSeasons(prev => {
      const newSet = new Set(prev);
      if (newSet.has(seasonId)) {
        newSet.delete(seasonId);
      } else {
        newSet.add(seasonId);
      }
      return newSet;
    });
  };

  // Get all episodes from the same season as current episode
  const getEpisodesFromSameSeason = (episode: Episode): Episode[] => {
    if (!series) return [];
    const season = series.seasons?.find(s => s.id === episode.seasonId);
    if (!season || !season.episodes) return [];
    return [...season.episodes].sort((a, b) => a.episodeNumber - b.episodeNumber);
  };

  // Get next episode
  const getNextEpisode = (currentEpisode: Episode): Episode | null => {
    const seasonEpisodes = getEpisodesFromSameSeason(currentEpisode);
    const currentIndex = seasonEpisodes.findIndex(e => e.id === currentEpisode.id);
    if (currentIndex < seasonEpisodes.length - 1) {
      return seasonEpisodes[currentIndex + 1];
    }
    return null;
  };

  // Get previous episode
  const getPreviousEpisode = (currentEpisode: Episode): Episode | null => {
    const seasonEpisodes = getEpisodesFromSameSeason(currentEpisode);
    const currentIndex = seasonEpisodes.findIndex(e => e.id === currentEpisode.id);
    if (currentIndex > 0) {
      return seasonEpisodes[currentIndex - 1];
    }
    return null;
  };

  const handleEpisodePlay = async (episode: Episode) => {
    // Check if user is logged in
    if (!user) {
      console.log('❌ User not logged in - redirecting to auth');
      alert('Please log in to watch this content');
      router.push('/auth');
      return;
    }
    
    // Check access with current user data (which updates in real-time via AuthContext)
    // No need to refresh - AuthContext onSnapshot listener already keeps user data up-to-date
    // Use episode requiredPackages, fallback to series requiredPackages
    // Normalize to ensure consistency
    const episodeRequiredPkgs = Array.isArray(episode.requiredPackages) && episode.requiredPackages.length > 0
      ? episode.requiredPackages.map(p => (p || '').toUpperCase().trim())
      : [];
    const seriesRequiredPkgs = Array.isArray(series?.requiredPackages) && series.requiredPackages.length > 0
      ? series.requiredPackages.map(p => (p || '').toUpperCase().trim())
      : [];
    
    const requiredPackages = episodeRequiredPkgs.length > 0 ? episodeRequiredPkgs : seriesRequiredPkgs;
    
    console.log('🔍 Episode access check (real-time):', {
      episodeId: episode.id,
      episodeTitle: episode.title,
      episodeRequiredPackages: episode.requiredPackages,
      normalizedEpisodeRequiredPackages: episodeRequiredPkgs,
      seriesRequiredPackages: series?.requiredPackages,
      normalizedSeriesRequiredPackages: seriesRequiredPkgs,
      finalRequiredPackages: requiredPackages,
      userId: user?.uid,
      userSubscriptions: user?.subscription ? [user.subscription.packageType] : [],
      userSubscriptionHistory: user?.subscriptionHistory?.map(s => s.packageType) || [],
      userCurrentPackage: user?.subscription?.packageType ? (user.subscription.packageType.toUpperCase().trim()) : null
    });
    
    const accessCheck = checkContentAccess(user, requiredPackages);
    if (!accessCheck.hasAccess) {
      // Show access denied message or redirect to subscription
      console.log('❌ Access denied:', {
        hasAccess: accessCheck.hasAccess,
        messageKey: accessCheck.messageKey,
        requiredPackages,
        userPackage: user?.subscription?.packageType,
        userId: user?.uid,
        userHasSubscription: !!user?.subscription,
        userSubscriptionActive: user?.subscription?.isActive
      });
      
      if (accessCheck.messageKey === 'loginRequired') {
        alert('Please log in to watch this content');
        router.push('/auth');
      } else {
        alert('You need a subscription to watch this content');
      }
      return;
    }
    
    console.log('✅ Access granted for episode');

    setSelectedEpisode(episode);
    // Store all episodes from the same season for navigation
    setAllEpisodes(getEpisodesFromSameSeason(episode));
  };

  const handleNextEpisode = async () => {
    if (!selectedEpisode) return;
    const nextEpisode = getNextEpisode(selectedEpisode);
    if (nextEpisode) {
      await handleEpisodePlay(nextEpisode);
    }
  };

  const handlePreviousEpisode = async () => {
    if (!selectedEpisode) return;
    const prevEpisode = getPreviousEpisode(selectedEpisode);
    if (prevEpisode) {
      await handleEpisodePlay(prevEpisode);
    }
  };

  const handleSeasonPlay = async (season: Season) => {
    // Check if user is logged in
    if (!user) {
      console.log('❌ User not logged in - redirecting to auth');
      alert('Please log in to watch this content');
      router.push('/auth');
      return;
    }
    
    // Check access with current user data (which updates in real-time via AuthContext)
    // No need to refresh - AuthContext onSnapshot listener already keeps user data up-to-date
    const videoUrl = season.videoUrl || season.googleDriveUrl;
    if (videoUrl) {
      // Normalize requiredPackages to ensure consistency
      const requiredPackages = Array.isArray(series?.requiredPackages) && series.requiredPackages.length > 0
        ? series.requiredPackages.map(p => (p || '').toUpperCase().trim())
        : [];
      
      console.log('🔍 Season access check (real-time):', {
        seasonId: season.id,
        seasonTitle: season.title,
        seriesRequiredPackages: series?.requiredPackages,
        normalizedRequiredPackages: requiredPackages,
        finalRequiredPackages: requiredPackages,
        userId: user?.uid,
        userSubscriptions: user?.subscription ? [user.subscription.packageType] : [],
        userSubscriptionHistory: user?.subscriptionHistory?.map(s => s.packageType) || [],
        userCurrentPackage: user?.subscription?.packageType ? (user.subscription.packageType.toUpperCase().trim()) : null
      });
      
      const accessCheck = checkContentAccess(user, requiredPackages);
      if (!accessCheck.hasAccess) {
        console.log('❌ Access denied for season:', {
          hasAccess: accessCheck.hasAccess,
          messageKey: accessCheck.messageKey,
          requiredPackages,
          userPackage: user?.subscription?.packageType
        });
        alert('You need a subscription to watch this content');
        return;
      }
      
      console.log('✅ Access granted for season');

      // Create a temporary episode object for the season
      const seasonEpisode: Episode = {
        id: season.id,
        seriesId: season.seriesId,
        seasonId: season.id,
        episodeNumber: 1,
        title: season.title,
        description: season.description,
        videoUrl: season.videoUrl,
        googleDriveUrl: season.googleDriveUrl,
        thumbnailUrl: season.thumbnailUrl || '',
        duration: 0,
        quality: ['HD'],
        requiredPackages: series?.requiredPackages || [],
        isAdult: series?.isAdult || false,
        createdAt: season.createdAt,
        updatedAt: season.updatedAt,
        views: 0
      };

      setSelectedEpisode(seasonEpisode);
    } else if (season.episodes && season.episodes.length > 0) {
      // Play first episode of the season
      handleEpisodePlay(season.episodes[0]);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="container-mobile flex items-center justify-center min-h-96">
            <div className="text-center">
              <div className="relative">
                <div className="absolute inset-0 water-ripple"></div>
                <Loading size="lg" text="Loading series..." variant="splash" />
              </div>
            </div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  if (error || !series) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="container-mobile text-center py-12">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Tv size={24} className="text-red-400" />
            </div>
            <h1 className="text-2xl font-bold text-dark-100 mb-2">
              {error || 'Series Not Found'}
            </h1>
            <p className="text-dark-400 mb-6">
              {error || 'The series you are looking for does not exist.'}
            </p>
            <Link href="/series" className="button-primary">
              <ArrowLeft size={20} className="mr-2" />
              Back to Series
            </Link>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="container-mobile space-y-8">
          {/* Back Button */}
          <div className="flex items-center space-x-4">
            <Link href="/series" className="text-dark-400 hover:text-dark-100 transition-colors">
              <ArrowLeft size={24} />
            </Link>
            <h1 className="text-responsive-xl font-bold text-dark-100">
              {series.title}
            </h1>
          </div>

          {/* Series Header */}
          <div className="glass-effect rounded-lg overflow-hidden">
            <div className="relative">
              {/* Series Thumbnail */}
              <div className="aspect-video relative">
                {series.thumbnailUrl ? (
                  <img
                    src={series.thumbnailUrl}
                    alt={series.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-dark-700 flex items-center justify-center">
                    <Tv size={64} className="text-dark-500" />
                  </div>
                )}
                
                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                
                {/* Series Info Overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between space-y-4 sm:space-y-0">
                    <div className="flex-1">
                      <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
                        {series.title}
                      </h1>
                      <p className="text-lg text-gray-200 mb-4 line-clamp-4 sm:line-clamp-none">
                        {series.description}
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-300">
                        <div className="flex items-center space-x-1">
                          <Star size={16} className="text-yellow-400" />
                          <span>{series.rating || 0}/5</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Tv size={16} />
                          <span>{series.totalSeasons} season{series.totalSeasons > 1 ? 's' : ''}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Users size={16} />
                          <span>{series.views.toLocaleString()} views</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock size={16} />
                          <span>{new Date(series.createdAt).getFullYear()}</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Play Button */}
                    <div className="flex space-x-3">
                      {series.seasons && series.seasons.length > 0 && (
                        <button
                          onClick={() => handleSeasonPlay(series.seasons[0])}
                          className="button-primary flex items-center space-x-2 px-6 py-3"
                        >
                          <Play size={20} />
                          <span>Play Season 1</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Series Details */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Seasons */}
              {series.seasons && series.seasons.length > 0 ? (
                <div className="space-y-4">
                  <h2 className="text-xl font-bold text-dark-100 flex items-center">
                    <Tv size={24} className="mr-3 text-primary-400" />
                    Seasons ({series.seasons.length})
                  </h2>
                  
                  {series.seasons.map((season, seasonIndex) => {
                    const isExpanded = expandedSeasons.has(season.id);
                    const hasSeasonVideo = season.videoUrl || season.googleDriveUrl;
                    const hasEpisodes = season.episodes && season.episodes.length > 0;
                    
                    return (
                      <div key={season.id} className="glass-effect rounded-lg overflow-hidden">
                        {/* Season Header */}
                        <div className="p-4 border-b border-dark-700">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <button
                                onClick={() => toggleSeasonExpansion(season.id)}
                                className="text-dark-400 hover:text-dark-100 transition-colors"
                              >
                                {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                              </button>
                              {season.thumbnailUrl && (
                                <div className="w-16 h-10 rounded overflow-hidden flex-shrink-0">
                                  <img
                                    src={season.thumbnailUrl}
                                    alt={season.title}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              )}
                              <div>
                                <h3 className="font-semibold text-dark-100">
                                  Season {season.seasonNumber}: {season.title}
                                </h3>
                                <p className="text-sm text-dark-400">
                                  {hasEpisodes ? `${season.episodes.length} episodes` : 'No episodes yet'}
                                </p>
                              </div>
                            </div>
                            
                            {/* Season Play Button */}
                            {(hasSeasonVideo || hasEpisodes) && (
                              <button
                                onClick={() => handleSeasonPlay(season)}
                                className="button-primary flex items-center space-x-2 px-4 py-2"
                              >
                                <Play size={16} />
                                <span>Play</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Episodes List */}
                        <AnimatePresence>
                          {isExpanded && hasEpisodes && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="p-4 space-y-2">
                                {[...season.episodes].sort((a, b) => a.episodeNumber - b.episodeNumber).map((episode, episodeIndex) => (
                                  <div
                                    key={episode.id}
                                    className="flex items-center justify-between p-3 bg-dark-800/50 rounded-lg hover:bg-dark-700/50 transition-colors cursor-pointer"
                                    onClick={() => handleEpisodePlay(episode)}
                                  >
                                    <div className="flex items-center space-x-3">
                                      {episode.thumbnailUrl ? (
                                        <div className="w-16 h-10 rounded overflow-hidden flex-shrink-0">
                                          <img
                                            src={episode.thumbnailUrl}
                                            alt={episode.title}
                                            className="w-full h-full object-cover"
                                          />
                                        </div>
                                      ) : (
                                        <div className="w-16 h-10 bg-dark-700 rounded flex items-center justify-center flex-shrink-0">
                                          <div className="w-8 h-8 bg-primary-500 rounded flex items-center justify-center text-white text-xs font-bold">
                                            {episode.episodeNumber}
                                          </div>
                                        </div>
                                      )}
                                      <div className="flex-1 min-w-0">
                                        <h4 className="font-medium text-dark-100 truncate">
                                          Episode {episode.episodeNumber}: {episode.title}
                                        </h4>
                                        <div className="flex items-center space-x-4 text-sm text-dark-400">
                                          <div className="flex items-center space-x-1">
                                            <Clock size={14} />
                                            <span>{Math.floor(episode.duration / 60)}m</span>
                                          </div>
                                          <div className="flex items-center space-x-1">
                                            <Users size={14} />
                                            <span>{episode.views}</span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    <Play size={20} className="text-dark-400 flex-shrink-0" />
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Tv size={48} className="mx-auto text-dark-600 mb-4" />
                  <h3 className="text-lg font-semibold text-dark-300 mb-2">
                    No Seasons Available
                  </h3>
                  <p className="text-dark-400">
                    This series doesn't have any seasons yet.
                  </p>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Series Info */}
              <div className="glass-effect rounded-lg p-4">
                <h3 className="font-semibold text-dark-100 mb-3">Series Info</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-dark-400">Genre:</span>
                    <span className="text-dark-100">{series.genre.join(', ')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">Language:</span>
                    <span className="text-dark-100">{series.language.toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">Rating:</span>
                    <span className="text-dark-100">{series.rating || 0}/5</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">Views:</span>
                    <span className="text-dark-100">{series.views.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Cast */}
              {series.cast && series.cast.length > 0 && (
                <div className="glass-effect rounded-lg p-4">
                  <h3 className="font-semibold text-dark-100 mb-3">Cast</h3>
                  <div className="text-sm text-dark-300">
                    {series.cast.join(', ')}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Video Player Modal with Episode Navigation */}
        <AnimatePresence>
          {selectedEpisode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center"
              onWheel={(e) => {
                // Smooth scroll detection for next/previous episode (DramaBox style)
                if (Math.abs(e.deltaY) > 50) {
                  if (e.deltaY > 0) {
                    // Scrolling down - next episode
                    handleNextEpisode();
                  } else {
                    // Scrolling up - previous episode
                    handlePreviousEpisode();
                  }
                }
              }}
              onTouchStart={(e) => {
                const touch = e.touches[0];
                (e.currentTarget as HTMLElement).setAttribute('data-touch-start-y', touch.clientY.toString());
              }}
              onTouchEnd={(e) => {
                const startY = parseFloat((e.currentTarget as HTMLElement).getAttribute('data-touch-start-y') || '0');
                const endY = e.changedTouches[0].clientY;
                const diff = startY - endY;
                
                if (Math.abs(diff) > 50) {
                  if (diff > 0) {
                    // Swiped up - next episode
                    handleNextEpisode();
                  } else {
                    // Swiped down - previous episode
                    handlePreviousEpisode();
                  }
                }
              }}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative w-full h-full bg-black"
                onClick={(e) => {
                  // Close on background click, but not on video player
                  if (e.target === e.currentTarget) {
                    setSelectedEpisode(null);
                  }
                }}
              >
                {/* Close Button */}
                <button
                  onClick={() => setSelectedEpisode(null)}
                  className="absolute top-4 right-4 z-50 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                >
                  <X size={24} />
                </button>

                {/* Previous Episode Button - Top */}
                {getPreviousEpisode(selectedEpisode) && (
                  <motion.button
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={handlePreviousEpisode}
                    className="absolute top-1/2 left-4 z-50 p-3 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors backdrop-blur-sm"
                    title="Previous Episode (Scroll Up)"
                  >
                    <ChevronUp size={24} />
                  </motion.button>
                )}

                {/* Next Episode Button - Bottom */}
                {getNextEpisode(selectedEpisode) && (
                  <motion.button
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={handleNextEpisode}
                    className="absolute bottom-1/2 left-4 z-50 p-3 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors backdrop-blur-sm"
                    title="Next Episode (Scroll Down)"
                  >
                    <ChevronDown size={24} />
                  </motion.button>
                )}

                {/* Episode Info */}
                <div className="absolute top-4 left-4 z-50 bg-black/50 backdrop-blur-sm rounded-lg p-3 text-white">
                  <h3 className="text-lg font-semibold mb-1">
                    Episode {selectedEpisode.episodeNumber}: {selectedEpisode.title}
                  </h3>
                  {getNextEpisode(selectedEpisode) && (
                    <p className="text-xs text-gray-300">
                      Scroll down for next episode
                    </p>
                  )}
                  {getPreviousEpisode(selectedEpisode) && !getNextEpisode(selectedEpisode) && (
                    <p className="text-xs text-gray-300">
                      Scroll up for previous episode
                    </p>
                  )}
                </div>

                {/* Video Player */}
                <div className="w-full h-full">
                  <UniversalVideoPlayer
                    isOpen={true}
                    onClose={() => setSelectedEpisode(null)}
                    movie={{
                      id: selectedEpisode.id,
                      title: selectedEpisode.title,
                      videoUrl: selectedEpisode.videoUrl,
                      googleDriveUrl: selectedEpisode.googleDriveUrl,
                      thumbnailUrl: selectedEpisode.thumbnailUrl,
                      requiredPackages: selectedEpisode.requiredPackages || series?.requiredPackages || []
                    }}
                  />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </MainLayout>
    </ProtectedRoute>
  );
}
