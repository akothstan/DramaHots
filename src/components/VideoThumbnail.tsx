'use client';

import React, { useState, useRef, useEffect } from 'react';
import { extractGoogleDriveFileId } from '@/lib/videoUtils';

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
  const [useVideo, setUseVideo] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Determine if thumbnailUrl is actually a video URL or image URL
  const thumbnailIsVideo = thumbnailUrl ? isVideoUrl(thumbnailUrl) : false;
  const thumbnailIsImage = thumbnailUrl ? isImageUrl(thumbnailUrl) : false;

  // Get Google Drive file ID and create video URL
  const fileId = extractGoogleDriveFileId(videoUrl);
  const googleDriveVideoSrc = fileId 
    ? `https://drive.google.com/uc?export=download&id=${fileId}`
    : null;

  // Priority: 1. Google Drive video URL, 2. videoUrl if it's a direct video, 3. thumbnailUrl if it's a video
  const actualVideoSrc = googleDriveVideoSrc || 
                         (videoUrl && isVideoUrl(videoUrl) ? videoUrl : null) ||
                         (thumbnailIsVideo ? thumbnailUrl! : null);
  
  // Thumbnail image URL (only if it's actually an image)
  const actualThumbnailUrl = thumbnailIsImage ? thumbnailUrl : undefined;

  // Try to play video when component mounts
  useEffect(() => {
    if (videoRef.current && useVideo && !videoError && actualVideoSrc) {
      const video = videoRef.current;
      
      // Set video source (type is handled via <source> tag in JSX)
      video.src = actualVideoSrc;
      
      // Try to play the video
      const playPromise = video.play();
      
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            // Video started playing successfully
            setVideoError(false);
          })
          .catch((error) => {
            // Video failed to play, fallback to image
            console.log('Video play failed, falling back to image:', error);
            setVideoError(true);
            setUseVideo(false);
          });
      }
    }
  }, [useVideo, videoError, actualVideoSrc]);

  // Handle video error
  const handleVideoError = () => {
    setVideoError(true);
    setUseVideo(false);
  };

  // Try video thumbnail first (if we have a video source and video hasn't errored)
  // Always prioritize video from Google Drive URL
  if (useVideo && !videoError && actualVideoSrc) {
    const isHLS = actualVideoSrc.includes('.m3u8');
    
    return (
      <>
        <video
          ref={videoRef}
          src={actualVideoSrc}
          className={className}
          muted
          loop
          playsInline
          autoPlay
          preload="metadata"
          onError={handleVideoError}
          onLoadedData={() => {
            // Video loaded successfully
            if (videoRef.current) {
              videoRef.current.play().catch(() => {
                handleVideoError();
              });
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
        {/* Fallback image (hidden, loads in background) */}
        {actualThumbnailUrl && (
          <img
            src={actualThumbnailUrl}
            alt={alt}
            className="hidden"
            onLoad={() => {
              // Image loaded, ready as fallback
            }}
          />
        )}
      </>
    );
  }

  // If we have an image thumbnail URL and video failed, show image as fallback
  if (actualThumbnailUrl && videoError) {
    return (
      <img
        src={actualThumbnailUrl}
        alt={alt}
        className={className}
        onError={(e) => {
          // If image also fails, show fallback
          e.currentTarget.style.display = 'none';
        }}
      />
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

