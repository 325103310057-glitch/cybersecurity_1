import { useState } from 'react';
import { DraqenorLogo } from './DraqenorLogo';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function SafeImage({ src, alt, className = '', loading = 'lazy' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#121B25] via-[#18212B] to-[#080C12] text-[#8BC7D8]/70 ${className}`}
        role="img"
        aria-label={alt}
      >
        <DraqenorLogo variant="symbol" theme="dark" size="md" className="mb-2 opacity-80" />
        <span className="text-xs text-[#A9B8C5] px-4 text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
