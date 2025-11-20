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

  // Get Google Drive file ID and create video URL
  const fileId = extractGoogleDriveFileId(videoUrl);
  const videoSrc = fileId 
    ? `https://drive.google.com/uc?export=download&id=${fileId}`
    : videoUrl;

  // Try to play video when component mounts
  useEffect(() => {
    if (videoRef.current && useVideo && !videoError) {
      const video = videoRef.current;
      
      // Try to play the video
      const playPromise = video.play();
      
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            // Video started playing successfully
            setVideoError(false);
          })
          .catch(() => {
            // Video failed to play, fallback to image
            setVideoError(true);
            setUseVideo(false);
          });
      }
    }
  }, [useVideo, videoError]);

  // Handle video error
  const handleVideoError = () => {
    setVideoError(true);
    setUseVideo(false);
  };

  // If we have a thumbnail URL and video failed or user prefers image, show image
  if (thumbnailUrl && (!useVideo || videoError)) {
    return (
      <img
        src={thumbnailUrl}
        alt={alt}
        className={className}
        onError={(e) => {
          // If image also fails, show fallback
          e.currentTarget.style.display = 'none';
        }}
      />
    );
  }

  // Try video thumbnail first (if no thumbnailUrl or video hasn't errored)
  if (useVideo && !videoError) {
    return (
      <>
        <video
          ref={videoRef}
          src={videoSrc}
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
        />
        {/* Fallback image (hidden, loads in background) */}
        {thumbnailUrl && (
          <img
            src={thumbnailUrl}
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

