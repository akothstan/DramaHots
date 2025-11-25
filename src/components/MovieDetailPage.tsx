'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Play, 
  Heart, 
  Share2, 
  Download, 
  Star, 
  Clock, 
  Calendar,
  Eye,
  ArrowLeft,
  Lock
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { getUserSubscriptionStatus, hasAccessToContent } from '@/lib/subscriptions';
import { getMovieById } from '@/lib/content';
import { Movie, SubscriptionPackage } from '@/types';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/ui/Loading';
import { UserBackButton } from '@/components/ui/BackButton';
import { GoogleDriveEmbedPlayer } from './GoogleDriveEmbedPlayer';
import { useRouter } from 'next/navigation';
import { VideoThumbnail } from './VideoThumbnail';

interface MovieDetailPageProps {
  movieId: string;
}

export const MovieDetailPage: React.FC<MovieDetailPageProps> = ({ movieId }) => {
  const { t } = useLanguage();
  const { user, refreshUserData } = useAuth();
  const router = useRouter();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const subscriptionStatus = getUserSubscriptionStatus(user);
  // Real-time access check - always validates expiry regardless of cached isActive flag
  const hasAccess = hasAccessToContent(user, movie?.requiredPackages || []);

  useEffect(() => {
    const fetchMovie = async () => {
      try {
        setLoading(true);
        setError(null);
        
        if (!movieId) {
          setError('No movie ID provided');
          return;
        }

        console.log('Fetching movie with ID:', movieId);
        const movieData = await getMovieById(movieId);
        
        if (movieData) {
          console.log('Movie loaded successfully:', movieData.title);
          setMovie(movieData);
        } else {
          console.log('Movie not found for ID:', movieId);
          setError('Movie not found');
        }
      } catch (err) {
        console.error('Error fetching movie:', err);
        setError('Failed to load movie');
      } finally {
        setLoading(false);
      }
    };

    if (movieId) {
      fetchMovie();
    }
  }, [movieId]);

  // Refresh user data when component mounts to ensure latest subscription status
  useEffect(() => {
    if (user) {
      console.log('Refreshing user data for movie access check');
      refreshUserData();
    }
  }, [user, refreshUserData]);

  // Force refresh user data every 10 seconds to catch subscription updates
  useEffect(() => {
    if (user) {
      const interval = setInterval(() => {
        console.log('Periodic user data refresh');
        refreshUserData();
      }, 10000);

      return () => clearInterval(interval);
    }
  }, [user, refreshUserData]);

  const handlePlay = async () => {
    // CRITICAL: Refresh user data before checking access to ensure we have latest subscription status
    // This catches admin removals or expirations immediately
    if (user) {
      await refreshUserData();
    }
    
    // Re-check access with fresh data - always validates expiry in real-time
    const currentAccess = hasAccessToContent(user, movie?.requiredPackages || []);
    
    if (currentAccess) {
      setShowVideoPlayer(true);
    } else {
      // Redirect to subscriptions page if user doesn't have access
      router.push('/subscriptions');
    }
  };

  const handleDownload = async () => {
    // Refresh user data before checking access
    if (user) {
      await refreshUserData();
    }
    
    // Re-check access with fresh data
    const currentAccess = hasAccessToContent(user, movie?.requiredPackages || []);
    if (!movie || !currentAccess) return;
    
    const videoUrl = movie.videoUrl || movie.googleDriveUrl || '';
    if (!videoUrl) {
      setError('No video URL available for download');
      return;
    }
    
    setIsDownloading(true);
    setError(null); // Clear any previous errors
    try {
      const response = await fetch(`/api/download?url=${encodeURIComponent(videoUrl)}&filename=${encodeURIComponent(movie.title)}.mp4`);
      
      if (response.ok) {
        // Check if the response is actually a video file
        const contentType = response.headers.get('content-type') || '';
        const contentLength = response.headers.get('content-length');
        
        if (contentType.includes('video/') || contentType.includes('application/octet-stream') || (contentLength && parseInt(contentLength) > 10000)) {
          // It's a real video file, proceed with download
          const blob = await response.blob();
          
          // Double-check blob size to ensure it's not an error message
          if (blob.size > 10000) {
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${movie.title}.mp4`;
            a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
            
            // Clean up after a delay to ensure download starts
            setTimeout(() => {
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
            }, 100);
          } else {
            // Small blob might be an error message
            const text = await blob.text();
            try {
              const errorData = JSON.parse(text);
              setError(errorData.error || errorData.message || 'Download failed. The video file may not be accessible.');
            } catch {
              setError('Download failed. The response was not a valid video file.');
            }
          }
        } else {
          // Not a video file, try to get error message from response
          const text = await response.text();
          try {
            const errorData = JSON.parse(text);
            setError(errorData.error || errorData.message || 'Download failed. The response was not a video file.');
          } catch {
            setError('Download failed. The server response was not a valid video file.');
          }
        }
      } else {
        // Try to get error details from response
        try {
          const errorData = await response.json();
        console.error('Download failed:', errorData);
          setError(errorData.error || errorData.message || `Download failed with status ${response.status}`);
        } catch {
          setError(`Download failed with status ${response.status}. Please try again later.`);
        }
      }
    } catch (error) {
      console.error('Download failed:', error);
      setError(error instanceof Error ? error.message : 'Download failed. Please check your connection and try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const extractGoogleDriveFileId = (url: string): string | null => {
    const patterns = [
      /\/file\/d\/([a-zA-Z0-9-_]+)/,
      /[?&]id=([a-zA-Z0-9-_]+)/,
      /\/d\/([a-zA-Z0-9-_]+)/,
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }
    
    return null;
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: movie?.title,
          text: movie?.description,
          url: window.location.href,
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback to copying URL to clipboard
      navigator.clipboard.writeText(window.location.href);
    }
  };

  if (loading) {
    return (
      <div className="container-mobile flex items-center justify-center min-h-96">
        <div className="relative">
          <div className="absolute inset-0 water-ripple"></div>
          <Loading size="lg" text="Loading movie..." variant="splash" />
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="container-mobile flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-red-400" />
          </div>
          <h3 className="text-lg font-semibold text-dark-200 mb-2">
            {error || 'Movie not found'}
          </h3>
          <p className="text-dark-400 mb-4">
            {error || 'The movie you are looking for does not exist.'}
          </p>
          <UserBackButton />
        </div>
      </div>
    );
  }

  return (
    <div className="container-mobile space-y-6">
      {/* Back Button */}
      <UserBackButton />

      {/* Movie Header */}
      <div className="relative">
        {/* Movie Thumbnail - Auto-playing Video Preview */}
        <div className="aspect-video w-full rounded-lg overflow-hidden bg-dark-800">
          <VideoThumbnail
            videoUrl={movie.videoUrl || movie.googleDriveUrl || ''}
            thumbnailUrl={movie.thumbnailUrl}
              alt={movie.title}
              className="w-full h-full object-cover"
            fallbackIcon={<Play size={48} className="text-dark-500" />}
            />
          
          {/* Play Button Overlay */}
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handlePlay}
              disabled={!hasAccess}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-200 ${
                hasAccess 
                  ? 'bg-primary-500 hover:bg-primary-600 text-white' 
                  : 'bg-gray-500 text-gray-300 cursor-not-allowed'
              }`}
            >
              {hasAccess ? <Play size={32} /> : <Lock size={32} />}
            </motion.button>
          </div>

          {/* Access Status */}
          {!hasAccess && (
            <div className="absolute top-4 right-4">
              <div className="bg-red-500/20 text-red-400 px-3 py-1 rounded-full text-sm font-medium">
                Subscription Required
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Movie Info */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-dark-100 mb-2">{movie.title}</h1>
          <p className="text-dark-300 leading-relaxed">{movie.description}</p>
        </div>

        {/* Movie Stats */}
        <div className="flex flex-wrap gap-4 text-sm text-dark-400">
          <div className="flex items-center gap-1">
            <Star className="w-4 h-4 text-yellow-400" />
            <span>{movie.rating || 0}/5</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            <span>{Math.floor(movie.duration / 60)}h {movie.duration % 60}m</span>
          </div>
          <div className="flex items-center gap-1">
            <Calendar className="w-4 h-4" />
            <span>{new Date(movie.releaseDate).getFullYear()}</span>
          </div>
          <div className="flex items-center gap-1">
            <Eye className="w-4 h-4" />
            <span>{movie.views.toLocaleString()} views</span>
          </div>
        </div>

        {/* Genres */}
        <div className="flex flex-wrap gap-2">
          {movie.genre.map((g, idx) => (
            <span key={idx} className="bg-primary-500/20 text-primary-400 px-3 py-1 rounded-full text-sm">
              {g}
            </span>
          ))}
        </div>

        {/* Cast & Director */}
        <div className="space-y-2">
          <div>
            <span className="text-dark-400 text-sm">Director: </span>
            <span className="text-dark-200">{movie.director}</span>
          </div>
          {movie.cast.length > 0 && (
            <div>
              <span className="text-dark-400 text-sm">Cast: </span>
              <span className="text-dark-200">{movie.cast.join(', ')}</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <Button
            onClick={handlePlay}
            disabled={!hasAccess}
            className="flex-1 bg-primary-500 hover:bg-primary-600 text-white disabled:bg-gray-500 disabled:cursor-not-allowed"
          >
            <Play className="w-4 h-4 mr-2" />
            {hasAccess ? 'Play Movie' : 'Subscribe to Play'}
          </Button>
          
          {hasAccess && (
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1"
            >
            <Button
              onClick={handleDownload}
              disabled={isDownloading}
              variant="outline"
                className={`
                  w-full relative overflow-hidden
                  bg-gradient-to-r from-primary-500 via-primary-600 to-primary-700
                  border-primary-500/50
                  text-white
                  shadow-lg shadow-primary-500/50
                  hover:shadow-xl hover:shadow-primary-500/70
                  hover:from-primary-400 hover:via-primary-500 hover:to-primary-600
                  disabled:opacity-50 disabled:cursor-not-allowed
                  transition-all duration-300
                  ${isDownloading ? 'animate-pulse' : ''}
                `}
              >
                <div className="relative z-10 flex items-center justify-center">
              {isDownloading ? (
                    <>
                      <div className="w-4 h-4 mr-2 animate-spin border-2 border-white border-t-transparent rounded-full" />
                      <span>Downloading...</span>
                    </>
              ) : (
                    <>
                      <Download className="w-4 h-4 mr-2 transition-transform hover:translate-y-[-2px]" />
                      <span>Download</span>
                    </>
                  )}
                </div>
                {/* Shine effect */}
                {!isDownloading && (
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 hover:opacity-100 hover:animate-shimmer transition-opacity duration-500" />
                )}
                {/* Ripple effect when downloading */}
                {isDownloading && (
                  <motion.div
                    className="absolute inset-0 bg-white/20"
                    initial={{ scale: 0, opacity: 0.8 }}
                    animate={{ scale: 1.5, opacity: 0 }}
                    transition={{ duration: 1, repeat: Infinity }}
                  />
                )}
            </Button>
            </motion.div>
          )}
          
          <Button
            onClick={handleShare}
            variant="outline"
            className="flex-1"
          >
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>

        {/* Subscription Required Message */}
        {!hasAccess && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-yellow-400 mt-0.5" />
              <div>
                <h4 className="font-semibold text-yellow-400 mb-1">Subscription Required</h4>
                <p className="text-yellow-300 text-sm mb-3">
                  You need a {movie.requiredPackages.join(' or ')} subscription to watch this movie.
                </p>
                <Button
                  onClick={() => router.push('/subscriptions')}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white"
                >
                  View Subscription Plans
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Video Player Modal */}
      {showVideoPlayer && movie && (
        <GoogleDriveEmbedPlayer
          isOpen={showVideoPlayer}
          onClose={() => setShowVideoPlayer(false)}
          movie={{
            id: movie.id,
            title: movie.title,
            videoUrl: movie.videoUrl,
            googleDriveUrl: movie.googleDriveUrl,
            thumbnailUrl: movie.thumbnailUrl,
            requiredPackages: movie.requiredPackages
          }}
        />
      )}
    </div>
  );
};
