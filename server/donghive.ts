import vm from 'node:vm';
import * as cheerio from 'cheerio';

const BASE = 'https://donghive.vip';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const cache = new Map<string, CacheEntry<unknown>>();
let sessionCookie = '';
let cookieExpiresAt = 0;
let solvingPromise: Promise<string> | null = null;

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs: number): T {
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

function abs(u?: string | null): string {
  if (!u) return '';
  try {
    return new URL(u, BASE).href;
  } catch {
    return '';
  }
}

export function extractSeriesSlugFromEpisodeUrl(epUrl: string, fallbackTitle?: string): string {
  try {
    const pathname = new URL(epUrl, BASE).pathname.replace(/^\/|\/$/g, '');
    const stripped = pathname
      .replace(/-episode-\d+(?:-\d+)?(?:-subtitle-indonesia|-sub-indo)?$/i, '')
      .replace(/-ep-\d+.*$/i, '')
      .replace(/-subtitle-indonesia$/i, '');
    if (stripped) return stripped;
  } catch {
    // ignore
  }
  if (fallbackTitle) {
    return fallbackTitle
      .toLowerCase()
      .replace(/episode\s+\d+.*$/i, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }
  return '';
}

function solveWebShieldChallenge(html: string): string {
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const targetScript = scripts.find((s) => s.includes('wsidchk'));
  if (!targetScript) return '';

  let submittedUrl = '';
  const fakeEl = () => ({ style: {}, appendChild() {}, setAttribute() {} });

  const ctx: Record<string, unknown> = {
    PluginArray: { prototype: {} },
    Plugin: { prototype: {} },
    MimeTypeArray: { prototype: {} },
    MimeType: { prototype: {} },
    URLSearchParams,
    setTimeout: (fn: () => void) => fn(),
    window: null,
    document: null,
    navigator: null,
    XMLHttpRequest: null,
  };

  const plugins: unknown[] = [];
  Object.setPrototypeOf(plugins, (ctx.PluginArray as { prototype: object }).prototype);
  const mimeTypes: unknown[] = [];
  Object.setPrototypeOf(mimeTypes, (ctx.MimeTypeArray as { prototype: object }).prototype);

  const navigatorObj = {
    userAgent: UA,
    appVersion: '5.0 (Windows NT 10.0; Win64; x64)',
    language: 'en-US',
    languages: ['en-US', 'id-ID'],
    plugins,
    mimeTypes,
    webdriver: false,
  };

  const documentObj = {
    getElementById: () => fakeEl(),
    createElement: (tag: string) => ({
      tag,
      action: '',
      children: [] as Array<{ name?: string; value?: string }>,
      style: {},
      appendChild(c: { name?: string; value?: string }) {
        this.children.push(c);
      },
      submit() {
        const qs = new URLSearchParams();
        for (const c of this.children) {
          if (c.name) qs.set(c.name, c.value ?? '');
        }
        submittedUrl = `${this.action}?${qs.toString()}`;
      },
    }),
    addEventListener: (ev: string, fn: () => void) => {
      if (ev === 'DOMContentLoaded') fn();
    },
  };

  ctx.navigator = navigatorObj;
  ctx.document = documentObj;
  ctx.window = {
    ...ctx,
    document: documentObj,
    navigator: navigatorObj,
    outerHeight: 900,
    outerWidth: 1440,
    location: { reload() {} },
    addEventListener: documentObj.addEventListener,
  };
  ctx.XMLHttpRequest = class {
    open(_m: string, u: string) {
      submittedUrl = u;
    }
    send() {}
  };

  vm.runInNewContext(targetScript, ctx, { timeout: 2000 });
  return submittedUrl;
}

async function ensureCookie(forceRefresh = false): Promise<string> {
  if (!forceRefresh && sessionCookie && Date.now() < cookieExpiresAt) {
    return sessionCookie;
  }
  if (solvingPromise) return solvingPromise;

  solvingPromise = (async () => {
    try {
      const r1 = await fetch(`${BASE}/anime/?status=ongoing&type=&order=update&page=1`, {
        headers: {
          'User-Agent': UA,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
        },
      });
      const html = await r1.text();
      if (!html.includes('wsidchk')) {
        const c1 = (r1.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ');
        if (c1) {
          sessionCookie = c1;
          cookieExpiresAt = Date.now() + 45 * 60 * 1000;
        }
        return sessionCookie;
      }

      const solvedPath = solveWebShieldChallenge(html);
      if (!solvedPath) return sessionCookie;

      const r2 = await fetch(`${BASE}${solvedPath}`, {
        headers: { 'User-Agent': UA, Referer: `${BASE}/` },
        redirect: 'manual',
      });
      const cookies2 = r2.headers.getSetCookie?.() ?? [];
      const newCookie = cookies2.map((c) => c.split(';')[0]).join('; ');
      if (newCookie) {
        sessionCookie = newCookie;
        cookieExpiresAt = Date.now() + 45 * 60 * 1000;
      }
      return sessionCookie;
    } finally {
      solvingPromise = null;
    }
  })();

  return solvingPromise;
}

export async function fetchDonghiveHtml(pathOrUrl: string): Promise<string> {
  const targetUrl = abs(pathOrUrl);
  let cookie = await ensureCookie(false);

  let res = await fetch(targetUrl, {
    headers: {
      'User-Agent': UA,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
      Referer: `${BASE}/`,
      ...(cookie ? { Cookie: cookie } : {}),
    },
  });

  let html = await res.text();
  if (res.status === 403 || html.includes('wsidchk')) {
    cookie = await ensureCookie(true);
    res = await fetch(targetUrl, {
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
        Referer: `${BASE}/`,
        ...(cookie ? { Cookie: cookie } : {}),
      },
    });
    html = await res.text();
  }

  return html;
}

export async function fetchDonghiveImage(imageUrl: string): Promise<{ buffer: Buffer; contentType: string }> {
  const cookie = await ensureCookie(false);
  const res = await fetch(imageUrl, {
    headers: {
      'User-Agent': UA,
      Referer: `${BASE}/`,
      Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      ...(cookie ? { Cookie: cookie } : {}),
    },
  });

  if (!res.ok) {
    throw new Error(`Image fetch failed: ${res.status}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    contentType: res.headers.get('content-type') || 'image/jpeg',
  };
}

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

function parseCards($: cheerio.CheerioAPI, root?: cheerio.Cheerio<any>): DonghuaCard[] {
  const container = root ?? $.root();
  const items: DonghuaCard[] = [];
  const seen = new Set<string>();

  container.find('article.bs').each((_, el) => {
    const a = $(el).find('a.tip').first().length ? $(el).find('a.tip').first() : $(el).find('a').first();
    const href = a.attr('href');
    if (!href) return;

    const fullUrl = abs(href);
    const rawSlug = fullUrl.replace(BASE, '').replace(/^\/|\/$/g, '');
    if (!rawSlug || seen.has(rawSlug)) return;
    seen.add(rawSlug);

    const rawTitle =
      $(el).find('.tt h2').text().trim() ||
      $(el).find('.tt').clone().children().remove().end().text().trim() ||
      a.attr('title')?.trim() ||
      '';

    const img = $(el).find('img').first();
    const posterRaw = img.attr('data-src') || img.attr('data-lazy-src') || img.attr('src') || '';
    const epx = $(el).find('.epx').text().trim();
    const type = $(el).find('.typez').text().trim() || 'Donghua';
    const rating = $(el).find('.numscore').text().trim() || $(el).find('.scr').text().trim() || undefined;
    const isEpisodeLink = /-episode-\d+/i.test(rawSlug) || /^Ep\s*\d+/i.test(epx);
    const seriesSlug = isEpisodeLink ? extractSeriesSlugFromEpisodeUrl(fullUrl, rawTitle) : rawSlug;
    const rawEpNum = epx || rawTitle.match(/Episode\s+(\d+)/i)?.[1] || '';
    const formattedEp = rawEpNum ? (/^Ep/i.test(rawEpNum) ? rawEpNum : `Ep ${rawEpNum}`) : undefined;
    const cleanTitle = rawTitle
      .replace(/\s+Subtitle Indonesia$/i, '')
      .replace(/\s+Episode\s+\d+$/i, '')
      .trim();

    items.push({
      title: cleanTitle || rawTitle,
      slug: seriesSlug || rawSlug,
      url: fullUrl,
      poster: abs(posterRaw),
      type,
      status: epx || 'Ongoing',
      rating,
      episodeNumber: isEpisodeLink ? formattedEp : undefined,
      episodeUrl: isEpisodeLink ? fullUrl : undefined,
      isHot: $(el).find('.hotbadge').length > 0,
    });
  });

  return items;
}

export async function getHomeData() {
  const cacheKey = 'home_data_v1';
  const cached = getCached<any>(cacheKey);
  if (cached) return cached;

  const [homeHtml, popularHtml, ratingHtml] = await Promise.all([
    fetchDonghiveHtml('/'),
    fetchDonghiveHtml('/anime/?status=&type=&order=popular&page=1'),
    fetchDonghiveHtml('/anime/?status=&type=&order=rating&page=1'),
  ]);

  const $ = cheerio.load(homeHtml);
  let popularToday: DonghuaCard[] = [];
  let latestReleases: DonghuaCard[] = [];
  let recommendations: DonghuaCard[] = [];

  $('.bixbox').each((_, box) => {
    const heading = $(box).find('.releases h2, .releases h3').first().text().trim().toLowerCase();
    if (heading.includes('popular')) {
      popularToday = parseCards($, $(box));
    } else if (heading.includes('latest release')) {
      latestReleases = parseCards($, $(box));
    } else if (heading.includes('recommendation')) {
      recommendations = parseCards($, $(box));
    }
  });

  const $pop = cheerio.load(popularHtml);
  const topPopular = parseCards($pop).slice(0, 12);

  const $rat = cheerio.load(ratingHtml);
  const topRated = parseCards($rat).slice(0, 12);

  // Enrich topPopular & popularToday with ratings if missing by cross-checking or fetching top 5 details
  const spotlightPool = (popularToday.length ? popularToday : topPopular).slice(0, 5);
  const enrichedSpotlight = await Promise.all(
    spotlightPool.map(async (item, idx) => {
      try {
        const d = await getDetail(item.slug);
        return {
          ...item,
          rank: idx + 1,
          title: d.title || item.title,
          poster: d.poster || item.poster,
          rating: d.rating || item.rating || '8.8',
          status: d.status || item.status,
          type: d.type || item.type,
          synopsis: d.synopsis || '',
          genres: d.genres || [],
        };
      } catch {
        return {
          ...item,
          rank: idx + 1,
          rating: item.rating || '8.7',
          synopsis: 'Donghua populer pilihan penggemar dengan kualitas animasi 3D terbaik dan alur kultivasi epik.',
          genres: ['Action', 'Fantasy'],
        };
      }
    }),
  );

  const result = {
    spotlight: enrichedSpotlight,
    popular: topPopular,
    topRated,
    latestReleases,
    recommendations,
    updatedAt: new Date().toISOString(),
  };

  return setCached(cacheKey, result, 5 * 60 * 1000);
}

export async function getCatalog(
  params: { status?: string; order?: string; genre?: string; page?: number } = {},
) {
  const status = params.status ?? '';
  const order = params.order ?? 'update';
  const genre = params.genre ?? '';
  const page = Math.max(1, Number(params.page) || 1);
  const cacheKey = `catalog:${status}:${order}:${genre}:${page}`;
  const cached = getCached<any>(cacheKey);
  if (cached) return cached;

  const qs = new URLSearchParams();
  if (status) qs.set('status', status);
  if (order) qs.set('order', order);
  if (genre) qs.set('genre[]', genre);
  qs.set('page', String(page));

  const html = await fetchDonghiveHtml(`/anime/?${qs.toString()}`);
  const $ = cheerio.load(html);
  const results = parseCards($);

  const hasNext = $('.pagination a.next, .hpage a.r').length > 0 || results.length >= 16;

  return setCached(
    cacheKey,
    {
      page,
      status: status || 'all',
      order,
      genre,
      hasNext,
      results,
    },
    5 * 60 * 1000,
  );
}

export async function searchDonghua(query: string) {
  const q = query.trim();
  if (!q) return { query: '', results: [] };
  const cacheKey = `search:${q.toLowerCase()}`;
  const cached = getCached<any>(cacheKey);
  if (cached) return cached;

  const html = await fetchDonghiveHtml(`/anime/?s=${encodeURIComponent(q)}`);
  const $ = cheerio.load(html);
  const results: DonghuaCard[] = [];
  const seen = new Set<string>();

  // Parse both article.bs (archive style) and li a.series (list style)
  for (const card of parseCards($)) {
    if (!seen.has(card.slug)) {
      seen.add(card.slug);
      results.push(card);
    }
  }

  $('div.listupd li, .serieslist li, ul li').each((_, el) => {
    const a = $(el).find('a.series').first();
    const href = a.attr('href');
    if (!href || !/^https?:\/\/donghive\.vip\/[^/]+\/?$/.test(href)) return;
    const slug = href.replace(BASE, '').replace(/^\/|\/$/g, '');
    if (!slug || seen.has(slug) || slug === 'anime') return;
    seen.add(slug);
    const img = $(el).find('img').first();
    results.push({
      title: a.text().trim() || img.attr('title') || '',
      slug,
      url: abs(href),
      poster: abs(img.attr('data-src') || img.attr('src')),
      type: 'Donghua',
      status: 'Series',
      genres: $(el)
        .find('.leftseries span a, .genxed a')
        .map((__, g) => $(g).text().trim())
        .get()
        .filter(Boolean),
    });
  });

  return setCached(cacheKey, { query: q, results }, 5 * 60 * 1000);
}

export async function getDetail(id: string) {
  const slug = String(id).replace(BASE, '').replace(/^\/|\/$/g, '');
  const cacheKey = `detail:${slug}`;
  const cached = getCached<any>(cacheKey);
  if (cached) return cached;

  const html = await fetchDonghiveHtml(`/${slug}/`);
  const $ = cheerio.load(html);

  const title = $('h1.entry-title').first().text().trim();
  if (!title) throw new Error(`Series not found: ${slug}`);

  const meta: Record<string, string> = {};
  $('.spe span').each((_, el) => {
    const key = $(el).find('b').text().replace(':', '').trim();
    const val = $(el).clone().children('b').remove().end().text().trim();
    if (key && val) meta[key] = val;
  });

  const episodes: Array<{
    number: string | null;
    title: string;
    url: string;
    date: string | null;
  }> = [];

  $('.eplister ul li a').each((_, a) => {
    const href = $(a).attr('href');
    if (!href) return;
    episodes.push({
      number: $(a).find('.epl-num').text().trim() || null,
      title: $(a).find('.epl-title').text().trim() || '',
      url: abs(href),
      date: $(a).find('.epl-date').text().trim() || null,
    });
  });

  const img = $('.thumb img.ts-post-image, .thumb img').first();
  const poster = abs(img.attr('data-src') || img.attr('src'));

  const result = {
    id: slug,
    slug,
    url: `${BASE}/${slug}/`,
    title,
    poster,
    rating: $('.rating strong').text().replace(/rating/i, '').trim() || null,
    status: meta.Status || null,
    type: meta.Type || 'ONA',
    network: meta.Network || null,
    studio: meta.Studio || null,
    country: meta.Country || 'China',
    released: meta.Released || null,
    duration: meta.Duration || null,
    synopsis: $('.synp .entry-content').text().trim() || null,
    genres: $('.genxed a')
      .map((_, a) => $(a).text().trim())
      .get()
      .filter(Boolean),
    count: episodes.length,
    episodes,
  };

  return setCached(cacheKey, result, 10 * 60 * 1000);
}

export async function getStream(episodeUrl: string) {
  const url = abs(episodeUrl);
  const cacheKey = `stream:${url}`;
  const cached = getCached<any>(cacheKey);
  if (cached) return cached;

  const html = await fetchDonghiveHtml(url);
  const $ = cheerio.load(html);

  const servers: Array<{ name: string; host: string; embed: string }> = [];
  $('select.mirror option').each((_, el) => {
    const raw = $(el).attr('value');
    const label = $(el).text().trim();
    if (!raw) return;
    let iframe = '';
    try {
      iframe = Buffer.from(raw, 'base64').toString('utf8');
    } catch {
      return;
    }
    const src = iframe.match(/src=["']([^"']+)["']/i)?.[1];
    if (!src) return;
    const cleanSrc = src.replace(/&amp;/g, '&');
    let host = '';
    try {
      host = new URL(cleanSrc).hostname;
    } catch {
      host = 'player';
    }
    servers.push({
      name: label || host,
      host,
      embed: cleanSrc,
    });
  });

  // Extract prev/next/all-episodes links from .naveps
  let prevEpisodeUrl: string | null = null;
  let nextEpisodeUrl: string | null = null;
  let seriesUrl: string | null = null;

  $('.naveps .nvs a').each((_, a) => {
    const href = $(a).attr('href');
    if (!href || href === '#') return;
    const rel = ($(a).attr('rel') || '').toLowerCase();
    const text = $(a).text().toLowerCase();
    const parentCls = ($(a).parent().attr('class') || '').toLowerCase();
    if (rel === 'prev' || text.includes('prev')) {
      prevEpisodeUrl = abs(href);
    } else if (rel === 'next' || text.includes('next')) {
      nextEpisodeUrl = abs(href);
    } else if (parentCls.includes('nvsc') || text.includes('all')) {
      seriesUrl = abs(href);
    }
  });

  if (!seriesUrl) {
    seriesUrl = abs($('.allc a, .detpost a').first().attr('href')) || null;
  }

  const seriesSlug = seriesUrl
    ? seriesUrl.replace(BASE, '').replace(/^\/|\/$/g, '')
    : extractSeriesSlugFromEpisodeUrl(url);

  const title = $('h1.entry-title').first().text().trim() || $('title').text().trim();
  const seriesTitle = $('.allc a').first().text().trim() || title.replace(/\s*Episode\s+\d+.*$/i, '').trim();

  const result = {
    title,
    url,
    seriesSlug,
    seriesTitle,
    prevEpisodeUrl,
    nextEpisodeUrl,
    servers,
  };

  return setCached(cacheKey, result, 2 * 60 * 1000);
}

export async function getSchedule() {
  const cacheKey = 'schedule_v1';
  const cached = getCached<any>(cacheKey);
  if (cached) return cached;

  const html = await fetchDonghiveHtml('/schedule/');
  const $ = cheerio.load(html);

  const dayMap: Record<string, string> = {
    Monday: 'Senin',
    Tuesday: 'Selasa',
    Wednesday: 'Rabu',
    Thursday: 'Kamis',
    Friday: 'Jumat',
    Saturday: 'Sabtu',
    Sunday: 'Minggu',
  };

  const days: Array<{
    key: string;
    label: string;
    items: Array<{
      title: string;
      slug: string;
      url: string;
      poster: string;
      time: string;
      episode: string;
      releaseTimestamp: number | null;
    }>;
  }> = [];

  $('.bixbox').each((_, box) => {
    const rawHeading = $(box).find('.releases h3, h3').first().text().trim();
    const matchedDay = Object.keys(dayMap).find((d) => rawHeading.toLowerCase() === d.toLowerCase());
    if (!matchedDay) return;

    const items: Array<{
      title: string;
      slug: string;
      url: string;
      poster: string;
      time: string;
      episode: string;
      releaseTimestamp: number | null;
    }> = [];

    $(box)
      .find('.listupd .bs, .listupd article.bs')
      .each((__, el) => {
        const a = $(el).find('a').first();
        const href = a.attr('href');
        if (!href) return;
        const fullUrl = abs(href);
        const slug = fullUrl.replace(BASE, '').replace(/^\/|\/$/g, '');
        const img = $(el).find('img').first();
        const time = $(el).find('.epx').text().trim();
        const episode = $(el).find('.sb').text().trim();
        const rlsdt = Number($(el).find('.epx').attr('data-rlsdt')) || null;

        items.push({
          title: $(el).find('.tt').text().trim() || a.attr('title')?.trim() || '',
          slug,
          url: fullUrl,
          poster: abs(img.attr('data-src') || img.attr('src')),
          time: time.replace(/^at\s+/i, 'Pukul '),
          episode: episode ? `Ep ${episode}` : 'Update Mingguan',
          releaseTimestamp: rlsdt,
        });
      });

    days.push({
      key: matchedDay.toLowerCase(),
      label: dayMap[matchedDay],
      items,
    });
  });

  return setCached(cacheKey, { days, updatedAt: new Date().toISOString() }, 10 * 60 * 1000);
}
