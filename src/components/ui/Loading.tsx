'use client';

import React from 'react';

interface LoadingProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  className?: string;
  variant?: 'splash' | 'ripple' | 'classic';
}

export const Loading: React.FC<LoadingProps> = ({
  size = 'md',
  text = 'Loading...',
  className = '',
  variant = 'splash'
}) => {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-12 h-12',
    lg: 'w-20 h-20 sm:w-24 sm:h-24'
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base sm:text-lg'
  };

  // Classic variant - Modern spinning ring with gradient
  if (variant === 'classic') {
    return (
      <div className={`flex flex-col items-center justify-center ${className}`}>
        <div className={`relative ${sizeClasses[size]}`}>
          {/* Outer spinning ring */}
          <div className={`absolute inset-0 rounded-full border-4 border-transparent border-t-primary-500 border-r-primary-400 animate-spin`} style={{ animationDuration: '0.8s' }}></div>
          {/* Inner pulsing ring */}
          <div className={`absolute inset-2 rounded-full border-2 border-primary-500/30 animate-pulse`}></div>
          {/* Center dot */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-2 h-2 bg-primary-400 rounded-full animate-pulse"></div>
          </div>
        </div>
        {text && (
          <p className={`mt-3 ${textSizeClasses[size]} text-dark-300 font-medium`}>{text}</p>
        )}
      </div>
    );
  }

  // Ripple variant - Modern pulsing circles
  if (variant === 'ripple') {
    return (
      <div className={`flex flex-col items-center justify-center ${className}`}>
        <div className={`relative ${sizeClasses[size]}`}>
          {/* Multiple pulsing rings */}
          <div className={`absolute inset-0 rounded-full border-2 border-primary-500/40 animate-ping`} style={{ animationDuration: '1.5s' }}></div>
          <div className={`absolute inset-2 rounded-full border-2 border-primary-400/50 animate-ping`} style={{ animationDelay: '0.3s', animationDuration: '1.5s' }}></div>
          <div className={`absolute inset-4 rounded-full border-2 border-primary-300/60 animate-ping`} style={{ animationDelay: '0.6s', animationDuration: '1.5s' }}></div>
          {/* Center core */}
          <div className={`absolute inset-0 flex items-center justify-center`}>
            <div className={`${sizeClasses[size]} rounded-full bg-gradient-to-br from-primary-500/20 to-primary-400/10 backdrop-blur-sm flex items-center justify-center`}>
              <div className="w-3 h-3 bg-primary-400 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
        {text && (
          <p className={`mt-4 ${textSizeClasses[size]} bg-gradient-to-r from-primary-400 via-primary-300 to-primary-400 bg-clip-text text-transparent font-medium animate-pulse`}>
            {text}
          </p>
        )}
      </div>
    );
  }

  // Default splash variant - Most stunning modern design
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className={`relative ${sizeClasses[size]}`}>
        {/* Outer pulsing ring */}
        <div className={`absolute inset-0 rounded-full border-4 border-primary-500/30 animate-ping`} style={{ animationDuration: '2s' }}></div>
        
        {/* Middle pulsing ring */}
        <div className={`absolute inset-2 rounded-full border-4 border-primary-400/50 animate-pulse`} style={{ animationDuration: '1.5s' }}></div>
        
        {/* Inner spinning ring with gradient */}
        <div className={`absolute inset-4 rounded-full border-4 border-transparent border-t-primary-400 border-r-primary-500 animate-spin`} style={{ animationDuration: '1s' }}></div>
        
        {/* Center icon/circle */}
        <div className={`absolute inset-0 flex items-center justify-center`}>
          <div className={`${sizeClasses[size] === 'w-6 h-6' ? 'w-4 h-4' : sizeClasses[size] === 'w-12 h-12' ? 'w-8 h-8' : 'w-12 h-12 sm:w-16 sm:h-16'} bg-gradient-to-br from-primary-500/30 to-primary-400/20 rounded-full flex items-center justify-center backdrop-blur-sm shadow-lg shadow-primary-500/20`}>
            <div className="w-2 h-2 bg-primary-400 rounded-full animate-pulse"></div>
          </div>
        </div>
        
        {/* Orbiting dots for larger sizes */}
        {size !== 'sm' && (
          <>
            <div className="absolute inset-0 animate-spin" style={{ animationDuration: '2s', animationDirection: 'reverse' }}>
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-primary-400 rounded-full shadow-lg shadow-primary-400/50"></div>
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-1.5 h-1.5 bg-primary-500 rounded-full shadow-lg shadow-primary-500/50"></div>
            </div>
            <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s' }}>
              <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-1 h-1 bg-primary-300 rounded-full shadow-lg shadow-primary-300/50"></div>
              <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-1 h-1 bg-primary-400 rounded-full shadow-lg shadow-primary-400/50"></div>
            </div>
          </>
        )}
      </div>
      
      {/* Loading text with gradient */}
      {text && (
        <p className={`mt-4 sm:mt-6 ${textSizeClasses[size]} bg-gradient-to-r from-primary-400 via-primary-300 to-primary-400 bg-clip-text text-transparent font-medium animate-pulse`}>
          {text}
        </p>
      )}
      
      {/* Progress dots for larger sizes */}
      {size !== 'sm' && (
        <div className="flex items-center justify-center gap-2 mt-3">
          <div className="w-1.5 h-1.5 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
          <div className="w-1.5 h-1.5 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          <div className="w-1.5 h-1.5 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
        </div>
      )}
    </div>
  );
};
