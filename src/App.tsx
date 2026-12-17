import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DesktopTopBar, MobileBottomBar } from './components/Navigation';
import { GlobalChatDrawer } from './components/GlobalChatDrawer';
import { NotificationsSheet } from './components/NotificationsSheet';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { SavedPage } from './pages/SavedPage';
import { SchedulePage } from './pages/SchedulePage';
import { AccountPage } from './pages/AccountPage';
import { DetailPage } from './pages/DetailPage';
import { StreamPage } from './pages/StreamPage';
import type { HomeData } from './types/donghua';

function AppShell() {
  const { route, toast } = useApp();
  const [homeCache, setHomeCache] = useState<HomeData | null>(null);

  return (
    <div className="min-h-screen bg-[#0D0A14] text-slate-100 flex flex-col">
      <DesktopTopBar />

      <main className="flex-1">
        {route.page === 'home' && <HomePage onHomeDataLoaded={setHomeCache} />}
        {route.page === 'search' && (
          <SearchPage
            initialQuery={route.initialQuery}
            initialGenre={route.initialGenre}
            initialStatus={route.initialStatus}
          />
        )}
        {route.page === 'saved' && <SavedPage initialTab={route.initialTab} />}
        {route.page === 'schedule' && <SchedulePage />}
        {route.page === 'account' && <AccountPage />}
        {route.page === 'detail' && <DetailPage slug={route.slug} />}
        {route.page === 'stream' && (
          <StreamPage
            episodeUrl={route.episodeUrl}
            seriesSlug={route.seriesSlug}
            poster={route.poster}
          />
        )}
      </main>

      <MobileBottomBar />
      <GlobalChatDrawer />
      <NotificationsSheet latestReleases={homeCache?.latestReleases || []} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#241B35] border border-purple-500/40 text-xs sm:text-sm font-medium text-white shadow-xl backdrop-blur-md whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
