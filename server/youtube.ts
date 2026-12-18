import { runStructuredInteraction } from './aiProvider.ts';

export type YouTubeSortOrder = 'relevance' | 'date' | 'viewCount' | 'rating';
export type YouTubeTimeframe = 'any' | 'day' | 'week' | 'month' | 'year';

export interface YouTubeSearchIntent {
  searchQuery: string;
  channelHint: string;
  order: YouTubeSortOrder;
  videoDuration: 'any' | 'short' | 'medium' | 'long';
  explanation: string;
}

export interface YouTubeVideoResult {
  videoId: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  durationSeconds: number;
  durationLabel: string;
  viewCountLabel: string;
  likeCountLabel: string;
  thumbnailUrl: string;
  watchUrl: string;
  embedUrl: string;
}

export interface YouTubeSearchResponse {
  configured: boolean;
  intent: YouTubeSearchIntent;
  videos: YouTubeVideoResult[];
  nextPageToken?: string;
  publicFallbackLinks: Array<{ label: string; url: string }>;
  setupNote?: string;
}

const YOUTUBE_CACHE_TTL_MS = 5 * 60 * 1000;
const responseCache = new Map<string, { expiresAt: number; payload: YouTubeSearchResponse }>();

export function parseDurationSeconds(iso?: string): number {
  if (!iso || typeof iso !== 'string') return 0;
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso.trim());
  if (!match) return 0;
  const h = Number(match[1] ?? 0);
  const m = Number(match[2] ?? 0);
  const s = Number(match[3] ?? 0);
  return h * 3600 + m * 60 + s;
}

export function formatIsoDuration(iso?: string): string {
  const total = parseDurationSeconds(iso);
  if (total <= 0) return '';
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const sec = String(s).padStart(2, '0');
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${sec}`;
  }
  return `${m}:${sec}`;
}

export function formatCompactNumber(raw?: string | number): string {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return '';
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return `${Math.round(num)}`;
}

export function formatCompactViews(raw?: string | number): string {
  const formatted = formatCompactNumber(raw);
  return formatted ? `${formatted} views` : '';
}

function computePublishedAfter(timeframe?: YouTubeTimeframe): string | undefined {
  if (!timeframe || timeframe === 'any') return undefined;
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const offset =
    timeframe === 'day'
      ? dayMs
      : timeframe === 'week'
        ? 7 * dayMs
        : timeframe === 'month'
          ? 30 * dayMs
          : 365 * dayMs;
  return new Date(now - offset).toISOString();
}

function buildFallbackLinks(intent: YouTubeSearchIntent, rawInput: string): Array<{ label: string; url: string }> {
  const q = encodeURIComponent(intent.searchQuery || rawInput);
  const sortParam = intent.order === 'date' ? '&sp=CAI%253D' : intent.order === 'viewCount' ? '&sp=CAM%253D' : '';
  const links = [
    {
      label: `Search YouTube for "${intent.searchQuery || rawInput}"`,
      url: `https://www.youtube.com/results?search_query=${q}${sortParam}`,
    },
  ];
  if (intent.channelHint) {
    links.push({
      label: `Find Channel "${intent.channelHint}" on YouTube`,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(intent.channelHint)}&sp=EgIQAg%253D%253D`,
    });
  }
  return links;
}

function deterministicIntentFallback(naturalRequest: string): YouTubeSearchIntent {
  const lower = naturalRequest.toLowerCase();
  const order: YouTubeSortOrder =
    lower.includes('latest') || lower.includes('newest') || lower.includes('recent')
      ? 'date'
      : lower.includes('popular') || lower.includes('top') || lower.includes('most viewed')
        ? 'viewCount'
        : 'relevance';
  const videoDuration = lower.includes('short') || lower.includes('quick')
    ? 'short'
    : lower.includes('documentary') || lower.includes('deep dive') || lower.includes('long') || lower.includes('lecture')
      ? 'long'
      : 'any';
  const handleMatch = naturalRequest.match(/@[\w.-]+/);
  return {
    searchQuery: naturalRequest.trim(),
    channelHint: handleMatch ? handleMatch[0] : '',
    order,
    videoDuration,
    explanation: `Direct keyword search sorted by ${order}.`,
  };
}

export async function parseYouTubeIntent(naturalRequest: string): Promise<YouTubeSearchIntent> {
  try {
    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      setTimeout(() => reject(new Error('Intent parsing timed out')), 5500);
    });
    return await Promise.race([
      runStructuredInteraction<YouTubeSearchIntent>({
        input: `Convert this natural-language YouTube search request into clean YouTube Data API search parameters: "${naturalRequest}"`,
        systemInstruction:
          'You extract concise YouTube search keywords, optional channel name/handle/ID if mentioned, optimal sort order (relevance, date, or viewCount), and duration filter (any, short, medium, long).',
        schema: {
          type: 'object',
          properties: {
            searchQuery: { type: 'string' },
            channelHint: { type: 'string', description: 'Channel name, handle, or ID if mentioned, else empty string.' },
            order: { type: 'string', enum: ['relevance', 'date', 'viewCount'] },
            videoDuration: { type: 'string', enum: ['any', 'short', 'medium', 'long'] },
            explanation: { type: 'string', description: 'One concise sentence explaining how the query was interpreted.' },
          },
          required: ['searchQuery', 'channelHint', 'order', 'videoDuration', 'explanation'],
        },
      }),
      timeoutPromise,
    ]);
  } catch {
    return deterministicIntentFallback(naturalRequest);
  }
}

export async function searchYouTubeWithApi(opts: {
  naturalRequest: string;
  searchMode?: 'exact' | 'ai';
  orderOverride?: YouTubeSortOrder;
  channelFilter?: string;
  language?: string;
  maxResults?: number;
  minMinutes?: number | null;
  maxMinutes?: number | null;
  timeframe?: YouTubeTimeframe;
  pageToken?: string;
  safeSearch?: 'strict' | 'moderate' | 'none';
}): Promise<YouTubeSearchResponse> {
  const mode = opts.searchMode === 'ai' ? 'ai' : 'exact';
  const clampedResults = Math.min(50, Math.max(6, Number(opts.maxResults) || 24));
  const minMin = typeof opts.minMinutes === 'number' && opts.minMinutes > 0 ? opts.minMinutes : null;
  const maxMin = typeof opts.maxMinutes === 'number' && opts.maxMinutes > 0 ? opts.maxMinutes : null;
  const lang = opts.language?.trim() || '';
  const timeframe = opts.timeframe ?? 'any';

  const cacheKey = JSON.stringify({
    q: opts.naturalRequest.trim().toLowerCase(),
    m: mode,
    o: opts.orderOverride ?? '',
    c: opts.channelFilter?.trim().toLowerCase() ?? '',
    l: lang,
    n: clampedResults,
    min: minMin ?? '',
    max: maxMin ?? '',
    t: timeframe,
    p: opts.pageToken ?? '',
  });
  const cached = responseCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const intent: YouTubeSearchIntent =
    mode === 'exact'
      ? {
          searchQuery: opts.naturalRequest.trim(),
          channelHint: opts.channelFilter?.trim() || '',
          order: opts.orderOverride || 'relevance',
          videoDuration:
            maxMin !== null && maxMin < 4
              ? 'short'
              : minMin !== null && minMin >= 20
                ? 'long'
                : 'any',
          explanation: `Direct unrestricted search across YouTube for “${opts.naturalRequest.trim()}”.`,
        }
      : await parseYouTubeIntent(opts.naturalRequest);

  if (opts.orderOverride) intent.order = opts.orderOverride;
  if (opts.channelFilter?.trim()) intent.channelHint = opts.channelFilter.trim();
  if (maxMin !== null && maxMin < 4) intent.videoDuration = 'short';
  else if (minMin !== null && minMin >= 20) intent.videoDuration = 'long';

  const publicFallbackLinks = buildFallbackLinks(intent, opts.naturalRequest);
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();

  if (!apiKey) {
    return {
      configured: false,
      intent,
      videos: [],
      publicFallbackLinks,
      setupNote:
        'YOUTUBE_API_KEY is not configured in the server environment. Add a YouTube Data API v3 key in Settings > Secrets to fetch live thumbnails, metadata, and embedded playback directly here, or use the official YouTube search links below.',
    };
  }

  let resolvedChannelId: string | undefined;
  if (intent.channelHint) {
    if (/^UC[\w-]{20,}$/.test(intent.channelHint)) {
      resolvedChannelId = intent.channelHint;
    } else if (intent.channelHint.startsWith('@')) {
      const handleUrl = new URL('https://www.googleapis.com/youtube/v3/channels');
      handleUrl.searchParams.set('part', 'id');
      handleUrl.searchParams.set('forHandle', intent.channelHint.slice(1));
      handleUrl.searchParams.set('key', apiKey);
      const handleRes = await fetch(handleUrl, { signal: AbortSignal.timeout(8000) });
      if (handleRes.ok) {
        const handleData = (await handleRes.json()) as { items?: Array<{ id?: string }> };
        resolvedChannelId = handleData.items?.[0]?.id;
      }
    }

    if (!resolvedChannelId) {
      const chUrl = new URL('https://www.googleapis.com/youtube/v3/search');
      chUrl.searchParams.set('part', 'snippet');
      chUrl.searchParams.set('type', 'channel');
      chUrl.searchParams.set('maxResults', '1');
      chUrl.searchParams.set('q', intent.channelHint);
      chUrl.searchParams.set('key', apiKey);
      const chRes = await fetch(chUrl, { signal: AbortSignal.timeout(8000) });
      if (chRes.ok) {
        const chData = (await chRes.json()) as {
          items?: Array<{ id?: { channelId?: string } }>;
        };
        resolvedChannelId = chData.items?.[0]?.id?.channelId;
      }
    }
  }

  // Request extra headroom when filtering by exact minute bounds
  const apiMaxResults = minMin !== null || maxMin !== null ? Math.min(50, Math.max(clampedResults, 36)) : clampedResults;

  const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
  searchUrl.searchParams.set('part', 'snippet');
  searchUrl.searchParams.set('type', 'video');
  searchUrl.searchParams.set('maxResults', String(apiMaxResults));
  searchUrl.searchParams.set('q', intent.searchQuery || opts.naturalRequest);
  searchUrl.searchParams.set('order', intent.order);
  if (intent.videoDuration !== 'any') {
    searchUrl.searchParams.set('videoDuration', intent.videoDuration);
  }
  if (lang) {
    searchUrl.searchParams.set('relevanceLanguage', lang);
  }
  const publishedAfter = computePublishedAfter(timeframe);
  if (publishedAfter) {
    searchUrl.searchParams.set('publishedAfter', publishedAfter);
  }
  if (resolvedChannelId) {
    searchUrl.searchParams.set('channelId', resolvedChannelId);
  }
  if (opts.pageToken) {
    searchUrl.searchParams.set('pageToken', opts.pageToken);
  }
  if (opts.safeSearch) {
    searchUrl.searchParams.set('safeSearch', opts.safeSearch);
  }
  searchUrl.searchParams.set('key', apiKey);

  const ytRes = await fetch(searchUrl, { signal: AbortSignal.timeout(8000) });
  if (!ytRes.ok) {
    const text = await ytRes.text();
    const err = new Error(`YouTube Data API error (${ytRes.status}): ${text.slice(0, 180)}`);
    (err as Error & { status?: number }).status = ytRes.status === 403 || ytRes.status === 400 ? ytRes.status : 502;
    throw err;
  }

  const ytJson = (await ytRes.json()) as {
    nextPageToken?: string;
    items?: Array<{
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        description?: string;
        channelId?: string;
        channelTitle?: string;
        publishedAt?: string;
        thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
      };
    }>;
  };

  const baseItems = (ytJson.items ?? []).filter((item) => Boolean(item.id?.videoId));
  const videoIds = baseItems.map((item) => item.id!.videoId!);

  const detailsMap = new Map<
    string,
    { durationSeconds: number; durationLabel: string; viewCountLabel: string; likeCountLabel: string; fullDesc: string }
  >();
  if (videoIds.length > 0) {
    try {
      const detailsUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
      detailsUrl.searchParams.set('part', 'contentDetails,statistics,snippet');
      detailsUrl.searchParams.set('id', videoIds.join(','));
      detailsUrl.searchParams.set('key', apiKey);
      const detailsRes = await fetch(detailsUrl, { signal: AbortSignal.timeout(8000) });
      if (detailsRes.ok) {
        const detailsJson = (await detailsRes.json()) as {
          items?: Array<{
            id?: string;
            snippet?: { description?: string };
            contentDetails?: { duration?: string };
            statistics?: { viewCount?: string; likeCount?: string };
          }>;
        };
        for (const item of detailsJson.items ?? []) {
          if (!item.id) continue;
          const likes = formatCompactNumber(item.statistics?.likeCount);
          detailsMap.set(item.id, {
            durationSeconds: parseDurationSeconds(item.contentDetails?.duration),
            durationLabel: formatIsoDuration(item.contentDetails?.duration),
            viewCountLabel: formatCompactViews(item.statistics?.viewCount),
            likeCountLabel: likes ? `${likes} likes` : '',
            fullDesc: item.snippet?.description ?? '',
          });
        }
      }
    } catch {
      // Non-fatal enrichment failure
    }
  }

  const minSec = minMin !== null ? minMin * 60 : null;
  const maxSec = maxMin !== null ? maxMin * 60 : null;

  let videos: YouTubeVideoResult[] = baseItems.map((item) => {
    const videoId = item.id!.videoId!;
    const meta = detailsMap.get(videoId);
    return {
      videoId,
      title: item.snippet?.title ?? 'Untitled Video',
      description: meta?.fullDesc || item.snippet?.description || '',
      channelId: item.snippet?.channelId ?? '',
      channelTitle: item.snippet?.channelTitle ?? 'Unknown Channel',
      publishedAt: item.snippet?.publishedAt ?? '',
      durationSeconds: meta?.durationSeconds ?? 0,
      durationLabel: meta?.durationLabel ?? '',
      viewCountLabel: meta?.viewCountLabel ?? '',
      likeCountLabel: meta?.likeCountLabel ?? '',
      thumbnailUrl:
        item.snippet?.thumbnails?.high?.url ??
        item.snippet?.thumbnails?.medium?.url ??
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`,
    };
  });

  if (minSec !== null || maxSec !== null) {
    videos = videos.filter((v) => {
      if (v.durationSeconds <= 0) return true;
      if (minSec !== null && v.durationSeconds < minSec) return false;
      if (maxSec !== null && v.durationSeconds > maxSec) return false;
      return true;
    });
  }

  videos = videos.slice(0, clampedResults);

  const payload: YouTubeSearchResponse = {
    configured: true,
    intent,
    videos,
    nextPageToken: ytJson.nextPageToken,
    publicFallbackLinks,
  };

  if (responseCache.size >= 100) {
    const firstKey = responseCache.keys().next().value;
    if (firstKey) responseCache.delete(firstKey);
  }
  responseCache.set(cacheKey, {
    expiresAt: Date.now() + YOUTUBE_CACHE_TTL_MS,
    payload,
  });

  return payload;
}
