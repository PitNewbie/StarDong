import { useEffect, useState } from 'react';
import { Bookmark, Cloud, History, Play, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PosterImage } from '../components/PosterImage';

interface SavedPageProps {
  initialTab?: 'bookmarks' | 'history';
}

export function SavedPage({ initialTab = 'bookmarks' }: SavedPageProps) {
  const {
    user,
    signInWithGoogle,
    bookmarks,
    toggleBookmark,
    history,
    removeHistoryItem,
    clearAllHistory,
    navigate,
  } = useApp();

  const [tab, setTab] = useState<'bookmarks' | 'history'>(initialTab);
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const filteredBookmarks = bookmarks.filter((b) =>
    b.title.toLowerCase().includes(filterText.trim().toLowerCase()),
  );

  const filteredHistory = history.filter(
    (h) =>
      h.seriesTitle.toLowerCase().includes(filterText.trim().toLowerCase()) ||
      h.episodeTitle.toLowerCase().includes(filterText.trim().toLowerCase()),
  );

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-5 pb-24 md:pb-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2.5">
            <Bookmark className="w-6 h-6 text-purple-400" />
            Koleksi &amp; Riwayat
          </h1>
          <p className="text-sm text-slate-400">
            {user
              ? 'Tersinkron otomatis ke akun Google Anda.'
              : 'Tersimpan secara lokal. Masuk dengan Google untuk sinkronisasi lintas perangkat.'}
          </p>
        </div>

        {!user && (
          <button
            onClick={signInWithGoogle}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold cursor-pointer self-start sm:self-auto"
          >
            <Cloud className="w-4 h-4" />
            Sinkronkan Cloud
          </button>
        )}
      </div>

      {/* Segmented Tabs + Search Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#161022] border border-white/[0.08] self-start">
          <button
            onClick={() => setTab('bookmarks')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              tab === 'bookmarks' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            Tersimpan ({bookmarks.length})
          </button>
          <button
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              tab === 'history' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            Riwayat Nonton ({history.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter judul tersimpan..."
            className="h-10 px-3.5 rounded-xl bg-[#161022] border border-white/10 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500 w-full sm:w-64"
          />
          {tab === 'history' && history.length > 0 && (
            <button
              onClick={clearAllHistory}
              className="h-10 px-3.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-semibold text-red-300 cursor-pointer shrink-0"
            >
              Bersihkan
            </button>
          )}
        </div>
      </div>

      {/* Bookmarks Tab */}
      {tab === 'bookmarks' && (
        <>
          {filteredBookmarks.length === 0 ? (
            <div className="rounded-2xl bg-[#161022] border border-white/[0.08] p-10 text-center space-y-3">
              <Bookmark className="w-9 h-9 text-purple-400/50 mx-auto" />
              <h2 className="text-base font-semibold text-white">Belum ada donghua tersimpan</h2>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Simpan seri donghua favorit dari halaman Info Donghua agar mudah diakses kapan saja.
              </p>
              <button
                onClick={() => navigate({ page: 'search' })}
                className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold cursor-pointer"
              >
                Jelajah Katalog
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredBookmarks.map((b) => (
                <div
                  key={b.slug}
                  className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#171123] border border-white/[0.08] hover:border-purple-500/40 transition-colors"
                >
                  <button
                    onClick={() => navigate({ page: 'detail', slug: b.slug })}
                    className="w-20 aspect-[3/4] rounded-xl overflow-hidden shrink-0 cursor-pointer"
                  >
                    <PosterImage src={b.poster} alt={b.title} className="w-full h-full object-cover" />
                  </button>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <button
                      onClick={() => navigate({ page: 'detail', slug: b.slug })}
                      className="text-sm font-semibold text-white hover:text-purple-300 text-left line-clamp-2 cursor-pointer"
                    >
                      {b.title}
                    </button>
                    <p className="text-xs text-slate-400">
                      {b.type || 'Donghua'} · {b.status || 'Ongoing'} {b.rating ? `· ★ ${b.rating}` : ''}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => navigate({ page: 'detail', slug: b.slug })}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        Buka Detail
                      </button>
                      <button
                        onClick={() => toggleBookmark(b)}
                        aria-label="Hapus dari simpanan"
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-slate-400 hover:text-red-300 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* History Tab */}
      {tab === 'history' && (
        <>
          {filteredHistory.length === 0 ? (
            <div className="rounded-2xl bg-[#161022] border border-white/[0.08] p-10 text-center space-y-3">
              <History className="w-9 h-9 text-purple-400/50 mx-auto" />
              <h2 className="text-base font-semibold text-white">Riwayat tontonan masih kosong</h2>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Episode yang Anda tonton akan muncul di sini supaya Anda bisa melanjutkan kapan saja.
              </p>
              <button
                onClick={() => navigate({ page: 'home' })}
                className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold cursor-pointer"
              >
                Cari Episode Baru
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredHistory.map((h) => (
                <div
                  key={h.seriesSlug}
                  className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#171123] border border-white/[0.08] hover:border-purple-500/40 transition-colors"
                >
                  <button
                    onClick={() =>
                      navigate({
                        page: 'stream',
                        episodeUrl: h.episodeUrl,
                        seriesSlug: h.seriesSlug,
                        poster: h.poster,
                      })
                    }
                    className="relative w-28 aspect-video rounded-xl overflow-hidden shrink-0 cursor-pointer group"
                  >
                    <PosterImage
                      src={h.poster}
                      alt={h.seriesTitle}
                      className="w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <Play className="w-5 h-5 fill-white text-white" />
                    </div>
                  </button>

                  <div className="flex-1 min-w-0 space-y-1">
                    <button
                      onClick={() => navigate({ page: 'detail', slug: h.seriesSlug })}
                      className="text-sm font-semibold text-white hover:text-purple-300 truncate block text-left w-full cursor-pointer"
                    >
                      {h.seriesTitle}
                    </button>
                    <p className="text-xs text-amber-300 truncate">
                      {h.episodeNumber ? `Episode ${h.episodeNumber}` : h.episodeTitle}
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono-num">
                      Ditonton {new Date(h.updatedAt).toLocaleDateString('id-ID')}
                    </p>
                  </div>

                  <button
                    onClick={() => removeHistoryItem(h.seriesSlug)}
                    aria-label="Hapus riwayat"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
