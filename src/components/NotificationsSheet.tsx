import { Bell, Calendar, ChevronRight, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { DonghuaCard } from '../types/donghua';
import { PosterImage } from './PosterImage';

interface NotificationsSheetProps {
  latestReleases: DonghuaCard[];
}

export function NotificationsSheet({ latestReleases }: NotificationsSheetProps) {
  const { isNotifOpen, setIsNotifOpen, reminders, navigate } = useApp();

  if (!isNotifOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm p-0 md:p-4">
      <div className="w-full md:max-w-md max-h-[82vh] rounded-t-3xl md:rounded-2xl bg-[#161022] border border-white/10 flex flex-col overflow-hidden shadow-2xl">
        <div className="md:hidden w-10 h-1.5 bg-white/20 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-display font-bold text-white leading-tight">Notifikasi &amp; Rilis</h2>
              <p className="text-xs text-slate-400">Pengingat jadwal dan episode baru</p>
            </div>
          </div>
          <button
            onClick={() => setIsNotifOpen(false)}
            aria-label="Tutup notifikasi"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {reminders.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Pengingat Jadwal Anda ({reminders.length})
                </h3>
                <button
                  onClick={() => {
                    setIsNotifOpen(false);
                    navigate({ page: 'schedule' });
                  }}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Atur Jadwal
                </button>
              </div>
              <div className="space-y-2">
                {reminders.map((rem) => (
                  <button
                    key={rem.slug}
                    onClick={() => {
                      setIsNotifOpen(false);
                      navigate({ page: 'detail', slug: rem.slug });
                    }}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[#201830] hover:bg-[#281E3B] border border-white/[0.06] text-left transition-colors cursor-pointer"
                  >
                    <PosterImage
                      src={rem.poster}
                      alt={rem.title}
                      className="w-11 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{rem.title}</p>
                      <p className="text-xs text-amber-400 mt-0.5">
                        Jadwal: {rem.day} {rem.time ? `· ${rem.time}` : ''}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Update Episode Terbaru
            </h3>
            <div className="space-y-2">
              {latestReleases.slice(0, 8).map((item) => (
                <button
                  key={item.url}
                  onClick={() => {
                    setIsNotifOpen(false);
                    if (item.episodeUrl) {
                      navigate({
                        page: 'stream',
                        episodeUrl: item.episodeUrl,
                        seriesSlug: item.slug,
                        poster: item.poster,
                      });
                    } else {
                      navigate({ page: 'detail', slug: item.slug });
                    }
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[#1C1529] hover:bg-[#241B35] border border-white/[0.05] text-left transition-colors cursor-pointer"
                >
                  <PosterImage
                    src={item.poster}
                    alt={item.title}
                    className="w-11 h-14 rounded-lg object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-100 truncate">{item.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {item.episodeNumber || item.status} · {item.type}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
