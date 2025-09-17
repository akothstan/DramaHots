'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ExternalLink,
  AlertCircle,
  RotateCcw,
  Loader,
  CheckCircle,
  Youtube,
  Globe,
  Download,
  SkipBack,
  SkipForward,
  Settings
} from 'lucide-react';
import { extractGoogleDriveFileId } from '@/lib/videoUtils';
import { useAuth } from '@/contexts/AuthContext';
import { watchHistoryService } from '@/lib/userFeatures';
import { Loading } from '@/components/ui/Loading';

interface UniversalVideoPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  movie: {
    id: string;
    title: string;
    googleDriveUrl: string;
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
  const [currentMethod, setCurrentMethod] = useState<'embed' | 'direct' | 'preview'>('embed');
  const [showControls, setShowControls] = useState(true);
  const [watchStartTime, setWatchStartTime] = useState<Date | null>(null);
  const [lastProgressUpdate, setLastProgressUpdate] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  
  // Enhanced video controls state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [quality, setQuality] = useState('HD');
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout>();
  const progressUpdateRef = useRef<NodeJS.Timeout>();

  const qualities = ['SD', 'HD', 'FHD', '4K'];

  // Get Google Drive file ID
  const fileId = extractGoogleDriveFileId(movie.googleDriveUrl);

  // Generate different URL formats
  const getVideoUrls = () => {
    if (!fileId) {
      return {
        embed: '',
        direct: '',
        preview: ''
      };
    }
    
    return {
      embed: `https://drive.google.com/file/d/${fileId}/preview`,
      direct: `https://drive.google.com/uc?export=download&id=${fileId}`,
      preview: `https://drive.google.com/file/d/${fileId}/view?usp=sharing`
    };
  };

  const urls = getVideoUrls();

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      setError(null);
      setCurrentMethod('direct'); // Try direct video first for better controls
      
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
    // Try next method
    if (currentMethod === 'embed') {
      setCurrentMethod('direct');
      setIsLoading(true);
    } else if (currentMethod === 'direct') {
      setCurrentMethod('preview');
      setIsLoading(true);
    } else {
      setIsLoading(false);
      setError('Unable to load video. Google Drive may be blocking access or the video format is not supported.');
    }
  };

  const handleExternalOpen = () => {
    window.open(movie.googleDriveUrl, '_blank');
  };

  const handleDownload = async () => {
    if (!fileId) return;
    
    setIsDownloading(true);
    try {
      const response = await fetch(`/api/download?url=${encodeURIComponent(movie.googleDriveUrl)}&filename=${encodeURIComponent(movie.title)}.mp4`);
      
      if (response.ok) {
        // Check if the response is actually a video file
        const contentType = response.headers.get('content-type') || '';
        const contentLength = response.headers.get('content-length');
        
        if (contentType.includes('video/') || (contentLength && parseInt(contentLength) > 10000)) {
          // It's a real video file, proceed with download
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${movie.title}.mp4`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        } else {
          // Not a video file, try fallback
          throw new Error('Response is not a video file');
        }
      } else {
        // Try to get error details from response
        const errorData = await response.json().catch(() => ({}));
        console.error('Download failed:', errorData);
        
        // Use fallback URL from response if available
        const fallbackUrl = errorData.fallbackUrl || `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`;
        window.open(fallbackUrl, '_blank');
      }
    } catch (error) {
      console.error('Download failed:', error);
      // Fallback to direct Google Drive download
      const fallbackUrl = `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`;
      window.open(fallbackUrl, '_blank');
    } finally {
      setIsDownloading(false);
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

  // Video event listeners
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
      setIsVideoLoaded(true);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
    };

    const handleEnded = () => {
      setIsPlaying(false);
    };

    const handlePlay = () => {
      setIsPlaying(true);
    };

    const handlePause = () => {
      setIsPlaying(false);
    };

    const handleVolumeChange = () => {
      setVolume(video.volume);
      setIsMuted(video.muted);
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('volumechange', handleVolumeChange);

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('volumechange', handleVolumeChange);
    };
  }, []);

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
    setCurrentMethod('embed');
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

  // Enhanced video control functions
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
    setIsPlaying(!isPlaying);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;

    const newTime = parseFloat(e.target.value);
    video.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;

    const newVolume = parseFloat(e.target.value);
    video.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const skipTime = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = Math.max(0, Math.min(duration, video.currentTime + seconds));
  };

  const formatTime = (time: number): string => {
    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = Math.floor(time % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getCurrentUrl = () => {
    switch (currentMethod) {
      case 'embed':
        return urls.embed;
      case 'direct':
        return urls.direct;
      case 'preview':
        return urls.preview;
      default:
        return urls.embed;
    }
  };

  const getMethodName = () => {
    switch (currentMethod) {
      case 'embed':
        return 'Google Drive Embed';
      case 'direct':
        return 'Direct Download';
      case 'preview':
        return 'Preview Mode';
      default:
        return 'Unknown';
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
          {/* Loading State */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/80">
              <div className="text-center text-white">
                <div className="relative">
                  <div className="absolute inset-0 water-ripple"></div>
                  <Loading size="lg" text="Loading video..." variant="splash" />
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
                    <li>• Open the video directly in Google Drive</li>
                    <li>• Upload video to YouTube (unlisted) for better compatibility</li>
                    <li>• Use a personal Google Drive account instead of organization account</li>
                    <li>• Check if the video file is in MP4 format</li>
                    <li>• Try using a different browser or incognito mode</li>
                    <li>• Try switching to a different video player option</li>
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
                    Open in Google Drive
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Video Content */}
          {!error && (
            <div className="relative w-full h-full">
              {/* Try HTML5 video first for direct URLs */}
              {currentMethod === 'direct' && (
                <video
                  ref={videoRef}
                  className="w-full h-full object-contain"
                  src={urls.direct}
                  playsInline
                  preload="metadata"
                  onClick={togglePlay}
                  onLoadStart={() => setIsLoading(true)}
                  onCanPlay={() => {
                    setIsLoading(false);
                    handleIframeLoad();
                  }}
                  onError={() => {
                    // Fallback to iframe if video fails
                    setCurrentMethod('embed');
                    setIsLoading(true);
                  }}
                />
              )}
              
              {/* Fallback to iframe for embed/preview methods */}
              {(currentMethod === 'embed' || currentMethod === 'preview') && (
              <iframe
                src={getCurrentUrl()}
                className="w-full h-full"
                frameBorder="0"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                onLoad={handleIframeLoad}
                onError={handleIframeError}
                title={movie.title}
              />
              )}
            </div>
          )}

          {/* Play Button Overlay for Video */}
          {currentMethod === 'direct' && !isPlaying && !isLoading && isVideoLoaded && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 flex items-center justify-center z-20"
            >
              <button
                onClick={togglePlay}
                className="w-20 h-20 bg-primary-gradient rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform duration-200"
              >
                <Play size={32} className="text-white ml-1" />
              </button>
            </motion.div>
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
                    <div>
                      <h2 className="text-xl font-bold text-white">{movie.title}</h2>
                      <p className="text-sm text-gray-300">{getMethodName()}</p>
                    </div>
                    <button
                      onClick={handleClose}
                      className="p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                {/* Bottom Controls */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 pointer-events-auto">
                  {/* Progress Bar - Only for direct video */}
                  {currentMethod === 'direct' && isVideoLoaded && (
                    <div className="mb-4">
                      <input
                        type="range"
                        min="0"
                        max={duration || 0}
                        value={currentTime}
                        onChange={handleSeek}
                        className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
                        style={{
                          background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${(currentTime / duration) * 100}%, rgba(255,255,255,0.2) ${(currentTime / duration) * 100}%, rgba(255,255,255,0.2) 100%)`
                        }}
                      />
                    </div>
                  )}

                  {/* Control Buttons */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      {/* Play/Pause - Only for direct video */}
                      {currentMethod === 'direct' && (
                        <button
                          onClick={togglePlay}
                          className="text-white hover:text-primary-400 transition-colors duration-200"
                        >
                          {isPlaying ? <Pause size={24} /> : <Play size={24} />}
                        </button>
                      )}

                      {/* Skip Buttons - Only for direct video */}
                      {currentMethod === 'direct' && (
                        <>
                          <button
                            onClick={() => skipTime(-10)}
                            className="text-white hover:text-primary-400 transition-colors duration-200"
                            title="Skip back 10s"
                          >
                            <SkipBack size={20} />
                          </button>
                          <button
                            onClick={() => skipTime(10)}
                            className="text-white hover:text-primary-400 transition-colors duration-200"
                            title="Skip forward 10s"
                          >
                            <SkipForward size={20} />
                          </button>
                        </>
                      )}

                      {/* Volume Control - Only for direct video */}
                      {currentMethod === 'direct' && (
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={toggleMute}
                            className="text-white hover:text-primary-400 transition-colors duration-200"
                            title="Mute/Unmute"
                          >
                            {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
                          </button>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={isMuted ? 0 : volume}
                            onChange={handleVolumeChange}
                            className="w-20 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer hidden sm:block"
                            title="Volume"
                          />
                        </div>
                      )}

                      {/* Time Display - Only for direct video */}
                      {currentMethod === 'direct' && isVideoLoaded && (
                        <div className="text-white text-sm font-mono">
                          {formatTime(currentTime)} / {formatTime(duration)}
                        </div>
                      )}

                      {/* Download Button */}
                      <button
                        onClick={handleDownload}
                        disabled={isDownloading}
                        className="p-2 text-white hover:text-primary-400 transition-colors disabled:opacity-50"
                        title="Download Video"
                      >
                        {isDownloading ? (
                          <Loader className="w-5 h-5 animate-spin" />
                        ) : (
                          <Download className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center space-x-4">
                      {/* Quality Settings - Only for direct video */}
                      {currentMethod === 'direct' && (
                        <div className="relative">
                          <button
                            onClick={() => setShowQualityMenu(!showQualityMenu)}
                            className="text-white hover:text-primary-400 transition-colors duration-200 flex items-center space-x-1"
                            title="Quality Settings"
                          >
                            <Settings size={20} />
                            <span className="text-sm hidden sm:inline">{quality}</span>
                          </button>

                          {showQualityMenu && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="absolute bottom-full right-0 mb-2 bg-black/90 rounded-lg p-2 min-w-20"
                            >
                              {qualities.map((q) => (
                                <button
                                  key={q}
                                  onClick={() => {
                                    setQuality(q);
                                    setShowQualityMenu(false);
                                  }}
                                  className={`block w-full text-left px-3 py-1 rounded text-sm transition-colors duration-200 ${
                                    quality === q 
                                      ? 'text-primary-400 bg-primary-500/20' 
                                      : 'text-white hover:text-primary-400'
                                  }`}
                                >
                                  {q}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </div>
                      )}

                      {/* External Link */}
                      <button
                        onClick={handleExternalOpen}
                        className="p-2 text-white hover:text-primary-400 transition-colors"
                        title="Open in Google Drive"
                      >
                        <ExternalLink className="w-5 h-5" />
                      </button>

                      {/* Fullscreen */}
                      <button
                        onClick={toggleFullscreen}
                        className="p-2 text-white hover:text-primary-400 transition-colors"
                        title="Fullscreen"
                      >
                        {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                      </button>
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
