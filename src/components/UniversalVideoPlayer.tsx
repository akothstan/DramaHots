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
  Download
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { watchHistoryService } from '@/lib/userFeatures';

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

  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout>();
  const progressUpdateRef = useRef<NodeJS.Timeout>();

  // Get video URL - prioritize videoUrl, fallback to googleDriveUrl for backward compatibility
  const videoUrl = movie.videoUrl || movie.googleDriveUrl || '';

  // Get embed URL - use any URL directly in iframe (supports all iframe-embeddable URLs)
  const getEmbedUrl = () => {
    if (!videoUrl) return '';
    // Use the URL directly - iframe can handle any embeddable URL
    return videoUrl;
  };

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

  // Check if URL is downloadable (not an iframe-only URL)
  const isDownloadableUrl = (url: string): boolean => {
    if (!url) return false;
    const lowerUrl = url.toLowerCase();
    
    // Direct video file URLs are downloadable
    const videoExtensions = ['.mp4', '.webm', '.ogg', '.avi', '.mov', '.wmv', '.flv', '.mkv'];
    if (videoExtensions.some(ext => lowerUrl.includes(ext))) {
      return true;
    }
    
    // Google Drive URLs can be downloaded
    if (lowerUrl.includes('drive.google.com') || lowerUrl.includes('docs.google.com')) {
      return true;
    }
    
    // mediadelivery.net URLs - we can try to download via direct URL
    if (lowerUrl.includes('mediadelivery.net')) {
      return true; // Try to download via constructed direct URL
    }
    
    // Iframe-only URLs (YouTube, Vimeo, etc.) cannot be directly downloaded
    if (lowerUrl.includes('youtube.com') || 
        lowerUrl.includes('youtu.be') ||
        lowerUrl.includes('vimeo.com')) {
      return false;
    }
    
    // For other URLs, try to download via API
    return true;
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

  // Get potential direct download URL for mediadelivery.net
  const getMediaDeliveryDownloadUrl = (url: string): string | null => {
    if (!url) return null;
    const match = url.match(/mediadelivery\.net\/play\/(\d+)\/([a-zA-Z0-9-]+)/);
    if (match) {
      const libraryId = match[1];
      const videoId = match[2];
      // Try different quality options
      return `https://vz-${libraryId}.b-cdn.net/${videoId}/play_720p.mp4`;
    }
    return null;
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
      // For mediadelivery.net, try to use direct download URL first
      let downloadUrl = videoUrl;
      if (videoUrl.includes('mediadelivery.net')) {
        const directUrl = getMediaDeliveryDownloadUrl(videoUrl);
        console.log('[DOWNLOAD DEBUG] mediadelivery.net detected, direct URL:', directUrl);
        if (directUrl) {
          downloadUrl = directUrl;
        }
      }
      
      const apiUrl = `/api/download?url=${encodeURIComponent(downloadUrl)}&filename=${encodeURIComponent(movie.title)}.mp4`;
      console.log('[DOWNLOAD DEBUG] Calling API:', apiUrl);
      console.log('[DOWNLOAD DEBUG] Download URL being sent:', downloadUrl);
      
      const response = await fetch(apiUrl);
      
      console.log('[DOWNLOAD DEBUG] API Response Status:', response.status);
      console.log('[DOWNLOAD DEBUG] API Response OK?', response.ok);
      console.log('[DOWNLOAD DEBUG] Response Headers:', {
        'content-type': response.headers.get('content-type'),
        'content-length': response.headers.get('content-length'),
        'content-disposition': response.headers.get('content-disposition')
      });
      
      if (response.ok) {
        // Check if the response is actually a video file
        const contentType = response.headers.get('content-type') || '';
        const contentLength = response.headers.get('content-length');
        
        console.log('[DOWNLOAD DEBUG] Content-Type:', contentType);
        console.log('[DOWNLOAD DEBUG] Content-Length:', contentLength);
        
        // If it's a video content type or has substantial content length, download it
        const isVideoContent = contentType.includes('video/') || contentType.includes('application/octet-stream') || (contentLength && parseInt(contentLength) > 10000);
        console.log('[DOWNLOAD DEBUG] Is video content?', isVideoContent);
        
        if (isVideoContent) {
          // It's a real video file, proceed with download
          console.log('[DOWNLOAD DEBUG] Starting blob fetch...');
          
          // For large files, use streaming approach - create download link directly from response
          // This prevents loading entire file into memory and keeps UI responsive
          const contentLength = response.headers.get('content-length');
          const isLargeFile = contentLength && parseInt(contentLength) > 50 * 1024 * 1024; // > 50MB
          
          if (isLargeFile) {
            console.log('[DOWNLOAD DEBUG] Large file detected, using streaming download...');
            // For large files, create download link directly from response URL
            const downloadLink = document.createElement('a');
            downloadLink.href = apiUrl;
            downloadLink.download = `${movie.title}.mp4`;
            downloadLink.style.display = 'none';
            document.body.appendChild(downloadLink);
            downloadLink.click();
            
            // Reset loading state immediately
            setIsDownloading(false);
            
            // Clean up after a delay
            setTimeout(() => {
              document.body.removeChild(downloadLink);
              console.log('[DOWNLOAD DEBUG] Download link cleaned up');
            }, 100);
            return; // Exit early for large files
          }
          
          // For smaller files, fetch blob
          try {
            const blob = await response.blob();
            console.log('[DOWNLOAD DEBUG] Blob size:', blob.size, 'bytes');
            
            // Double-check blob size to ensure it's not an error message
            if (blob.size > 10000) {
              console.log('[DOWNLOAD DEBUG] Blob size is valid, creating download link...');
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${movie.title}.mp4`;
              a.style.display = 'none';
              document.body.appendChild(a);
              console.log('[DOWNLOAD DEBUG] Triggering download click...');
              a.click();
              
              // Reset loading state immediately after triggering download
              setIsDownloading(false);
              
              // Clean up after a delay to ensure download starts
              setTimeout(() => {
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                console.log('[DOWNLOAD DEBUG] Download link cleaned up');
              }, 100);
            } else {
              console.warn('[DOWNLOAD DEBUG] Blob size too small, might be error message. Size:', blob.size);
              setIsDownloading(false);
              // Small blob might be an error message, try to parse it
              const text = await blob.text();
              console.log('[DOWNLOAD DEBUG] Blob text content:', text.substring(0, 200));
              try {
                const errorData = JSON.parse(text);
                console.log('[DOWNLOAD DEBUG] Parsed error data:', errorData);
                setError(errorData.error || errorData.message || 'Download failed. The video file may not be accessible.');
              } catch {
                console.error('[DOWNLOAD DEBUG] Failed to parse error');
                setError('Download failed. The response was not a valid video file.');
              }
            }
          } catch (blobError) {
            console.error('[DOWNLOAD DEBUG] Error fetching blob:', blobError);
            setIsDownloading(false);
            setError('Failed to download video. The file may be too large or corrupted.');
          }
        } else {
          console.warn('[DOWNLOAD DEBUG] Response is not video content, trying to parse as error...');
          setIsDownloading(false);
          // Not a video file, try to get error message from response
          const text = await response.text();
          console.log('[DOWNLOAD DEBUG] Response text:', text.substring(0, 200));
          try {
            const errorData = JSON.parse(text);
            console.log('[DOWNLOAD DEBUG] Parsed error data:', errorData);
            setError(errorData.error || errorData.message || 'Download failed. The response was not a video file.');
          } catch {
            console.error('[DOWNLOAD DEBUG] Failed to parse error');
            setError('Download failed. The server response was not a valid video file.');
          }
        }
      } else {
        console.error('[DOWNLOAD DEBUG] API returned error status:', response.status);
        setIsDownloading(false);
        // API returned an error, try to get error message from response
        try {
          const errorData = await response.json();
          console.log('[DOWNLOAD DEBUG] Error response data:', errorData);
          setError(errorData.error || errorData.message || `Download failed with status ${response.status}`);
        } catch (parseError) {
          console.error('[DOWNLOAD DEBUG] Failed to parse error response:', parseError);
          setError(`Download failed with status ${response.status}. Please try again later.`);
        }
      }
    } catch (error) {
      console.error('[DOWNLOAD DEBUG] Download failed with exception:', error);
      console.error('[DOWNLOAD DEBUG] Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });
      setIsDownloading(false);
      setError(error instanceof Error ? error.message : 'Download failed. Please check your connection and try again.');
    } finally {
      // Always clear timeout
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

      // Space bar - play/pause (works with iframe player when focused)
      if (e.code === 'Space') {
        e.preventDefault();
        // Focus iframe to allow video player controls
        if (iframeRef.current) {
          try {
            iframeRef.current.focus();
          } catch (e) {
            // Cross-origin restrictions
          }
        }
      }
      
      // Arrow keys for seeking (when iframe is focused)
      if (e.code === 'ArrowLeft') {
        // -10 seconds
        e.preventDefault();
      } else if (e.code === 'ArrowRight') {
        // +10 seconds
        e.preventDefault();
      }
      
      // F key for fullscreen
      if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      }
      
      // M key for mute (when iframe is focused)
      if (e.code === 'KeyM') {
        e.preventDefault();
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

          {/* Video Content - Iframe Embed */}
          {!error && (
            <div className="relative w-full h-full">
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
                  <div className="flex items-center justify-between gap-2 sm:gap-4">
                    <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
                      {/* Download Button - Stunning Design */}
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
                          {/* Shine effect */}
                          <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 group-hover:animate-shimmer transition-opacity duration-500" />
                          
                          {/* Icon */}
                          <div className="relative z-10 text-white">
                        {isDownloading ? (
                          <Loader className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                        ) : (
                              <Download className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-y-[-2px]" />
                            )}
                          </div>
                          
                          {/* Ripple effect on click */}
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
                          title="Download not available for this video type. Please use the video player controls or open in a new tab."
                        >
                          <Download className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                        )}

                      {/* Keyboard Shortcuts Hint - Mobile */}
                      <div className="text-xs text-gray-400 hidden sm:block">
                        <span className="hidden md:inline">Click video for controls • </span>
                        <span>Space: Play/Pause • F: Fullscreen</span>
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
