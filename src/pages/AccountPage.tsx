import { Bell, Bookmark, History, LogIn, LogOut, Server, ShieldCheck, Sliders, Trash2, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';

const SERVER_OPTIONS = ['Dailymotion', 'Dtube', 'Oddsey', 'OKRU'];

export function AccountPage() {
  const {
    user,
    signingIn,
    signInWithGoogle,
    signOutUser,
    bookmarks,
    history,
    reminders,
    preferences,
    updatePreferences,
    clearAllHistory,
    navigate,
  } = useApp();

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 pt-5 pb-24 md:pb-12 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2.5">
          <UserIcon className="w-6 h-6 text-purple-400" />
          Akun &amp; Preferensi
        </h1>
        <p className="text-sm text-slate-400">
          Kelola profil, sinkronisasi cloud, serta pengaturan pemutar donghua Anda.
        </p>
      </div>

      {/* Account Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#231836] via-[#181226] to-[#130E1D] border border-white/10 p-5 sm:p-6">
        {user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-16 h-16 rounded-full p-[2px] bg-gradient-to-tr from-purple-500 to-amber-400 shrink-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Profil'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-[#1C142B] flex items-center justify-center text-lg font-bold text-purple-200">
                    {(user.displayName || 'DF').slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="text-lg font-display font-bold text-white truncate">
                  {user.displayName || 'Pengguna DonghuaFlix'}
                </h2>
                <p className="text-xs text-slate-300 truncate">{user.email}</p>
                <p className="text-xs text-emerald-400 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Sinkronisasi Cloud Aktif
                </p>
              </div>
            </div>

            <button
              onClick={signOutUser}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-200 text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
              Keluar Akun
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-display font-bold text-white">Mode Tamu (Penyimpanan Lokal)</h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-lg leading-relaxed">
                Masuk dengan akun Google untuk menyimpan daftar favorit, riwayat tontonan, pengingat jadwal, dan ikut Chat Global.
              </p>
            </div>
            <button
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
            >
              <LogIn className="w-4 h-4" />
              {signingIn ? 'Menghubungkan...' : 'Masuk dengan Google'}
            </button>
          </div>
        )}
      </section>

      {/* Activity Stats */}
      <section className="grid grid-cols-3 gap-3">
        <button
          onClick={() => navigate({ page: 'saved', initialTab: 'bookmarks' })}
          className="rounded-2xl bg-[#161022] hover:bg-[#1D162C] border border-white/[0.08] p-4 text-left transition-colors cursor-pointer"
        >
          <Bookmark className="w-5 h-5 text-purple-400 mb-2" />
          <p className="text-2xl font-display font-bold text-white font-mono-num">{bookmarks.length}</p>
          <p className="text-xs text-slate-400 mt-0.5">Tersimpan</p>
        </button>

        <button
          onClick={() => navigate({ page: 'saved', initialTab: 'history' })}
          className="rounded-2xl bg-[#161022] hover:bg-[#1D162C] border border-white/[0.08] p-4 text-left transition-colors cursor-pointer"
        >
          <History className="w-5 h-5 text-emerald-400 mb-2" />
          <p className="text-2xl font-display font-bold text-white font-mono-num">{history.length}</p>
          <p className="text-xs text-slate-400 mt-0.5">Ditonton</p>
        </button>

        <button
          onClick={() => navigate({ page: 'schedule' })}
          className="rounded-2xl bg-[#161022] hover:bg-[#1D162C] border border-white/[0.08] p-4 text-left transition-colors cursor-pointer"
        >
          <Bell className="w-5 h-5 text-amber-400 mb-2" />
          <p className="text-2xl font-display font-bold text-white font-mono-num">{reminders.length}</p>
          <p className="text-xs text-slate-400 mt-0.5">Pengingat</p>
        </button>
      </section>

      {/* Player & App Preferences */}
      <section className="rounded-2xl bg-[#161022] border border-white/[0.08] divide-y divide-white/[0.07]">
        <div className="px-5 py-4 flex items-center gap-2.5">
          <Sliders className="w-4 h-4 text-purple-400" />
          <h3 className="text-base font-display font-bold text-white">Pengaturan Pemutar</h3>
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-white">Putar Otomatis Episode Berikutnya</p>
            <p className="text-xs text-slate-400">Menampilkan tombol lanjut cepat dan mode maraton</p>
          </div>
          <button
            role="switch"
            aria-checked={preferences.autoPlay}
            onClick={() => updatePreferences({ autoPlay: !preferences.autoPlay })}
            className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
              preferences.autoPlay ? 'bg-purple-600' : 'bg-white/15'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                preferences.autoPlay ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-white">Mode Hemat Data</p>
            <p className="text-xs text-slate-400">Prioritaskan server ringan saat streaming seluler</p>
          </div>
          <button
            role="switch"
            aria-checked={preferences.dataSaver}
            onClick={() => updatePreferences({ dataSaver: !preferences.dataSaver })}
            className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
              preferences.dataSaver ? 'bg-purple-600' : 'bg-white/15'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                preferences.dataSaver ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Server className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium text-white">Server Video Prioritas</p>
              <p className="text-xs text-slate-400">Dipilih otomatis saat membuka halaman stream</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {SERVER_OPTIONS.map((srv) => (
              <button
                key={srv}
                onClick={() => updatePreferences({ defaultServer: srv })}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  preferences.defaultServer === srv
                    ? 'bg-purple-600 border-purple-400 text-white'
                    : 'bg-[#1D162C] border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {srv}
              </button>
            ))}
          </div>
        </div>

        {history.length > 0 && (
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white">Bersihkan Riwayat Tontonan</p>
              <p className="text-xs text-slate-400">Menghapus seluruh daftar Lanjutkan Nonton</p>
            </div>
            <button
              onClick={clearAllHistory}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-semibold text-red-200 cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
