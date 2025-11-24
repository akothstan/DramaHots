'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ExternalLink,
  AlertCircle,
  RotateCcw,
  Loader,
  Download,
  Maximize,
  Minimize,
  MoreVertical
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { watchHistoryService } from '@/lib/userFeatures';
import { downloadVideo, isDownloadableUrl as checkDownloadableUrl, getBestDownloadUrl } from '@/lib/videoDownloadUtils';

interface GoogleDriveEmbedPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  movie: {
    id: string;
    title: string;
    videoUrl?: string; // New generic video URL
    googleDriveUrl?: string; // Keep for backward compatibility
    thumbnailUrl?: string;
  };
}

export const GoogleDriveEmbedPlayer: React.FC<GoogleDriveEmbedPlayerProps> = ({
  isOpen,
  onClose,
  movie
}) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [watchStartTime, setWatchStartTime] = useState<Date | null>(null);
  const [lastProgressUpdate, setLastProgressUpdate] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout>();
  const progressUpdateRef = useRef<NodeJS.Timeout>();
  const menuRef = useRef<HTMLDivElement>(null);

  // Get video URL - prioritize videoUrl, fallback to googleDriveUrl for backward compatibility
  const videoUrl = movie.videoUrl || movie.googleDriveUrl || '';

  // Get embed URL - ensure mediadelivery.net URLs use iframe format
  const getEmbedUrl = () => {
    if (!videoUrl) return '';
    
    // Ensure mediadelivery.net URLs use iframe.mediadelivery.net format
    if (videoUrl.includes('mediadelivery.net')) {
      const match = videoUrl.match(/mediadelivery\.net\/play\/(\d+)\/([a-zA-Z0-9-]+)/);
      if (match) {
        const libraryId = match[1];
        const videoId = match[2];
        return `https://iframe.mediadelivery.net/play/${libraryId}/${videoId}`;
      }
    }
    
    // Use the URL directly - iframe can handle any embeddable URL
    return videoUrl;
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showMenu]);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      setError(null);
      
      // Auto-hide controls after 3 seconds
      const timeout = setTimeout(() => {
        setShowControls(false);
      }, 3000);
      
      return () => clearTimeout(timeout);
    }
  }, [isOpen]);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
    }, 3000);
  };

  const handleIframeLoad = () => {
    setIsLoading(false);
    setError(null);
  };

  const handleIframeError = () => {
    setIsLoading(false);
    setError('Unable to load video. Please check if the video URL is accessible and supports embedding.');
  };

  const handleExternalOpen = () => {
    if (videoUrl) {
      window.open(videoUrl, '_blank');
    }
  };

  // Check if URL is downloadable (not an iframe-only URL)
  const isDownloadableUrl = (url: string): boolean => {
    return checkDownloadableUrl(url);
  };

  // Check if URL is an iframe-only URL that cannot be downloaded
  const isIframeOnlyUrl = (url: string): boolean => {
    if (!url) return false;
    const lowerUrl = url.toLowerCase();
    // mediadelivery.net can potentially be downloaded, so don't disable
    return (lowerUrl.includes('youtube.com') || 
           lowerUrl.includes('youtu.be') ||
           lowerUrl.includes('vimeo.com')) && 
           !lowerUrl.includes('mediadelivery.net');
  };


  const handleDownload = async () => {
    // Safety check: if already downloading, don't start again
    if (isDownloading) {
      console.warn('[DOWNLOAD DEBUG - GoogleDriveEmbedPlayer] Download already in progress, ignoring click');
      return;
    }
    
    console.log('[DOWNLOAD DEBUG - GoogleDriveEmbedPlayer] Starting download process...');
    console.log('[DOWNLOAD DEBUG - GoogleDriveEmbedPlayer] Original videoUrl:', videoUrl);
    
    if (!videoUrl) {
      console.error('[DOWNLOAD DEBUG - GoogleDriveEmbedPlayer] No videoUrl provided!');
      setError('No video URL available for download');
      return;
    }
    
    // Check if URL is downloadable before making API call
    const isDownloadable = isDownloadableUrl(videoUrl);
    console.log('[DOWNLOAD DEBUG - GoogleDriveEmbedPlayer] Is URL downloadable?', isDownloadable);
    
    if (!isDownloadable) {
      // For iframe-only URLs that can't be downloaded, show error message
      console.log('[DOWNLOAD DEBUG - GoogleDriveEmbedPlayer] URL is not downloadable');
      setError('This video cannot be downloaded directly. Please use the video player to watch it.');
      return;
    }
    
    setIsDownloading(true);
    setError(null); // Clear any previous errors
    
    // Safety timeout: reset loading state after 30 seconds if still loading
    const timeoutId = setTimeout(() => {
      console.error('[DOWNLOAD DEBUG - GoogleDriveEmbedPlayer] Download timeout - resetting state');
      setIsDownloading(false);
      setError('Download timed out. Please try again.');
    }, 30000);
    
    try {
      // Try to get the best download URL (e.g., for mediadelivery.net)
      let downloadUrl = getBestDownloadUrl(videoUrl) || videoUrl;
      
      // Use the enhanced download utility
      console.log('[DOWNLOAD DEBUG - GoogleDriveEmbedPlayer] Using enhanced download utility:', downloadUrl);
      await downloadVideo(downloadUrl, `${movie.title}.mp4`, { 
        useApi: true,
        fallbackToDirect: true 
      });
      
      setIsDownloading(false);
      clearTimeout(timeoutId);
    } catch (error) {
      console.error('[DOWNLOAD DEBUG - GoogleDriveEmbedPlayer] Download failed with exception:', error);
      console.error('[DOWNLOAD DEBUG - GoogleDriveEmbedPlayer] Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });
      setIsDownloading(false);
      setError(error instanceof Error ? error.message : 'Download failed. Please check your connection and try again.');
      clearTimeout(timeoutId);
    }
  };

  // Watch history tracking functions
  const startWatchTracking = () => {
    if (user) {
      setWatchStartTime(new Date());
      // Start periodic progress updates (every 30 seconds)
      progressUpdateRef.current = setInterval(() => {
        updateWatchProgress();
      }, 30000);

      // Also create initial watch history entry immediately
      updateWatchProgress();
    }
  };

  const updateWatchProgress = async () => {
    if (!user || !watchStartTime) return;

    try {
      // For iframe videos, we can't get exact progress, so we estimate based on time watched
      const now = new Date();
      const watchedSeconds = (now.getTime() - watchStartTime.getTime()) / 1000;

      // Estimate progress (assuming average movie is 2 hours)
      const estimatedDuration = 7200; // 2 hours in seconds
      const progress = Math.min((watchedSeconds / estimatedDuration) * 100, 95); // Cap at 95% for estimation

      // Update more frequently for better tracking (every 1% or minimum 30 seconds)
      if (progress > lastProgressUpdate + 1 || watchedSeconds >= 30) {
        const historyData: any = {
          userId: user.phoneNumber,
          movieId: movie.id,
          progress: progress,
          duration: estimatedDuration,
          completed: progress >= 90, // Consider 90%+ as completed
          lastPosition: watchedSeconds
        };

        // Set content type as movie
        historyData.contentType = 'movie';

        await watchHistoryService.updateWatchHistory(historyData);
        setLastProgressUpdate(progress);
      }
    } catch (error) {
      // Silently handle watch progress errors
    }
  };

  const stopWatchTracking = () => {
    if (progressUpdateRef.current) {
      clearInterval(progressUpdateRef.current);
    }
    // Final progress update when closing
    updateWatchProgress();
  };

  // Start tracking when video loads
  useEffect(() => {
    if (!isLoading && !error && isOpen) {
      startWatchTracking();
    }

    return () => {
      stopWatchTracking();
    };
  }, [isLoading, error, isOpen, user]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (progressUpdateRef.current) {
        clearInterval(progressUpdateRef.current);
      }
    };
  }, []);

  const handleRetry = () => {
    setError(null);
    setIsLoading(true);
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      container.requestFullscreen();
    }
  };

  const handleClose = () => {
    onClose();
  };

  // Fullscreen change handler
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black flex items-center justify-center"
        onClick={handleClose}
        onMouseMove={handleMouseMove}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="relative w-full h-full bg-black"
          onClick={(e) => e.stopPropagation()}
          ref={containerRef}
        >
          {/* Loading State */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/80">
              <div className="text-center text-white">
                <Loader className="w-12 h-12 animate-spin mx-auto mb-4 text-primary-400" />
                <p className="text-lg font-medium">Loading video...</p>
              </div>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/90">
              <div className="text-center text-white max-w-lg mx-4">
                <div className="w-16 h-16 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="w-8 h-8 text-red-400" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Video Loading Failed</h3>
                <p className="text-gray-300 mb-6">{error}</p>
                
                <div className="bg-blue-900/20 border border-blue-700/50 rounded-lg p-4 mb-6 text-left">
                  <h4 className="text-blue-400 font-medium mb-2">🔧 Solutions:</h4>
                  <ul className="text-sm text-gray-300 space-y-1">
                    <li>• Open the video directly in a new tab</li>
                    <li>• Check if the video URL is accessible</li>
                    <li>• Ensure the video supports embedding</li>
                    <li>• Try using a different browser or incognito mode</li>
                    <li>• Refresh the page and try again</li>
                  </ul>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    onClick={handleRetry}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Try Again
                  </button>
                  
                  <button
                    onClick={handleExternalOpen}
                    className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center justify-center"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Open Video
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Video Iframe - Optimized for mobile */}
          {!error && (
            <div className="relative w-full h-full">
              <iframe
                src={getEmbedUrl()}
                className="w-full h-full"
                frameBorder="0"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                onLoad={handleIframeLoad}
                onError={handleIframeError}
                title={movie.title}
                style={{
                  // Mobile optimizations
                  touchAction: 'manipulation',
                  WebkitTouchCallout: 'none',
                  WebkitUserSelect: 'none',
                  userSelect: 'none'
                }}
              />
            </div>
          )}

          {/* Controls Overlay - Mobile Optimized */}
          <AnimatePresence>
            {showControls && !error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-10 pointer-events-none"
              >
                {/* Top Bar - Mobile Responsive */}
                <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent p-2 sm:p-4 pointer-events-auto">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <h2 className="text-sm sm:text-xl font-bold text-white truncate">{movie.title}</h2>
                      <p className="text-xs sm:text-sm text-gray-300">Video Player</p>
                    </div>
                    <button
                      onClick={handleClose}
                      className="p-1 sm:p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors ml-2"
                    >
                      <X className="w-4 h-4 sm:w-6 sm:h-6" />
                    </button>
                  </div>
                </div>

                {/* Bottom Controls - Mobile Optimized */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 sm:p-4 pointer-events-auto">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 sm:gap-4">
                      {/* Empty space for alignment */}
                    </div>

                    <div className="flex items-center gap-2 sm:gap-4">
                      {/* External Link - Mobile Friendly */}
                      <button
                        onClick={handleExternalOpen}
                        className="p-2 text-white hover:text-primary-400 transition-colors touch-manipulation"
                        title="Open Video"
                      >
                        <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>

                      {/* Fullscreen - Mobile Friendly */}
                      <button
                        onClick={toggleFullscreen}
                        className="p-2 text-white hover:text-primary-400 transition-colors touch-manipulation"
                        title="Fullscreen"
                      >
                        {isFullscreen ? <Minimize className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />}
                      </button>

                      {/* Menu Button (Three Dots) */}
                      <div className="relative" ref={menuRef}>
                        <button
                          onClick={() => setShowMenu(!showMenu)}
                          className="p-2 text-white hover:text-primary-400 transition-colors touch-manipulation"
                          title="More Options"
                        >
                          <MoreVertical className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>

                        {/* Menu Dropdown */}
                        <AnimatePresence>
                          {showMenu && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95, y: -10 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: -10 }}
                              className="absolute bottom-full right-0 mb-2 bg-black/95 backdrop-blur-sm rounded-lg shadow-xl border border-white/10 min-w-[180px] overflow-hidden z-50"
                            >
                              {/* Download Option */}
                              {!isIframeOnlyUrl(videoUrl) ? (
                                <button
                                  onClick={() => {
                                    setShowMenu(false);
                                    handleDownload();
                                  }}
                                  disabled={isDownloading}
                                  className="w-full px-4 py-3 text-left text-white hover:bg-white/10 transition-colors flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {isDownloading ? (
                                    <Loader className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Download className="w-4 h-4" />
                                  )}
                                  <span className="text-sm font-medium">
                                    {isDownloading ? 'Downloading...' : 'Download'}
                                  </span>
                                </button>
                              ) : (
                                <div className="w-full px-4 py-3 text-left text-gray-400 flex items-center gap-3 cursor-not-allowed">
                                  <Download className="w-4 h-4" />
                                  <span className="text-sm">Download unavailable</span>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
