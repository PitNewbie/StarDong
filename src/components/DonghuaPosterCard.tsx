import { Flame, Star } from 'lucide-react';
import type { DonghuaCard } from '../types/donghua';
import { PosterImage } from './PosterImage';

interface DonghuaPosterCardProps {
  item: DonghuaCard;
  onClick: () => void;
  subtitle?: string;
}

export function DonghuaPosterCard({ item, onClick, subtitle }: DonghuaPosterCardProps) {
  return (
    <button
      onClick={onClick}
      className="group relative w-full text-left rounded-2xl overflow-hidden bg-[#181224] border border-white/[0.07] hover:border-purple-500/50 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#130E1D]">
        <PosterImage
          src={item.poster}
          alt={item.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0812] via-[#0B0812]/35 to-transparent" />

        {item.rating && (
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/70 backdrop-blur-md text-amber-400 text-xs font-semibold font-mono-num">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span>{item.rating}</span>
          </div>
        )}

        {item.isHot && (
          <div
            className="absolute top-2.5 left-2.5 w-6 h-6 rounded-lg bg-red-600/90 text-white flex items-center justify-center shadow"
            title="Populer"
          >
            <Flame className="w-3.5 h-3.5 fill-white" />
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300/95 font-mono-num">
            <span className="truncate">{item.episodeNumber || item.status}</span>
            <span aria-hidden="true" className="text-white/40">
              ·
            </span>
            <span className="text-slate-300 shrink-0">{item.type || 'Donghua'}</span>
          </div>
          <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2 group-hover:text-purple-200 transition-colors">
            {item.title}
          </h3>
          {subtitle && <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>}
        </div>
      </div>
    </button>
  );
}
