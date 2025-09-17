'use client';

import React, { useState, useEffect } from 'react';
import { use } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/MainLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { 
  BookOpen, 
  Clock, 
  Users, 
  User, 
  ArrowLeft, 
  Lock, 
  Star,
  Calendar,
  Eye,
  Share2,
  Heart
} from 'lucide-react';
import { motion } from 'framer-motion';
import { getStoryById, incrementStoryViews, checkContentAccess } from '@/lib/content';
import { Story } from '@/types';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/ui/Loading';
import { UserBackButton } from '@/components/ui/BackButton';
import { getUserSubscriptionStatus, hasAccessToContent } from '@/lib/subscriptions';

interface StoryDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function StoryDetailPage({ params }: StoryDetailPageProps) {
  const { t } = useLanguage();
  const { user, refreshUserData } = useAuth();
  const router = useRouter();
  const [story, setStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [isLiked, setIsLiked] = useState(false);

  // Unwrap params
  const resolvedParams = use(params);

  const subscriptionStatus = getUserSubscriptionStatus(user);
  const hasAccess = hasAccessToContent(user, story?.requiredPackages || []);

  // Load story data
  useEffect(() => {
    const loadStory = async () => {
      try {
        setLoading(true);
        setError(null);
        
        if (!resolvedParams.id) {
          setError('No story ID provided');
          return;
        }

        console.log('Fetching story with ID:', resolvedParams.id);
        const storyData = await getStoryById(resolvedParams.id);
        
        if (storyData) {
          console.log('Story loaded successfully:', storyData.title);
          setStory(storyData);
          
          // Increment view count
          await incrementStoryViews(resolvedParams.id);
        } else {
          console.log('Story not found for ID:', resolvedParams.id);
          setError('Story not found');
        }
      } catch (err) {
        console.error('Error fetching story:', err);
        setError('Failed to load story');
      } finally {
        setLoading(false);
      }
    };

    if (resolvedParams.id) {
      loadStory();
    }
  }, [resolvedParams.id]);

  // Refresh user data when component mounts to ensure latest subscription status
  useEffect(() => {
    if (user) {
      console.log('Refreshing user data for story access check');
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

  const handleRead = () => {
    if (!hasAccess) {
      // Redirect to subscription page
      router.push('/subscriptions');
      return;
    }
    setIsReading(true);
  };

  const handleBack = () => {
    router.back();
  };

  const handleShare = async () => {
    if (navigator.share && story) {
      try {
        await navigator.share({
          title: story.title,
          text: `Check out this story: ${story.title}`,
          url: window.location.href,
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  const handleLike = () => {
    setIsLiked(!isLiked);
    // TODO: Implement actual like functionality
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="container-mobile flex items-center justify-center min-h-96">
            <div className="text-center">
              <div className="relative">
                <div className="absolute inset-0 water-ripple"></div>
                <Loading size="lg" text={t('loading')} variant="splash" />
              </div>
            </div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  if (error || !story) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="container-mobile flex items-center justify-center min-h-96">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <BookOpen size={32} className="text-red-400" />
              </div>
              <h2 className="text-xl font-semibold text-dark-200 mb-2">
                {error || t('storyNotFound')}
              </h2>
              <p className="text-dark-400 mb-6">
                {t('storyNotFoundMessage')}
              </p>
              <Button onClick={handleBack} variant="primary">
                <ArrowLeft size={16} className="mr-2" />
                {t('goBack')}
              </Button>
            </div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="container-mobile space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <UserBackButton />
            <div className="flex items-center space-x-2">
              <Button
                onClick={handleShare}
                variant="ghost"
                size="sm"
                className="text-dark-400 hover:text-dark-100"
              >
                <Share2 size={16} />
              </Button>
              <Button
                onClick={handleLike}
                variant="ghost"
                size="sm"
                className={`${isLiked ? 'text-red-400' : 'text-dark-400'} hover:text-red-400`}
              >
                <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
              </Button>
            </div>
          </div>

          {/* Story Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-effect rounded-lg overflow-hidden"
          >
            {/* Story Thumbnail */}
            <div className="relative aspect-video bg-dark-800">
              {story.thumbnailUrl ? (
                <img
                  src={story.thumbnailUrl}
                  alt={story.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-dark-700 flex items-center justify-center">
                  <BookOpen size={64} className="text-dark-500" />
                </div>
              )}
              
              {/* Story Type Badge */}
              <div className="absolute top-4 left-4">
                <span className="text-xs bg-green-500/20 text-green-400 px-3 py-1 rounded-full font-medium">
                  STORY
                </span>
              </div>

              {/* Read Time Badge */}
              <div className="absolute top-4 right-4">
                <div className="flex items-center space-x-1 bg-black/50 rounded-full px-3 py-1">
                  <Clock size={14} className="text-white" />
                  <span className="text-sm text-white">{story.estimatedReadTime} min read</span>
                </div>
              </div>

              {/* Access Control Overlay */}
              {!hasAccess && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <div className="text-center">
                    <Lock size={48} className="text-white mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-white mb-2">Premium Content</h3>
                    <p className="text-sm text-gray-300 mb-4">Subscribe to read this story</p>
                    <Button onClick={() => router.push('/subscriptions')} variant="primary">
                      View Subscriptions
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Story Info */}
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h1 className="text-2xl font-bold text-dark-100 mb-2">
                    {story.title}
                  </h1>
                  <div className="flex items-center space-x-4 text-sm text-dark-400 mb-4">
                    <div className="flex items-center space-x-1">
                      <User size={16} />
                      <span>{story.author}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Calendar size={16} />
                      <span>{new Date(story.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Eye size={16} />
                      <span>{story.views.toLocaleString()} views</span>
                    </div>
                  </div>
                </div>
                
                {/* Rating */}
                <div className="flex items-center space-x-1">
                  <Star size={16} className="text-yellow-400 fill-current" />
                  <span className="text-sm font-medium text-dark-200">{story.rating}</span>
                </div>
              </div>

              {/* Genres */}
              <div className="flex flex-wrap gap-2 mb-6">
                {story.genre.map((g, idx) => (
                  <span key={idx} className="text-xs bg-primary-500/20 text-primary-400 px-3 py-1 rounded-full">
                    {g}
                  </span>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={handleRead}
                  variant="primary"
                  size="lg"
                  className="flex-1"
                  disabled={!hasAccess}
                >
                  <BookOpen size={20} className="mr-2" />
                  {hasAccess ? t('startReading') : t('subscribeToRead')}
                </Button>
                
                {!hasAccess && (
                  <Button
                    onClick={() => router.push('/subscriptions')}
                    variant="outline"
                    size="lg"
                    className="flex-1"
                  >
                    <Lock size={20} className="mr-2" />
                    {t('viewSubscriptionPlans')}
                  </Button>
                )}
              </div>
            </div>
          </motion.div>

          {/* Subscription Required Message */}
          {!hasAccess && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4"
            >
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-yellow-400 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-yellow-400 mb-1">{t('subscriptionRequired')}</h4>
                  <p className="text-yellow-300 text-sm mb-3">
                    {t('subscribeToReadStory')}
                  </p>
                  <Button
                    onClick={() => router.push('/subscriptions')}
                    className="bg-yellow-500 hover:bg-yellow-600 text-white"
                  >
                    {t('viewSubscriptionPlans')}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Story Content */}
          {isReading && hasAccess && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-lg p-6"
            >
              <div className="prose prose-invert max-w-none">
                <h2 className="text-xl font-semibold text-dark-100 mb-4">{t('storyContent')}</h2>
                <div className="text-dark-200 leading-relaxed whitespace-pre-wrap">
                  {story.content}
                </div>
              </div>
            </motion.div>
          )}

          {/* Story Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="glass-effect rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-primary-400 mb-1">
                {story.estimatedReadTime}
              </div>
              <div className="text-sm text-dark-400">{t('minutes')}</div>
            </div>
            <div className="glass-effect rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-primary-400 mb-1">
                {story.views.toLocaleString()}
              </div>
              <div className="text-sm text-dark-400">{t('views')}</div>
            </div>
            <div className="glass-effect rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-primary-400 mb-1">
                {story.rating}
              </div>
              <div className="text-sm text-dark-400">{t('rating')}</div>
            </div>
            <div className="glass-effect rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-primary-400 mb-1">
                {story.genre.length}
              </div>
              <div className="text-sm text-dark-400">{t('genres')}</div>
            </div>
          </div>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
