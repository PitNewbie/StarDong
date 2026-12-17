import { useState } from 'react';
import { Film } from 'lucide-react';
import { proxyImage } from '../lib/api';

interface PosterImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function PosterImage({ src, alt, className = '' }: PosterImageProps) {
  const [failed, setFailed] = useState(false);
  const resolved = proxyImage(src);

  if (!resolved || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#231936] via-[#171124] to-[#110D1B] text-slate-400 p-3 text-center select-none ${className}`}
        aria-label={alt}
      >
        <Film className="w-7 h-7 text-purple-400/60 mb-2 shrink-0" />
        <span className="text-xs font-medium text-slate-300/80 line-clamp-2 leading-snug">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
