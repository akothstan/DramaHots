'use client';

import React, { useEffect, useState } from 'react';
import MainLayout from '@/components/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Play, BookOpen, Film, Tv, ChevronLeft, ChevronRight, Gamepad2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getMovies, getSeries, getStories } from '@/lib/content';
import { getActiveGames } from '@/lib/games';
import { Movie, Series, Story, Game } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { Loading } from '@/components/ui/Loading';
import { VideoThumbnail } from '@/components/VideoThumbnail';

export default function HomePage() {
  const { user, adminUser, loading } = useAuth();
  const { t, language } = useLanguage();
  const router = useRouter();
  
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

        </div>
      </MainLayout>
    );
  }

  // Don't show anything if admin user is detected (will redirect)
  if (adminUser) {
    return null;
  }

  // Horizontal scroll component with infinite scrolling
  const HorizontalScrollSection = ({ 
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
    const scrollRef = React.useRef<HTMLDivElement>(null);
    const [isHovered, setIsHovered] = React.useState(false);
    const [isPaused, setIsPaused] = React.useState(false);
    const [scrollDirection, setScrollDirection] = React.useState<'left' | 'right'>('right');
    const [isScrolling, setIsScrolling] = React.useState(false);

    // Duplicate items for infinite scroll (3 copies for seamless loop)
    const duplicatedItems = React.useMemo(() => {
      if (items.length === 0) return [];
      return [...items, ...items, ...items];
    }, [items]);

    const scroll = (direction: 'left' | 'right') => {
      if (scrollRef.current && !isScrolling) {
        setIsScrolling(true);
        const scrollAmount = 256; // Card width + gap for smooth transition (w-48 + mx-4 + gap-6 = 192 + 32 + 24 = 248px, rounded to 256)
        scrollRef.current.scrollBy({
          left: direction === 'left' ? -scrollAmount : scrollAmount,
          behavior: 'smooth'
        });
        setTimeout(() => setIsScrolling(false), 500);
      }
    };

    // Infinite scroll reset handler
    React.useEffect(() => {
      const container = scrollRef.current;
      if (!container || items.length === 0) return;

      const handleScroll = () => {
        if (!container) return;
        
        const { scrollLeft, scrollWidth, clientWidth } = container;
        const itemWidth = 256; // w-48 + mx-4 + gap-6 = 192px + 32px + 24px = 248px (rounded to 256)
        const singleSetWidth = items.length * itemWidth;
        
        // Reset to middle set when reaching edges (for infinite scroll)
        if (scrollLeft <= 10) {
          // Near the start, jump to middle set
          container.scrollTo({
            left: singleSetWidth,
            behavior: 'auto' // Instant jump for seamless experience
          });
        } else if (scrollLeft >= scrollWidth - clientWidth - 10) {
          // Near the end, jump to middle set
          container.scrollTo({
            left: singleSetWidth,
            behavior: 'auto'
          });
        }
      };

      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }, [items.length]);

    // Initialize scroll position to middle set
    React.useEffect(() => {
      if (scrollRef.current && items.length > 0) {
        const itemWidth = 208;
        const singleSetWidth = items.length * itemWidth;
        scrollRef.current.scrollTo({
          left: singleSetWidth,
          behavior: 'auto'
        });
      }
    }, [items.length]);

    // Enhanced auto-scroll functionality with direction switching
    React.useEffect(() => {
      if (items.length <= 3 || isHovered || isPaused || isScrolling) return;

      const autoScroll = () => {
        if (scrollRef.current && !isScrolling) {
          const scrollAmount = 320;
          
          if (scrollDirection === 'right') {
            scrollRef.current.scrollBy({
              left: scrollAmount,
              behavior: 'smooth'
            });
          } else {
            scrollRef.current.scrollBy({
              left: -scrollAmount,
              behavior: 'smooth'
            });
          }
        }
      };

      const interval = setInterval(autoScroll, 3000); // Scroll every 3 seconds
      return () => clearInterval(interval);
    }, [items.length, isHovered, isPaused, scrollDirection, isScrolling]);

    // Auto-reverse direction when reaching edges (for bi-directional infinite scroll)
    React.useEffect(() => {
      if (items.length <= 3 || isHovered || isPaused) return;

      const checkDirection = () => {
        if (scrollRef.current) {
          const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
          const threshold = 50;
          
          // Switch direction when near edges
          if (scrollLeft <= threshold && scrollDirection === 'left') {
            setScrollDirection('right');
          } else if (scrollLeft >= scrollWidth - clientWidth - threshold && scrollDirection === 'right') {
            setScrollDirection('left');
          }
        }
      };

      const interval = setInterval(checkDirection, 1000);
      return () => clearInterval(interval);
    }, [items.length, isHovered, isPaused, scrollDirection]);

    const getItemComponent = (item: any, index: number) => {
      const isMovie = type === 'movies';
      const isSeries = type === 'series';
      const isStory = type === 'stories';
      const isGame = type === 'games';

      return (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 20, scale: 0.9, rotateY: -15 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotateY: 0 }}
          transition={{ 
            delay: index * 0.05,
            type: "spring",
            stiffness: 120,
            damping: 12
          }}
          whileHover={{ 
            scale: 1.08,
            y: -12,
            rotateY: 5,
            transition: { 
              duration: 0.3,
              type: "spring",
              stiffness: 300,
              damping: 20
            }
          }}
          className="flex-shrink-0 w-48 mx-4 perspective-1000"
        >
          <Link href={isGame ? `/games/${item.id}` : `/${type}/${item.id}`}>
            <div className="group cursor-pointer relative">
              {/* Glowing border effect */}
              <div className="absolute -inset-1 bg-gradient-to-r from-primary-500/20 via-purple-500/20 to-pink-500/20 rounded-xl blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              {/* Main card container with enhanced 3D effects */}
              <div className="relative overflow-hidden rounded-2xl bg-dark-800/90 backdrop-blur-md aspect-[3/4] mb-3 border-2 border-dark-700/50 group-hover:border-primary-400/70 transition-all duration-500 shadow-2xl group-hover:shadow-[0_20px_60px_rgba(59,130,246,0.4)] transform-gpu">
                {/* Video thumbnail or image */}
                {type === 'movies' || type === 'series' ? (
                  <VideoThumbnail
                    videoUrl={item.googleDriveUrl || ''}
                    thumbnailUrl={item.thumbnailUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.15] transition-transform duration-700 ease-out"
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
                    className="w-full h-full object-cover group-hover:scale-[1.15] transition-transform duration-700 ease-out"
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

    // Get background watermark image from first item
    const backgroundImage = items.length > 0 
      ? (items[0].thumbnailUrl || items[Math.floor(items.length / 2)]?.thumbnailUrl || '')
      : '';

    return (
      <section className="mb-16 relative">
        {/* Blurred Background Watermark */}
        {backgroundImage && (
          <div 
            className="absolute inset-0 -z-10 opacity-[0.04] pointer-events-none rounded-2xl overflow-hidden"
            style={{
              backgroundImage: `url(${backgroundImage})`,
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
        
        <div className="flex items-center justify-between mb-8 relative z-0">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center space-x-4"
          >
            <div className="p-2 rounded-xl bg-gradient-to-br from-primary-500/20 via-purple-500/20 to-pink-500/20 backdrop-blur-sm border border-primary-500/30 shadow-lg">
              {type === 'movies' && <Film size={24} className="text-primary-400 drop-shadow-lg" />}
              {type === 'series' && <Tv size={24} className="text-primary-400 drop-shadow-lg" />}
              {type === 'stories' && <BookOpen size={24} className="text-primary-400 drop-shadow-lg" />}
              {type === 'games' && <Gamepad2 size={24} className="text-primary-400 drop-shadow-lg" />}
            </div>
            <motion.h2 
              className="text-responsive-xl font-bold text-dark-100 flex items-center"
            >
              <span className="bg-gradient-to-r from-white via-primary-200 via-purple-200 to-white bg-clip-text text-transparent">
                {title}
              </span>
            </motion.h2>
          </motion.div>
          <div className="flex items-center space-x-2">
            {/* Manual scroll buttons with enhanced animations */}
            <motion.button
              onClick={() => scroll('left')}
              whileHover={{ 
                scale: 1.15, 
                backgroundColor: "rgba(59, 130, 246, 0.2)",
                boxShadow: "0 0 20px rgba(59, 130, 246, 0.4)"
              }}
              whileTap={{ scale: 0.9 }}
              className="p-3 rounded-full bg-dark-800/90 backdrop-blur-md hover:bg-primary-500/20 text-dark-300 hover:text-primary-400 transition-all duration-300 border border-dark-700/50 hover:border-primary-400/50 shadow-lg hover:shadow-primary-500/30 relative overflow-hidden group"
            >
              <ChevronLeft size={20} className="relative z-10" />
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-primary-500/0 to-primary-500/20"
                initial={{ x: '-100%' }}
                whileHover={{ x: '100%' }}
                transition={{ duration: 0.5 }}
              />
            </motion.button>
            <motion.button
              onClick={() => scroll('right')}
              whileHover={{ 
                scale: 1.15, 
                backgroundColor: "rgba(59, 130, 246, 0.2)",
                boxShadow: "0 0 20px rgba(59, 130, 246, 0.4)"
              }}
              whileTap={{ scale: 0.9 }}
              className="p-3 rounded-full bg-dark-800/90 backdrop-blur-md hover:bg-primary-500/20 text-dark-300 hover:text-primary-400 transition-all duration-300 border border-dark-700/50 hover:border-primary-400/50 shadow-lg hover:shadow-primary-500/30 relative overflow-hidden group"
            >
              <ChevronRight size={20} className="relative z-10" />
              <motion.div
                className="absolute inset-0 bg-gradient-to-l from-primary-500/0 to-primary-500/20"
                initial={{ x: '100%' }}
                whileHover={{ x: '-100%' }}
                transition={{ duration: 0.5 }}
              />
            </motion.button>
          </div>
        </div>
        <div className="relative group">
          {/* Gradient fade overlays for modern look */}
          <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-dark-900 via-dark-900/80 to-transparent z-10 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-dark-900 via-dark-900/80 to-transparent z-10 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          
          {/* Scroll container with enhanced styling */}
          <div
            ref={scrollRef}
            className="flex overflow-x-auto gap-6 pb-4 scrollbar-hide"
            style={{ 
              scrollbarWidth: 'none', 
              msOverflowStyle: 'none',
              WebkitOverflowScrolling: 'touch',
              scrollBehavior: 'smooth'
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onTouchStart={() => setIsHovered(true)}
            onTouchEnd={() => setTimeout(() => setIsHovered(false), 2000)}
          >
            {duplicatedItems.map((item, index) => {
              // Use original index for proper key
              const originalIndex = index % items.length;
              return (
                <React.Fragment key={`${item.id}-${index}`}>
                  {getItemComponent(item, originalIndex)}
                </React.Fragment>
              );
            })}
          </div>
          
          {/* Enhanced Auto-scroll controls */}
          {items.length > 3 && (
            <div className="absolute top-2 right-2 flex items-center space-x-2 z-20">
              {/* Direction toggle */}
              <motion.button
                onClick={() => setScrollDirection(prev => prev === 'left' ? 'right' : 'left')}
                whileHover={{ scale: 1.1, rotate: 180 }}
                whileTap={{ scale: 0.95 }}
                className="p-2 rounded-full bg-dark-800/90 backdrop-blur-md text-dark-300 hover:text-primary-400 transition-all duration-300 border border-dark-700/50 hover:border-primary-400/50 shadow-lg hover:shadow-primary-500/20"
                title={`Scroll ${scrollDirection === 'left' ? 'Right' : 'Left'}`}
              >
                {scrollDirection === 'left' ? (
                  <ChevronLeft size={16} />
                ) : (
                  <ChevronRight size={16} />
                )}
              </motion.button>
              
              {/* Pause/Play button */}
              <motion.button
                onClick={() => setIsPaused(!isPaused)}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="p-2 rounded-full bg-dark-800/90 backdrop-blur-md text-dark-300 hover:text-primary-400 transition-all duration-300 border border-dark-700/50 hover:border-primary-400/50 shadow-lg hover:shadow-primary-500/20"
                title={isPaused ? 'Resume auto-scroll' : 'Pause auto-scroll'}
              >
                {isPaused ? (
                  <Play size={16} className="ml-0.5" />
                ) : (
                  <div className="w-4 h-4 flex items-center justify-center">
                    <div className="w-1 h-3 bg-current rounded-sm mr-0.5 animate-pulse"></div>
                    <div className="w-1 h-3 bg-current rounded-sm animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                )}
              </motion.button>
            </div>
          )}
          
          {/* Scroll indicator dots */}
          {items.length > 3 && !isPaused && (
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 flex items-center space-x-1 z-10">
              <motion.div
                animate={{ 
                  scale: scrollDirection === 'right' ? [1, 1.2, 1] : 1,
                  opacity: scrollDirection === 'right' ? [0.5, 1, 0.5] : 0.3
                }}
                transition={{ 
                  duration: 1.5, 
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="w-2 h-2 rounded-full bg-primary-400"
              />
              <motion.div
                animate={{ 
                  scale: scrollDirection === 'left' ? [1, 1.2, 1] : 1,
                  opacity: scrollDirection === 'left' ? [0.5, 1, 0.5] : 0.3
                }}
                transition={{ 
                  duration: 1.5, 
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="w-2 h-2 rounded-full bg-primary-400"
              />
            </div>
          )}
        </div>
        </section>
    );
  };

  return (
    <MainLayout>
      <div className="container-mobile pb-20">
        {/* Enhanced Welcome Section */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative text-center py-12 mb-16 overflow-hidden"
        >
          {/* Animated background gradient */}
          <div className="absolute inset-0 -z-10">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute bottom-0 right-1/4 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-0 left-0 w-full h-full opacity-5">
            <div className="absolute top-10 left-10 w-2 h-2 bg-primary-400 rounded-full animate-ping"></div>
            <div className="absolute top-20 right-20 w-1.5 h-1.5 bg-purple-400 rounded-full animate-ping" style={{ animationDelay: '0.5s' }}></div>
            <div className="absolute bottom-10 left-1/4 w-1 h-1 bg-pink-400 rounded-full animate-ping" style={{ animationDelay: '1s' }}></div>
          </div>

          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="relative z-10"
          >
            <h1 className="text-responsive-3xl md:text-5xl font-extrabold mb-6">
              <span className="bg-gradient-to-r from-white via-primary-200 via-purple-200 to-white bg-clip-text text-transparent animate-gradient bg-300%">
                {t('welcomeToRahaPremium')}
              </span>
            </h1>
            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="text-responsive-lg md:text-xl text-dark-300 max-w-3xl mx-auto leading-relaxed"
            >
              {t('enjoyHighQualityContent')}
            </motion.p>
            
            {/* Feature highlights */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="flex flex-wrap items-center justify-center gap-6 mt-8"
            >
              <div className="flex items-center space-x-2 px-4 py-2 rounded-full bg-dark-800/50 backdrop-blur-sm border border-dark-700/50">
                <Film size={18} className="text-primary-400" />
                <span className="text-sm text-dark-300">Movies</span>
              </div>
              <div className="flex items-center space-x-2 px-4 py-2 rounded-full bg-dark-800/50 backdrop-blur-sm border border-dark-700/50">
                <Tv size={18} className="text-primary-400" />
                <span className="text-sm text-dark-300">Series</span>
              </div>
              <div className="flex items-center space-x-2 px-4 py-2 rounded-full bg-dark-800/50 backdrop-blur-sm border border-dark-700/50">
                <BookOpen size={18} className="text-primary-400" />
                <span className="text-sm text-dark-300">Stories</span>
              </div>
              <div className="flex items-center space-x-2 px-4 py-2 rounded-full bg-dark-800/50 backdrop-blur-sm border border-dark-700/50">
                <Gamepad2 size={18} className="text-primary-400" />
                <span className="text-sm text-dark-300">Games</span>
              </div>
            </motion.div>
          </motion.div>
        </motion.section>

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

        {/* Games Section */}
        <HorizontalScrollSection
          title={t('games')}
          items={games}
          type="games"
          emptyMessage={t('noGamesAvailable') || 'No games available'}
        />

      </div>
    </MainLayout>
  );
}
