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
          {/* Clean Welcome Section */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center py-6 sm:py-8 mb-6 sm:mb-8"
          >
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-dark-100 mb-2 sm:mb-3">
              {t('welcomeToRahaPremium')}
            </h1>
            <p className="text-sm sm:text-base text-dark-300 max-w-2xl mx-auto">
              {t('enjoyHighQualityContent')}
            </p>
          </motion.section>

          {/* Loading section - Clean DramaBox style */}
          <section className="mb-8 sm:mb-10">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mb-5 sm:mb-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-dark-100 flex items-center">
                  {selectedCategory === 'movies' && <Film size={20} className="mr-2 text-primary-400 sm:hidden" />}
                  {selectedCategory === 'series' && <Tv size={20} className="mr-2 text-primary-400 sm:hidden" />}
                  {selectedCategory === 'stories' && <BookOpen size={20} className="mr-2 text-primary-400 sm:hidden" />}
                  {selectedCategory === 'games' && <Gamepad2 size={20} className="mr-2 text-primary-400 sm:hidden" />}
                  {selectedCategory === 'movies' && <Film size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
                  {selectedCategory === 'series' && <Tv size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
                  {selectedCategory === 'stories' && <BookOpen size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
                  {selectedCategory === 'games' && <Gamepad2 size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
                {t(selectedCategory)}
                  </h2>
                </div>
            </motion.div>
            
            <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="w-full">
                  <div className="bg-dark-800 rounded-lg sm:rounded-xl aspect-[2/3] border border-dark-700/50 animate-pulse">
                    <div className="w-full h-full flex items-center justify-center">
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
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ 
            delay: index * 0.05,
            duration: 0.3
          }}
          whileHover={{ 
            y: -4,
            transition: { 
              duration: 0.2
            }
          }}
          whileTap={{ scale: 0.98 }}
          className="w-full"
        >
          <Link href={isGame ? `/games/${item.id}` : `/${type}/${item.id}`}>
            <div className="group cursor-pointer relative">
              {/* Clean DramaBox-style card container */}
              <div className="relative overflow-hidden rounded-lg sm:rounded-xl bg-dark-800 aspect-[2/3] mb-2 sm:mb-3 border border-dark-700/50 group-hover:border-primary-400/50 transition-all duration-300 shadow-md group-hover:shadow-lg transform-gpu">
                {/* Video thumbnail or image - clean and simple */}
                {type === 'movies' || type === 'series' ? (
                  <VideoThumbnail
                    videoUrl={item.videoUrl || item.googleDriveUrl || ''}
                    thumbnailUrl={item.thumbnailUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
                    fallbackIcon={
                      isMovie ? <Film size={32} className="text-primary-400" /> : 
                      isSeries ? <Tv size={32} className="text-primary-400" /> : 
                      <Play size={32} className="text-primary-400" />
                    }
                  />
                ) : item.thumbnailUrl ? (
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-dark-700/50">
                    {isMovie && <Film size={32} className="text-primary-400" />}
                    {isSeries && <Tv size={32} className="text-primary-400" />}
                    {isStory && <BookOpen size={32} className="text-primary-400" />}
                    {isGame && <Gamepad2 size={32} className="text-primary-400" />}
                  </div>
                )}
                
                {/* Subtle gradient overlay on hover */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                
                {/* Clean play button overlay */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    whileHover={{ scale: 1, opacity: 1 }}
                    whileTap={{ scale: 0.9 }}
                    transition={{ duration: 0.2 }}
                    className="w-12 h-12 sm:w-14 sm:h-14 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/30"
                  >
                    <Play size={20} className="text-white ml-1" />
                  </motion.div>
                </div>
              </div>
              
              {/* Title - clean and simple */}
              <div className="mt-2 px-0.5">
                <h3 className="text-xs sm:text-sm font-semibold text-dark-100 truncate group-hover:text-primary-400 transition-colors duration-300">
                {item.title}
                </h3>
                {/* Rating badge - if available */}
                {item.rating && (
                  <div className="flex items-center mt-1">
                    <span className="text-[10px] sm:text-xs text-primary-400 font-medium">⭐ {item.rating}</span>
                  </div>
                )}
              </div>
            </div>
          </Link>
        </motion.div>
      );
    };

    if (items.length === 0) {
      return (
        <section className="mb-8 sm:mb-10">
          {/* Clean section header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-5 sm:mb-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-dark-100 flex items-center">
                {type === 'movies' && <Film size={20} className="mr-2 text-primary-400 sm:hidden" />}
                {type === 'series' && <Tv size={20} className="mr-2 text-primary-400 sm:hidden" />}
                {type === 'stories' && <BookOpen size={20} className="mr-2 text-primary-400 sm:hidden" />}
                {type === 'games' && <Gamepad2 size={20} className="mr-2 text-primary-400 sm:hidden" />}
                {type === 'movies' && <Film size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
                {type === 'series' && <Tv size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
                {type === 'stories' && <BookOpen size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
                {type === 'games' && <Gamepad2 size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
            {title}
          </h2>
            </div>
          </motion.div>
          
          {/* Clean empty state */}
          <div className="text-center py-12 sm:py-16">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.3 }}
              className="w-16 h-16 sm:w-20 sm:h-20 bg-dark-800 rounded-xl flex items-center justify-center mx-auto mb-4 border border-dark-700/50"
            >
              {type === 'movies' && <Film size={32} className="text-primary-400" />}
              {type === 'series' && <Tv size={32} className="text-primary-400" />}
              {type === 'stories' && <BookOpen size={32} className="text-primary-400" />}
              {type === 'games' && <Gamepad2 size={32} className="text-primary-400" />}
            </motion.div>
            <motion.h3
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-base sm:text-lg font-semibold text-dark-100 mb-2"
            >
              {emptyMessage}
            </motion.h3>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-sm sm:text-base text-dark-400"
            >
              {t('willBeAddedSoon')}
            </motion.p>
          </div>
        </section>
      );
    }

    return (
      <section className="mb-8 sm:mb-10">
          {/* Clean DramaBox-style section header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-5 sm:mb-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-dark-100 flex items-center">
                {type === 'movies' && <Film size={20} className="mr-2 text-primary-400 sm:hidden" />}
                {type === 'series' && <Tv size={20} className="mr-2 text-primary-400 sm:hidden" />}
                {type === 'stories' && <BookOpen size={20} className="mr-2 text-primary-400 sm:hidden" />}
                {type === 'games' && <Gamepad2 size={20} className="mr-2 text-primary-400 sm:hidden" />}
                {type === 'movies' && <Film size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
                {type === 'series' && <Tv size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
                {type === 'stories' && <BookOpen size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
                {type === 'games' && <Gamepad2 size={24} className="mr-2.5 text-primary-400 hidden sm:block" />}
              {title}
              </h2>
              <span className="text-xs sm:text-sm text-dark-400 font-medium">
                {items.length}
            </span>
            </div>
          </motion.div>
        
        {/* Clean grid layout - DramaBox style */}
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
          {items.map((item, index) => getItemComponent(item, index))}
        </div>
        </section>
    );
  };

  return (
    <MainLayout>
      <div className="container-mobile pb-20">
        {/* Clean DramaBox-style Welcome Section */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center py-6 sm:py-8 mb-6 sm:mb-8"
        >
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-dark-100 mb-2 sm:mb-3">
            {t('welcomeToRahaPremium')}
          </h1>
          <p className="text-sm sm:text-base text-dark-300 max-w-2xl mx-auto">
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
