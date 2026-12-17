import { useEffect, useState } from 'react';
import { Bell, BellRing, Calendar, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchSchedule } from '../lib/api';
import type { ScheduleDay } from '../types/donghua';
import { PosterImage } from '../components/PosterImage';

const JS_DAY_TO_KEY = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function SchedulePage() {
  const { navigate, hasReminder, toggleReminder } = useApp();
  const [days, setDays] = useState<ScheduleDay[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>(() => JS_DAY_TO_KEY[new Date().getDay()]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchSchedule()
      .then((res) => {
        if (!cancelled) {
          setDays(res.days);
          if (res.days.length && !res.days.some((d) => d.key === selectedDay)) {
            setSelectedDay(res.days[0].key);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal memuat jadwal.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const todayKey = JS_DAY_TO_KEY[new Date().getDay()];
  const activeDayObj = days.find((d) => d.key === selectedDay) || days[0];

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-5 pb-24 md:pb-12 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2.5">
          <Calendar className="w-6 h-6 text-purple-400" />
          Jadwal Rilis Mingguan
        </h1>
        <p className="text-sm text-slate-400">
          Pantau jam tayang donghua ongoing dan aktifkan pengingat agar tidak tertinggal episode baru.
        </p>
      </div>

      {/* Day Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {days.map((d) => {
          const isToday = d.key === todayKey;
          const active = d.key === selectedDay;
          return (
            <button
              key={d.key}
              onClick={() => setSelectedDay(d.key)}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                active
                  ? 'bg-purple-600 border-purple-400 text-white shadow-lg shadow-purple-900/30'
                  : 'bg-[#171123] border-white/[0.07] text-slate-300 hover:text-white hover:border-white/20'
              }`}
            >
              <span>{d.label}</span>
              {isToday && <span className="ml-1.5 text-[11px] text-amber-300">(Hari Ini)</span>}
              <span className="ml-1.5 text-[11px] opacity-75 font-mono-num">({d.items.length})</span>
            </button>
          );
        })}
      </div>

      {error ? (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-5 text-sm text-red-200">{error}</div>
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#181224] animate-pulse" />
          ))}
        </div>
      ) : !activeDayObj || activeDayObj.items.length === 0 ? (
        <div className="rounded-2xl bg-[#161022] border border-white/[0.08] p-10 text-center space-y-2">
          <Calendar className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-base font-semibold text-white">Tidak ada jadwal rilis di hari ini</p>
          <p className="text-xs text-slate-400">Silakan pilih hari lain pada tab di atas.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {activeDayObj.items.map((item) => {
            const reminded = hasReminder(item.slug);
            return (
              <div
                key={`${activeDayObj.key}-${item.slug}`}
                className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#171123] border border-white/[0.08] hover:border-purple-500/40 transition-colors"
              >
                <button
                  onClick={() => navigate({ page: 'detail', slug: item.slug })}
                  className="w-20 aspect-[3/4] rounded-xl overflow-hidden shrink-0 cursor-pointer"
                >
                  <PosterImage src={item.poster} alt={item.title} className="w-full h-full object-cover" />
                </button>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <button
                    onClick={() => navigate({ page: 'detail', slug: item.slug })}
                    className="text-sm font-semibold text-white hover:text-purple-300 text-left line-clamp-2 cursor-pointer"
                  >
                    {item.title}
                  </button>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono-num">
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Clock className="w-3.5 h-3.5" />
                      {item.time || 'Mingguan'}
                    </span>
                    <span className="text-white/25">·</span>
                    <span>{item.episode}</span>
                  </div>

                  <button
                    onClick={() =>
                      toggleReminder({
                        slug: item.slug,
                        title: item.title,
                        day: activeDayObj.label,
                        time: item.time,
                        poster: item.poster,
                      })
                    }
                    className={`mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      reminded
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                    }`}
                  >
                    {reminded ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                    {reminded ? 'Pengingat Aktif' : 'Ingatkan Saya'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
