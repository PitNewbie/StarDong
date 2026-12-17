import { Bookmark, Calendar, Compass, Home, LogIn, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function DesktopTopBar() {
  const { route, navigate, user, signInWithGoogle, signingIn } = useApp();

  const isActive = (p: string) => route.page === p;

  return (
    <header className="hidden md:block sticky top-0 z-40 bg-[#0D0A14]/88 backdrop-blur-xl border-b border-white/[0.07]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <button
          onClick={() => navigate({ page: 'home' })}
          className="text-xl font-display font-bold tracking-tight text-white hover:text-purple-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          DonghuaFlix
        </button>

        <nav className="flex items-center gap-7 text-sm font-medium">
          <button
            onClick={() => navigate({ page: 'home' })}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              isActive('home')
                ? 'text-white border-purple-500'
                : 'text-slate-400 border-transparent hover:text-slate-100'
            }`}
          >
            Beranda
          </button>
          <button
            onClick={() => navigate({ page: 'search' })}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              isActive('search')
                ? 'text-white border-purple-500'
                : 'text-slate-400 border-transparent hover:text-slate-100'
            }`}
          >
            Jelajah &amp; Cari
          </button>
          <button
            onClick={() => navigate({ page: 'schedule' })}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              isActive('schedule')
                ? 'text-white border-purple-500'
                : 'text-slate-400 border-transparent hover:text-slate-100'
            }`}
          >
            Jadwal Rilis
          </button>
          <button
            onClick={() => navigate({ page: 'saved' })}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              isActive('saved')
                ? 'text-white border-purple-500'
                : 'text-slate-400 border-transparent hover:text-slate-100'
            }`}
          >
            Simpan
          </button>
        </nav>

        <div className="shrink-0">
          {user ? (
            <button
              onClick={() => navigate({ page: 'account' })}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#1A1426] hover:bg-[#241C34] border border-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Akun'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="w-4 h-4 text-purple-400" />
              )}
              <span className="text-xs font-semibold text-slate-100 max-w-[120px] truncate">
                {user.displayName || 'Akun Saya'}
              </span>
            </button>
          ) : (
            <button
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              {signingIn ? 'Memproses...' : 'Masuk Google'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function MobileBottomBar() {
  const { route, navigate, user } = useApp();

  const items: Array<{
    key: 'home' | 'schedule' | 'search' | 'saved' | 'account';
    label: string;
    icon: typeof Home;
  }> = [
    { key: 'home', label: 'Beranda', icon: Home },
    { key: 'schedule', label: 'Jadwal', icon: Calendar },
    { key: 'search', label: 'Cari', icon: Compass },
    { key: 'saved', label: 'Simpan', icon: Bookmark },
    { key: 'account', label: 'Akun', icon: UserIcon },
  ];

  return (
    <nav
      aria-label="Navigasi utama"
      className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-2xl bg-[#181224]/90 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/60"
    >
      <div className="grid grid-cols-5 items-center h-14 px-1">
        {items.map((item) => {
          const active = route.page === item.key;
          const Icon = item.icon;
          const isAccountAvatar = item.key === 'account' && user?.photoURL;

          return (
            <button
              key={item.key}
              onClick={() => navigate({ page: item.key })}
              aria-label={item.label}
              className="min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-transform active:scale-95"
            >
              {isAccountAvatar ? (
                <div
                  className={`w-7 h-7 rounded-full p-[1.5px] transition-all ${
                    active ? 'ring-2 ring-purple-500' : 'opacity-85'
                  }`}
                >
                  <img
                    src={user.photoURL!}
                    alt="Akun"
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                </div>
              ) : (
                <div
                  className={`w-9 h-7 rounded-xl flex items-center justify-center transition-colors ${
                    active ? 'bg-purple-600/25 text-purple-400' : 'text-slate-400'
                  }`}
                >
                  <Icon className="w-[19px] h-[19px]" strokeWidth={active ? 2.4 : 1.9} />
                </div>
              )}
              <span
                className={`text-[10px] font-medium leading-none ${
                  active ? 'text-purple-300' : 'text-slate-400'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
