import type { DonghuaDetail, HomeData, ScheduleDay, StreamData, DonghuaCard } from '../types/donghua';

export function proxyImage(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('/') || url.startsWith('data:')) return url;
  if (url.includes('donghive.vip') || url.includes('.wp.com')) {
    return `/api/image?url=${encodeURIComponent(url)}`;
  }
  return url;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Permintaan gagal (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export function fetchHome(): Promise<HomeData> {
  return fetchJson<HomeData>('/api/home');
}

export function fetchCatalog(params: {
  status?: string;
  order?: string;
  genre?: string;
  page?: number;
}): Promise<{ page: number; status: string; hasNext: boolean; results: DonghuaCard[] }> {
  const qs = new URLSearchParams();
  if (params.status) qs.set('status', params.status);
  if (params.order) qs.set('order', params.order);
  if (params.genre) qs.set('genre', params.genre);
  if (params.page) qs.set('page', String(params.page));
  return fetchJson(`/api/catalog?${qs.toString()}`);
}

export function searchDonghuaApi(query: string): Promise<{ query: string; results: DonghuaCard[] }> {
  return fetchJson(`/api/search?q=${encodeURIComponent(query)}`);
}

export function fetchDetail(slug: string): Promise<DonghuaDetail> {
  return fetchJson(`/api/detail/${encodeURIComponent(slug)}`);
}

export function fetchStream(episodeUrl: string): Promise<StreamData> {
  return fetchJson(`/api/stream?url=${encodeURIComponent(episodeUrl)}`);
}

export function fetchSchedule(): Promise<{ days: ScheduleDay[]; updatedAt: string }> {
  return fetchJson('/api/schedule');
}
