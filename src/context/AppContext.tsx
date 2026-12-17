import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, sanitizeId } from '../lib/firebase';
import type {
  BookmarkItem,
  GlobalChatMessage,
  PageRoute,
  ScheduleReminder,
  UserPreferences,
  WatchHistoryItem,
} from '../types/donghua';

const LS_BOOKMARKS = 'donghuaflix_bookmarks_v1';
const LS_HISTORY = 'donghuaflix_history_v1';
const LS_REMINDERS = 'donghuaflix_reminders_v1';
const LS_PREFS = 'donghuaflix_prefs_v1';

const DEFAULT_PREFS: UserPreferences = {
  autoPlay: true,
  defaultServer: 'Dailymotion',
  dataSaver: false,
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function toMillis(val: unknown): number {
  if (typeof val === 'number') return val;
  if (val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function parseRouteFromHash(): PageRoute {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const params = new URLSearchParams(queryPart || '');

  if (pathPart === '/search') {
    return {
      page: 'search',
      initialQuery: params.get('q') || undefined,
      initialGenre: params.get('genre') || undefined,
      initialStatus: params.get('status') || undefined,
    };
  }
  if (pathPart === '/saved') {
    const tab = params.get('tab') === 'history' ? 'history' : 'bookmarks';
    return { page: 'saved', initialTab: tab };
  }
  if (pathPart === '/schedule') {
    return { page: 'schedule' };
  }
  if (pathPart === '/account') {
    return { page: 'account' };
  }
  if (pathPart.startsWith('/donghua/')) {
    const slug = decodeURIComponent(pathPart.slice('/donghua/'.length));
    if (slug) return { page: 'detail', slug };
  }
  if (pathPart === '/watch') {
    const ep = params.get('ep');
    if (ep) {
      return {
        page: 'stream',
        episodeUrl: ep,
        seriesSlug: params.get('series') || undefined,
        poster: params.get('poster') || undefined,
      };
    }
  }
  return { page: 'home' };
}

function buildHashFromRoute(r: PageRoute): string {
  switch (r.page) {
    case 'home':
      return '#/';
    case 'search': {
      const qs = new URLSearchParams();
      if (r.initialQuery) qs.set('q', r.initialQuery);
      if (r.initialGenre) qs.set('genre', r.initialGenre);
      if (r.initialStatus) qs.set('status', r.initialStatus);
      const qStr = qs.toString();
      return qStr ? `#/search?${qStr}` : '#/search';
    }
    case 'saved':
      return r.initialTab === 'history' ? '#/saved?tab=history' : '#/saved';
    case 'schedule':
      return '#/schedule';
    case 'account':
      return '#/account';
    case 'detail':
      return `#/donghua/${encodeURIComponent(r.slug)}`;
    case 'stream': {
      const qs = new URLSearchParams();
      qs.set('ep', r.episodeUrl);
      if (r.seriesSlug) qs.set('series', r.seriesSlug);
      if (r.poster) qs.set('poster', r.poster);
      return `#/watch?${qs.toString()}`;
    }
  }
}

interface AppContextValue {
  route: PageRoute;
  navigate: (next: PageRoute) => void;
  goBack: () => void;
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  bookmarks: BookmarkItem[];
  isBookmarked: (slug: string) => boolean;
  toggleBookmark: (item: Omit<BookmarkItem, 'createdAt' | 'userId'>) => Promise<void>;
  history: WatchHistoryItem[];
  recordHistory: (item: Omit<WatchHistoryItem, 'updatedAt' | 'userId'>) => Promise<void>;
  removeHistoryItem: (seriesSlug: string) => Promise<void>;
  clearAllHistory: () => Promise<void>;
  reminders: ScheduleReminder[];
  hasReminder: (slug: string) => boolean;
  toggleReminder: (item: Omit<ScheduleReminder, 'createdAt' | 'userId'>) => Promise<void>;
  globalChat: GlobalChatMessage[];
  sendGlobalMessage: (text: string, seriesRef?: { slug: string; title: string }) => Promise<void>;
  isChatOpen: boolean;
  setIsChatOpen: (open: boolean) => void;
  isNotifOpen: boolean;
  setIsNotifOpen: (open: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<PageRoute>(() => parseRouteFromHash());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences>(() => readLocal(LS_PREFS, DEFAULT_PREFS));
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => readLocal(LS_BOOKMARKS, []));
  const [history, setHistory] = useState<WatchHistoryItem[]>(() => readLocal(LS_HISTORY, []));
  const [reminders, setReminders] = useState<ScheduleReminder[]>(() => readLocal(LS_REMINDERS, []));
  const [globalChat, setGlobalChat] = useState<GlobalChatMessage[]>([]);

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Hash navigation sync
  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseRouteFromHash());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((next: PageRoute) => {
    const targetHash = buildHashFromRoute(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const goBack = useCallback(() => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      navigate({ page: 'home' });
    }
  }, [navigate]);

  // Auth listener + user profile bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);
      if (u && u.emailVerified) {
        const uid = sanitizeId(u.uid);
        const profileRef = doc(db, 'users', uid);
        try {
          const snap = await getDoc(profileRef);
          if (!snap.exists()) {
            const payload = {
              uid,
              displayName: (u.displayName || 'Penjelajah').slice(0, 80),
              ...(u.email ? { email: u.email.slice(0, 160) } : {}),
              ...(u.photoURL ? { photoURL: u.photoURL.slice(0, 500) } : {}),
              autoPlay: preferences.autoPlay,
              defaultServer: preferences.defaultServer.slice(0, 60),
              dataSaver: preferences.dataSaver,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(profileRef, payload);
          } else {
            const d = snap.data();
            const nextPrefs: UserPreferences = {
              autoPlay: typeof d.autoPlay === 'boolean' ? d.autoPlay : DEFAULT_PREFS.autoPlay,
              defaultServer: typeof d.defaultServer === 'string' ? d.defaultServer : DEFAULT_PREFS.defaultServer,
              dataSaver: typeof d.dataSaver === 'boolean' ? d.dataSaver : DEFAULT_PREFS.dataSaver,
            };
            setPreferences(nextPrefs);
            writeLocal(LS_PREFS, nextPrefs);
          }
        } catch (err) {
          console.warn('Profile sync warning:', err);
        }
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Firestore live listeners when authenticated
  const uid = user?.emailVerified ? sanitizeId(user.uid) : null;

  useEffect(() => {
    if (!authReady || !uid) {
      setBookmarks(readLocal(LS_BOOKMARKS, []));
      setHistory(readLocal(LS_HISTORY, []));
      setReminders(readLocal(LS_REMINDERS, []));
      return;
    }

    const bookmarksPath = `users/${uid}/bookmarks`;
    const unsubBookmarks = onSnapshot(
      query(collection(db, bookmarksPath), where('userId', '==', uid), limit(100)),
      (snap) => {
        const list: BookmarkItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              userId: data.userId,
              slug: data.slug,
              title: data.title,
              poster: data.poster || '',
              type: data.type,
              status: data.status,
              rating: data.rating,
              createdAt: toMillis(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAt - a.createdAt);
        setBookmarks(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, bookmarksPath),
    );

    const historyPath = `users/${uid}/history`;
    const unsubHistory = onSnapshot(
      query(collection(db, historyPath), where('userId', '==', uid), limit(100)),
      (snap) => {
        const list: WatchHistoryItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              userId: data.userId,
              seriesSlug: data.seriesSlug,
              seriesTitle: data.seriesTitle,
              episodeTitle: data.episodeTitle,
              episodeNumber: data.episodeNumber,
              episodeUrl: data.episodeUrl,
              poster: data.poster || '',
              progressPct: Number(data.progressPct) || 0,
              updatedAt: toMillis(data.updatedAt),
            };
          })
          .sort((a, b) => b.updatedAt - a.updatedAt);
        setHistory(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, historyPath),
    );

    const remindersPath = `users/${uid}/reminders`;
    const unsubReminders = onSnapshot(
      query(collection(db, remindersPath), where('userId', '==', uid), limit(100)),
      (snap) => {
        const list: ScheduleReminder[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              userId: data.userId,
              slug: data.slug,
              title: data.title,
              day: data.day,
              time: data.time,
              poster: data.poster || '',
              createdAt: toMillis(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAt - a.createdAt);
        setReminders(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, remindersPath),
    );

    return () => {
      unsubBookmarks();
      unsubHistory();
      unsubReminders();
    };
  }, [authReady, uid]);

  // Global chat live listener (public room)
  useEffect(() => {
    const path = 'globalChat';
    const q = query(collection(db, path), where('room', '==', 'global'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const msgs: GlobalChatMessage[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: data.authorId,
              authorName: data.authorName,
              authorAvatar: data.authorAvatar,
              text: data.text,
              seriesSlug: data.seriesSlug,
              seriesTitle: data.seriesTitle,
              room: 'global' as const,
              createdAt: toMillis(data.createdAt),
            };
          })
          .sort((a, b) => a.createdAt - b.createdAt);
        setGlobalChat(msgs);
      },
      (err) => {
        console.warn('Global chat listener warning:', err);
      },
    );
    return unsub;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Berhasil masuk dengan akun Google');
    } catch (err) {
      console.error('Login error:', err);
      showToast('Gagal masuk. Silakan coba lagi.');
    } finally {
      setSigningIn(false);
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast('Anda telah keluar dari akun');
  }, [showToast]);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const next = { ...preferences, ...patch };
      setPreferences(next);
      writeLocal(LS_PREFS, next);
      if (uid) {
        const path = `users/${uid}`;
        try {
          await updateDoc(doc(db, 'users', uid), {
            autoPlay: next.autoPlay,
            defaultServer: next.defaultServer.slice(0, 60),
            dataSaver: next.dataSaver,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      showToast('Pengaturan disimpan');
    },
    [preferences, uid, showToast],
  );

  const isBookmarked = useCallback(
    (slug: string) => {
      const safe = sanitizeId(slug);
      return bookmarks.some((b) => sanitizeId(b.slug) === safe);
    },
    [bookmarks],
  );

  const toggleBookmark = useCallback(
    async (item: Omit<BookmarkItem, 'createdAt' | 'userId'>) => {
      const safeSlug = sanitizeId(item.slug);
      const exists = bookmarks.some((b) => sanitizeId(b.slug) === safeSlug);

      if (uid) {
        const path = `users/${uid}/bookmarks/${safeSlug}`;
        try {
          if (exists) {
            await deleteDoc(doc(db, 'users', uid, 'bookmarks', safeSlug));
            showToast('Dihapus dari daftar simpan');
          } else {
            await setDoc(doc(db, 'users', uid, 'bookmarks', safeSlug), {
              userId: uid,
              slug: safeSlug,
              title: item.title.slice(0, 200),
              poster: (item.poster || '').slice(0, 600),
              ...(item.type ? { type: item.type.slice(0, 40) } : {}),
              ...(item.status ? { status: item.status.slice(0, 40) } : {}),
              ...(item.rating ? { rating: item.rating.slice(0, 20) } : {}),
              createdAt: serverTimestamp(),
            });
            showToast('Disimpan ke koleksi Anda');
          }
        } catch (err) {
          handleFirestoreError(err, exists ? OperationType.DELETE : OperationType.CREATE, path);
        }
      } else {
        const next = exists
          ? bookmarks.filter((b) => sanitizeId(b.slug) !== safeSlug)
          : [{ ...item, slug: safeSlug, createdAt: Date.now() }, ...bookmarks];
        setBookmarks(next);
        writeLocal(LS_BOOKMARKS, next);
        showToast(exists ? 'Dihapus dari daftar simpan' : 'Disimpan (mode lokal)');
      }
    },
    [bookmarks, uid, showToast],
  );

  const recordHistory = useCallback(
    async (item: Omit<WatchHistoryItem, 'updatedAt' | 'userId'>) => {
      const safeSlug = sanitizeId(item.seriesSlug);
      const progressPct = Math.min(100, Math.max(5, Math.round(item.progressPct || 35)));

      if (uid) {
        const path = `users/${uid}/history/${safeSlug}`;
        const existingItem = history.find((h) => sanitizeId(h.seriesSlug) === safeSlug);
        try {
          const ref = doc(db, 'users', uid, 'history', safeSlug);
          if (existingItem) {
            await updateDoc(ref, {
              seriesTitle: item.seriesTitle.slice(0, 200),
              episodeTitle: item.episodeTitle.slice(0, 240),
              ...(item.episodeNumber ? { episodeNumber: item.episodeNumber.slice(0, 40) } : {}),
              episodeUrl: item.episodeUrl.slice(0, 600),
              ...(item.poster ? { poster: item.poster.slice(0, 600) } : {}),
              progressPct,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(ref, {
              userId: uid,
              seriesSlug: safeSlug,
              seriesTitle: item.seriesTitle.slice(0, 200),
              episodeTitle: item.episodeTitle.slice(0, 240),
              ...(item.episodeNumber ? { episodeNumber: item.episodeNumber.slice(0, 40) } : {}),
              episodeUrl: item.episodeUrl.slice(0, 600),
              ...(item.poster ? { poster: item.poster.slice(0, 600) } : {}),
              progressPct,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      } else {
        const filtered = history.filter((h) => sanitizeId(h.seriesSlug) !== safeSlug);
        const next: WatchHistoryItem[] = [
          { ...item, seriesSlug: safeSlug, progressPct, updatedAt: Date.now() },
          ...filtered,
        ].slice(0, 40);
        setHistory(next);
        writeLocal(LS_HISTORY, next);
      }
    },
    [history, uid],
  );

  const removeHistoryItem = useCallback(
    async (seriesSlug: string) => {
      const safeSlug = sanitizeId(seriesSlug);
      if (uid) {
        const path = `users/${uid}/history/${safeSlug}`;
        try {
          await deleteDoc(doc(db, 'users', uid, 'history', safeSlug));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        const next = history.filter((h) => sanitizeId(h.seriesSlug) !== safeSlug);
        setHistory(next);
        writeLocal(LS_HISTORY, next);
      }
      showToast('Riwayat dihapus');
    },
    [history, uid, showToast],
  );

  const clearAllHistory = useCallback(async () => {
    if (uid) {
      await Promise.all(
        history.map((h) => deleteDoc(doc(db, 'users', uid, 'history', sanitizeId(h.seriesSlug)))),
      );
    } else {
      setHistory([]);
      writeLocal(LS_HISTORY, []);
    }
    showToast('Semua riwayat tontonan dibersihkan');
  }, [history, uid, showToast]);

  const hasReminder = useCallback(
    (slug: string) => {
      const safe = sanitizeId(slug);
      return reminders.some((r) => sanitizeId(r.slug) === safe);
    },
    [reminders],
  );

  const toggleReminder = useCallback(
    async (item: Omit<ScheduleReminder, 'createdAt' | 'userId'>) => {
      const safeSlug = sanitizeId(item.slug);
      const exists = reminders.some((r) => sanitizeId(r.slug) === safeSlug);

      if (uid) {
        const path = `users/${uid}/reminders/${safeSlug}`;
        try {
          if (exists) {
            await deleteDoc(doc(db, 'users', uid, 'reminders', safeSlug));
            showToast('Pengingat rilis dimatikan');
          } else {
            await setDoc(doc(db, 'users', uid, 'reminders', safeSlug), {
              userId: uid,
              slug: safeSlug,
              title: item.title.slice(0, 200),
              day: item.day.slice(0, 30),
              ...(item.time ? { time: item.time.slice(0, 40) } : {}),
              ...(item.poster ? { poster: item.poster.slice(0, 600) } : {}),
              createdAt: serverTimestamp(),
            });
            showToast(`Pengingat aktif untuk hari ${item.day}`);
          }
        } catch (err) {
          handleFirestoreError(err, exists ? OperationType.DELETE : OperationType.CREATE, path);
        }
      } else {
        const next = exists
          ? reminders.filter((r) => sanitizeId(r.slug) !== safeSlug)
          : [{ ...item, slug: safeSlug, createdAt: Date.now() }, ...reminders];
        setReminders(next);
        writeLocal(LS_REMINDERS, next);
        showToast(exists ? 'Pengingat rilis dimatikan' : `Pengingat aktif untuk hari ${item.day}`);
      }
    },
    [reminders, uid, showToast],
  );

  const sendGlobalMessage = useCallback(
    async (text: string, seriesRef?: { slug: string; title: string }) => {
      if (!user || !user.emailVerified || !uid) {
        showToast('Masuk dengan Google terlebih dahulu untuk mengirim pesan');
        return;
      }
      const trimmed = text.trim().slice(0, 500);
      if (!trimmed) return;

      const path = 'globalChat';
      try {
        await addDoc(collection(db, path), {
          authorId: uid,
          authorName: (user.displayName || 'Penjelajah').slice(0, 80),
          ...(user.photoURL ? { authorAvatar: user.photoURL.slice(0, 500) } : {}),
          text: trimmed,
          ...(seriesRef?.slug ? { seriesSlug: sanitizeId(seriesRef.slug) } : {}),
          ...(seriesRef?.title ? { seriesTitle: seriesRef.title.slice(0, 200) } : {}),
          room: 'global',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user, uid, showToast],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      goBack,
      user,
      authReady,
      signingIn,
      signInWithGoogle,
      signOutUser,
      preferences,
      updatePreferences,
      bookmarks,
      isBookmarked,
      toggleBookmark,
      history,
      recordHistory,
      removeHistoryItem,
      clearAllHistory,
      reminders,
      hasReminder,
      toggleReminder,
      globalChat,
      sendGlobalMessage,
      isChatOpen,
      setIsChatOpen,
      isNotifOpen,
      setIsNotifOpen,
      toast,
      showToast,
    }),
    [
      route,
      navigate,
      goBack,
      user,
      authReady,
      signingIn,
      signInWithGoogle,
      signOutUser,
      preferences,
      updatePreferences,
      bookmarks,
      isBookmarked,
      toggleBookmark,
      history,
      recordHistory,
      removeHistoryItem,
      clearAllHistory,
      reminders,
      hasReminder,
      toggleReminder,
      globalChat,
      sendGlobalMessage,
      isChatOpen,
      isNotifOpen,
      toast,
      showToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
