import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { PlatformControlProvider } from '@/contexts/PlatformControlContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { VideoPlayerProvider } from '@/contexts/VideoPlayerContext';
import PWAInstaller from '@/components/PWAInstaller';
import { AuthLoading } from '@/components/AuthLoading';
import MaintenanceGate from '@/components/MaintenanceGate';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'HotStream - Premium Entertainment Streaming',
  description: 'Premium entertainment streaming platform featuring movies, TV series, and stories in Swahili and English. Designed for Tanzania and East Africa.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'HotStream',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/Hotstream.png', sizes: 'any', type: 'image/png' },
      { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#ff6b35',
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="sw" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                const theme = localStorage.getItem('theme') || 'dark';
                const getSystemTheme = () => {
                  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                };
                const resolvedTheme = theme === 'system' ? getSystemTheme() : theme;
                document.documentElement.classList.add(resolvedTheme);
              })();
            `,
          }}
        />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/Hotstream.png" type="image/png" />
        <link rel="shortcut icon" href="/Hotstream.png" type="image/png" />
        <link rel="apple-touch-icon" href="/icon-192x192.png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/icon-512x512.png" sizes="512x512" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="HotStream" />
        <meta name="application-name" content="HotStream" />
        <meta name="msapplication-TileColor" content="#ff6b35" />
        <meta name="msapplication-TileImage" content="/icon-192x192.png" />
        <meta name="theme-color" content="#ff6b35" />
      </head>
      <body className={`${inter.className} antialiased`}>
        <ThemeProvider>
          <LanguageProvider>
            <PlatformControlProvider>
              <AuthProvider>
                <VideoPlayerProvider>
                  <AuthLoading />
                  <MaintenanceGate>
                    <div className="min-h-screen bg-main-gradient">
                      {children}
                    </div>
                  </MaintenanceGate>
                  <PWAInstaller />
                </VideoPlayerProvider>
              </AuthProvider>
            </PlatformControlProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
