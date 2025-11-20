'use client';

import React, { useState, useEffect } from 'react';
import MainLayout from '@/components/MainLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Gamepad2, Search } from 'lucide-react';
import { motion } from 'framer-motion';
import { subscribeToActiveGames } from '@/lib/games';
import { Game } from '@/types';
import Link from 'next/link';
import { Loading } from '@/components/ui/Loading';

export default function GamesPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Subscribe to real-time updates
    const unsubscribe = subscribeToActiveGames((gamesData) => {
      setGames(gamesData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredGames = games.filter(game => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return game.title.toLowerCase().includes(query) ||
           game.description.toLowerCase().includes(query);
  });

  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="container-mobile flex items-center justify-center min-h-96">
            <Loading size="lg" text={t('loading')} variant="splash" />
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="container-mobile space-y-6 py-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <h1 className="text-responsive-2xl font-bold text-gradient flex items-center justify-center space-x-2">
              <Gamepad2 size={32} />
              <span>{t('games')}</span>
            </h1>
            <p className="text-dark-400">
              {t('games')}
            </p>
          </div>

          {/* Search */}
          <div className="relative">
            <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-10 pr-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          {/* Games Grid */}
          {filteredGames.length === 0 ? (
            <div className="glass-effect rounded-lg p-12 text-center">
              <Gamepad2 size={64} className="mx-auto text-dark-600 mb-4" />
              <p className="text-dark-400 text-lg">
                {searchQuery ? t('noResultsFound') : t('noGamesAvailable')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredGames.map((game, index) => (
                <motion.div
                  key={game.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link href={`/games/${game.id}`}>
                    <div className="glass-effect rounded-lg overflow-hidden hover:scale-105 transition-transform cursor-pointer">
                      <div className="relative aspect-video bg-dark-800">
                        <img
                          src={game.thumbnailUrl}
                          alt={game.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/placeholder-game.jpg';
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-4 left-4 right-4">
                          <h3 className="font-bold text-lg text-white mb-1 line-clamp-2">
                            {game.title}
                          </h3>
                          <p className="text-sm text-white/90 line-clamp-2">
                            {game.description}
                          </p>
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="flex flex-wrap gap-2">
                          {game.requiredPackages.slice(0, 2).map((pkg) => (
                            <span
                              key={pkg}
                              className="px-2 py-1 bg-primary-500/20 text-primary-400 rounded text-xs font-medium"
                            >
                              {pkg}
                            </span>
                          ))}
                          {game.requiredPackages.length > 2 && (
                            <span className="px-2 py-1 bg-dark-700 text-dark-400 rounded text-xs">
                              +{game.requiredPackages.length - 2}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}

