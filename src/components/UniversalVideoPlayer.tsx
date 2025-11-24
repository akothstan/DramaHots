'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Maximize,
  Minimize,
  ExternalLink,
  AlertCircle,
  RotateCcw,
  Loader,
  Download,
  Settings,
  Play,
  Pause,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { watchHistoryService } from '@/lib/userFeatures';
import { downloadVideo, isDownloadableUrl as checkDownloadableUrl, getBestDownloadUrl } from '@/lib/videoDownloadUtils';
import { 
  isBunnyCDNUrl, 
  parseBunnyCDNUrl, 
  getBunnyCDNQualityUrl,
  BUNNY_CDN_QUALITIES,
  type BunnyCDNVideoInfo 
} from '@/lib/bunnyCDN';

interface UniversalVideoPlayerProps {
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

export const UniversalVideoPlayer: React.FC<UniversalVideoPlayerProps> = ({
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
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  
  // BunnyCDN specific states
  const [isBunnyCDN, setIsBunnyCDN] = useState(false);
  const [bunnyCDNInfo, setBunnyCDNInfo] = useState<BunnyCDNVideoInfo | null>(null);
  const [currentQuality, setCurrentQuality] = useState('original');
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout>();
  const progressUpdateRef = useRef<NodeJS.Timeout>();

  // Get video URL - prioritize videoUrl, fallback to googleDriveUrl for backward compatibility
  const videoUrl = movie.videoUrl || movie.googleDriveUrl || '';
  
  // Check if URL is BunnyCDN
  useEffect(() => {
    const bunnyCDN = isBunnyCDNUrl(videoUrl);
    setIsBunnyCDN(bunnyCDN);
    if (bunnyCDN) {
      const info = parseBunnyCDNUrl(videoUrl);
      setBunnyCDNInfo(info);
      if (info) {
        setCurrentQuality(info.currentQuality || 'original');
      }
    }
  }, [videoUrl]);

  // Get embed URL - use any URL directly in iframe (supports all iframe-embeddable URLs)
  const getEmbedUrl = () => {
    if (!videoUrl) return '';
    // Use the URL directly - iframe can handle any embeddable URL
    return videoUrl;
  };
  
  // Get current video source URL (for BunnyCDN with quality)
  const getVideoSourceUrl = () => {
    if (!isBunnyCDN || !bunnyCDNInfo) return videoUrl;
    return getBunnyCDNQualityUrl(bunnyCDNInfo.baseUrl, currentQuality);
  };

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      setError(null);
      setIsVideoLoaded(false);
      
      // For BunnyCDN URLs, check if video is accessible before loading
      if (isBunnyCDN && videoUrl) {
        const checkVideoAccess = async () => {
          try {
            const videoSourceUrl = getVideoSourceUrl();
            const response = await fetch(videoSourceUrl, { 
              method: 'HEAD',
              mode: 'no-cors' // Use no-cors to avoid CORS issues, but we can't read status
            });
            
            // If we can't check (CORS), try loading the video and let error handler deal with it
            // For now, just proceed with loading
          } catch (error) {
            // If fetch fails, it might be a 403 or CORS issue
            // The video error handler will catch it
          }
        };
        
        // Small delay to check access
        const checkTimeout = setTimeout(() => {
          checkVideoAccess();
        }, 500);
        
        // Auto-hide controls after 3 seconds
        const timeout = setTimeout(() => {
          setShowControls(false);
        }, 3000);
        
        return () => {
          clearTimeout(timeout);
          clearTimeout(checkTimeout);
        };
      } else {
        // Auto-hide controls after 3 seconds
        const timeout = setTimeout(() => {
          setShowControls(false);
        }, 3000);
        
        return () => clearTimeout(timeout);
      }
    }
  }, [isOpen, isBunnyCDN, videoUrl]);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
    }, 3000);
  };

  // Video element event handlers (for BunnyCDN)
  const handleVideoLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      setIsLoading(false);
      setIsVideoLoaded(true);
    }
  };

  const handleVideoTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleVideoPlay = () => {
    setIsPlaying(true);
  };

  const handleVideoPause = () => {
    setIsPlaying(false);
  };

  const handleVideoEnded = () => {
    setIsPlaying(false);
  };

  const handleVideoError = async (e?: React.SyntheticEvent<HTMLVideoElement, Event>) => {
    setIsLoading(false);
    
    // Check if this is a 403 Forbidden error (access denied)
    // This typically happens with BunnyCDN URLs that require external player
    const video = videoRef.current;
    if (video && video.src) {
      // For BunnyCDN URLs, if video fails to load, try to open externally
      if (isBunnyCDN && videoUrl) {
        // Check if URL might be blocked (403) by trying to fetch
        try {
          // Try to fetch with a simple request to check access
          const testUrl = video.src;
          const response = await fetch(testUrl, { 
            method: 'HEAD',
            mode: 'no-cors' // Use no-cors, but we can't read status
          });
          
          // Since we can't read status with no-cors, if video errored and it's BunnyCDN,
          // assume it might need external player
          setError('This video requires an external player. Opening in new tab...');
          setTimeout(() => {
            handleExternalOpen();
          }, 1000);
          return;
        } catch (fetchError) {
          // Fetch failed - likely CORS or 403, open externally
          setError('This video requires an external player. Opening in new tab...');
          setTimeout(() => {
            handleExternalOpen();
          }, 1000);
          return;
        }
      }
      
      // For non-BunnyCDN URLs, check if it's a known external-only URL pattern
      if (videoUrl && (videoUrl.includes('b-cdn.net') || videoUrl.includes('bunnycdn.com'))) {
        setError('This video requires an external player. Opening in new tab...');
        setTimeout(() => {
          handleExternalOpen();
        }, 1000);
        return;
      }
    }
    
    setError('Unable to load video. Please check your internet connection and try again.');
  };

  const togglePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (videoRef.current) {
      const newTime = parseFloat(e.target.value);
      videoRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (videoRef.current) {
      const newVolume = parseFloat(e.target.value);
      videoRef.current.volume = newVolume;
      setVolume(newVolume);
      setIsMuted(newVolume === 0);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const skipTime = (seconds: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(0, Math.min(duration, videoRef.current.currentTime + seconds));
    }
  };

  const handleQualityChange = (quality: string) => {
    setCurrentQuality(quality);
    setShowQualityMenu(false);
    setIsLoading(true);
    // Video source will update automatically via getVideoSourceUrl()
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
      // For BunnyCDN, use the current quality URL
      const urlToOpen = isBunnyCDN && bunnyCDNInfo 
        ? getBunnyCDNQualityUrl(bunnyCDNInfo.baseUrl, currentQuality)
        : videoUrl;
      
      // Open in new tab with proper attributes
      const newWindow = window.open(urlToOpen, '_blank', 'noopener,noreferrer');
      
      // Fallback if popup blocked
      if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
        // Try alternative method
        const link = document.createElement('a');
        link.href = urlToOpen;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.click();
      }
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
      console.warn('[DOWNLOAD DEBUG] Download already in progress, ignoring click');
      return;
    }
    
    console.log('[DOWNLOAD DEBUG] Starting download process...');
    console.log('[DOWNLOAD DEBUG] Original videoUrl:', videoUrl);
    
    if (!videoUrl) {
      console.error('[DOWNLOAD DEBUG] No videoUrl provided!');
      setError('No video URL available for download');
      return;
    }
    
    // Check if URL is downloadable before making API call
    const isDownloadable = isDownloadableUrl(videoUrl);
    console.log('[DOWNLOAD DEBUG] Is URL downloadable?', isDownloadable);
    
    if (!isDownloadable) {
      // For iframe-only URLs that can't be downloaded, show error message
      console.log('[DOWNLOAD DEBUG] URL is not downloadable');
      setError('This video cannot be downloaded directly. Please use the video player to watch it.');
      return;
    }
    
    setIsDownloading(true);
    setError(null); // Clear any previous errors
    
    // Safety timeout: reset loading state after 30 seconds if still loading
    const timeoutId = setTimeout(() => {
      console.error('[DOWNLOAD DEBUG] Download timeout - resetting state');
      setIsDownloading(false);
      setError('Download timed out. Please try again.');
    }, 30000);
    
    try {
      // Try to get the best download URL (e.g., for mediadelivery.net)
      let downloadUrl = getBestDownloadUrl(videoUrl) || videoUrl;
      
      // Try to access video element from iframe if possible (for blob URLs)
      let videoElement: HTMLVideoElement | null = null;
      if (iframeRef.current) {
        try {
          const iframeDoc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
          if (iframeDoc) {
            videoElement = iframeDoc.querySelector('video');
            if (videoElement) {
              const videoSrc = videoElement.currentSrc || videoElement.src;
              if (videoSrc && videoSrc.startsWith('blob:')) {
                console.log('[DOWNLOAD DEBUG] Found blob URL in iframe, using blob download method');
                // Use blob download method
                await downloadVideo(videoElement, `${movie.title}.mp4`, { useApi: false });
                setIsDownloading(false);
                clearTimeout(timeoutId);
                return;
              } else if (videoSrc) {
                // Use the video source URL instead
                downloadUrl = videoSrc;
                console.log('[DOWNLOAD DEBUG] Found video source in iframe:', downloadUrl);
              }
            }
          }
        } catch (e) {
          // CORS restriction - cannot access iframe content
          console.log('[DOWNLOAD DEBUG] Cannot access iframe content (CORS), using URL method');
        }
      }
      
      // Also check for video elements in the main document
      if (!videoElement) {
        const mainVideoElement = document.querySelector('video');
        if (mainVideoElement) {
          const videoSrc = mainVideoElement.currentSrc || mainVideoElement.src;
          if (videoSrc && videoSrc.startsWith('blob:')) {
            console.log('[DOWNLOAD DEBUG] Found blob URL in main document, using blob download method');
            await downloadVideo(mainVideoElement, `${movie.title}.mp4`, { useApi: false });
            setIsDownloading(false);
            clearTimeout(timeoutId);
            return;
          }
        }
      }
      
      // Use the enhanced download utility
      console.log('[DOWNLOAD DEBUG] Using URL download method:', downloadUrl);
      await downloadVideo(downloadUrl, `${movie.title}.mp4`, { 
        useApi: true,
        fallbackToDirect: true 
      });
      
      setIsDownloading(false);
      clearTimeout(timeoutId);
    } catch (error) {
      console.error('[DOWNLOAD DEBUG] Download failed with exception:', error);
      console.error('[DOWNLOAD DEBUG] Error details:', {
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
      let progress = 0;
      let watchedSeconds = 0;
      let videoDuration = 0;

      // For BunnyCDN videos, use actual video progress
      if (isBunnyCDN && videoRef.current) {
        watchedSeconds = videoRef.current.currentTime;
        videoDuration = videoRef.current.duration || 7200;
        progress = videoDuration > 0 ? (watchedSeconds / videoDuration) * 100 : 0;
      } else {
        // For iframe videos, estimate based on time watched
        const now = new Date();
        watchedSeconds = (now.getTime() - watchStartTime.getTime()) / 1000;
        videoDuration = 7200; // 2 hours default
        progress = Math.min((watchedSeconds / videoDuration) * 100, 95);
      }

      // Update more frequently for better tracking (every 1% or minimum 30 seconds)
      if (progress > lastProgressUpdate + 1 || watchedSeconds >= 30) {
        const historyData: any = {
          userId: user.phoneNumber,
          movieId: movie.id,
          progress: progress,
          duration: videoDuration,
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

  // Video element event listeners (for BunnyCDN)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isBunnyCDN) return;

    video.addEventListener('loadedmetadata', handleVideoLoadedMetadata);
    video.addEventListener('timeupdate', handleVideoTimeUpdate);
    video.addEventListener('play', handleVideoPlay);
    video.addEventListener('pause', handleVideoPause);
    video.addEventListener('ended', handleVideoEnded);
    video.addEventListener('error', handleVideoError);

    return () => {
      video.removeEventListener('loadedmetadata', handleVideoLoadedMetadata);
      video.removeEventListener('timeupdate', handleVideoTimeUpdate);
      video.removeEventListener('play', handleVideoPlay);
      video.removeEventListener('pause', handleVideoPause);
      video.removeEventListener('ended', handleVideoEnded);
      video.removeEventListener('error', handleVideoError);
    };
  }, [isBunnyCDN, currentQuality]);

  // Update video source when quality changes
  useEffect(() => {
    if (videoRef.current && isBunnyCDN && bunnyCDNInfo) {
      const newUrl = getBunnyCDNQualityUrl(bunnyCDNInfo.baseUrl, currentQuality);
      videoRef.current.src = newUrl;
      videoRef.current.load();
    }
  }, [currentQuality, isBunnyCDN, bunnyCDNInfo]);

  // Start tracking when video loads
  useEffect(() => {
    if (!isLoading && !error && isOpen && isVideoLoaded) {
      startWatchTracking();
    }

    return () => {
      stopWatchTracking();
    };
  }, [isLoading, error, isOpen, isVideoLoaded, user]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyPress = (e: KeyboardEvent) => {
      // Only handle if not typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Space bar - play/pause
      if (e.code === 'Space') {
        e.preventDefault();
        if (isBunnyCDN && videoRef.current) {
          togglePlayPause();
        } else if (iframeRef.current) {
          try {
            iframeRef.current.focus();
          } catch (e) {
            // Cross-origin restrictions
          }
        }
      }
      
      // Arrow keys for seeking
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        if (isBunnyCDN) {
          skipTime(-10);
        }
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        if (isBunnyCDN) {
          skipTime(10);
        }
      }
      
      // F key for fullscreen
      if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      }
      
      // M key for mute
      if (e.code === 'KeyM') {
        e.preventDefault();
        if (isBunnyCDN) {
          toggleMute();
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [isOpen, isBunnyCDN]);

  // Fullscreen change handler
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Close quality menu when clicking outside
  useEffect(() => {
    if (!showQualityMenu) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.quality-menu-container')) {
        setShowQualityMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showQualityMenu]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (progressUpdateRef.current) {
        clearInterval(progressUpdateRef.current);
      }
    };
  }, []);

  const formatTime = (time: number): string => {
    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = Math.floor(time % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleRetry = () => {
    setError(null);
    setIsLoading(true);
    setIsVideoLoaded(false);
    // Reload video or iframe
    if (isBunnyCDN && videoRef.current) {
      videoRef.current.load();
    } else if (iframeRef.current) {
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
                    Open in New Tab
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Video Content - Native HTML5 Video for BunnyCDN, Iframe for others */}
          {!error && (
            <div className="relative w-full h-full">
              {isBunnyCDN ? (
                <video
                  ref={videoRef}
                  src={getVideoSourceUrl()}
                  className="w-full h-full"
                  playsInline
                  preload="metadata"
                  onClick={togglePlayPause}
                  onDoubleClick={toggleFullscreen}
                  onContextMenu={(e) => {
                    // Allow right-click context menu for "Open video in new tab"
                    e.preventDefault();
                    handleExternalOpen();
                  }}
                  onError={handleVideoError}
                  onLoadStart={() => {
                    // For BunnyCDN URLs, if they fail to load, the error handler will open externally
                    // This is just a placeholder to ensure error handler is called
                  }}
                />
              ) : (
                <iframe
                  ref={iframeRef}
                  src={getEmbedUrl()}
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
              )}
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
                      <p className="text-xs sm:text-sm text-gray-300">Video Player</p>
                      <p className="text-xs text-gray-400 mt-1 hidden sm:block">
                        💡 Click video to use player controls • Space: Play/Pause • F: Fullscreen • Arrow Keys: Seek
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
                  {/* Progress Bar - Only for BunnyCDN */}
                  {isBunnyCDN && duration > 0 && (
                    <div className="mb-3">
                      <input
                        type="range"
                        min="0"
                        max={duration || 0}
                        value={currentTime}
                        onChange={handleSeek}
                        className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer"
                        style={{
                          background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${(currentTime / duration) * 100}%, rgba(255,255,255,0.2) ${(currentTime / duration) * 100}%, rgba(255,255,255,0.2) 100%)`
                        }}
                      />
                      <div className="flex justify-between text-xs text-gray-400 mt-1">
                        <span>{formatTime(currentTime)}</span>
                        <span>{formatTime(duration)}</span>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between gap-2 sm:gap-4">
                    <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
                      {/* Play/Pause - Only for BunnyCDN */}
                      {isBunnyCDN && (
                        <button
                          onClick={togglePlayPause}
                          className="p-2 text-white hover:text-primary-400 transition-colors touch-manipulation"
                          title="Play/Pause"
                        >
                          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                        </button>
                      )}
                      
                      {/* Skip Buttons - Only for BunnyCDN */}
                      {isBunnyCDN && (
                        <>
                          <button
                            onClick={() => skipTime(-10)}
                            className="p-2 text-white hover:text-primary-400 transition-colors touch-manipulation"
                            title="Rewind 10s"
                          >
                            <SkipBack className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => skipTime(10)}
                            className="p-2 text-white hover:text-primary-400 transition-colors touch-manipulation"
                            title="Forward 10s"
                          >
                            <SkipForward className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      
                      {/* Volume Control - Only for BunnyCDN */}
                      {isBunnyCDN && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={toggleMute}
                            className="p-2 text-white hover:text-primary-400 transition-colors touch-manipulation"
                            title="Mute/Unmute"
                          >
                            {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                          </button>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={isMuted ? 0 : volume}
                            onChange={handleVolumeChange}
                            className="w-20 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer hidden sm:block"
                          />
                        </div>
                      )}
                      
                      {/* Quality Selector - Only for BunnyCDN */}
                      {isBunnyCDN && bunnyCDNInfo && (
                        <div className="relative quality-menu-container">
                          <button
                            onClick={() => setShowQualityMenu(!showQualityMenu)}
                            className="p-2 text-white hover:text-primary-400 transition-colors touch-manipulation flex items-center gap-1"
                            title="Quality Settings"
                          >
                            <Settings className="w-4 h-4" />
                            <span className="text-xs hidden sm:inline">
                              {BUNNY_CDN_QUALITIES.find(q => q.value === currentQuality)?.label || currentQuality}
                            </span>
                          </button>
                          
                          {showQualityMenu && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="absolute bottom-full right-0 mb-2 bg-black/90 rounded-lg p-2 min-w-32 z-20"
                            >
                              {BUNNY_CDN_QUALITIES.map((quality) => (
                                <button
                                  key={quality.value}
                                  onClick={() => handleQualityChange(quality.value)}
                                  className={`block w-full text-left px-3 py-2 rounded text-sm transition-colors ${
                                    currentQuality === quality.value
                                      ? 'text-primary-400 bg-primary-500/20'
                                      : 'text-white hover:text-primary-400'
                                  }`}
                                >
                                  {quality.label}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </div>
                      )}
                      
                      {/* Download Button */}
                      {!isIframeOnlyUrl(videoUrl) ? (
                        <motion.button
                          onClick={handleDownload}
                          disabled={isDownloading}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          className="relative group"
                          title="Download Video"
                        >
                          <div className={`
                            relative p-2.5 sm:p-3 rounded-lg
                            bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700
                            shadow-lg shadow-primary-500/50
                            backdrop-blur-sm
                            transition-all duration-300
                            ${isDownloading 
                              ? 'animate-pulse cursor-wait' 
                              : 'hover:shadow-xl hover:shadow-primary-500/70 hover:from-primary-400 hover:via-primary-500 hover:to-primary-600'
                            }
                            disabled:opacity-50 disabled:cursor-not-allowed
                            touch-manipulation
                          `}>
                            <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 group-hover:animate-shimmer transition-opacity duration-500" />
                            <div className="relative z-10 text-white">
                              {isDownloading ? (
                                <Loader className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                              ) : (
                                <Download className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-y-[-2px]" />
                              )}
                            </div>
                            {isDownloading && (
                              <motion.div
                                className="absolute inset-0 rounded-lg bg-white/30"
                                initial={{ scale: 0, opacity: 0.8 }}
                                animate={{ scale: 1.5, opacity: 0 }}
                                transition={{ duration: 1, repeat: Infinity }}
                              />
                            )}
                          </div>
                        </motion.button>
                      ) : (
                        <button
                          disabled
                          className="relative p-2.5 sm:p-3 rounded-lg bg-gray-700/50 text-gray-400 cursor-not-allowed touch-manipulation opacity-60"
                          title="Download not available for this video type"
                        >
                          <Download className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                      )}

                      {/* Keyboard Shortcuts Hint */}
                      <div className="text-xs text-gray-400 hidden sm:block">
                        <span className="hidden md:inline">Click video for controls • </span>
                        <span>Space: Play/Pause • F: Fullscreen</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
                      {/* Open in New Tab Button - More Prominent */}
                      <button
                        onClick={handleExternalOpen}
                        className="px-3 py-2 bg-primary-600/80 hover:bg-primary-600 text-white rounded-lg transition-colors touch-manipulation flex items-center gap-2 text-sm font-medium"
                        title="Open Video in New Tab"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span className="hidden sm:inline">New Tab</span>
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
                    Tap video to use player controls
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
