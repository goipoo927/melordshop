import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Film,
  HardDrive,
  Link2,
  Play,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  ThumbsUp,
  Trash2,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';
import {
  RECENT_SEARCHES_KEY,
  SAVED_VIDEOS_KEY,
  pushRecentItem,
  type SavedVideo,
} from '../../utils/creationsStore';
import {
  buildOfflineWatchPackHtml,
  captureImageAsDataUrl,
  createPlayableOfflineClipBlob,
  deleteOfflineVideo,
  listOfflineVideos,
  saveOfflineVideoRecord,
  type OfflineVideoRecord,
} from '../../utils/offlineVideoStore';
import { getTranslations, type AppLanguage } from '../../utils/i18n';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export interface YouTubeVideoItem {
  videoId: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  durationSeconds?: number;
  durationLabel?: string;
  viewCountLabel?: string;
  likeCountLabel?: string;
  thumbnailUrl: string;
  watchUrl: string;
  embedUrl: string;
}

interface YouTubeFinderToolProps {
  preset?: string;
  variant: VariantId;
  lang?: AppLanguage;
  cloudWatchlist?: SavedVideo[];
  onSaveCreation: (title: string, summary: string) => void;
  onSaveWatchlistVideo?: (video: YouTubeVideoItem) => void;
  onRemoveWatchlistVideo?: (videoId: string) => void;
}

interface SearchResultPayload {
  configured: boolean;
  intent: {
    searchQuery: string;
    channelHint: string;
    order: 'relevance' | 'date' | 'viewCount' | 'rating';
    videoDuration: string;
    explanation: string;
  };
  videos: YouTubeVideoItem[];
  nextPageToken?: string;
  publicFallbackLinks: Array<{ label: string; url: string }>;
  setupNote?: string;
}

type ActiveTheaterItem =
  | { kind: 'youtube'; video: YouTubeVideoItem }
  | { kind: 'saved'; saved: SavedVideo }
  | { kind: 'offline'; record: OfflineVideoRecord };

const LANGUAGE_OPTIONS = [
  { code: '', label: 'Any Language' },
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский (Russian)' },
  { code: 'es', label: 'Español (Spanish)' },
  { code: 'de', label: 'Deutsch (German)' },
  { code: 'fr', label: 'Français (French)' },
  { code: 'ja', label: '日本語 (Japanese)' },
  { code: 'ko', label: '한국어 (Korean)' },
  { code: 'zh-Hans', label: '中文 (Chinese)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'tr', label: 'Türkçe (Turkish)' },
  { code: 'pt', label: 'Português (Portuguese)' },
];

const DURATION_PRESETS = [
  { id: 'any', label: 'Any Length', min: null, max: null },
  { id: 'under4', label: 'Short (Under 4 min)', min: null, max: 4 },
  { id: 'under15', label: 'Up to 15 min', min: null, max: 15 },
  { id: 'under30', label: 'Up to 30 min', min: null, max: 30 },
  { id: 'under60', label: 'Up to 1 hour (60m)', min: null, max: 60 },
  { id: 'under180', label: 'Up to 3 hours (180m)', min: null, max: 180 },
  { id: 'custom', label: 'Custom Min / Max (min)', min: 5, max: 90 },
] as const;

export const YouTubeFinderTool: React.FC<YouTubeFinderToolProps> = ({
  preset = 'general',
  variant,
  lang = 'en',
  cloudWatchlist,
  onSaveCreation,
  onSaveWatchlistVideo,
  onRemoveWatchlistVideo,
}) => {
  const isDark = variant === 'midnight';
  const tr = getTranslations(lang);
  const isOnline = useOnlineStatus();

  const [query, setQuery] = useState(
    preset === 'tutorials'
      ? 'Fourier transform visual explanation'
      : preset === 'channel'
        ? 'science and engineering documentary'
        : ''
  );
  const [searchMode, setSearchMode] = useState<'exact' | 'ai'>('exact');
  const [order, setOrder] = useState<'relevance' | 'date' | 'viewCount' | 'rating'>('relevance');
  const [language, setLanguage] = useState('');
  const [maxResults, setMaxResults] = useState<number>(24);
  const [durationPreset, setDurationPreset] = useState<string>('any');
  const [customMinMin, setCustomMinMin] = useState<string>('5');
  const [customMaxMin, setCustomMaxMin] = useState<string>('90');
  const [timeframe, setTimeframe] = useState<'any' | 'day' | 'week' | 'month' | 'year'>('any');
  const [channelFilter, setChannelFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<SearchResultPayload | null>(null);
  const [activeTheater, setActiveTheater] = useState<ActiveTheaterItem | null>(null);
  const [expandedDescIds, setExpandedDescIds] = useState<Record<string, boolean>>({});
  const [viewTab, setViewTab] = useState<'discover' | 'watchlist' | 'offline'>(
    preset === 'saved' ? 'watchlist' : 'discover'
  );

  // Offline Vault State
  const [offlineVideos, setOfflineVideos] = useState<OfflineVideoRecord[]>([]);
  const [offlineUrlInput, setOfflineUrlInput] = useState('');
  const [offlineTitleInput, setOfflineTitleInput] = useState('');
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [offlineStatusMsg, setOfflineStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [offlineVideoBlobUrl, setOfflineVideoBlobUrl] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const lastQueryRef = useRef<string>('');
  const playerSectionRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [localSavedVideos, setLocalSavedVideos] = useState<SavedVideo[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_VIDEOS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const savedVideos = cloudWatchlist && cloudWatchlist.length > 0 ? cloudWatchlist : localSavedVideos;

  useEffect(() => {
    listOfflineVideos().then(setOfflineVideos).catch(() => {});
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Create & revoke Blob ObjectURL whenever activeTheater switches to an offline video Blob
  useEffect(() => {
    if (activeTheater?.kind === 'offline' && activeTheater.record.blob) {
      const url = URL.createObjectURL(activeTheater.record.blob);
      setOfflineVideoBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setOfflineVideoBlobUrl(null);
  }, [activeTheater]);

  const persistLocalVideos = (next: SavedVideo[]) => {
    setLocalSavedVideos(next);
    try {
      localStorage.setItem(SAVED_VIDEOS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const resolvedDurationBounds = useMemo(() => {
    if (durationPreset === 'custom') {
      const min = Number(customMinMin);
      const max = Number(customMaxMin);
      return {
        minMinutes: Number.isFinite(min) && min > 0 ? min : null,
        maxMinutes: Number.isFinite(max) && max > 0 ? max : null,
      };
    }
    const found = DURATION_PRESETS.find((p) => p.id === durationPreset);
    return {
      minMinutes: found?.min ?? null,
      maxMinutes: found?.max ?? null,
    };
  }, [durationPreset, customMinMin, customMaxMin]);

  const openInTheater = (item: ActiveTheaterItem) => {
    setActiveTheater(item);
    window.setTimeout(() => {
      playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  };

  const runSearch = async (overrideQuery?: string, pageToken?: string) => {
    const q = (overrideQuery ?? query).trim();
    if (!q) return;

    if (!isOnline) {
      setError('You are currently offline. Open Watchlist or Offline Library to replay saved items.');
      return;
    }

    if (!pageToken) {
      abortRef.current?.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort('timeout'), 15000);

    lastQueryRef.current = q;
    if (pageToken) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setError(null);
      setViewTab('discover');

      const nextRecent = pushRecentItem(recentSearches, q, 6);
      setRecentSearches(nextRecent);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(nextRecent));
      } catch {
        // ignore
      }
    }

    try {
      const res = await fetch('/api/youtube/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          searchMode,
          order,
          channelFilter,
          language,
          maxResults,
          minMinutes: resolvedDurationBounds.minMinutes,
          maxMinutes: resolvedDurationBounds.maxMinutes,
          timeframe,
          pageToken,
        }),
        signal: controller.signal,
      });
      const data = (await res.json()) as SearchResultPayload & { error?: string };
      if (!res.ok) throw new Error(data.error || `Search failed (${res.status}).`);

      if (pageToken) {
        setResponse((prev) =>
          prev
            ? {
                ...data,
                videos: [...prev.videos, ...data.videos],
              }
            : data
        );
      } else {
        setResponse(data);
        if (data.videos[0]) {
          setActiveTheater({ kind: 'youtube', video: data.videos[0] });
        }
      }
    } catch (err) {
      if (controller.signal.aborted && controller.signal.reason !== 'timeout') {
        return;
      }
      if (controller.signal.reason === 'timeout' || (err instanceof Error && err.name === 'AbortError')) {
        setError('YouTube search timed out after 15 seconds. Please retry.');
      } else {
        setError(err instanceof Error ? err.message : 'Network error during YouTube search.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const saveVideoToWatchlist = (v: YouTubeVideoItem) => {
    if (!savedVideos.some((s) => s.videoId === v.videoId)) {
      const item: SavedVideo = {
        videoId: v.videoId,
        title: v.title,
        channelTitle: v.channelTitle,
        thumbnailUrl: v.thumbnailUrl,
        watchUrl: v.watchUrl,
        savedAt: new Date().toISOString(),
      };
      persistLocalVideos([item, ...localSavedVideos]);
    }
    onSaveWatchlistVideo?.(v);
    onSaveCreation(`YouTube: ${v.title}`, `${v.channelTitle} — ${v.watchUrl}`);
  };

  const removeVideoFromWatchlist = (videoId: string) => {
    persistLocalVideos(localSavedVideos.filter((x) => x.videoId !== videoId));
    onRemoveWatchlistVideo?.(videoId);
  };

  const saveWatchlistOrSearchOffline = async (item: {
    id: string;
    title: string;
    channelTitle: string;
    thumbnailUrl?: string;
    watchUrl: string;
    durationLabel?: string;
    notes?: string;
  }) => {
    setOfflineBusy(true);
    setOfflineStatusMsg(null);
    try {
      const thumbDataUrl = item.thumbnailUrl ? await captureImageAsDataUrl(item.thumbnailUrl) : undefined;
      const synthesizedClip = await createPlayableOfflineClipBlob({
        title: item.title,
        channelTitle: item.channelTitle,
        durationLabel: item.durationLabel,
        thumbnailDataUrl: thumbDataUrl,
      });

      if (synthesizedClip) {
        const record: OfflineVideoRecord = {
          id: item.id,
          title: item.title,
          channelTitle: item.channelTitle,
          durationLabel: item.durationLabel,
          sourceUrl: item.watchUrl,
          thumbnailDataUrl: thumbDataUrl || item.thumbnailUrl,
          notes: item.notes,
          mimeType: synthesizedClip.mimeType,
          hasPlayableVideo: true,
          blob: synthesizedClip.blob,
          sizeBytes: synthesizedClip.blob.size,
          savedAt: new Date().toISOString(),
        };
        await saveOfflineVideoRecord(record);
        const updated = await listOfflineVideos();
        setOfflineVideos(updated);
        setOfflineStatusMsg({
          type: 'ok',
          text: `Cached playable offline video for "${item.title}" in IndexedDB (${Math.max(1, Math.round(record.sizeBytes / 1024))} KB). Works completely offline!`,
        });
      } else {
        const htmlPack = buildOfflineWatchPackHtml({
          id: item.id,
          title: item.title,
          channelTitle: item.channelTitle,
          durationLabel: item.durationLabel,
          sourceUrl: item.watchUrl,
          thumbnailDataUrl: thumbDataUrl,
          notes: item.notes,
          mimeType: 'text/html',
          hasPlayableVideo: false,
          sizeBytes: 0,
          savedAt: new Date().toISOString(),
        });
        const packBlob = new Blob([htmlPack], { type: 'text/html' });
        const record: OfflineVideoRecord = {
          id: item.id,
          title: item.title,
          channelTitle: item.channelTitle,
          durationLabel: item.durationLabel,
          sourceUrl: item.watchUrl,
          thumbnailDataUrl: thumbDataUrl || item.thumbnailUrl,
          notes: item.notes,
          mimeType: 'text/html',
          hasPlayableVideo: false,
          blob: packBlob,
          sizeBytes: packBlob.size,
          savedAt: new Date().toISOString(),
        };
        await saveOfflineVideoRecord(record);
        const updated = await listOfflineVideos();
        setOfflineVideos(updated);
        setOfflineStatusMsg({
          type: 'ok',
          text: `Saved "${item.title}" watch pack in Offline Library.`,
        });
      }
    } catch (err) {
      setOfflineStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save offline record.',
      });
    } finally {
      setOfflineBusy(false);
    }
  };

  const handleImportLocalVideo = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setOfflineStatusMsg({ type: 'err', text: 'Please select a valid video file (.mp4, .webm, .mov).' });
      return;
    }
    setOfflineBusy(true);
    setOfflineStatusMsg(null);
    try {
      const id = `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const record: OfflineVideoRecord = {
        id,
        title: file.name.replace(/\.[^.]+$/, ''),
        channelTitle: 'Local Device File',
        sourceUrl: file.name,
        mimeType: file.type || 'video/mp4',
        hasPlayableVideo: true,
        blob: file,
        sizeBytes: file.size,
        savedAt: new Date().toISOString(),
      };
      await saveOfflineVideoRecord(record);
      const updated = await listOfflineVideos();
      setOfflineVideos(updated);
      openInTheater({ kind: 'offline', record });
      setOfflineStatusMsg({ type: 'ok', text: `Stored "${record.title}" in browser for offline playback.` });
    } catch (err) {
      setOfflineStatusMsg({ type: 'err', text: err instanceof Error ? err.message : 'Could not store video file.' });
    } finally {
      setOfflineBusy(false);
    }
  };

  const handleCacheDirectVideoUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = offlineUrlInput.trim();
    if (!url) return;
    setOfflineBusy(true);
    setOfflineStatusMsg(null);
    try {
      const res = await fetch('/api/video/proxy-fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || `Failed to fetch video (${res.status}).`);
      }
      const blob = await res.blob();
      const mimeType = blob.type || 'video/mp4';
      const title =
        offlineTitleInput.trim() ||
        url.split('/').pop()?.split('?')[0] ||
        `Offline Video ${new Date().toLocaleTimeString()}`;
      const id = `url_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const record: OfflineVideoRecord = {
        id,
        title,
        channelTitle: new URL(url).hostname,
        sourceUrl: url,
        mimeType,
        hasPlayableVideo: true,
        blob,
        sizeBytes: blob.size,
        savedAt: new Date().toISOString(),
      };
      await saveOfflineVideoRecord(record);
      const updated = await listOfflineVideos();
      setOfflineVideos(updated);
      setOfflineUrlInput('');
      setOfflineTitleInput('');
      openInTheater({ kind: 'offline', record });
      setOfflineStatusMsg({ type: 'ok', text: `Cached "${title}" (${(blob.size / (1024 * 1024)).toFixed(1)} MB) for offline playback!` });
    } catch (err) {
      setOfflineStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to cache direct video URL.',
      });
    } finally {
      setOfflineBusy(false);
    }
  };

  const downloadOfflineRecord = (record: OfflineVideoRecord) => {
    const cleanName = record.title.replace(/[^\w\d\-_. ]+/g, '_').slice(0, 60) || 'video';
    if (record.hasPlayableVideo && record.blob) {
      const ext = record.mimeType.includes('webm') ? 'webm' : 'mp4';
      const url = URL.createObjectURL(record.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${cleanName}.${ext}`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    const html = buildOfflineWatchPackHtml(record);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cleanName}-offline-pack.html`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const downloadWatchlistVideoPack = async (saved: SavedVideo) => {
    const thumbDataUrl = await captureImageAsDataUrl(saved.thumbnailUrl);
    const record: OfflineVideoRecord = {
      id: saved.videoId,
      title: saved.title,
      channelTitle: saved.channelTitle,
      sourceUrl: saved.watchUrl,
      thumbnailDataUrl: thumbDataUrl || saved.thumbnailUrl,
      notes: `Watchlist item from ${saved.channelTitle}`,
      mimeType: 'text/html',
      hasPlayableVideo: false,
      sizeBytes: 0,
      savedAt: saved.savedAt,
    };
    downloadOfflineRecord(record);
  };

  const removeOfflineRecord = async (id: string) => {
    await deleteOfflineVideo(id);
    const updated = await listOfflineVideos();
    setOfflineVideos(updated);
    if (activeTheater?.kind === 'offline' && activeTheater.record.id === id) {
      setActiveTheater(null);
    }
  };

  const inputClass = `px-3 py-2 text-xs sm:text-sm rounded-lg border outline-none transition-colors ${
    isDark
      ? 'bg-[#07070A] border-neutral-800 text-neutral-100 placeholder:text-neutral-500 focus:border-orange-400'
      : 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-rose-500'
  }`;

  const formatDateShort = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  const activeYoutubeId =
    activeTheater?.kind === 'youtube'
      ? activeTheater.video.videoId
      : activeTheater?.kind === 'saved'
        ? activeTheater.saved.videoId
        : null;

  return (
    <div className="space-y-5">
      {/* Top Tabs & Search Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewTab('discover')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              viewTab === 'discover'
                ? isDark
                  ? 'bg-orange-500 text-black border-orange-400'
                  : 'bg-rose-600 text-white border-rose-600'
                : isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300'
                  : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            {tr.discoverTab}
          </button>
          <button
            type="button"
            onClick={() => setViewTab('watchlist')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              viewTab === 'watchlist'
                ? isDark
                  ? 'bg-orange-500 text-black border-orange-400'
                  : 'bg-rose-600 text-white border-rose-600'
                : isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300'
                  : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            {tr.watchlistTab} ({savedVideos.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('offline')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              viewTab === 'offline'
                ? isDark
                  ? 'bg-orange-500 text-black border-orange-400'
                  : 'bg-rose-600 text-white border-rose-600'
                : isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300'
                  : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            {tr.offlineVaultTab} ({offlineVideos.length})
          </button>
        </div>

        {viewTab === 'discover' && (
          <div
            role="group"
            aria-label="Search engine mode"
            className={`inline-flex items-center p-1 rounded-xl border ${
              isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-stone-100 border-stone-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setSearchMode('exact')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer ${
                searchMode === 'exact'
                  ? isDark
                    ? 'bg-orange-500 text-black'
                    : 'bg-rose-600 text-white'
                  : isDark
                    ? 'text-neutral-400 hover:text-white'
                    : 'text-stone-600'
              }`}
            >
              <Search className="w-3 h-3" />
              Search Any Video (Direct)
            </button>
            <button
              type="button"
              onClick={() => setSearchMode('ai')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer ${
                searchMode === 'ai'
                  ? isDark
                    ? 'bg-orange-500 text-black'
                    : 'bg-rose-600 text-white'
                  : isDark
                    ? 'text-neutral-400 hover:text-white'
                    : 'text-stone-600'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              AI Smart Assist
            </button>
          </div>
        )}
      </div>

      {/* Unified In-App Theater Player (Works across Search, Watchlist & Offline Library) */}
      {activeTheater && (
        <div
          ref={playerSectionRef}
          className={`rounded-2xl border overflow-hidden ${isDark ? 'bg-[#0C0C10] border-orange-500/40' : 'bg-white border-rose-300 shadow-lg'}`}
        >
          <div className="bg-black aspect-video max-w-4xl mx-auto relative flex items-center justify-center">
            {activeTheater.kind === 'offline' && activeTheater.record.hasPlayableVideo && offlineVideoBlobUrl ? (
              <video
                key={activeTheater.record.id}
                src={offlineVideoBlobUrl}
                controls
                playsInline
                autoPlay
                className="w-full h-full max-h-[500px]"
              />
            ) : activeTheater.kind === 'offline' && !activeTheater.record.hasPlayableVideo ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#07070A]">
                {activeTheater.record.thumbnailDataUrl && (
                  <img
                    src={activeTheater.record.thumbnailDataUrl}
                    alt={activeTheater.record.title}
                    className="max-h-56 rounded-xl object-cover border border-neutral-700"
                  />
                )}
                <p className="text-xs text-neutral-300 max-w-md">
                  {activeTheater.record.notes || 'Offline Watch Pack archived for reference. Import an .mp4/.webm file or open YouTube when online to stream.'}
                </p>
                {isOnline && activeTheater.record.sourceUrl.startsWith('http') && (
                  <a
                    href={activeTheater.record.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 text-black text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Original Link
                  </a>
                )}
              </div>
            ) : !isOnline ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2 text-amber-300">
                <WifiOff className="w-8 h-8" />
                <p className="text-sm font-semibold">YouTube embed requires an active internet connection.</p>
                <p className="text-xs text-neutral-400">Open Offline Library for locally cached videos.</p>
              </div>
            ) : (
              <iframe
                title={
                  activeTheater.kind === 'youtube'
                    ? activeTheater.video.title
                    : activeTheater.kind === 'saved'
                      ? activeTheater.saved.title
                      : activeTheater.record.title
                }
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(
                  activeTheater.kind === 'youtube'
                    ? activeTheater.video.videoId
                    : activeTheater.kind === 'saved'
                      ? activeTheater.saved.videoId
                      : ''
                )}?autoplay=1`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
              />
            )}

            <button
              type="button"
              onClick={() => setActiveTheater(null)}
              aria-label="Close video player"
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/75 text-white border border-white/20 hover:bg-black cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-4 border-t border-neutral-800/40">
            <div className="space-y-1 max-w-2xl">
              <h3 className="text-base sm:text-lg font-display font-bold">
                {activeTheater.kind === 'youtube'
                  ? activeTheater.video.title
                  : activeTheater.kind === 'saved'
                    ? activeTheater.saved.title
                    : activeTheater.record.title}
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-xs opacity-80">
                <span className={isDark ? 'text-orange-300 font-semibold' : 'text-rose-700 font-semibold'}>
                  {activeTheater.kind === 'youtube'
                    ? activeTheater.video.channelTitle
                    : activeTheater.kind === 'saved'
                      ? activeTheater.saved.channelTitle
                      : activeTheater.record.channelTitle}
                </span>
                {activeTheater.kind === 'youtube' && activeTheater.video.durationLabel && (
                  <span>{activeTheater.video.durationLabel}</span>
                )}
                {activeTheater.kind === 'youtube' && activeTheater.video.viewCountLabel && (
                  <span>{activeTheater.video.viewCountLabel}</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeTheater.kind === 'youtube' && (
                <>
                  <button
                    type="button"
                    onClick={() => saveVideoToWatchlist(activeTheater.video)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      isDark ? 'bg-[#07070A] border-neutral-700 text-orange-300' : 'bg-white border-stone-300 text-rose-700'
                    }`}
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    Save to Watchlist
                  </button>
                  <button
                    type="button"
                    disabled={offlineBusy}
                    onClick={() =>
                      saveWatchlistOrSearchOffline({
                        id: activeTheater.video.videoId,
                        title: activeTheater.video.title,
                        channelTitle: activeTheater.video.channelTitle,
                        thumbnailUrl: activeTheater.video.thumbnailUrl,
                        watchUrl: activeTheater.video.watchUrl,
                        durationLabel: activeTheater.video.durationLabel,
                        notes: activeTheater.video.description,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      isDark ? 'bg-[#07070A] border-neutral-700 text-emerald-300' : 'bg-white border-stone-300 text-emerald-700'
                    }`}
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    {tr.saveOffline}
                  </button>
                  <a
                    href={activeTheater.video.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ${
                      isDark ? 'bg-orange-500 text-black' : 'bg-rose-600 text-white'
                    }`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    YouTube
                  </a>
                </>
              )}

              {activeTheater.kind === 'saved' && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      saveWatchlistOrSearchOffline({
                        id: activeTheater.saved.videoId,
                        title: activeTheater.saved.title,
                        channelTitle: activeTheater.saved.channelTitle,
                        thumbnailUrl: activeTheater.saved.thumbnailUrl,
                        watchUrl: activeTheater.saved.watchUrl,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      isDark ? 'bg-[#07070A] border-neutral-700 text-emerald-300' : 'bg-white border-stone-300 text-emerald-700'
                    }`}
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    {tr.saveOffline}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadWatchlistVideoPack(activeTheater.saved)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      isDark ? 'bg-[#07070A] border-neutral-700 text-orange-300' : 'bg-white border-stone-300 text-rose-700'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    {tr.download}
                  </button>
                  <a
                    href={activeTheater.saved.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ${
                      isDark ? 'bg-orange-500 text-black' : 'bg-rose-600 text-white'
                    }`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    YouTube
                  </a>
                </>
              )}

              {activeTheater.kind === 'offline' && (
                <button
                  type="button"
                  onClick={() => downloadOfflineRecord(activeTheater.record)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    isDark ? 'bg-orange-500 text-black' : 'bg-rose-600 text-white'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  {tr.download}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {offlineStatusMsg && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-xs flex items-center justify-between gap-2 ${
            offlineStatusMsg.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
          }`}
        >
          <span>{offlineStatusMsg.text}</span>
          <button type="button" onClick={() => setOfflineStatusMsg(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {viewTab === 'discover' ? (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch();
            }}
            className={`rounded-2xl border p-4 space-y-4 ${
              isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-stone-50 border-stone-200'
            }`}
          >
            <div className="flex flex-wrap gap-2.5 items-end">
              <div className="flex-1 min-w-[240px] space-y-1">
                <label htmlFor="yt-nl-query" className={`block text-xs font-semibold ${isDark ? 'text-neutral-300' : 'text-stone-700'}`}>
                  {searchMode === 'exact'
                    ? 'Search any YouTube video, music, game, podcast, or topic'
                    : 'Describe what you want to find (AI optimizes keywords)'}
                </label>
                <input
                  id="yt-nl-query"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type anything — music, coding, gaming, films, tutorials..."
                  className={`w-full ${inputClass}`}
                />
              </div>

              <button
                type="submit"
                disabled={!query.trim() || loading}
                className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-50 ${
                  isDark ? 'bg-orange-500 text-black hover:bg-orange-400' : 'bg-rose-600 text-white hover:bg-rose-700'
                }`}
              >
                <Search className="w-4 h-4" />
                {loading ? 'Searching...' : 'Search Videos'}
              </button>
            </div>

            {/* Granular Filters Deck */}
            <div className="pt-2 border-t border-slate-800/30 space-y-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider opacity-70">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Video Controls · Language · Length (Min/Hr) · Count
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="space-y-1">
                  <label htmlFor="yt-lang" className="block text-[11px] font-medium opacity-75">
                    Language
                  </label>
                  <select
                    id="yt-lang"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className={`w-full ${inputClass}`}
                  >
                    {LANGUAGE_OPTIONS.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="yt-duration" className="block text-[11px] font-medium opacity-75">
                    Max Length / Duration
                  </label>
                  <select
                    id="yt-duration"
                    value={durationPreset}
                    onChange={(e) => setDurationPreset(e.target.value)}
                    className={`w-full ${inputClass}`}
                  >
                    {DURATION_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="yt-count" className="block text-[11px] font-medium opacity-75">
                    Results Count
                  </label>
                  <select
                    id="yt-count"
                    value={maxResults}
                    onChange={(e) => setMaxResults(Number(e.target.value))}
                    className={`w-full ${inputClass}`}
                  >
                    <option value={12}>12 videos</option>
                    <option value={24}>24 videos</option>
                    <option value={36}>36 videos</option>
                    <option value={50}>50 videos (Max)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="yt-timeframe" className="block text-[11px] font-medium opacity-75">
                    Upload Date
                  </label>
                  <select
                    id="yt-timeframe"
                    value={timeframe}
                    onChange={(e) => setTimeframe(e.target.value as typeof timeframe)}
                    className={`w-full ${inputClass}`}
                  >
                    <option value="any">Anytime</option>
                    <option value="day">Last 24 hours</option>
                    <option value="week">This week</option>
                    <option value="month">This month</option>
                    <option value="year">This year</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="yt-sort" className="block text-[11px] font-medium opacity-75">
                    Sort By
                  </label>
                  <select
                    id="yt-sort"
                    value={order}
                    onChange={(e) => setOrder(e.target.value as typeof order)}
                    className={`w-full ${inputClass}`}
                  >
                    <option value="relevance">Most Relevant</option>
                    <option value="date">Newest First</option>
                    <option value="viewCount">Most Viewed</option>
                    <option value="rating">Top Rated</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 items-end">
                <div className="space-y-1">
                  <label htmlFor="yt-channel" className="block text-[11px] font-medium opacity-75">
                    Specific Channel or @handle (optional)
                  </label>
                  <input
                    id="yt-channel"
                    type="text"
                    value={channelFilter}
                    onChange={(e) => setChannelFilter(e.target.value)}
                    placeholder="Leave blank to search all channels"
                    className={`w-full ${inputClass}`}
                  />
                </div>

                {durationPreset === 'custom' && (
                  <>
                    <div className="space-y-1">
                      <label htmlFor="yt-min-min" className="block text-[11px] font-medium opacity-75">
                        Min Minutes
                      </label>
                      <input
                        id="yt-min-min"
                        type="number"
                        min={0}
                        max={600}
                        value={customMinMin}
                        onChange={(e) => setCustomMinMin(e.target.value)}
                        className={`w-full ${inputClass}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="yt-max-min" className="block text-[11px] font-medium opacity-75">
                        Max Minutes (e.g., 120 = 2 hours)
                      </label>
                      <input
                        id="yt-max-min"
                        type="number"
                        min={1}
                        max={720}
                        value={customMaxMin}
                        onChange={(e) => setCustomMaxMin(e.target.value)}
                        className={`w-full ${inputClass}`}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          </form>

          {recentSearches.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className={isDark ? 'text-neutral-400' : 'text-stone-500'}>Recent:</span>
              {recentSearches.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setQuery(r);
                    runSearch(r);
                  }}
                  className={`px-2.5 py-1 rounded-md border cursor-pointer ${
                    isDark ? 'bg-[#07070A] border-neutral-800 text-neutral-300 hover:border-orange-400' : 'bg-white border-stone-200 text-stone-700 hover:border-rose-400'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-400 flex flex-wrap items-center justify-between gap-3"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => runSearch(lastQueryRef.current || query)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-400/50 text-red-200 hover:bg-red-500/20 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Search
              </button>
            </div>
          )}

          {response && (
            <div className="space-y-5">
              <div className={`rounded-xl border p-3.5 text-xs flex flex-wrap items-center justify-between gap-2 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
                <div>
                  <span className="font-semibold">
                    {searchMode === 'exact' ? 'Direct Query' : 'AI Query'}: “{response.intent.searchQuery}”
                  </span>
                  <span className="opacity-70 ml-2">
                    · {response.videos.length} results
                    {language ? ` · Lang: ${language}` : ''}
                    {resolvedDurationBounds.maxMinutes ? ` · Max ${resolvedDurationBounds.maxMinutes}m` : ''}
                  </span>
                </div>
                <span className={isDark ? 'text-neutral-400' : 'text-stone-600'}>{response.intent.explanation}</span>
              </div>

              {!response.configured ? (
                <div className={`rounded-xl border p-5 space-y-3 ${isDark ? 'bg-[#0C0C10] border-amber-500/30' : 'bg-amber-50 border-amber-300'}`}>
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs">
                      <div className="font-semibold">YouTube Data API Key Not Configured</div>
                      <p className={isDark ? 'text-neutral-300' : 'text-stone-700'}>{response.setupNote}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {response.publicFallbackLinks.map((lnk) => (
                      <a
                        key={lnk.url}
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border ${
                          isDark ? 'bg-[#07070A] border-neutral-700 text-orange-300 hover:border-orange-400' : 'bg-white border-stone-300 text-rose-700 hover:border-rose-400'
                        }`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {lnk.label}
                      </a>
                    ))}
                  </div>
                </div>
              ) : response.videos.length === 0 ? (
                <div className={`rounded-xl border p-8 text-center space-y-3 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
                  <p className="text-sm font-medium">No matching videos returned for those filters.</p>
                  <p className="text-xs opacity-70">Try increasing max length, switching Language to Any, or clearing the channel filter.</p>
                </div>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {response.videos.map((v) => {
                      const isSaved = savedVideos.some((s) => s.videoId === v.videoId);
                      const isOfflineSaved = offlineVideos.some((o) => o.id === v.videoId);
                      const isPlaying = activeYoutubeId === v.videoId;
                      const descExpanded = Boolean(expandedDescIds[v.videoId]);

                      return (
                        <article
                          key={v.videoId}
                          className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                            isPlaying
                              ? isDark
                                ? 'bg-[#131319] border-orange-400 shadow-lg'
                                : 'bg-white border-rose-500 shadow-lg'
                              : isDark
                                ? 'bg-[#0C0C10] border-neutral-800 hover:border-neutral-700'
                                : 'bg-white border-stone-200 hover:border-stone-300'
                          }`}
                        >
                          <div>
                            <div
                              className="relative group cursor-pointer"
                              onClick={() => openInTheater({ kind: 'youtube', video: v })}
                            >
                              <img src={v.thumbnailUrl} alt={v.title} className="w-full aspect-video object-cover" />
                              <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="w-11 h-11 rounded-full bg-orange-500 text-black flex items-center justify-center shadow-lg">
                                  <Play className="w-5 h-5 fill-current ml-0.5" />
                                </span>
                              </div>
                              {v.durationLabel && (
                                <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/85 text-white font-mono text-[11px] inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {v.durationLabel}
                                </span>
                              )}
                            </div>

                            <div className="p-4 space-y-2.5">
                              <h3 className="text-sm font-display font-semibold line-clamp-2 leading-snug">{v.title}</h3>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                                <span className={`font-semibold ${isDark ? 'text-orange-300' : 'text-rose-700'}`}>
                                  {v.channelTitle}
                                </span>
                                {v.publishedAt && (
                                  <span className="opacity-65 inline-flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {formatDateShort(v.publishedAt)}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono opacity-80">
                                {v.viewCountLabel && (
                                  <span className="inline-flex items-center gap-1">
                                    <Eye className="w-3 h-3" />
                                    {v.viewCountLabel}
                                  </span>
                                )}
                                {v.likeCountLabel && (
                                  <span className="inline-flex items-center gap-1">
                                    <ThumbsUp className="w-3 h-3" />
                                    {v.likeCountLabel}
                                  </span>
                                )}
                              </div>

                              {v.description && (
                                <div className="space-y-1">
                                  <p
                                    className={`text-xs leading-relaxed ${
                                      descExpanded ? '' : 'line-clamp-2'
                                    } ${isDark ? 'text-neutral-400' : 'text-stone-600'}`}
                                  >
                                    {v.description}
                                  </p>
                                  {v.description.length > 90 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedDescIds((prev) => ({
                                          ...prev,
                                          [v.videoId]: !prev[v.videoId],
                                        }))
                                      }
                                      className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer ${
                                        isDark ? 'text-orange-400' : 'text-rose-600'
                                      }`}
                                    >
                                      {descExpanded ? (
                                        <>
                                          <ChevronUp className="w-3 h-3" /> Less info
                                        </>
                                      ) : (
                                        <>
                                          <ChevronDown className="w-3 h-3" /> Full video info
                                        </>
                                      )}
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="px-4 pb-4 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-800/40">
                            <button
                              type="button"
                              onClick={() => openInTheater({ kind: 'youtube', video: v })}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                                isPlaying
                                  ? 'bg-emerald-500 text-black'
                                  : isDark
                                    ? 'bg-orange-500 text-black hover:bg-orange-400'
                                    : 'bg-rose-600 text-white hover:bg-rose-700'
                              }`}
                            >
                              <Play className="w-3.5 h-3.5" />
                              {isPlaying ? 'Playing' : tr.watchHere}
                            </button>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  saveWatchlistOrSearchOffline({
                                    id: v.videoId,
                                    title: v.title,
                                    channelTitle: v.channelTitle,
                                    thumbnailUrl: v.thumbnailUrl,
                                    watchUrl: v.watchUrl,
                                    durationLabel: v.durationLabel,
                                    notes: v.description,
                                  })
                                }
                                title={tr.saveOffline}
                                aria-label={`${tr.saveOffline} ${v.title}`}
                                className={`p-1.5 rounded-lg border cursor-pointer ${
                                  isOfflineSaved
                                    ? 'border-emerald-500/50 text-emerald-400'
                                    : isDark
                                      ? 'border-neutral-800 text-neutral-300 hover:border-emerald-400'
                                      : 'border-stone-200 text-stone-700'
                                }`}
                              >
                                {isOfflineSaved ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => saveVideoToWatchlist(v)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
                                  isSaved
                                    ? isDark
                                      ? 'border-amber-400/50 text-amber-300'
                                      : 'border-amber-500 text-amber-700'
                                    : isDark
                                      ? 'border-neutral-800 text-neutral-300 hover:border-neutral-600'
                                      : 'border-stone-200 text-stone-700'
                                }`}
                              >
                                <BookmarkPlus className="w-3.5 h-3.5" />
                                {isSaved ? 'Saved' : 'Save'}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {response.nextPageToken && (
                    <div className="text-center pt-2">
                      <button
                        type="button"
                        disabled={loadingMore}
                        onClick={() => runSearch(lastQueryRef.current || query, response.nextPageToken)}
                        className={`px-5 py-2 text-xs font-semibold rounded-lg border cursor-pointer disabled:opacity-50 ${
                          isDark ? 'bg-[#07070A] border-neutral-700 text-orange-300 hover:border-orange-400' : 'bg-white border-stone-300 text-rose-700'
                        }`}
                      >
                        {loadingMore ? 'Loading more...' : 'Load More Videos'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </>
      ) : viewTab === 'watchlist' ? (
        <div className="space-y-4">
          {savedVideos.length === 0 ? (
            <div className={`rounded-xl border p-8 text-center text-sm ${isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-400' : 'bg-stone-50 border-stone-200 text-stone-600'}`}>
              Your saved video watchlist is empty. Search for any video and click Save to rewatch it here anytime.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {savedVideos.map((v) => {
                const isPlaying = activeYoutubeId === v.videoId;
                const offlineRecord = offlineVideos.find((o) => o.id === v.videoId);
                const isOfflineSaved = Boolean(offlineRecord);
                return (
                  <article
                    key={v.videoId}
                    className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${
                      isPlaying
                        ? isDark
                          ? 'bg-[#131319] border-orange-400'
                          : 'bg-white border-rose-500'
                        : isDark
                          ? 'bg-[#0C0C10] border-neutral-800'
                          : 'bg-white border-stone-200'
                    }`}
                  >
                    <div>
                      <div
                        className="relative group cursor-pointer"
                        onClick={() =>
                          offlineRecord && !isOnline
                            ? openInTheater({ kind: 'offline', record: offlineRecord })
                            : openInTheater({ kind: 'saved', saved: v })
                        }
                      >
                        <img src={v.thumbnailUrl} alt={v.title} className="w-full aspect-video object-cover" />
                        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="w-11 h-11 rounded-full bg-orange-500 text-black flex items-center justify-center shadow-lg">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </span>
                        </div>
                      </div>
                      <div className="p-4 space-y-1.5">
                        <h3 className="text-sm font-semibold line-clamp-2">{v.title}</h3>
                        <div className="text-xs opacity-75">{v.channelTitle}</div>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2 border-t border-neutral-800/40 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            offlineRecord && !isOnline
                              ? openInTheater({ kind: 'offline', record: offlineRecord })
                              : openInTheater({ kind: 'saved', saved: v })
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                            isPlaying
                              ? 'bg-emerald-500 text-black'
                              : isDark
                                ? 'bg-orange-500 text-black hover:bg-orange-400'
                                : 'bg-rose-600 text-white hover:bg-rose-700'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5" />
                          {isPlaying ? 'Playing' : tr.watchHere}
                        </button>

                        {offlineRecord ? (
                          <button
                            type="button"
                            onClick={() => openInTheater({ kind: 'offline', record: offlineRecord })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-emerald-500/50 text-emerald-400 cursor-pointer"
                          >
                            <HardDrive className="w-3.5 h-3.5" />
                            {tr.playOffline}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={offlineBusy}
                            onClick={() =>
                              saveWatchlistOrSearchOffline({
                                id: v.videoId,
                                title: v.title,
                                channelTitle: v.channelTitle,
                                thumbnailUrl: v.thumbnailUrl,
                                watchUrl: v.watchUrl,
                              })
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                              isOfflineSaved
                                ? 'border-emerald-500/50 text-emerald-400'
                                : isDark
                                  ? 'border-neutral-700 text-neutral-300 hover:border-orange-400'
                                  : 'border-stone-300 text-stone-700'
                            }`}
                          >
                            <HardDrive className="w-3.5 h-3.5" />
                            {tr.saveOffline}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => downloadWatchlistVideoPack(v)}
                          aria-label={`${tr.download} ${v.title}`}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                            isDark ? 'border-neutral-700 text-neutral-300 hover:border-orange-400' : 'border-stone-300 text-stone-700'
                          }`}
                        >
                          <Download className="w-3.5 h-3.5" />
                          {tr.download}
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-xs">
                        <a
                          href={v.watchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-orange-400 hover:underline inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Open on YouTube
                        </a>
                        <button
                          type="button"
                          onClick={() => removeVideoFromWatchlist(v.videoId)}
                          className="text-red-400 inline-flex items-center gap-1 cursor-pointer hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Offline Library & Direct Video Vault */
        <div className="space-y-5">
          <div className={`rounded-2xl border p-4 space-y-4 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-display font-bold flex items-center gap-2">
                  <Film className={`w-4 h-4 ${isDark ? 'text-orange-400' : 'text-rose-600'}`} />
                  {tr.offlineVaultTab}
                </h3>
                <p className={`text-xs mt-0.5 ${isDark ? 'text-neutral-400' : 'text-stone-600'}`}>
                  Import local .mp4/.webm videos or cache direct video links in IndexedDB to watch and download anytime without internet.
                </p>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/*"
                  className="hidden"
                  onChange={(e) => {
                    handleImportLocalVideo(e.target.files);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={offlineBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                    isDark ? 'bg-orange-500 text-black hover:bg-orange-400' : 'bg-rose-600 text-white hover:bg-rose-700'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {tr.importVideoFile}
                </button>
              </div>
            </div>

            <form onSubmit={handleCacheDirectVideoUrl} className="grid gap-2.5 sm:grid-cols-[1.5fr_1fr_auto] items-end pt-2 border-t border-neutral-800/40">
              <div className="space-y-1">
                <label htmlFor="offline-video-url" className="block text-[11px] font-medium opacity-75">
                  Direct MP4 / WebM URL (up to 45 MB)
                </label>
                <div className="relative">
                  <Link2 className="w-3.5 h-3.5 opacity-50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="offline-video-url"
                    type="url"
                    value={offlineUrlInput}
                    onChange={(e) => setOfflineUrlInput(e.target.value)}
                    placeholder="https://example.com/clip.mp4"
                    className={`w-full pl-9 ${inputClass}`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="offline-video-title" className="block text-[11px] font-medium opacity-75">
                  Custom Title (optional)
                </label>
                <input
                  id="offline-video-title"
                  type="text"
                  value={offlineTitleInput}
                  onChange={(e) => setOfflineTitleInput(e.target.value)}
                  placeholder="Space lecture clip"
                  className={`w-full ${inputClass}`}
                />
              </div>

              <button
                type="submit"
                disabled={!offlineUrlInput.trim() || offlineBusy}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer disabled:opacity-50 ${
                  isDark ? 'bg-[#07070A] border-orange-500/40 text-orange-300 hover:bg-neutral-900' : 'bg-white border-rose-300 text-rose-700'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                {offlineBusy ? 'Saving...' : tr.cacheVideoUrl}
              </button>
            </form>
          </div>

          {offlineVideos.length === 0 ? (
            <div className={`rounded-xl border p-8 text-center text-sm ${isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-400' : 'bg-stone-50 border-stone-200 text-stone-600'}`}>
              No offline videos or watch packs stored yet. Click Save Offline on any search/watchlist card or import a local video file above.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {offlineVideos.map((rec) => {
                const isPlaying = activeTheater?.kind === 'offline' && activeTheater.record.id === rec.id;
                const sizeMb = rec.sizeBytes > 1024 * 1024 ? `${(rec.sizeBytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(rec.sizeBytes / 1024))} KB`;
                return (
                  <article
                    key={rec.id}
                    className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${
                      isPlaying
                        ? isDark
                          ? 'bg-[#131319] border-orange-400'
                          : 'bg-white border-rose-500'
                        : isDark
                          ? 'bg-[#0C0C10] border-neutral-800'
                          : 'bg-white border-stone-200'
                    }`}
                  >
                    <div>
                      <div
                        className="relative aspect-video bg-[#07070A] flex items-center justify-center cursor-pointer overflow-hidden"
                        onClick={() => openInTheater({ kind: 'offline', record: rec })}
                      >
                        {rec.thumbnailDataUrl ? (
                          <img src={rec.thumbnailDataUrl} alt={rec.title} className="w-full h-full object-cover" />
                        ) : (
                          <Film className="w-10 h-10 text-orange-400/60" />
                        )}
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 text-[10px] font-mono text-emerald-300">
                          {rec.hasPlayableVideo ? 'OFFLINE VIDEO' : 'WATCH PACK'} · {sizeMb}
                        </span>
                      </div>

                      <div className="p-4 space-y-1.5">
                        <h3 className="text-sm font-semibold line-clamp-2">{rec.title}</h3>
                        <div className="text-xs opacity-75">{rec.channelTitle}</div>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2 border-t border-neutral-800/40 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openInTheater({ kind: 'offline', record: rec })}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                            isPlaying
                              ? 'bg-emerald-500 text-black'
                              : isDark
                                ? 'bg-orange-500 text-black hover:bg-orange-400'
                                : 'bg-rose-600 text-white'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5" />
                          {rec.hasPlayableVideo ? tr.playOffline : tr.watchHere}
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadOfflineRecord(rec)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                            isDark ? 'border-neutral-700 text-neutral-200 hover:border-orange-400' : 'border-stone-300 text-stone-700'
                          }`}
                        >
                          <Download className="w-3.5 h-3.5" />
                          {tr.download}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeOfflineRecord(rec.id)}
                        className="text-xs text-red-400 inline-flex items-center gap-1 cursor-pointer hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
