'use client';

import React, { useState, useEffect } from 'react';
import MainLayout from '@/components/MainLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { BookOpen, Clock, Users, Search, Filter, Grid, List, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { subscribeToStories, formatReadTime } from '@/lib/content-management';
import { Story } from '@/types';
import Link from 'next/link';
import { Loading } from '@/components/ui/Loading';

export default function StoriesPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [stories, setStories] = useState<Story[]>([]);
  const [filteredStories, setFilteredStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Load stories from database
  useEffect(() => {
    const unsubscribe = subscribeToStories((data) => {
      // Filter only active stories
      const activeStories = data.filter(story => story.isActive);
      setStories(activeStories);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Filter stories based on search and genre
  useEffect(() => {
    let filtered = [...stories];

    // Search filter
    if (searchQuery.trim()) {
      const searchTerm = searchQuery.toLowerCase();
      filtered = filtered.filter(story =>
        story.title.toLowerCase().includes(searchTerm) ||
        story.content.toLowerCase().includes(searchTerm) ||
        story.author.toLowerCase().includes(searchTerm) ||
        story.genre.some(g => g.toLowerCase().includes(searchTerm))
      );
    }

    // Genre filter
    if (genreFilter !== 'all') {
      filtered = filtered.filter(story =>
        story.genre.some(g => g.toLowerCase() === genreFilter.toLowerCase())
      );
    }

    setFilteredStories(filtered);
  }, [stories, searchQuery, genreFilter]);

  // Get unique genres for filter
  const genres = Array.from(new Set(stories.flatMap(story => story.genre)));

  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="container-mobile flex items-center justify-center min-h-96">
            <div className="text-center">
              <div className="relative">
                <div className="absolute inset-0 water-ripple"></div>
                <Loading size="lg" text="Loading stories..." variant="splash" />
              </div>
            </div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="container-mobile space-y-8">
          {/* Header */}
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-primary-gradient rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen size={32} className="text-white" />
            </div>
            <h1 className="text-responsive-2xl font-bold text-gradient mb-2">
              {t('stories')}
            </h1>
            <p className="text-responsive-base text-dark-300">
              {t('readAmazingStories')}
            </p>
          </div>

          {/* Search and Filters */}
          {stories.length > 0 && (
            <div className="glass-effect rounded-lg p-4 space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" size={20} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-400 focus-ring"
                    placeholder={t('searchPlaceholder')}
                  />
                </div>
                <div className="flex gap-2">
                  <select
                    value={genreFilter}
                    onChange={(e) => setGenreFilter(e.target.value)}
                    className="bg-dark-800 border border-dark-600 rounded-lg px-4 py-3 text-dark-100"
                  >
                    <option value="all">{t('all')} {t('genres')}</option>
                    {genres.map(genre => (
                      <option key={genre} value={genre}>{genre}</option>
                    ))}
                  </select>
                  <div className="flex bg-dark-800 border border-dark-600 rounded-lg">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-3 ${viewMode === 'grid' ? 'bg-primary-500 text-white' : 'text-dark-400 hover:text-dark-100'}`}
                    >
                      <Grid size={20} />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-3 ${viewMode === 'list' ? 'bg-primary-500 text-white' : 'text-dark-400 hover:text-dark-100'}`}
                    >
                      <List size={20} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stories Grid */}
          {filteredStories.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-primary-gradient rounded-full flex items-center justify-center mx-auto mb-4">
                <BookOpen size={24} className="text-white" />
              </div>
              <h3 className="text-lg font-semibold text-dark-200 mb-2">
                {stories.length === 0 ? t('noStoriesAvailable') : t('noResultsFound')}
              </h3>
              <p className="text-dark-400 mb-4">
                {stories.length === 0 
                  ? t('willBeAddedSoon')
                  : t('tryDifferentSearch')
                }
              </p>
              {user && (
                <Link href="/admin" className="button-primary">
                  Admin Panel
                </Link>
              )}
            </div>
          ) : (
            <div className="relative">
              {/* Blurred Background Watermark - Uses first story thumbnail */}
              {filteredStories[0]?.thumbnailUrl && (
                <div 
                  className="absolute inset-0 -z-10 opacity-[0.04] pointer-events-none rounded-2xl overflow-hidden"
                  style={{
                    backgroundImage: `url(${filteredStories[0].thumbnailUrl})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                    filter: 'blur(60px) brightness(0.3) saturate(1.5)',
                    transform: 'scale(1.3)',
                  }}
                />
              )}
              
              {/* Additional gradient overlay for depth */}
              <div className="absolute inset-0 -z-10 bg-gradient-to-br from-dark-900/40 via-transparent to-dark-900/40 pointer-events-none rounded-2xl" />
              
              <div className={`relative z-0 ${viewMode === 'grid' 
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
                : 'space-y-4'
              }`}>
              {filteredStories.map((story, index) => (
                <Link key={story.id} href={`/stories/${story.id}`}>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={`glass-effect rounded-lg overflow-hidden hover:bg-dark-800/30 transition-all duration-200 group cursor-pointer ${
                      viewMode === 'list' ? 'flex' : ''
                    }`}
                  >
                  {/* Story Thumbnail */}
                  <div className={`relative ${viewMode === 'list' ? 'w-32 h-20 flex-shrink-0' : 'aspect-video'}`}>
                    {story.thumbnailUrl ? (
                      <img
                        src={story.thumbnailUrl}
                        alt={story.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          // Fallback to placeholder if image fails to load
                          e.currentTarget.style.display = 'none';
                          e.currentTarget.nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    <div className={`w-full h-full bg-dark-700 flex items-center justify-center ${story.thumbnailUrl ? 'hidden' : ''}`}>
                      <BookOpen size={32} className="text-dark-500" />
                    </div>
                    
                    {/* Story Info Overlay */}
                    <div className="absolute top-2 left-2">
                      <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">
                        STORY
                      </span>
                    </div>
                    <div className="absolute bottom-2 right-2">
                      <div className="flex items-center space-x-1 bg-black/50 rounded px-2 py-1">
                        <Clock size={12} className="text-white" />
                        <span className="text-xs text-white">{formatReadTime(story.estimatedReadTime)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Story Info */}
                  <div className={`p-4 ${viewMode === 'list' ? 'flex-1' : ''}`}>
                    <h3 className="font-semibold text-dark-100 mb-2 group-hover:text-primary-400 transition-colors duration-200 line-clamp-2">
                      {story.title}
                    </h3>
                    
                    <p className="text-sm text-dark-400 mb-3 line-clamp-3">
                      {story.content}
                    </p>
                    
                    <div className="flex items-center space-x-2 mb-3">
                      <User size={14} className="text-dark-500" />
                      <span className="text-sm text-dark-400">{story.author}</span>
                    </div>
                    
                    <div className="flex flex-wrap gap-2 mb-3">
                      {story.genre.slice(0, 3).map((g, idx) => (
                        <span key={idx} className="text-xs bg-dark-700 text-dark-300 px-2 py-1 rounded">
                          {g}
                        </span>
                      ))}
                      {story.genre.length > 3 && (
                        <span className="text-xs bg-dark-700 text-dark-300 px-2 py-1 rounded">
                          +{story.genre.length - 3}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-sm text-dark-400 mb-3">
                      <div className="flex items-center space-x-1">
                        <Users size={14} />
                        <span>{story.views.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock size={14} />
                        <span>{formatReadTime(story.estimatedReadTime)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-dark-500">
                      <span>{new Date(story.createdAt).toLocaleDateString()}</span>
                      <span>{story.language.toUpperCase()}</span>
                    </div>
                  </div>
                  </motion.div>
                </Link>
              ))}
              </div>
            </div>
          )}

          {/* Stats */}
          {stories.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="glass-effect rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-primary-400 mb-1">
                  {stories.length}
                </div>
                <div className="text-sm text-dark-400">{t('totalStories')}</div>
              </div>
              <div className="glass-effect rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-primary-400 mb-1">
                  {genres.length}
                </div>
                <div className="text-sm text-dark-400">{t('genres')}</div>
              </div>
              <div className="glass-effect rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-primary-400 mb-1">
                  {stories.reduce((sum, story) => sum + story.views, 0).toLocaleString()}
                </div>
                <div className="text-sm text-dark-400">{t('totalViews')}</div>
              </div>
            </div>
          )}
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}