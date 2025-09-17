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
    lg: 'w-16 h-16'
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  if (variant === 'classic') {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className={`${sizeClasses[size]} animate-spin rounded-full border-2 border-primary-500 border-t-transparent`} />
      {text && (
          <p className={`mt-2 ${textSizeClasses[size]} text-dark-400`}>{text}</p>
        )}
      </div>
    );
  }

  if (variant === 'ripple') {
    return (
      <div className={`flex flex-col items-center justify-center ${className}`}>
        <div className={`${sizeClasses[size]} water-ripple flex items-center justify-center`}>
          <div className={`${sizeClasses[size]} splash-core`}></div>
        </div>
        {text && (
          <p className={`mt-3 ${textSizeClasses[size]} splash-text font-medium`}>{text}</p>
        )}
      </div>
    );
  }

  // Default splash variant
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className={`${sizeClasses[size]} splash-loading`}>
        <div className={`${sizeClasses[size]} splash-core`}></div>
        <div className="splash-dots">
          <div className="splash-dot"></div>
          <div className="splash-dot"></div>
          <div className="splash-dot"></div>
          <div className="splash-dot"></div>
          <div className="splash-dot"></div>
          <div className="splash-dot"></div>
        </div>
      </div>
      {text && (
        <p className={`mt-3 ${textSizeClasses[size]} splash-text font-medium`}>{text}</p>
      )}
    </div>
  );
};
