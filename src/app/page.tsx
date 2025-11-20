'use client';

import React, { useEffect, useState } from 'react';
import MainLayout from '@/components/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Play, BookOpen, Film, Tv, ChevronLeft, ChevronRight, Shield, AlertTriangle, User, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import WhatsAppButton from '@/components/ui/WhatsAppButton';
import { getMovies, getSeries, getStories } from '@/lib/content';
import { Movie, Series, Story } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { Loading } from '@/components/ui/Loading';

export default function HomePage() {
  const { user, adminUser, loading } = useAuth();
  const { t, language } = useLanguage();
  const router = useRouter();
  
  const [movies, setMovies] = useState<Movie[]>([]);
  const [series, setSeries] = useState<Series[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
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
        
        const [moviesData, seriesData, storiesData] = await Promise.all([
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
          })
        ]);
        
        console.log('Content loaded:', { 
          movies: moviesData.length, 
          series: seriesData.length, 
          stories: storiesData.length 
        });
        
        setMovies(moviesData);
        setSeries(seriesData);
        setStories(storiesData);
      } catch (error) {
        console.error('Error loading content:', error);
        // Set empty arrays as fallback
        setMovies([]);
        setSeries([]);
        setStories([]);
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

          {/* Loading sections */}
          <div className="space-y-12">
            {['movies', 'series', 'stories'].map((type, index) => (
              <section key={type} className="mb-12">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-responsive-xl font-bold text-dark-100 flex items-center">
                    {type === 'movies' && <Film size={24} className="mr-3 text-primary-400" />}
                    {type === 'series' && <Tv size={24} className="mr-3 text-primary-400" />}
                    {type === 'stories' && <BookOpen size={24} className="mr-3 text-primary-400" />}
                    {t(type)}
                  </h2>
                </div>
                <div className="flex space-x-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex-shrink-0 w-48">
                      <div className="bg-dark-800 rounded-lg aspect-[3/4] animate-pulse relative overflow-hidden">
                        <div className="absolute inset-0 water-ripple"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Loading size="md" variant="ripple" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>

          {/* Floating WhatsApp Button */}
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.8, type: "spring", stiffness: 200 }}
            className="floating-whatsapp"
          >
            <WhatsAppButton 
              variant="general" 
              size="lg"
              iconOnly={true}
              className="w-14 h-14 sm:w-16 sm:h-16"
            />
          </motion.div>
        </div>
      </MainLayout>
    );
  }

  // Don't show anything if admin user is detected (will redirect)
  if (adminUser) {
    return null;
  }

  // Horizontal scroll component
  const HorizontalScrollSection = ({ 
    title, 
    items, 
    type, 
    emptyMessage 
  }: { 
    title: string; 
    items: any[]; 
    type: 'movies' | 'series' | 'stories';
    emptyMessage: string;
  }) => {
    const scrollRef = React.useRef<HTMLDivElement>(null);
    const [isHovered, setIsHovered] = React.useState(false);
    const [isPaused, setIsPaused] = React.useState(false);

    const scroll = (direction: 'left' | 'right') => {
      if (scrollRef.current) {
        const scrollAmount = 300;
        scrollRef.current.scrollBy({
          left: direction === 'left' ? -scrollAmount : scrollAmount,
          behavior: 'smooth'
        });
      }
    };

    // Auto-scroll functionality
    React.useEffect(() => {
      if (items.length <= 3 || isHovered || isPaused) return;

      const autoScroll = () => {
        if (scrollRef.current) {
          const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
          const maxScroll = scrollWidth - clientWidth;
          
          if (scrollLeft >= maxScroll - 10) {
            // Reset to beginning
            scrollRef.current.scrollTo({
              left: 0,
              behavior: 'smooth'
            });
          } else {
            // Scroll right
            scrollRef.current.scrollBy({
              left: 300,
              behavior: 'smooth'
            });
          }
        }
      };

      const interval = setInterval(autoScroll, 3000); // Scroll every 3 seconds
      return () => clearInterval(interval);
    }, [items.length, isHovered, isPaused]);

    const getItemComponent = (item: any, index: number) => {
      const isMovie = type === 'movies';
      const isSeries = type === 'series';
      const isStory = type === 'stories';

      return (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ 
            delay: index * 0.1,
            type: "spring",
            stiffness: 100,
            damping: 15
          }}
          whileHover={{ 
            scale: 1.05,
            y: -8,
            transition: { duration: 0.2 }
          }}
          className="flex-shrink-0 w-48 mx-2"
        >
          <Link href={`/${type}/${item.id}`}>
            <div className="group cursor-pointer relative">
              {/* Glowing border effect */}
              <div className="absolute -inset-1 bg-gradient-to-r from-primary-500/20 via-purple-500/20 to-pink-500/20 rounded-xl blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              {/* Main card container */}
              <div className="relative overflow-hidden rounded-xl bg-dark-800/90 backdrop-blur-sm aspect-[3/4] mb-3 border border-dark-700/50 group-hover:border-primary-400/50 transition-all duration-300 shadow-lg group-hover:shadow-2xl group-hover:shadow-primary-500/20">
                {item.thumbnailUrl ? (
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-500/20 via-purple-500/20 to-pink-500/20 group-hover:from-primary-500/30 group-hover:via-purple-500/30 group-hover:to-pink-500/30 transition-all duration-300">
                    {isMovie && <Film size={48} className="text-primary-400 group-hover:text-primary-300 transition-colors duration-300" />}
                    {isSeries && <Tv size={48} className="text-primary-400 group-hover:text-primary-300 transition-colors duration-300" />}
                    {isStory && <BookOpen size={48} className="text-primary-400 group-hover:text-primary-300 transition-colors duration-300" />}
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
                className="text-sm font-bold text-dark-100 truncate group-hover:text-primary-300 transition-colors duration-300 drop-shadow-sm"
                whileHover={{ scale: 1.02 }}
              >
                {item.title}
              </motion.h3>
              
              {/* Description with fade effect */}
              <motion.p 
                className="text-xs text-dark-400 mt-1 line-clamp-2 group-hover:text-dark-300 transition-colors duration-300"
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
      <section className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <motion.h2 
            className="text-responsive-xl font-bold text-dark-100 flex items-center"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            {type === 'movies' && <Film size={24} className="mr-3 text-primary-400 drop-shadow-lg" />}
            {type === 'series' && <Tv size={24} className="mr-3 text-primary-400 drop-shadow-lg" />}
            {type === 'stories' && <BookOpen size={24} className="mr-3 text-primary-400 drop-shadow-lg" />}
            <span className="bg-gradient-to-r from-white via-primary-200 to-white bg-clip-text text-transparent">
              {title}
            </span>
          </motion.h2>
          <div className="flex space-x-2">
            <motion.button
              onClick={() => scroll('left')}
              whileHover={{ scale: 1.1, backgroundColor: "rgba(59, 130, 246, 0.1)" }}
              whileTap={{ scale: 0.95 }}
              className="p-3 rounded-full bg-dark-800/80 backdrop-blur-sm hover:bg-primary-500/20 text-dark-300 hover:text-primary-300 transition-all duration-300 border border-dark-700/50 hover:border-primary-400/50 shadow-lg hover:shadow-primary-500/20"
            >
              <ChevronLeft size={20} />
            </motion.button>
            <motion.button
              onClick={() => scroll('right')}
              whileHover={{ scale: 1.1, backgroundColor: "rgba(59, 130, 246, 0.1)" }}
              whileTap={{ scale: 0.95 }}
              className="p-3 rounded-full bg-dark-800/80 backdrop-blur-sm hover:bg-primary-500/20 text-dark-300 hover:text-primary-300 transition-all duration-300 border border-dark-700/50 hover:border-primary-400/50 shadow-lg hover:shadow-primary-500/20"
            >
              <ChevronRight size={20} />
            </motion.button>
          </div>
        </div>
        <div className="relative auto-scroll-container">
          <div
            ref={scrollRef}
            className={`flex overflow-x-auto smooth-scroll-container space-x-0 pb-4 ${items.length > 3 && !isPaused ? 'auto-scroll-indicator' : ''}`}
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {items.map((item, index) => getItemComponent(item, index))}
          </div>
          
          {/* Auto-scroll controls */}
          {items.length > 3 && (
            <div className="absolute top-2 right-2 flex items-center space-x-2">
              <motion.button
                onClick={() => setIsPaused(!isPaused)}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="pause-play-button p-2 rounded-full bg-dark-800/80 backdrop-blur-sm text-dark-300 hover:text-white transition-all duration-300 border border-dark-700/50 hover:border-primary-400/50 shadow-lg hover:shadow-primary-500/20"
                title={isPaused ? 'Resume auto-scroll' : 'Pause auto-scroll'}
              >
                {isPaused ? (
                  <Play size={16} className="ml-0.5" />
                ) : (
                  <div className="w-4 h-4 flex items-center justify-center">
                    <div className="w-1 h-3 bg-current rounded-sm mr-0.5"></div>
                    <div className="w-1 h-3 bg-current rounded-sm"></div>
                  </div>
                )}
              </motion.button>
            </div>
          )}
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

        {/* Adult Content Instructions - Only show if user is not verified for adult content */}
        {user && !user.isAdult && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mb-8"
          >
            <div className="glass-effect rounded-2xl overflow-hidden border border-orange-500/30 bg-gradient-to-br from-orange-500/10 via-red-500/10 to-pink-500/10 shadow-lg shadow-orange-500/10">
              {/* Header Section - Always Visible */}
              <div className="p-4 sm:p-6">
                <div className="flex items-start space-x-4">
                  {/* Icon */}
                  <div className="flex-shrink-0">
                    <div className="w-14 h-14 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
                      <Shield size={28} className="text-white" />
                    </div>
                  </div>
                  
                  {/* Main Content */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xl sm:text-2xl font-bold text-gradient mb-2">
                      {t('unlockAdultContent')}
                    </h3>
                    <p className="text-sm sm:text-base text-dark-300 mb-4 leading-relaxed">
                      {t('adultContentInstructions')}
                    </p>
                    
                    {/* CTA Button */}
                    <Link href="/profile">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white rounded-lg font-medium transition-all duration-200 shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50"
                      >
                        <User size={18} />
                        <span>{t('goToProfile')}</span>
                        <ArrowRight size={18} />
                      </motion.button>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Expandable Instructions Section */}
              <details className="border-t border-orange-500/20">
                <summary className="px-4 sm:px-6 py-4 cursor-pointer list-none">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-orange-400 flex items-center space-x-2">
                      <AlertTriangle size={16} />
                      <span>{t('howToAccessAdult')}</span>
                    </span>
                    <ChevronRight size={20} className="text-orange-400 transition-transform duration-200 details-open:rotate-90" />
                  </div>
                </summary>
                
                <div className="px-4 sm:px-6 pb-6 pt-2 space-y-4">
                  {/* Step-by-step instructions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { num: 1, text: t('step1') },
                      { num: 2, text: t('step2') },
                      { num: 3, text: t('step3') },
                      { num: 4, text: t('step4') }
                    ].map((step) => (
                      <motion.div
                        key={step.num}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: step.num * 0.1 }}
                        className="flex items-start space-x-3 p-3 bg-dark-800/50 rounded-lg border border-dark-700 hover:border-orange-500/30 transition-colors"
                      >
                        <div className="w-7 h-7 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-md">
                          {step.num}
                        </div>
                        <p className="text-sm text-dark-200 leading-relaxed pt-0.5">{step.text}</p>
                      </motion.div>
                    ))}
                  </div>
                  
                  {/* Note */}
                  <div className="mt-4 p-4 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-lg border border-yellow-500/30">
                    <div className="flex items-start space-x-2">
                      <AlertTriangle size={18} className="text-yellow-400 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-yellow-200 leading-relaxed">
                        {t('adultContentNote')}
                      </p>
                    </div>
                  </div>
                </div>
              </details>
            </div>
          </motion.section>
        )}

        {/* Movies Section */}
        <HorizontalScrollSection
          title={t('movies')}
          items={movies}
          type="movies"
          emptyMessage={t('noMoviesAvailable')}
        />

        {/* Series Section */}
        <HorizontalScrollSection
          title={t('series')}
          items={series}
          type="series"
          emptyMessage={t('noSeriesAvailable')}
        />

        {/* Stories Section */}
        <HorizontalScrollSection
          title={t('stories')}
          items={stories}
          type="stories"
          emptyMessage={t('noStoriesAvailable')}
        />

        {/* Floating WhatsApp Button */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.8, type: "spring", stiffness: 200 }}
          className="floating-whatsapp"
        >
            <WhatsAppButton 
              variant="general" 
              size="lg"
            iconOnly={true}
            className="w-14 h-14 sm:w-16 sm:h-16"
          />
        </motion.div>
      </div>
    </MainLayout>
  );
}
