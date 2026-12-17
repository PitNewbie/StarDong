import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Play,
  Share2,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchDetail } from '../lib/api';
import type { DonghuaDetail } from '../types/donghua';
import { PosterImage } from '../components/PosterImage';
import { SeriesComments } from '../components/SeriesComments';

interface DetailPageProps {
  slug: string;
}

export function DetailPage({ slug }: DetailPageProps) {
  const { navigate, goBack, isBookmarked, toggleBookmark, history, showToast } = useApp();
  const [detail, setDetail] = useState<DonghuaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [epQuery, setEpQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(false);
  const [expandSyn, setExpandSyn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchDetail(slug)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal memuat informasi donghua.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const saved = detail ? isBookmarked(detail.slug) : false;
  const lastWatched = history.find((h) => h.seriesSlug === slug);

  const filteredEpisodes = useMemo(() => {
    if (!detail) return [];
    const base = sortAsc ? [...detail.episodes].reverse() : detail.episodes;
    const q = epQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (ep) =>
        (ep.number || '').toLowerCase().includes(q) ||
        ep.title.toLowerCase().includes(q),
    );
  }, [detail, epQuery, sortAsc]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share && detail) {
      try {
        await navigator.share({ title: detail.title, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Tautan donghua disalin ke papan klip');
    } catch {
      showToast('Gagal menyalin tautan');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-5 pb-24 space-y-6">
        <div className="h-64 rounded-3xl bg-[#181224] animate-pulse" />
        <div className="h-40 rounded-2xl bg-[#181224] animate-pulse" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="max-w-4xl mx-auto px-4 md:px-6 pt-8 pb-24">
        <div className="rounded-2xl bg-[#161022] border border-white/10 p-8 text-center space-y-4">
          <p className="text-base font-semibold text-white">{error || 'Donghua tidak ditemukan'}</p>
          <button
            onClick={goBack}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
        </div>
      </div>
    );
  }

  const latestEp = detail.episodes[0];
  const firstEp = detail.episodes[detail.episodes.length - 1];

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-4 pb-24 md:pb-12 space-y-6">
      {/* Top Back Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={goBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#181224] hover:bg-[#231B35] border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>
        <button
          onClick={handleShare}
          aria-label="Bagikan donghua"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#181224] hover:bg-[#231B35] border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          Bagikan
        </button>
      </div>

      {/* Hero Info Card */}
      <section className="relative rounded-3xl overflow-hidden bg-[#161022] border border-white/10 p-5 sm:p-7">
        <div className="absolute inset-0 opacity-25 pointer-events-none">
          <PosterImage src={detail.poster} alt="" className="w-full h-full object-cover blur-3xl scale-110" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#120D1C] via-[#120D1C]/88 to-[#120D1C]/65 pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row gap-6">
          <div className="w-40 sm:w-48 aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 shadow-2xl shrink-0 mx-auto md:mx-0">
            <PosterImage src={detail.poster} alt={detail.title} className="w-full h-full object-cover" />
          </div>

          <div className="flex-1 min-w-0 space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-mono-num">
                {detail.rating && (
                  <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    {detail.rating}
                  </span>
                )}
                {detail.status && (
                  <>
                    <span className="text-white/25">·</span>
                    <span className="text-emerald-400 font-semibold">{detail.status}</span>
                  </>
                )}
                {detail.type && (
                  <>
                    <span className="text-white/25">·</span>
                    <span>{detail.type}</span>
                  </>
                )}
                <span className="text-white/25">·</span>
                <span>{detail.count} Episode</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-display font-bold text-white leading-tight text-balance">
                {detail.title}
              </h1>
            </div>

            {/* Metadata Grid (Clean Unboxed Text) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-y border-white/[0.08] py-3">
              <div>
                <p className="text-slate-400">Studio / Jaringan</p>
                <p className="text-slate-100 font-medium mt-0.5 truncate">
                  {detail.studio || detail.network || 'Tencent / Bilibili'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Negara</p>
                <p className="text-slate-100 font-medium mt-0.5 truncate">{detail.country || 'China'}</p>
              </div>
              <div>
                <p className="text-slate-400">Durasi</p>
                <p className="text-slate-100 font-medium mt-0.5 truncate font-mono-num">
                  {detail.duration || '~20 Menit'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Rilis</p>
                <p className="text-slate-100 font-medium mt-0.5 truncate font-mono-num">
                  {detail.released || 'Ongoing'}
                </p>
              </div>
            </div>

            {/* Interactive Genre Buttons */}
            {detail.genres.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {detail.genres.map((g) => (
                  <button
                    key={g}
                    onClick={() => navigate({ page: 'search', initialGenre: g })}
                    className="px-3 py-1 rounded-xl bg-white/[0.06] hover:bg-purple-600/30 border border-white/[0.08] text-xs text-slate-200 transition-colors cursor-pointer"
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {lastWatched ? (
                <button
                  onClick={() =>
                    navigate({
                      page: 'stream',
                      episodeUrl: lastWatched.episodeUrl,
                      seriesSlug: detail.slug,
                      poster: detail.poster,
                    })
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  Lanjut Ep {lastWatched.episodeNumber || 'Terakhir'}
                </button>
              ) : (
                latestEp && (
                  <button
                    onClick={() =>
                      navigate({
                        page: 'stream',
                        episodeUrl: latestEp.url,
                        seriesSlug: detail.slug,
                        poster: detail.poster,
                      })
                    }
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    Tonton Ep {latestEp.number || 'Terbaru'}
                  </button>
                )
              )}

              {firstEp && firstEp.url !== latestEp?.url && (
                <button
                  onClick={() =>
                    navigate({
                      page: 'stream',
                      episodeUrl: firstEp.url,
                      seriesSlug: detail.slug,
                      poster: detail.poster,
                    })
                  }
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Mulai Ep {firstEp.number || '1'}
                </button>
              )}

              <button
                onClick={() =>
                  toggleBookmark({
                    slug: detail.slug,
                    title: detail.title,
                    poster: detail.poster,
                    type: detail.type || 'Donghua',
                    status: detail.status || 'Ongoing',
                    rating: detail.rating || undefined,
                  })
                }
                className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                  saved
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                    : 'bg-[#1D162C] hover:bg-[#271E3B] border-white/10 text-slate-200'
                }`}
              >
                {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                {saved ? 'Tersimpan' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>

        {/* Synopsis */}
        {detail.synopsis && (
          <div className="relative z-10 mt-6 pt-5 border-t border-white/[0.08] space-y-2">
            <h2 className="text-sm font-display font-bold text-white">Sinopsis</h2>
            <p className={`text-sm text-slate-300 leading-relaxed ${expandSyn ? '' : 'line-clamp-3'}`}>
              {detail.synopsis}
            </p>
            {detail.synopsis.length > 220 && (
              <button
                onClick={() => setExpandSyn((v) => !v)}
                className="text-xs font-semibold text-purple-400 hover:underline cursor-pointer"
              >
                {expandSyn ? 'Sembunyikan' : 'Baca Selengkapnya'}
              </button>
            )}
          </div>
        )}
      </section>

      {/* Episode List */}
      <section className="rounded-2xl bg-[#161022] border border-white/[0.08] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-display font-bold text-white">
            Daftar Episode ({detail.episodes.length})
          </h2>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={epQuery}
              onChange={(e) => setEpQuery(e.target.value)}
              placeholder="Cari nomor episode..."
              className="h-10 px-3.5 rounded-xl bg-[#1F1730] border border-white/10 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500 w-44 sm:w-52"
            />
            <button
              onClick={() => setSortAsc((v) => !v)}
              className="h-10 px-3.5 rounded-xl bg-[#1F1730] hover:bg-[#291F40] border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
              {sortAsc ? 'Ep Awal' : 'Terbaru'}
            </button>
          </div>
        </div>

        {filteredEpisodes.length === 0 ? (
          <p className="text-sm text-slate-400 py-4 text-center">Episode tidak ditemukan.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[480px] overflow-y-auto pr-1">
            {filteredEpisodes.map((ep) => {
              const isCurrentLast = lastWatched?.episodeUrl === ep.url;
              return (
                <button
                  key={ep.url}
                  onClick={() =>
                    navigate({
                      page: 'stream',
                      episodeUrl: ep.url,
                      seriesSlug: detail.slug,
                      poster: detail.poster,
                    })
                  }
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    isCurrentLast
                      ? 'bg-purple-600/20 border-purple-500/50 text-white'
                      : 'bg-[#1D162B] hover:bg-[#261D38] border-white/[0.06] text-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate font-mono-num">
                      Episode {ep.number || '?'}
                    </p>
                    <p className="text-xs text-slate-400 truncate mt-0.5">{ep.title || ep.date || detail.title}</p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-300 flex items-center justify-center shrink-0">
                    <Play className="w-4 h-4 fill-purple-300" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Series Comments */}
      <SeriesComments seriesSlug={detail.slug} />
    </div>
  );
}
