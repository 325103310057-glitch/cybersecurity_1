import { useState } from 'react';
import { Shield } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function SafeImage({ src, alt, className = '' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#191817] via-[#1f1c18] to-[#101010] text-[#C7A875]/70 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Shield className="w-8 h-8 mb-2 stroke-[1.25]" />
        <span className="text-xs text-[#B8B0A3] px-4 text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
