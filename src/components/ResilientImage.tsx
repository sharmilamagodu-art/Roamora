import { useState } from 'react';
import { Compass } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'eager' | 'lazy';
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#153C35]/10 via-[#D8C7A7]/35 to-[#F7F5EF] dark:from-[#153C35]/40 dark:via-[#1B2D28] dark:to-[#0E1715] text-[#153C35] dark:text-[#D8C7A7] p-6 text-center ${className}`}
      >
        <Compass className="w-6 h-6 mb-2 text-[#153C35]/70 dark:text-[#D8C7A7]/80" aria-hidden="true" />
        <span className="font-display text-sm font-medium text-[#153C35] dark:text-[#F7F5EF]">
          {fallbackTitle ?? alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
