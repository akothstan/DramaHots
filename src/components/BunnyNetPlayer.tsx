'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ExternalLink,
  AlertCircle,
  RotateCcw,
  Maximize,
  Minimize
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { watchHistoryService } from '@/lib/userFeatures';

interface BunnyNetPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  movie: {
    id: string;
    title: string;
    videoUrl?: string;
    thumbnailUrl?: string;
  };
}

/**
 * Converts Bunny.net Stream URLs to embed format
 * Supports:
 * - Direct CDN URLs: https://vz-xxx.b-cdn.net/videoId/original
 * - Embed URLs: https://iframe.mediadelivery.net/embed/libraryId/videoId
 * - Video IDs: videoId (requires libraryId)
 */
function getBunnyNetEmbedUrl(videoUrl: string): string {
  if (!videoUrl) return '';

  // If already an embed URL, return as is
  if (videoUrl.includes('iframe.mediadelivery.net/embed')) {
    return videoUrl;
  }

  // Extract video ID from CDN URL pattern: https://vz-xxx.b-cdn.net/videoId/original
  // Pattern matches: vz-xxx.b-cdn.net/videoId/anything (including /original, /play_480p, etc.)
  const cdnPattern = /vz-([a-zA-Z0-9-]+)\.b-cdn\.net\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i;
  const cdnMatch = videoUrl.match(cdnPattern);
  
  if (cdnMatch) {
    const libraryId = cdnMatch[1]; // Extract library ID from subdomain (vz-1bb50f2e-8ea -> 1bb50f2e-8ea)
    const videoId = cdnMatch[2]; // Extract video ID (UUID format)
    
    return `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}`;
  }

  // Fallback: Try to extract video ID from any URL pattern
  // Pattern: UUID format video ID
  const videoIdPattern = /([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i;
  const videoIdMatch = videoUrl.match(videoIdPattern);
  
  if (videoIdMatch) {
    const videoId = videoIdMatch[1];
    // Try to extract library ID from URL or use default
    const libraryIdMatch = videoUrl.match(/vz-([a-zA-Z0-9-]+)/);
    const libraryId = libraryIdMatch ? libraryIdMatch[1] : 'default';
    
    return `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}`;
  }

  // If no pattern matches, return original URL (might be already correct format)
  return videoUrl;
}

export const BunnyNetPlayer: React.FC<BunnyNetPlayerProps> = ({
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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout>();
  const progressUpdateRef = useRef<NodeJS.Timeout>();

  const videoUrl = movie.videoUrl || '';
  const embedUrl = getBunnyNetEmbedUrl(videoUrl);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      setError(null);
      setIsVideoLoaded(false);
      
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
    setIsVideoLoaded(true);
    
    // Try to focus the iframe for keyboard controls
    setTimeout(() => {
      if (iframeRef.current) {
        try {
          iframeRef.current.focus();
        } catch (e) {
          // Cross-origin restrictions may prevent focus
        }
      }
    }, 500);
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

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      container.requestFullscreen();
    }
  };

  // Start tracking when video loads
  useEffect(() => {
    if (!isLoading && !error && isOpen && isVideoLoaded) {
      startWatchTracking();
    }

    return () => {
      stopWatchTracking();
    };
  }, [isLoading, error, isOpen, isVideoLoaded, user]);

  // Keyboard shortcuts for iframe player
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyPress = (e: KeyboardEvent) => {
      // Only handle if not typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // F key for fullscreen
      if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [isOpen]);

  // Fullscreen change handler
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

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
    setIsVideoLoaded(false);
    // Reload iframe
    if (iframeRef.current) {
      iframeRef.current.src = iframeRef.current.src;
    }
  };

  const handleClose = () => {
    onClose();
  };

  // Focus iframe for keyboard controls
  const focusIframe = () => {
    if (iframeRef.current) {
      try {
        iframeRef.current.focus();
      } catch (e) {
        // Cross-origin restrictions may prevent focus
      }
    }
  };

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
          {/* Loading State - Modern Stunning Animation */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/90 backdrop-blur-sm">
              <div className="text-center text-white relative">
                {/* Modern Pulsing Rings Animation */}
                <div className="relative w-24 h-24 sm:w-32 sm:h-32 mx-auto">
                  {/* Outer pulsing ring */}
                  <div className="absolute inset-0 rounded-full border-4 border-primary-500/30 animate-ping"></div>
                  
                  {/* Middle ring */}
                  <div className="absolute inset-2 rounded-full border-4 border-primary-400/50 animate-pulse"></div>
                  
                  {/* Inner spinning ring */}
                  <div className="absolute inset-4 rounded-full border-4 border-transparent border-t-primary-400 border-r-primary-500 animate-spin" style={{ animationDuration: '1s' }}></div>
                  
                  {/* Center play icon */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-8 h-8 sm:w-12 sm:h-12 bg-primary-500/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-primary-400 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z"/>
                      </svg>
                    </div>
                  </div>
                  
                  {/* Orbiting dots */}
                  <div className="absolute inset-0 animate-spin" style={{ animationDuration: '2s', animationDirection: 'reverse' }}>
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-primary-400 rounded-full shadow-lg shadow-primary-400/50"></div>
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-2 h-2 bg-primary-500 rounded-full shadow-lg shadow-primary-500/50"></div>
                  </div>
                </div>
                
                {/* Loading text with gradient */}
                <p className="mt-6 text-sm sm:text-base font-medium bg-gradient-to-r from-primary-400 via-primary-300 to-primary-400 bg-clip-text text-transparent animate-pulse">
                  Loading video...
                </p>
                
                {/* Progress dots */}
                <div className="flex items-center justify-center gap-2 mt-4">
                  <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                  <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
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

          {/* Video Content - Bunny.net Stream Iframe Embed */}
          {!error && embedUrl && (
            <div className="relative w-full h-full">
              <iframe
                ref={iframeRef}
                src={embedUrl}
                className="w-full h-full"
                frameBorder="0"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                onLoad={handleIframeLoad}
                onError={handleIframeError}
                title={movie.title}
                style={{
                  touchAction: 'manipulation',
                  WebkitTouchCallout: 'none',
                }}
              />
            </div>
          )}

          {/* Click to Focus Overlay - Helps users interact with video player */}
          {!isLoading && isVideoLoaded && !showControls && (
            <div 
              className="absolute inset-0 z-5 cursor-pointer"
              onClick={focusIframe}
              onMouseMove={handleMouseMove}
            />
          )}

          {/* Enhanced Controls Overlay */}
          <AnimatePresence>
            {showControls && !error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-10 pointer-events-none"
              >
                {/* Top Bar */}
                <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent p-4 pointer-events-auto">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <h2 className="text-lg sm:text-xl font-bold text-white truncate">{movie.title}</h2>
                      <p className="text-xs sm:text-sm text-gray-300">Bunny.net Stream Player</p>
                      <p className="text-xs text-gray-400 mt-1 hidden sm:block">
                        💡 Click video to use player controls • F: Fullscreen • Download available in player menu
                      </p>
                    </div>
                    <button
                      onClick={handleClose}
                      className="p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors ml-2 flex-shrink-0"
                    >
                      <X className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                  </div>
                </div>

                {/* Bottom Controls */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3 sm:p-4 pointer-events-auto">
                  <div className="flex items-center justify-between gap-2 sm:gap-4">
                    <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
                      {/* Info Text - Download is in player menu */}
                      <div className="text-xs text-gray-400 hidden sm:block">
                        <span className="hidden md:inline">Click video for controls • </span>
                        <span>Download available in player menu (⋮)</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
                      {/* External Link */}
                      <button
                        onClick={handleExternalOpen}
                        className="p-2 text-white hover:text-primary-400 transition-colors touch-manipulation"
                        title="Open Video"
                      >
                        <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>

                      {/* Fullscreen */}
                      <button
                        onClick={toggleFullscreen}
                        className="p-2 text-white hover:text-primary-400 transition-colors touch-manipulation"
                        title="Fullscreen (F)"
                      >
                        {isFullscreen ? <Minimize className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />}
                      </button>
                    </div>
                  </div>
                  
                  {/* Mobile Keyboard Hint */}
                  <div className="text-xs text-gray-400 mt-2 sm:hidden text-center">
                    Tap video to use player controls • Download in menu (⋮)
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

