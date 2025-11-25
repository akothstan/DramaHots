'use client';

import React, { useState, useRef, useEffect } from 'react';
import { extractGoogleDriveFileId } from '@/lib/videoUtils';

// Detect if device is mobile
const isMobileDevice = (): boolean => {
  if (typeof window === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || 
         window.innerWidth < 768;
};

interface VideoThumbnailProps {
  videoUrl: string;
  thumbnailUrl?: string;
  alt: string;
  className?: string;
  fallbackIcon?: React.ReactNode;
}

// Check if URL is a video URL (including M3U8/HLS)
const isVideoUrl = (url: string): boolean => {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  return lowerUrl.includes('.m3u8') || 
         lowerUrl.includes('.mp4') || 
         lowerUrl.includes('.webm') || 
         lowerUrl.includes('.mov') ||
         lowerUrl.includes('video') ||
         lowerUrl.includes('stream');
};

// Check if URL is an image URL
const isImageUrl = (url: string): boolean => {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  return lowerUrl.includes('.jpg') || 
         lowerUrl.includes('.jpeg') || 
         lowerUrl.includes('.png') || 
         lowerUrl.includes('.gif') || 
         lowerUrl.includes('.webp') ||
         lowerUrl.includes('imgur') ||
         lowerUrl.includes('ibb.co');
};

export const VideoThumbnail: React.FC<VideoThumbnailProps> = ({
  videoUrl,
  thumbnailUrl,
  alt,
  className = 'w-full h-full object-cover',
  fallbackIcon
}) => {
  const [imageError, setImageError] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Determine if thumbnailUrl is actually a video URL or image URL
  const thumbnailIsVideo = thumbnailUrl ? isVideoUrl(thumbnailUrl) : false;
  const thumbnailIsImage = thumbnailUrl ? isImageUrl(thumbnailUrl) : false;

  // Priority: Use image thumbnail if available, otherwise try video
  const actualThumbnailUrl = thumbnailIsImage ? thumbnailUrl : undefined;
  
  // Only use video if no image thumbnail is available
  const shouldUseVideo = !actualThumbnailUrl && !imageError;
  
  // Get video source - prioritize thumbnailUrl if it's a video, otherwise use videoUrl
  const actualVideoSrc = shouldUseVideo ? (
    (() => {
      // If thumbnailUrl is a video URL, use it directly
      if (thumbnailIsVideo && thumbnailUrl) {
        return thumbnailUrl;
      }
      
      // Otherwise, try to get video from videoUrl
      const fileId = extractGoogleDriveFileId(videoUrl);
      const googleDriveVideoSrc = fileId 
        ? `https://drive.google.com/uc?export=download&id=${fileId}`
        : null;
      
      return googleDriveVideoSrc || 
             (videoUrl && isVideoUrl(videoUrl) ? videoUrl : null);
    })()
  ) : null;

  // Intersection Observer for lazy loading videos (especially important on mobile)
  useEffect(() => {
    if (!shouldUseVideo || !actualVideoSrc || !videoRef.current) return;

    const video = videoRef.current;
    const isMobile = isMobileDevice();

    // For mobile devices, use Intersection Observer to only load when visible
    if (isMobile && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              // Video is visible, now load it
              if (video.src !== actualVideoSrc) {
                video.src = actualVideoSrc;
              }
              
              // Set maximum duration to 15 seconds and loop
              const handleTimeUpdate = () => {
                if (video.currentTime >= 15) {
                  video.currentTime = 0; // Reset to start for infinite loop
                }
              };
              
              // Add timeupdate listener to loop at 15 seconds
              video.addEventListener('timeupdate', handleTimeUpdate);
              
              // Try to play the video (may be blocked on mobile)
              const playPromise = video.play();
              
              if (playPromise !== undefined) {
                playPromise
                  .then(() => {
                    setVideoError(false);
                  })
                  .catch(() => {
                    // Autoplay blocked is normal on mobile - video will still be ready
                    setVideoError(false);
                  });
              }
              
              // Cleanup observer once video starts loading
              observer.unobserve(video);
            }
          });
        },
        {
          rootMargin: '50px', // Start loading slightly before visible
          threshold: 0.1 // Load when 10% visible
        }
      );

      observer.observe(video);

      return () => {
        observer.disconnect();
        video.removeEventListener('timeupdate', () => {});
      };
    } else {
      // Desktop: Load immediately but with optimized settings
      if (video.src !== actualVideoSrc) {
        video.src = actualVideoSrc;
      }
      
      const handleTimeUpdate = () => {
        if (video.currentTime >= 15) {
          video.currentTime = 0;
        }
      };
      
      video.addEventListener('timeupdate', handleTimeUpdate);
      
      const playPromise = video.play();
      
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setVideoError(false);
          })
          .catch(() => {
            setVideoError(false);
          });
      }
      
      return () => {
        video.removeEventListener('timeupdate', handleTimeUpdate);
      };
    }
  }, [shouldUseVideo, actualVideoSrc]);

  // Handle video error
  const handleVideoError = () => {
    console.error('Video failed to load:', actualVideoSrc);
    setVideoError(true);
  };

  // Handle image error
  const handleImageError = () => {
    setImageError(true);
    // Image failed, component will automatically fall back to video if available
  };

  // Priority 1: Use image thumbnail if available
  if (actualThumbnailUrl && !imageError) {
    return (
      <img
        src={actualThumbnailUrl}
        alt={alt}
        className={className}
        onError={handleImageError}
      />
    );
  }

  // Priority 2: Use video if no image is available and video source exists
  if (shouldUseVideo && actualVideoSrc) {
    const isHLS = actualVideoSrc.includes('.m3u8');
    const isMobile = isMobileDevice();
    
    return (
      <video
        ref={videoRef}
        className={className}
        muted
        loop={false}
        playsInline
        autoPlay={!isMobile} // Disable autoplay on mobile to save bandwidth
        preload={isMobile ? "none" : "metadata"} // Don't preload on mobile
        onError={handleVideoError}
        onLoadedData={() => {
          // Video loaded successfully
          if (videoRef.current && !isMobile) {
            // Only auto-play on desktop
            const video = videoRef.current;
            video.currentTime = 0;
            video.play().catch(() => {
              // Autoplay prevented is normal
            });
          }
        }}
        onCanPlay={() => {
          // Video can play
          if (videoRef.current && !videoError && !isMobile) {
            const video = videoRef.current;
            if (video.currentTime >= 15) {
              video.currentTime = 0;
            }
            video.play().catch(() => {
              // Autoplay might be blocked
            });
          }
        }}
        onTimeUpdate={(e) => {
          // Loop at 15 seconds - reset to start for infinite loop
          const video = e.currentTarget;
          if (video.currentTime >= 15) {
            video.currentTime = 0;
          }
        }}
        style={{
          pointerEvents: 'none', // Prevent video controls from showing
        }}
      >
        {isHLS && (
          <source src={actualVideoSrc} type="application/x-mpegURL" />
        )}
      </video>
    );
  }

  // Final fallback - show placeholder
  return (
    <div className={`${className} bg-dark-700 flex items-center justify-center`}>
      {fallbackIcon || (
        <div className="w-12 h-12 bg-dark-600 rounded-full flex items-center justify-center">
          <svg className="w-6 h-6 text-dark-400" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z"/>
          </svg>
        </div>
      )}
    </div>
  );
};

