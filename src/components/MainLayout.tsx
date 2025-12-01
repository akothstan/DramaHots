'use client';

import React from 'react';
import Header from './Header';
import BottomNavigation from './BottomNavigation';
import { useVideoPlayer } from '@/contexts/VideoPlayerContext';

interface MainLayoutProps {
  children: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const { isVideoPlaying } = useVideoPlayer();

  return (
    <div className="min-h-screen bg-main-gradient">
      {!isVideoPlaying && <Header />}
      <main className="content-wrapper">
        {children}
      </main>
      {!isVideoPlaying && <BottomNavigation />}
    </div>
  );
}
