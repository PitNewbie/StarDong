import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  ChevronRight,
  Film,
  Info,
  MessageSquare,
  Play,
  Search,
  Send,
  Shuffle,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchHome } from '../lib/api';
import type { DonghuaCard, HomeData, SpotlightItem } from '../types/donghua';
import { DonghuaPosterCard } from '../components/DonghuaPosterCard';
import { PosterImage } from '../components/PosterImage';

interface HomePageProps {
  onHomeDataLoaded?: (data: HomeData) => void;
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h >= 4 && h < 11) return 'Selamat Pagi';
  if (h >= 11 && h < 15) return 'Selamat Siang';
  if (h >= 15 && h < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

export function HomePage({ onHomeDataLoaded }: HomePageProps) {
  const {
    user,
    navigate,
    history,
    reminders,
    globalChat,
    setIsChatOpen,
    setIsNotifOpen,
    showToast,
  } = useApp();

  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [promoTab, setPromoTab] = useState<'trending' | 'rating' | 'terbaru'>('trending');
  const [activeSlide, setActiveSlide] = useState(0);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHome();
      setData(res);
      onHomeDataLoaded?.(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat beranda.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const promoSlides: SpotlightItem[] = useMemo(() => {
    if (!data) return [];
    if (promoTab === 'trending') {
      return data.spotlight.length ? data.spotlight : data.popular.slice(0, 5).map((x, i) => ({ ...x, rank: i + 1 }));
    }
    if (promoTab === 'rating') {
      return data.topRated.slice(0, 5).map((x, i) => ({ ...x, rank: i + 1 }));
    }
    return data.latestReleases.slice(0, 5).map((x, i) => ({ ...x, rank: i + 1 }));
  }, [data, promoTab]);

  useEffect(() => {
    setActiveSlide(0);
  }, [promoTab]);

  useEffect(() => {
    if (promoSlides.length <= 1) return;
    const id = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % promoSlides.length);
    }, 6500);
    return () => clearInterval(id);
  }, [promoSlides.length]);

  const currentSlide = promoSlides[activeSlide] || promoSlides[0];
  const latestChat = globalChat[globalChat.length - 1];

  const handleRandomPick = () => {
    const pool = [...(data?.popular || []), ...(data?.recommendations || [])];
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    showToast(`Pilihan acak: ${pick.title}`);
    navigate({ page: 'detail', slug: pick.slug });
  };

  const continueCards = useMemo(() => {
    if (history.length > 0) {
      return history.slice(0, 10).map((h) => ({
        isHistory: true,
        seriesSlug: h.seriesSlug,
        seriesTitle: h.seriesTitle,
        episodeTitle: h.episodeNumber ? `Episode ${h.episodeNumber}` : h.episodeTitle,
        episodeUrl: h.episodeUrl,
        poster: h.poster || '',
        badgeRight: `${h.progressPct}% selesai`,
        progressPct: h.progressPct,
      }));
    }
    return (data?.latestReleases || []).slice(0, 6).map((d) => ({
      isHistory: false,
      seriesSlug: d.slug,
      seriesTitle: d.title,
      episodeTitle: d.episodeNumber || 'Episode Terbaru',
      episodeUrl: d.episodeUrl || d.url,
      poster: d.poster,
      badgeRight: 'Mulai Nonton',
      progressPct: 12,
    }));
  }, [history, data]);

  const openEpisodeOrDetail = (item: DonghuaCard) => {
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
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-4 md:pt-6 pb-24 md:pb-12 space-y-6">
      {/* Top Greeting Header (Mirrors Screenshot on Mobile + Clean on Desktop) */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => navigate({ page: 'account' })}
          className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
        >
          <div className="w-11 h-11 rounded-full p-[2px] bg-gradient-to-tr from-purple-500 via-fuchsia-500 to-amber-400 shrink-0">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Profil'}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover bg-[#140F1F]"
              />
            ) : (
              <div className="w-full h-full rounded-full bg-[#1B132B] flex items-center justify-center text-sm font-bold text-purple-200">
                {(user?.displayName || 'DF').slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400 leading-tight">{getGreeting()}</p>
            <p className="text-base font-display font-bold text-white truncate group-hover:text-purple-300 transition-colors">
              {user?.displayName || 'Kultivator Donghua'}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-0.5 rounded-full bg-[#181224] border border-white/[0.08] px-1.5 py-1 shrink-0">
          <button
            onClick={handleRandomPick}
            title="Rekomendasi Acak"
            aria-label="Pilih donghua acak"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Shuffle className="w-[18px] h-[18px]" />
          </button>

          <button
            onClick={() => setIsChatOpen(true)}
            title="Chat Global"
            aria-label="Buka Chat Global"
            className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Send className="w-[18px] h-[18px]" />
            {globalChat.length > 0 && (
              <span className="absolute top-1.5 right-1 min-w-[16px] h-4 px-1 rounded-full bg-purple-600 text-[10px] font-bold text-white flex items-center justify-center font-mono-num">
                {globalChat.length > 9 ? '9+' : globalChat.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setIsNotifOpen(true)}
            title="Notifikasi"
            aria-label="Buka Notifikasi"
            className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" />
            {(reminders.length > 0 || (data?.latestReleases.length ?? 0) > 0) && (
              <span className="absolute top-1.5 right-1 min-w-[16px] h-4 px-1 rounded-full bg-purple-600 text-[10px] font-bold text-white flex items-center justify-center font-mono-num">
                {reminders.length + (data?.latestReleases.slice(0, 8).length || 0)}
              </span>
            )}
          </button>

          <button
            onClick={() => navigate({ page: 'search' })}
            title="Cari Donghua"
            aria-label="Buka halaman cari"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && !loading && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">Gagal Terhubung ke Sumber Donghive</p>
              <p className="text-xs text-red-200/80 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={load}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Popular Donghua Showcase Ad Carousel (Replaces Top Donatur Card) */}
      <section aria-label="Iklan Donghua Populer" className="space-y-3">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#231836] via-[#191228] to-[#130E1E] border border-white/[0.08] p-4 sm:p-5 shadow-xl shadow-black/40">
          {/* Card Header + Segmented Tabs (Mirrors Screenshot Top Card Header) */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <button
              onClick={() => navigate({ page: 'search', initialStatus: 'ongoing' })}
              className="inline-flex items-center gap-1.5 text-base sm:text-lg font-display font-bold text-white hover:text-purple-300 transition-colors cursor-pointer"
            >
              <span>Donghua Populer</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            <div className="flex items-center gap-1 p-1 rounded-full bg-[#120D1C]/80 border border-white/[0.07]">
              {(
                [
                  { id: 'trending', label: 'Trending' },
                  { id: 'rating', label: 'Top Rating' },
                  { id: 'terbaru', label: 'Terbaru' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setPromoTab(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    promoTab === tab.id
                      ? 'bg-white text-[#120D1C] shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Spotlight Content */}
          {loading || !currentSlide ? (
            <div className="h-[230px] sm:h-[250px] rounded-2xl bg-white/[0.03] animate-pulse" />
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden bg-[#120D1C]/90 border border-white/[0.07] p-4 sm:p-5">
                {/* Ambient blurred backdrop from poster */}
                <div className="absolute inset-0 opacity-25 pointer-events-none">
                  <PosterImage src={currentSlide.poster} alt="" className="w-full h-full object-cover blur-2xl scale-110" />
                </div>
                <div className="absolute inset-0 bg-gradient-to-r from-[#110C1A] via-[#110C1A]/90 to-[#110C1A]/45 pointer-events-none" />

                <div className="relative z-10 flex flex-col sm:flex-row items-stretch gap-4 sm:gap-6">
                  <button
                    onClick={() => navigate({ page: 'detail', slug: currentSlide.slug })}
                    className="relative w-28 sm:w-36 aspect-[3/4] rounded-xl overflow-hidden border border-white/15 shrink-0 self-start shadow-lg cursor-pointer group"
                  >
                    <PosterImage
                      src={currentSlide.poster}
                      alt={currentSlide.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-amber-500 text-[#120D1C] text-[11px] font-bold font-mono-num shadow">
                      #{currentSlide.rank}
                    </span>
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-mono-num">
                        <span className="text-amber-400 font-semibold inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400" />
                          {currentSlide.rating || '8.8'}
                        </span>
                        <span className="text-white/30">·</span>
                        <span>{currentSlide.type || 'ONA'}</span>
                        <span className="text-white/30">·</span>
                        <span className="text-purple-300">{currentSlide.status || 'Ongoing'}</span>
                      </div>

                      <h1 className="text-xl sm:text-2xl font-display font-bold text-white leading-tight line-clamp-2 text-balance">
                        {currentSlide.title}
                      </h1>

                      <p className="text-xs sm:text-sm text-slate-300/90 line-clamp-2 leading-relaxed max-w-2xl">
                        {currentSlide.synopsis ||
                          'Saksikan petualangan kultivasi 3D terbaik dengan kualitas visual memukau dan subtitle Indonesia tercepat.'}
                      </p>

                      {currentSlide.genres && currentSlide.genres.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                          {currentSlide.genres.slice(0, 4).map((g, idx) => (
                            <span key={g} className="inline-flex items-center gap-1.5">
                              {idx > 0 && <span className="text-white/25">·</span>}
                              <span>{g}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        onClick={() => openEpisodeOrDetail(currentSlide)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        Tonton Sekarang
                      </button>
                      <button
                        onClick={() => navigate({ page: 'detail', slug: currentSlide.slug })}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                      >
                        <Info className="w-4 h-4" />
                        Info Detail
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom #1 / #2 / #3 Switcher Strip (Mirrors Screenshot Bottom Row Inside Leaderboard Card) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {promoSlides.slice(0, 3).map((item, idx) => {
                  const selected = idx === activeSlide;
                  return (
                    <button
                      key={`${item.slug}-${idx}`}
                      onClick={() => setActiveSlide(idx)}
                      className={`flex items-center gap-3 px-3 py-2 rounded-2xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#291D3F] border-purple-400/60 shadow-md'
                          : 'bg-[#150F21]/80 border-white/[0.06] hover:border-white/20'
                      }`}
                    >
                      <span
                        className={`text-xs font-bold font-mono-num shrink-0 ${
                          idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-slate-300' : 'text-amber-600'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <PosterImage
                        src={item.poster}
                        alt={item.title}
                        className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/10"
                      />
                      <span className="text-xs font-semibold text-white truncate flex-1">{item.title}</span>
                      <span className="text-[11px] text-amber-400 font-mono-num shrink-0">
                        ★ {item.rating || '8.7'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Carousel Pagination Dots */}
        {promoSlides.length > 1 && (
          <div className="flex items-center justify-center gap-1.5">
            {promoSlides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveSlide(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeSlide ? 'w-6 bg-purple-500' : 'w-1.5 bg-white/20 hover:bg-white/40'
                }`}
              />
            ))}
          </div>
        )}
      </section>

      {/* Global Chat Ticker Bar (Mirrors Screenshot Chat Global Bar) */}
      <button
        onClick={() => setIsChatOpen(true)}
        className="w-full rounded-full bg-[#171123] hover:bg-[#1E172E] border border-white/[0.08] px-4 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer text-left"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-400 shrink-0">
            <MessageSquare className="w-4 h-4" />
            <span>Chat Global</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 truncate">
            {latestChat ? (
              <>
                <span className="text-sky-400 font-semibold">{latestChat.authorName}: </span>
                <span>{latestChat.text}</span>
              </>
            ) : (
              <span className="text-slate-400">Gabung obrolan komunitas donghua sekarang...</span>
            )}
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

      {/* Lanjutkan Nonton Section (Mirrors Screenshot Continue Watching Row) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Play className="w-3.5 h-3.5 fill-emerald-400" />
            </span>
            <h2 className="text-lg font-display font-bold text-white">Lanjutkan Nonton</h2>
          </div>
          <button
            onClick={() => navigate({ page: 'saved', initialTab: 'history' })}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <span>Lihat History</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-stretch gap-3.5 overflow-x-auto no-scrollbar pb-1">
          {loading && !continueCards.length
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="min-w-[240px] sm:min-w-[270px] h-[146px] rounded-2xl bg-[#181224] animate-pulse shrink-0"
                />
              ))
            : continueCards.map((card) => (
                <button
                  key={`${card.seriesSlug}-${card.episodeUrl}`}
                  onClick={() =>
                    navigate({
                      page: 'stream',
                      episodeUrl: card.episodeUrl,
                      seriesSlug: card.seriesSlug,
                      poster: card.poster,
                    })
                  }
                  className="group relative min-w-[240px] sm:min-w-[270px] h-[146px] rounded-2xl overflow-hidden bg-[#171122] border border-white/[0.08] hover:border-purple-500/50 text-left shrink-0 transition-all cursor-pointer"
                >
                  <PosterImage
                    src={card.poster}
                    alt={card.seriesTitle}
                    className="w-full h-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0812] via-[#0B0812]/55 to-[#0B0812]/40" />

                  <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[11px] font-semibold shadow">
                    Donghua
                  </div>
                  <div className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/75 text-slate-200 text-[11px] font-medium font-mono-num">
                    {card.badgeRight}
                  </div>

                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-11 h-11 rounded-full bg-black/60 border border-white/25 flex items-center justify-center group-hover:bg-purple-600 group-hover:border-purple-400 transition-colors">
                      <Play className="w-5 h-5 fill-white text-white ml-0.5" />
                    </div>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <p className="text-[11px] text-slate-300 font-mono-num truncate">{card.episodeTitle}</p>
                    <p className="text-sm font-semibold text-white truncate">{card.seriesTitle}</p>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
                    <div
                      className="h-full bg-purple-500"
                      style={{ width: `${card.progressPct}%` }}
                    />
                  </div>
                </button>
              ))}
        </div>
      </section>

      {/* Episode Terbaru Grid (Mirrors Screenshot Episode Terbaru Section) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <AlertCircle className="w-3.5 h-3.5" />
            </span>
            <h2 className="text-lg font-display font-bold text-white">Episode Terbaru</h2>
          </div>
          <button
            onClick={() => navigate({ page: 'search', initialStatus: 'ongoing' })}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <span>Lihat Semua</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] rounded-2xl bg-[#181224] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
            {(data?.latestReleases || []).map((item) => (
              <DonghuaPosterCard
                key={item.url}
                item={item}
                onClick={() => openEpisodeOrDetail(item)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Rekomendasi & Tamat Section */}
      {!loading && (data?.recommendations.length ?? 0) > 0 && (
        <section className="space-y-3.5 pt-2">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center">
                <Film className="w-3.5 h-3.5" />
              </span>
              <h2 className="text-lg font-display font-bold text-white">Rekomendasi Pilihan</h2>
            </div>
            <button
              onClick={() => navigate({ page: 'search', initialStatus: 'completed' })}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <span>Donghua Tamat</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
            {data!.recommendations.slice(0, 10).map((item) => (
              <DonghuaPosterCard
                key={item.slug}
                item={item}
                onClick={() => navigate({ page: 'detail', slug: item.slug })}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
