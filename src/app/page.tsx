'use client';

import React, { useEffect, useState, Suspense } from 'react';
import MainLayout from '@/components/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Play, BookOpen, Film, Tv, ChevronLeft, ChevronRight, Gamepad2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { getMovies, getSeries, getStories } from '@/lib/content';
import { getActiveGames } from '@/lib/games';
import { Movie, Series, Story, Game } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { Loading } from '@/components/ui/Loading';
import { VideoThumbnail } from '@/components/VideoThumbnail';

function HomePageContent() {
  const { user, adminUser, loading } = useAuth();
  const { t, language } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Get selected category from URL, default to 'movies'
  const selectedCategory = (searchParams?.get('category') || 'movies') as 'movies' | 'series' | 'stories' | 'games';
  
  const [movies, setMovies] = useState<Movie[]>([]);
  const [series, setSeries] = useState<Series[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [contentLoading, setContentLoading] = useState(true);

  // Redirect admin users to admin panel
  useEffect(() => {
    if (!loading && adminUser) {
      router.push('/admin');
    }
  }, [adminUser, loading, router]);

  // Load content from database
  useEffect(() => {
    const loadContent = async () => {
      try {
        setContentLoading(true);
        console.log('Loading content from Firebase...');
        
        const [moviesData, seriesData, storiesData, gamesResult] = await Promise.all([
          getMovies(false).catch(err => {
            console.error('Error loading movies:', err);
            return [];
          }),
          getSeries(false).catch(err => {
            console.error('Error loading series:', err);
            return [];
          }),
          getStories(false).catch(err => {
            console.error('Error loading stories:', err);
            return [];
          }),
          getActiveGames().catch(err => {
            console.error('Error loading games:', err);
            return { success: false, data: [] };
          })
        ]);
        
        const gamesData = gamesResult.success ? gamesResult.data : [];
        
        console.log('Content loaded:', { 
          movies: moviesData.length, 
          series: seriesData.length, 
          stories: storiesData.length,
          games: gamesData.length
        });
        
        setMovies(moviesData);
        setSeries(seriesData);
        setStories(storiesData);
        setGames(gamesData);
      } catch (error) {
        console.error('Error loading content:', error);
        // Set empty arrays as fallback
        setMovies([]);
        setSeries([]);
        setStories([]);
        setGames([]);
      } finally {
        setContentLoading(false);
      }
    };

    if (!loading && !adminUser) {
      loadContent();
    }
  }, [loading, adminUser]);

  if (loading) {
    return (
      <MainLayout>
        <div className="container-mobile flex items-center justify-center min-h-96">
          <div className="text-center">
            <div className="relative">
              <div className="absolute inset-0 water-ripple"></div>
              <Loading size="lg" text="Preparing your experience..." variant="splash" />
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Show content even if still loading (with loading states)
  if (contentLoading) {
    return (
      <MainLayout>
        <div className="container-mobile pb-20">
          {/* Welcome Section */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center py-8 mb-8"
          >
            <h1 className="text-responsive-2xl font-bold text-gradient mb-4">
              {t('welcomeToRahaPremium')}
            </h1>
            <p className="text-responsive-base text-dark-300 max-w-2xl mx-auto">
              {t('enjoyHighQualityContent')}
            </p>
          </motion.section>

          {/* Loading section for selected category only */}
          <section className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-responsive-xl font-bold text-dark-100 flex items-center">
                {selectedCategory === 'movies' && <Film size={24} className="mr-3 text-primary-400" />}
                {selectedCategory === 'series' && <Tv size={24} className="mr-3 text-primary-400" />}
                {selectedCategory === 'stories' && <BookOpen size={24} className="mr-3 text-primary-400" />}
                {selectedCategory === 'games' && <Gamepad2 size={24} className="mr-3 text-primary-400" />}
                {t(selectedCategory)}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="w-full">
                  <div className="bg-dark-800 rounded-lg aspect-video animate-pulse relative overflow-hidden">
                    <div className="absolute inset-0 water-ripple"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Loading size="md" variant="ripple" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

        </div>
      </MainLayout>
    );
  }

  // Don't show anything if admin user is detected (will redirect)
  if (adminUser) {
    return null;
  }

  // Vertical grid component for category display
  const VerticalGridSection = ({ 
    title, 
    items, 
    type, 
    emptyMessage 
  }: { 
    title: string; 
    items: any[]; 
    type: 'movies' | 'series' | 'stories' | 'games';
    emptyMessage: string;
  }) => {

    const getItemComponent = (item: any, index: number) => {
      const isMovie = type === 'movies';
      const isSeries = type === 'series';
      const isStory = type === 'stories';
      const isGame = type === 'games';

      return (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ 
            delay: index * 0.03,
            type: "spring",
            stiffness: 120,
            damping: 12
          }}
          whileHover={{ 
            scale: 1.05,
            y: -8,
            transition: { 
              duration: 0.3,
              type: "spring",
              stiffness: 300,
              damping: 20
            }
          }}
          className="w-full"
        >
          <Link href={isGame ? `/games/${item.id}` : `/${type}/${item.id}`}>
            <div className="group cursor-pointer relative">
              {/* Glowing border effect */}
              <div className="absolute -inset-1 bg-gradient-to-r from-primary-500/20 via-purple-500/20 to-pink-500/20 rounded-xl blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              {/* Main card container */}
              <div className="relative overflow-hidden rounded-2xl bg-dark-800/90 backdrop-blur-md aspect-video mb-3 border-2 border-dark-700/50 group-hover:border-primary-400/70 transition-all duration-500 shadow-2xl group-hover:shadow-[0_20px_60px_rgba(59,130,246,0.4)] transform-gpu">
                {/* Video thumbnail or image */}
                {type === 'movies' || type === 'series' ? (
                  <VideoThumbnail
                    videoUrl={item.videoUrl || item.googleDriveUrl || ''}
                    thumbnailUrl={item.thumbnailUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.1] transition-transform duration-700 ease-out"
                    fallbackIcon={
                      isMovie ? <Film size={48} className="text-primary-400" /> : 
                      isSeries ? <Tv size={48} className="text-primary-400" /> : 
                      <Play size={48} className="text-primary-400" />
                    }
                  />
                ) : item.thumbnailUrl ? (
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.1] transition-transform duration-700 ease-out"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-500/20 via-purple-500/20 to-pink-500/20 group-hover:from-primary-500/30 group-hover:via-purple-500/30 group-hover:to-pink-500/30 transition-all duration-500">
                    {isMovie && <Film size={48} className="text-primary-400 group-hover:text-primary-300 transition-colors duration-300" />}
                    {isSeries && <Tv size={48} className="text-primary-400 group-hover:text-primary-300 transition-colors duration-300" />}
                    {isStory && <BookOpen size={48} className="text-primary-400 group-hover:text-primary-300 transition-colors duration-300" />}
                    {isGame && <Gamepad2 size={48} className="text-primary-400 group-hover:text-primary-300 transition-colors duration-300" />}
                  </div>
                )}
                
                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                
                {/* Play button overlay */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.div 
                    initial={{ scale: 0, opacity: 0 }}
                    whileHover={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/30 shadow-lg"
                  >
                    <Play size={28} className="text-white ml-1" />
                  </motion.div>
                </div>
                
                {/* Shine effect */}
                <div className="absolute inset-0 -top-2 -left-2 w-8 h-8 bg-white/20 rounded-full blur-xl opacity-0 group-hover:opacity-100 group-hover:animate-pulse transition-opacity duration-300"></div>
              </div>
              
              {/* Title with glow effect */}
              <motion.h3 
                className="text-base font-bold text-dark-100 truncate group-hover:text-primary-300 transition-colors duration-300 drop-shadow-sm"
                whileHover={{ scale: 1.02 }}
              >
                {item.title}
              </motion.h3>
              
              {/* Description with fade effect */}
              <motion.p 
                className="text-sm text-dark-400 mt-1 line-clamp-2 group-hover:text-dark-300 transition-colors duration-300"
                whileHover={{ scale: 1.01 }}
              >
                {item.description || item.content?.substring(0, 100) + '...'}
              </motion.p>
            </div>
          </Link>
        </motion.div>
      );
    };

    if (items.length === 0) {
      return (
        <section className="mb-12">
          <h2 className="text-responsive-xl font-bold text-dark-100 mb-6 flex items-center">
            {type === 'movies' && <Film size={24} className="mr-3 text-primary-400" />}
            {type === 'series' && <Tv size={24} className="mr-3 text-primary-400" />}
            {type === 'stories' && <BookOpen size={24} className="mr-3 text-primary-400" />}
            {type === 'games' && <Gamepad2 size={24} className="mr-3 text-primary-400" />}
            {title}
          </h2>
          <div className="text-center py-12">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="w-16 h-16 bg-primary-gradient rounded-full flex items-center justify-center mx-auto mb-4"
            >
              {type === 'movies' && <Film size={24} className="text-white" />}
              {type === 'series' && <Tv size={24} className="text-white" />}
              {type === 'stories' && <BookOpen size={24} className="text-white" />}
              {type === 'games' && <Gamepad2 size={24} className="text-white" />}
            </motion.div>
            <motion.h3
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-lg font-semibold text-dark-200 mb-2"
            >
              {emptyMessage}
            </motion.h3>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-dark-400"
            >
              {t('willBeAddedSoon')}
            </motion.p>
          </div>
        </section>
      );
    }

    return (
      <section className="mb-8">
        <motion.h2 
          className="text-responsive-xl font-bold text-dark-100 mb-6 flex items-center"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {type === 'movies' && <Film size={24} className="mr-3 text-primary-400 drop-shadow-lg" />}
          {type === 'series' && <Tv size={24} className="mr-3 text-primary-400 drop-shadow-lg" />}
          {type === 'stories' && <BookOpen size={24} className="mr-3 text-primary-400 drop-shadow-lg" />}
          {type === 'games' && <Gamepad2 size={24} className="mr-3 text-primary-400 drop-shadow-lg" />}
          <span className="bg-gradient-to-r from-white via-primary-200 to-white bg-clip-text text-transparent">
            {title}
          </span>
        </motion.h2>
        
        {/* Vertical Grid Layout */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item, index) => getItemComponent(item, index))}
        </div>
      </section>
    );
  };

  return (
    <MainLayout>
      <div className="container-mobile pb-20">
        {/* Welcome Section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center py-8 mb-8"
        >
          <h1 className="text-responsive-2xl font-bold text-gradient mb-4">
            {t('welcomeToRahaPremium')}
          </h1>
          <p className="text-responsive-base text-dark-300 max-w-2xl mx-auto">
            {t('enjoyHighQualityContent')}
          </p>
        </motion.section>


        {/* Show only selected category */}
        {selectedCategory === 'movies' && (
          <VerticalGridSection
            title={t('movies')}
            items={movies}
            type="movies"
            emptyMessage={t('noMoviesAvailable')}
          />
        )}

        {selectedCategory === 'series' && (
          <VerticalGridSection
            title={t('series')}
            items={series}
            type="series"
            emptyMessage={t('noSeriesAvailable')}
          />
        )}

        {selectedCategory === 'stories' && (
          <VerticalGridSection
            title={t('stories')}
            items={stories}
            type="stories"
            emptyMessage={t('noStoriesAvailable')}
          />
        )}

        {selectedCategory === 'games' && (
          <VerticalGridSection
            title={t('games')}
            items={games}
            type="games"
            emptyMessage={t('noGamesAvailable') || 'No games available'}
          />
        )}

      </div>
    </MainLayout>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={
      <MainLayout>
        <div className="container-mobile flex items-center justify-center min-h-96">
          <Loading size="lg" text="Loading..." />
        </div>
      </MainLayout>
    }>
      <HomePageContent />
    </Suspense>
  );
}
