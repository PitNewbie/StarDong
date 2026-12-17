export interface DonghuaCard {
  title: string;
  slug: string;
  url: string;
  poster: string;
  type: string;
  status: string;
  rating?: string;
  episodeNumber?: string;
  episodeUrl?: string;
  isHot?: boolean;
  genres?: string[];
}

export interface SpotlightItem extends DonghuaCard {
  rank: number;
  synopsis?: string;
  genres?: string[];
}

export interface HomeData {
  spotlight: SpotlightItem[];
  popular: DonghuaCard[];
  topRated: DonghuaCard[];
  latestReleases: DonghuaCard[];
  recommendations: DonghuaCard[];
  updatedAt: string;
}

export interface EpisodeItem {
  number: string | null;
  title: string;
  url: string;
  date: string | null;
}

export interface DonghuaDetail {
  id: string;
  slug: string;
  url: string;
  title: string;
  poster: string;
  rating: string | null;
  status: string | null;
  type: string | null;
  network: string | null;
  studio: string | null;
  country: string | null;
  released: string | null;
  duration: string | null;
  synopsis: string | null;
  genres: string[];
  count: number;
  episodes: EpisodeItem[];
}

export interface StreamServer {
  name: string;
  host: string;
  embed: string;
}

export interface StreamData {
  title: string;
  url: string;
  seriesSlug: string;
  seriesTitle: string;
  prevEpisodeUrl: string | null;
  nextEpisodeUrl: string | null;
  servers: StreamServer[];
}

export interface ScheduleItem {
  title: string;
  slug: string;
  url: string;
  poster: string;
  time: string;
  episode: string;
  releaseTimestamp: number | null;
}

export interface ScheduleDay {
  key: string;
  label: string;
  items: ScheduleItem[];
}

export interface BookmarkItem {
  userId?: string;
  slug: string;
  title: string;
  poster: string;
  type?: string;
  status?: string;
  rating?: string;
  createdAt: number;
}

export interface WatchHistoryItem {
  userId?: string;
  seriesSlug: string;
  seriesTitle: string;
  episodeTitle: string;
  episodeNumber?: string;
  episodeUrl: string;
  poster?: string;
  progressPct: number;
  updatedAt: number;
}

export interface ScheduleReminder {
  userId?: string;
  slug: string;
  title: string;
  day: string;
  time?: string;
  poster?: string;
  createdAt: number;
}

export interface GlobalChatMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  text: string;
  seriesSlug?: string;
  seriesTitle?: string;
  room: 'global';
  createdAt: number;
}

export interface SeriesComment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  seriesSlug: string;
  episodeNumber?: string;
  text: string;
  visibility: 'public';
  createdAt: number;
}

export interface UserPreferences {
  autoPlay: boolean;
  defaultServer: string;
  dataSaver: boolean;
}

export type PageRoute =
  | { page: 'home' }
  | { page: 'search'; initialQuery?: string; initialGenre?: string; initialStatus?: string }
  | { page: 'saved'; initialTab?: 'bookmarks' | 'history' }
  | { page: 'schedule' }
  | { page: 'account' }
  | { page: 'detail'; slug: string }
  | { page: 'stream'; episodeUrl: string; seriesSlug?: string; poster?: string };
