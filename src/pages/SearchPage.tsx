import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchCatalog, searchDonghuaApi } from '../lib/api';
import type { DonghuaCard } from '../types/donghua';
import { DonghuaPosterCard } from '../components/DonghuaPosterCard';

const GENRES = [
  'Semua',
  'Action',
  'Adventure',
  'Fantasy',
  'Martial Arts',
  'Cultivation',
  'Romance',
  'Sci-Fi',
  'Comedy',
];

const POPULAR_TERMS = ['Renegade Immortal', 'Swallowed Star', 'Battle Through The Heavens', 'Perfect World', 'Soul Land'];
const LS_RECENT_SEARCH = 'donghuaflix_recent_search_v1';

interface SearchPageProps {
  initialQuery?: string;
  initialGenre?: string;
  initialStatus?: string;
}

export function SearchPage({ initialQuery = '', initialGenre = '', initialStatus = '' }: SearchPageProps) {
  const { navigate } = useApp();
  const [queryText, setQueryText] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [genre, setGenre] = useState(initialGenre || 'Semua');
  const [status, setStatus] = useState(initialStatus || '');
  const [order, setOrder] = useState<'update' | 'popular' | 'rating'>('update');
  const [page, setPage] = useState(1);

  const [results, setResults] = useState<DonghuaCard[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [recent, setRecent] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LS_RECENT_SEARCH);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (initialQuery) {
      setQueryText(initialQuery);
      setSubmittedQuery(initialQuery);
    }
    if (initialGenre) setGenre(initialGenre);
    if (initialStatus !== undefined) setStatus(initialStatus);
  }, [initialQuery, initialGenre, initialStatus]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        if (submittedQuery.trim()) {
          const res = await searchDonghuaApi(submittedQuery.trim());
          if (!cancelled) {
            setResults(res.results);
            setHasNext(false);
          }
        } else {
          const genreParam = genre === 'Semua' ? '' : genre.toLowerCase().replace(/\s+/g, '-');
          const res = await fetchCatalog({ status, order, genre: genreParam, page });
          if (!cancelled) {
            setResults(res.results);
            setHasNext(res.hasNext);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Gagal memuat katalog.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [submittedQuery, genre, status, order, page]);

  const commitSearch = (term: string) => {
    const clean = term.trim();
    setQueryText(clean);
    setSubmittedQuery(clean);
    setPage(1);
    if (clean) {
      const next = [clean, ...recent.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      setRecent(next);
      try {
        localStorage.setItem(LS_RECENT_SEARCH, JSON.stringify(next));
      } catch {
        // ignore
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    commitSearch(queryText);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-5 pb-24 md:pb-12 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2.5">
          <Compass className="w-6 h-6 text-purple-400" />
          Cari &amp; Jelajah Donghua
        </h1>
        <p className="text-sm text-slate-400">
          Temukan seri donghua favorit berdasarkan judul, genre, status rilis, atau popularitas.
        </p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Cari judul donghua (mis. Renegade Immortal, Swallowed Star)..."
            className="w-full h-12 pl-11 pr-10 rounded-2xl bg-[#181224] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500"
          />
          {queryText && (
            <button
              type="button"
              onClick={() => commitSearch('')}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="h-12 px-5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
        >
          Cari
        </button>
      </form>

      {/* Recent & Popular Searches */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 mr-1">Populer:</span>
          {POPULAR_TERMS.map((term) => (
            <button
              key={term}
              onClick={() => commitSearch(term)}
              className="px-3 py-1.5 rounded-xl bg-[#181224] hover:bg-[#231B35] border border-white/[0.07] text-xs text-slate-200 transition-colors cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>

        {recent.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 mr-1">Terakhir dicari:</span>
            {recent.map((term) => (
              <button
                key={term}
                onClick={() => commitSearch(term)}
                className="px-3 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/25 text-xs text-purple-200 transition-colors cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filters (Active when browsing catalog) */}
      {!submittedQuery.trim() && (
        <div className="space-y-3 rounded-2xl bg-[#151020] border border-white/[0.07] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0F0B18] border border-white/[0.06]">
              {[
                { id: '', label: 'Semua Status' },
                { id: 'ongoing', label: 'Ongoing' },
                { id: 'completed', label: 'Tamat' },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setStatus(s.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    status === s.id ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0F0B18] border border-white/[0.06]">
              {[
                { id: 'update', label: 'Terbaru' },
                { id: 'popular', label: 'Populer' },
                { id: 'rating', label: 'Rating' },
              ].map((o) => (
                <button
                  key={o.id}
                  onClick={() => {
                    setOrder(o.id as 'update' | 'popular' | 'rating');
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    order === o.id ? 'bg-white text-[#120D1C]' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
            {GENRES.map((g) => (
              <button
                key={g}
                onClick={() => {
                  setGenre(g);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  genre === g
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                    : 'bg-[#1D162B] border-white/[0.06] text-slate-300 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-300">
          {submittedQuery.trim()
            ? `Hasil pencarian untuk "${submittedQuery.trim()}" (${results.length})`
            : `Menampilkan katalog ${genre !== 'Semua' ? genre : ''} · Halaman ${page}`}
        </p>
        {submittedQuery.trim() && (
          <button
            onClick={() => commitSearch('')}
            className="text-xs text-purple-400 hover:underline cursor-pointer"
          >
            Kembali ke Katalog
          </button>
        )}
      </div>

      {/* Results Grid */}
      {error ? (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-5 text-sm text-red-200">{error}</div>
      ) : loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-2xl bg-[#181224] animate-pulse" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl bg-[#161022] border border-white/[0.08] p-10 text-center space-y-2">
          <Search className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-base font-semibold text-white">Donghua tidak ditemukan</p>
          <p className="text-xs text-slate-400">
            Coba kata kunci lain atau ubah filter genre dan status rilis.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {results.map((item) => (
            <DonghuaPosterCard
              key={item.slug}
              item={item}
              onClick={() => navigate({ page: 'detail', slug: item.slug })}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!submittedQuery.trim() && !loading && results.length > 0 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#181224] hover:bg-[#231B35] disabled:opacity-40 border border-white/10 text-xs font-semibold text-white cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Sebelumnya
          </button>
          <span className="text-xs text-slate-400 font-mono-num">Halaman {page}</span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={!hasNext}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#181224] hover:bg-[#231B35] disabled:opacity-40 border border-white/10 text-xs font-semibold text-white cursor-pointer"
          >
            Berikutnya
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
