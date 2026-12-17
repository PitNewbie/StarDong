import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
  Lightbulb,
  ListVideo,
  Play,
  Server,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchDetail, fetchStream } from '../lib/api';
import type { DonghuaDetail, StreamData, StreamServer } from '../types/donghua';
import { SeriesComments } from '../components/SeriesComments';

interface StreamPageProps {
  episodeUrl: string;
  seriesSlug?: string;
  poster?: string;
}

export function StreamPage({ episodeUrl, seriesSlug, poster }: StreamPageProps) {
  const { navigate, goBack, preferences, recordHistory } = useApp();
  const [streamData, setStreamData] = useState<StreamData | null>(null);
  const [seriesDetail, setSeriesDetail] = useState<DonghuaDetail | null>(null);
  const [selectedServer, setSelectedServer] = useState<StreamServer | null>(null);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchStream(episodeUrl)
      .then(async (res) => {
        if (cancelled) return;
        setStreamData(res);

        // Pick default server matching user preference if available
        const preferred = res.servers.find((s) =>
          s.name.toLowerCase().includes(preferences.defaultServer.toLowerCase()),
        );
        setSelectedServer(preferred || res.servers[0] || null);

        const targetSlug = seriesSlug || res.seriesSlug;
        let resolvedPoster = poster || '';
        let resolvedTitle = res.seriesTitle || res.title;

        if (targetSlug) {
          try {
            const det = await fetchDetail(targetSlug);
            if (!cancelled) {
              setSeriesDetail(det);
              resolvedPoster = det.poster || resolvedPoster;
              resolvedTitle = det.title || resolvedTitle;
            }
          } catch {
            // optional detail enrichment
          }
        }

        const epNumMatch = res.title.match(/Episode\s+(\d+)/i);
        const epNum = epNumMatch?.[1] || '';

        if (!cancelled && targetSlug) {
          recordHistory({
            seriesSlug: targetSlug,
            seriesTitle: resolvedTitle,
            episodeTitle: res.title,
            episodeNumber: epNum || undefined,
            episodeUrl: res.url,
            poster: resolvedPoster,
            progressPct: 35,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal memuat pemutar video.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodeUrl, seriesSlug]);

  const effectiveSlug = seriesSlug || streamData?.seriesSlug || '';
  const epNumMatch = streamData?.title.match(/Episode\s+(\d+)/i);
  const currentEpNum = epNumMatch?.[1];

  const openEp = (url: string) => {
    navigate({
      page: 'stream',
      episodeUrl: url,
      seriesSlug: effectiveSlug || undefined,
      poster: seriesDetail?.poster || poster,
    });
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        cinemaMode ? 'bg-[#040307]' : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-4 pb-24 md:pb-12 space-y-5">
        {/* Top Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={goBack}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#181224] hover:bg-[#231B35] border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali
            </button>
            {effectiveSlug && (
              <button
                onClick={() => navigate({ page: 'detail', slug: effectiveSlug })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#181224] hover:bg-[#231B35] border border-white/10 text-xs font-semibold text-purple-300 cursor-pointer"
              >
                <Info className="w-4 h-4" />
                Info Donghua
              </button>
            )}
          </div>

          <button
            onClick={() => setCinemaMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              cinemaMode
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                : 'bg-[#181224] hover:bg-[#231B35] border-white/10 text-slate-200'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            {cinemaMode ? 'Nyalakan Lampu' : 'Mode Bioskop'}
          </button>
        </div>

        {/* Main Player + Episode Drawer Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <div className="lg:col-span-2 space-y-4">
            {/* Video Player Container */}
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl">
              {loading ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400">
                  <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs">Memuat server stream...</p>
                </div>
              ) : error || !selectedServer ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <p className="text-sm font-semibold text-white">
                    {error || 'Mirror video tidak tersedia untuk episode ini.'}
                  </p>
                  {streamData?.url && (
                    <a
                      href={streamData.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-semibold"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Buka Sumber Episode
                    </a>
                  )}
                </div>
              ) : (
                <iframe
                  key={selectedServer.embed}
                  src={selectedServer.embed}
                  title={streamData?.title || 'Pemutar Donghua'}
                  allowFullScreen
                  allow="autoplay; fullscreen; picture-in-picture"
                  referrerPolicy="no-referrer"
                  className="w-full h-full border-0"
                />
              )}
            </div>

            {/* Title + Prev / Next Episode Controls */}
            {streamData && (
              <div className="rounded-2xl bg-[#161022] border border-white/[0.08] p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h1 className="text-base sm:text-lg font-display font-bold text-white leading-snug">
                      {streamData.title}
                    </h1>
                    {selectedServer && (
                      <p className="text-xs text-slate-400 mt-1">
                        Server aktif: <span className="text-purple-300 font-medium">{selectedServer.name}</span> ({selectedServer.host})
                      </p>
                    )}
                  </div>

                  {selectedServer && (
                    <a
                      href={selectedServer.embed}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 shrink-0 self-start sm:self-auto"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Buka di Tab Baru
                    </a>
                  )}
                </div>

                {/* Prev / All / Next Navigation */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
                  <button
                    disabled={!streamData.prevEpisodeUrl}
                    onClick={() => streamData.prevEpisodeUrl && openEp(streamData.prevEpisodeUrl)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1F1730] hover:bg-[#2A2040] disabled:opacity-40 border border-white/10 text-xs font-semibold text-white cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Episode Sebelumnya
                  </button>

                  {effectiveSlug && (
                    <button
                      onClick={() => navigate({ page: 'detail', slug: effectiveSlug })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1F1730] hover:bg-[#2A2040] border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      <ListVideo className="w-4 h-4" />
                      Semua Episode
                    </button>
                  )}

                  <button
                    disabled={!streamData.nextEpisodeUrl}
                    onClick={() => streamData.nextEpisodeUrl && openEp(streamData.nextEpisodeUrl)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-xs font-semibold text-white cursor-pointer"
                  >
                    Episode Berikutnya
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Mirror / Server Switcher */}
                {streamData.servers.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-white/[0.07]">
                    <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <Server className="w-3.5 h-3.5 text-amber-400" />
                      Pilih Server Video (Ganti jika pemutar lambat atau diblokir)
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {streamData.servers.map((srv, idx) => {
                        const active = selectedServer?.embed === srv.embed;
                        return (
                          <button
                            key={`${srv.host}-${idx}`}
                            onClick={() => setSelectedServer(srv)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-purple-600 border-purple-400 text-white'
                                : 'bg-[#1D162C] hover:bg-[#271E3B] border-white/10 text-slate-300'
                            }`}
                          >
                            {srv.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Episode Comments */}
            {effectiveSlug && (
              <SeriesComments seriesSlug={effectiveSlug} episodeNumber={currentEpNum} />
            )}
          </div>

          {/* Right Sidebar: Quick Episode List */}
          <aside className="rounded-2xl bg-[#161022] border border-white/[0.08] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-display font-bold text-white">Daftar Episode</h2>
              {seriesDetail && (
                <span className="text-xs text-slate-400 font-mono-num">{seriesDetail.count} Ep</span>
              )}
            </div>

            {!seriesDetail ? (
              <p className="text-xs text-slate-400 py-4">Memuat daftar episode...</p>
            ) : (
              <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
                {seriesDetail.episodes.map((ep) => {
                  const active = ep.url === episodeUrl;
                  return (
                    <button
                      key={ep.url}
                      onClick={() => openEp(ep.url)}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-purple-600/25 border-purple-500/60 text-white'
                          : 'bg-[#1D162B] hover:bg-[#261D38] border-white/[0.05] text-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold font-mono-num truncate">
                          Episode {ep.number || '?'}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">{ep.date || ep.title}</p>
                      </div>
                      <Play
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? 'fill-purple-400 text-purple-400' : 'text-slate-500'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
