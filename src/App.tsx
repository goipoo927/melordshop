import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  Clock,
  Columns2,
  Command,
  Gamepad2,
  Search,
  Shuffle,
  Sparkles,
  Star,
  User as UserIcon,
} from 'lucide-react';
import {
  TOOLS_CATALOG,
  TOOL_CATEGORIES,
  filterTools,
  getCategoryCounts,
  mergeCatalogWithOverrides,
  pickRandomTool,
  sortTools,
  type SortMode,
  type ToolCategory,
  type ToolDefinition,
  type ToolId,
  type VariantId,
} from './utils/toolsCatalog';
import { SAND_ELEMENTS } from './utils/fallingSand';
import {
  FAVORITE_TOOLS_KEY,
  RECENT_SEARCHES_KEY,
  RECENT_TOOLS_KEY,
  SAVED_CREATIONS_KEY,
  addSavedCreation,
  parseSavedCreations,
  pushRecentItem,
  removeSavedCreation,
  toggleFavoriteTool,
  type SavedCreation,
} from './utils/creationsStore';
import { ToolCardArtwork } from './utils/cardVisuals';
import {
  deleteCloudCreation,
  deleteCloudImageHistory,
  deleteCloudWatchlistVideo,
  ensureCloudUserProfile,
  fetchAccountTierStatus,
  fetchCloudUserSnapshot,
  installAiAuthFetchInterceptor,
  logCloudActivity,
  saveCloudCreation,
  saveCloudGameProgress,
  saveCloudImageHistory,
  saveCloudWatchlistVideo,
  subscribeToAuth,
  testFirebaseConnection,
  updateCloudUserProfile,
  type AccountTierStatus,
  type ActivityEntryDoc,
  type GameProgressDoc,
  type ImageHistoryDoc,
  type UserProfileDoc,
  type WatchlistVideoDoc,
} from './utils/firebaseClient';
import { HeaderBar } from './components/HeaderBar';
import { HeroScene3D } from './components/HeroScene3D';
import { ToolWorkspace } from './components/ToolWorkspace';
import { MultiToolWorkspace } from './components/MultiToolWorkspace';
import { SavedView } from './components/SavedView';
import { PlatformAssistant } from './components/PlatformAssistant';
import { AdminDashboard } from './components/AdminDashboard';
import { AccountDashboard } from './components/AccountDashboard';
import { UniversalSearchModal } from './components/UniversalSearchModal';
import { ToolLaunchOverlay } from './components/ToolLaunchOverlay';
import { IntroSplash } from './components/IntroSplash';
import { ToolCard3D } from './components/ToolCard3D';
import { SettingsModal } from './components/SettingsModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import {
  getTranslations,
  loadStoredLanguage,
  persistLanguage,
  translateCategory,
  type AppLanguage,
} from './utils/i18n';
import type { GeneratedImageRecord } from './components/tools/PictureStudioTool';
import type { YouTubeVideoItem } from './components/tools/YouTubeFinderTool';
import type { GameResultPayload } from './components/tools/GamesHubTool';
import type { WorkspaceHandoffPayload } from './components/tools/DynamicAiTool';

interface PublicPlatformConfig {
  overrides: Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    subcategory?: string;
    kindLabel: string;
    tags: string[];
    published: boolean;
    featured: boolean;
    isCustom?: boolean;
    aiPromptTemplate?: string;
    thumbnailUrl?: string;
  }>;
  deletedIds: string[];
  announcements: Array<{ id: string; title: string; message: string; active: boolean; createdAt: string }>;
  settings: { platformName: string; featuredHeadline: string; maintenanceBanner: string };
  popularTools: Array<{ toolId: string; count: number }>;
}

const PAGE_SIZE = 24;

export default function App() {
  const [variant, setVariant] = useState<VariantId>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('variant') === 'editorial' ? 'editorial' : 'midnight';
  });

  const [activeToolId, setActiveToolId] = useState<ToolId | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const paramTool = params.get('tool');
    if (paramTool && TOOLS_CATALOG.some((t) => t.id === paramTool)) {
      return paramTool;
    }
    if (params.get('autostart') === '1') {
      return 'falling-sand';
    }
    return null;
  });

  const [launchingToolId, setLaunchingToolId] = useState<ToolId | null>(null);

  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (
      params.get('autostart') === '1' ||
      params.get('tool') ||
      params.get('admin') === '1' ||
      params.get('account') === '1'
    ) {
      return false;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return true;
  });

  const [viewMode, setViewMode] = useState<'directory' | 'saved' | 'account' | 'admin'>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === '1') return 'admin';
    if (params.get('account') === '1') return 'account';
    return 'directory';
  });

  const [category, setCategory] = useState<ToolCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [showAllTools, setShowAllTools] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [lang, setLang] = useState<AppLanguage>(() => loadStoredLanguage());
  const [splitTools, setSplitTools] = useState<{ primaryId: ToolId; secondaryId: ToolId } | null>(null);
  const [handoffPayload, setHandoffPayload] = useState<WorkspaceHandoffPayload | null>(null);

  // Firebase Auth + Cloud Sync state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudReachable, setCloudReachable] = useState(true);
  const [cloudProfile, setCloudProfile] = useState<UserProfileDoc | null>(null);
  const [accountStatus, setAccountStatus] = useState<AccountTierStatus | null>(null);
  const [cloudImageHistory, setCloudImageHistory] = useState<ImageHistoryDoc[]>([]);
  const [cloudWatchlist, setCloudWatchlist] = useState<WatchlistVideoDoc[]>([]);
  const [cloudGameStats, setCloudGameStats] = useState<Record<string, GameProgressDoc>>({});
  const [cloudActivity, setCloudActivity] = useState<ActivityEntryDoc[]>([]);
  const [localActivity, setLocalActivity] = useState<ActivityEntryDoc[]>(() => {
    try {
      const raw = localStorage.getItem('melord_local_activity_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [platformConfig, setPlatformConfig] = useState<PublicPlatformConfig>({
    overrides: [],
    deletedIds: [],
    announcements: [],
    settings: {
      platformName: 'Melord',
      featuredHeadline: 'Melord — Interactive AI Labs, Games & 3D Studios',
      maintenanceBanner: '',
    },
    popularTools: [],
  });

  const [favoriteIds, setFavoriteIds] = useState<ToolId[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITE_TOOLS_KEY);
      if (!raw) return ['falling-sand', 'picture-studio', 'youtube-finder', 'impossible-animals'];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [recentToolIds, setRecentToolIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_TOOLS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [savedCreations, setSavedCreations] = useState<SavedCreation[]>(() => {
    try {
      return parseSavedCreations(localStorage.getItem(SAVED_CREATIONS_KEY));
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', variant === 'midnight');
  }, [variant]);

  useEffect(() => {
    fetch('/api/platform/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: PublicPlatformConfig | null) => {
        if (data) setPlatformConfig(data);
      })
      .catch(() => {});
  }, []);

  // Global Cmd/Ctrl+K universal search + Ctrl/Alt+Shift+A secret admin shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.altKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setActiveToolId(null);
        setViewMode((prev) => (prev === 'admin' ? 'directory' : 'admin'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Firebase connection probe, AI auth interceptor & auth subscription
  useEffect(() => {
    installAiAuthFetchInterceptor();
    testFirebaseConnection().then(setCloudReachable).catch(() => setCloudReachable(false));

    const refreshStatus = () => {
      fetchAccountTierStatus().then(setAccountStatus).catch(() => {});
    };
    refreshStatus();
    window.addEventListener('melord-quota-refresh', refreshStatus);

    const unsubscribe = subscribeToAuth(async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      refreshStatus();

      if (!user) {
        setCloudProfile(null);
        setCloudImageHistory([]);
        setCloudWatchlist([]);
        setCloudGameStats({});
        setCloudActivity([]);
        return;
      }

      if (!user.emailVerified) {
        return;
      }

      const ensured = await ensureCloudUserProfile(user, {
        preferredVariant: variant,
        favoriteToolIds: favoriteIds,
        recentToolIds,
      });
      const snapshot = await fetchCloudUserSnapshot(user);
      const activeProfile = snapshot.profile ?? ensured;
      if (activeProfile) {
        setCloudProfile(activeProfile);
        if (Array.isArray(activeProfile.favoriteToolIds) && activeProfile.favoriteToolIds.length > 0) {
          setFavoriteIds(activeProfile.favoriteToolIds);
        }
        if (Array.isArray(activeProfile.recentToolIds) && activeProfile.recentToolIds.length > 0) {
          setRecentToolIds(activeProfile.recentToolIds);
        }
        const urlVariant = new URLSearchParams(window.location.search).get('variant');
        if (!urlVariant && (activeProfile.preferredVariant === 'midnight' || activeProfile.preferredVariant === 'editorial')) {
          setVariant(activeProfile.preferredVariant);
        }
      }

      if (snapshot.creations.length > 0) {
        setSavedCreations(snapshot.creations);
      }
      setCloudImageHistory(snapshot.imageHistory);
      setCloudWatchlist(snapshot.watchlist);
      setCloudGameStats(snapshot.gameStats);
      setCloudActivity(snapshot.activity);
    });

    return () => {
      unsubscribe();
      window.removeEventListener('melord-quota-refresh', refreshStatus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITE_TOOLS_KEY, JSON.stringify(favoriteIds));
    } catch {
      // ignore storage quota errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_CREATIONS_KEY, JSON.stringify(savedCreations));
    } catch {
      // ignore
    }
  }, [savedCreations]);

  const isDark = variant === 'midnight';
  const tr = getTranslations(lang);
  const categoryCount = TOOL_CATEGORIES.length - 1;
  const sandMaterialCount = SAND_ELEMENTS.length - 1;

  const handleLanguageChange = (nextLang: AppLanguage) => {
    setLang(nextLang);
    persistLanguage(nextLang);
  };

  const catalog = useMemo(
    () => mergeCatalogWithOverrides(TOOLS_CATALOG, platformConfig.overrides, platformConfig.deletedIds, false),
    [platformConfig]
  );

  const usageMap = useMemo(
    () => Object.fromEntries(platformConfig.popularTools.map((p) => [p.toolId, p.count])),
    [platformConfig.popularTools]
  );

  const categoryCounts = useMemo(() => getCategoryCounts(catalog), [catalog]);

  const visibleTools = useMemo(() => {
    const filtered = filterTools(catalog, category, searchQuery);
    const favFiltered = favoritesOnly ? filtered.filter((t) => favoriteIds.includes(t.id)) : filtered;
    return sortTools(favFiltered, sortMode, usageMap);
  }, [catalog, category, searchQuery, favoritesOnly, favoriteIds, sortMode, usageMap]);

  const displayedTools = showAllTools ? visibleTools : visibleTools.slice(0, PAGE_SIZE);

  const activeTool: ToolDefinition | null = useMemo(
    () => catalog.find((t) => t.id === activeToolId) ?? null,
    [catalog, activeToolId]
  );

  const splitPrimaryTool: ToolDefinition | null = useMemo(
    () => (splitTools ? catalog.find((t) => t.id === splitTools.primaryId) ?? catalog[0] ?? null : null),
    [catalog, splitTools]
  );

  const splitSecondaryTool: ToolDefinition | null = useMemo(
    () => (splitTools ? catalog.find((t) => t.id === splitTools.secondaryId) ?? catalog[1] ?? catalog[0] ?? null : null),
    [catalog, splitTools]
  );

  const launchingTool: ToolDefinition | null = useMemo(
    () => catalog.find((t) => t.id === launchingToolId) ?? null,
    [catalog, launchingToolId]
  );

  const recentTools = useMemo(
    () => recentToolIds.map((id) => catalog.find((t) => t.id === id)).filter((t): t is ToolDefinition => Boolean(t)),
    [recentToolIds, catalog]
  );

  const mappedImageHistory: GeneratedImageRecord[] = useMemo(
    () =>
      cloudImageHistory.map((img) => ({
        id: img.id,
        prompt: img.prompt,
        stylePreset: img.stylePreset,
        aspectRatio: img.aspectRatio,
        mode: img.mode,
        title: img.title,
        svgMarkup: img.svgMarkup,
        dataUrl: img.svgMarkup ? `data:image/svg+xml;utf8,${encodeURIComponent(img.svgMarkup)}` : '',
        createdAt: img.createdAt,
      })),
    [cloudImageHistory]
  );

  const recordActivity = useCallback(
    (
      kind: ActivityEntryDoc['kind'],
      targetId: string,
      label: string,
      detail?: string
    ) => {
      const entry: ActivityEntryDoc = {
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        ownerId: firebaseUser?.uid ?? 'guest',
        kind,
        targetId,
        label,
        detail,
        createdAt: new Date().toISOString(),
      };
      setLocalActivity((prev) => {
        const next = [entry, ...prev].slice(0, 80);
        try {
          localStorage.setItem('melord_local_activity_v1', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      if (firebaseUser?.emailVerified) {
        logCloudActivity(firebaseUser, { kind, targetId, label, detail });
        setCloudActivity((prev) => [entry, ...prev].slice(0, 50));
      }
    },
    [firebaseUser]
  );

  const mergedActivity = useMemo(() => {
    const seen = new Set<string>();
    const combined: ActivityEntryDoc[] = [];
    for (const item of [...cloudActivity, ...localActivity]) {
      const sig = `${item.kind}:${item.targetId}:${item.label}:${item.createdAt.slice(0, 16)}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      combined.push(item);
    }
    combined.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return combined.slice(0, 80);
  }, [cloudActivity, localActivity]);

  const recordSearchTerm = (q: string) => {
    const clean = q.trim();
    if (clean.length < 2) return;
    const next = pushRecentItem(recentSearches, clean, 6);
    setRecentSearches(next);
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    recordActivity('search', 'directory', `Searched "${clean}"`, 'Catalog Search');
    fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'search', query: clean }),
    }).catch(() => {});
  };

  const handleQuestionAsked = useCallback(
    (question: string) => {
      const clean = question.trim();
      if (!clean) return;
      recordActivity('ai_ask', 'melord-ai-assistant', `Asked Melord AI: "${clean.slice(0, 90)}"`, 'Melord AI Assistant');
    },
    [recordActivity]
  );

  const commitOpenTool = useCallback(
    (id: ToolId) => {
      setSplitTools(null);
      setActiveToolId(id);
      setViewMode('directory');
      const nextRecent = pushRecentItem(recentToolIds, id, 6);
      setRecentToolIds(nextRecent);
      try {
        localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(nextRecent));
      } catch {
        // ignore
      }
      fetch('/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'tool_open', toolId: id }),
      }).catch(() => {});

      const openedTool = catalog.find((t) => t.id === id);
      recordActivity('tool_open', id, `Opened ${openedTool?.title ?? id}`, openedTool?.category);
      if (firebaseUser?.emailVerified) {
        updateCloudUserProfile(firebaseUser, { recentToolIds: nextRecent });
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [recentToolIds, firebaseUser, catalog, recordActivity]
  );

  const openSplitWorkspace = useCallback((primaryId: ToolId, secondaryId: ToolId) => {
    setViewMode('directory');
    setActiveToolId(primaryId);
    setSplitTools({ primaryId, secondaryId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSendToTool = useCallback(
    (targetToolId: ToolId, payload: WorkspaceHandoffPayload) => {
      setHandoffPayload(payload);
      if (splitTools) {
        setSplitTools({ primaryId: splitTools.primaryId, secondaryId: targetToolId });
      } else {
        setActiveToolId(targetToolId);
        setViewMode('directory');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [splitTools]
  );

  const handleOpenTool = (id: ToolId) => {
    setHandoffPayload(null);
    setLaunchingToolId(id);
  };

  const handleLaunchComplete = useCallback(() => {
    if (!launchingToolId) return;
    const target = launchingToolId;
    setLaunchingToolId(null);
    commitOpenTool(target);
  }, [launchingToolId, commitOpenTool]);

  const handleSurpriseMe = () => {
    const next = pickRandomTool(catalog, activeToolId ?? undefined);
    handleOpenTool(next.id);
  };

  const handleToggleFavorite = (toolId: ToolId) => {
    const next = toggleFavoriteTool(favoriteIds, toolId);
    setFavoriteIds(next);
    if (firebaseUser?.emailVerified) {
      updateCloudUserProfile(firebaseUser, { favoriteToolIds: next });
    }
  };

  const handleVariantChange = (nextVariant: VariantId) => {
    setVariant(nextVariant);
    if (firebaseUser?.emailVerified) {
      updateCloudUserProfile(firebaseUser, { preferredVariant: nextVariant });
    }
  };

  const handleSaveCreation = (tool: ToolDefinition, title: string, summary: string) => {
    const creationId = `cr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const nextList = addSavedCreation(
      savedCreations,
      {
        toolId: tool.id,
        toolTitle: tool.title,
        title,
        summary,
      },
      creationId
    );
    setSavedCreations(nextList);

    if (firebaseUser?.emailVerified) {
      const created = nextList.find((c) => c.id === creationId) ?? nextList[0];
      if (created) {
        saveCloudCreation(firebaseUser, created);
        logCloudActivity(firebaseUser, {
          kind: 'creation',
          targetId: tool.id,
          label: `Saved "${title}"`,
          detail: tool.title,
        });
      }
    }
  };

  const handleDeleteCreation = (id: string) => {
    setSavedCreations((prev) => removeSavedCreation(prev, id));
    if (firebaseUser?.emailVerified) {
      deleteCloudCreation(firebaseUser, id);
    }
  };

  const handleImageGenerated = (item: GeneratedImageRecord) => {
    if (!firebaseUser?.emailVerified) return;
    const docItem: ImageHistoryDoc = {
      id: item.id,
      ownerId: firebaseUser.uid,
      prompt: item.prompt,
      stylePreset: item.stylePreset,
      aspectRatio: item.aspectRatio,
      mode: item.mode,
      title: item.title,
      svgMarkup: item.svgMarkup,
      createdAt: item.createdAt,
    };
    setCloudImageHistory((prev) => [docItem, ...prev.filter((p) => p.id !== item.id)].slice(0, 40));
    saveCloudImageHistory(firebaseUser, {
      id: item.id,
      prompt: item.prompt,
      stylePreset: item.stylePreset,
      aspectRatio: item.aspectRatio,
      mode: item.mode,
      title: item.title,
      svgMarkup: item.svgMarkup,
    });
    logCloudActivity(firebaseUser, {
      kind: 'image',
      targetId: 'picture-studio',
      label: `Generated "${item.title}"`,
      detail: item.stylePreset,
    });
  };

  const handleDeleteImageHistory = (id: string) => {
    setCloudImageHistory((prev) => prev.filter((item) => item.id !== id));
    if (firebaseUser?.emailVerified) {
      deleteCloudImageHistory(firebaseUser, id);
    }
  };

  const handleSaveWatchlistVideo = (video: YouTubeVideoItem) => {
    recordActivity('video', video.videoId, `Saved video "${video.title}"`, video.channelTitle);
    if (!firebaseUser?.emailVerified) return;
    const docItem: WatchlistVideoDoc = {
      ownerId: firebaseUser.uid,
      videoId: video.videoId,
      title: video.title,
      channelTitle: video.channelTitle,
      thumbnailUrl: video.thumbnailUrl,
      watchUrl: video.watchUrl,
      durationLabel: video.durationLabel,
      viewCountLabel: video.viewCountLabel,
      savedAt: new Date().toISOString(),
    };
    setCloudWatchlist((prev) => [docItem, ...prev.filter((v) => v.videoId !== video.videoId)].slice(0, 40));
    saveCloudWatchlistVideo(firebaseUser, docItem);
  };

  const handleRemoveWatchlistVideo = (videoId: string) => {
    setCloudWatchlist((prev) => prev.filter((v) => v.videoId !== videoId));
    if (firebaseUser?.emailVerified) {
      deleteCloudWatchlistVideo(firebaseUser, videoId);
    }
  };

  const handleGameResult = (result: GameResultPayload) => {
    if (!firebaseUser?.emailVerified) return;
    const prev = cloudGameStats[result.gameId];
    const nextBest =
      prev === undefined
        ? result.score
        : result.lowerIsBetter
          ? Math.min(prev.bestScore, result.score)
          : Math.max(prev.bestScore, result.score);
    const nextAchievements = result.unlockedAchievement
      ? Array.from(new Set([...(prev?.achievements ?? []), result.unlockedAchievement]))
      : prev?.achievements ?? [];
    const nextDoc: GameProgressDoc = {
      ownerId: firebaseUser.uid,
      gameId: result.gameId,
      bestScore: nextBest,
      lowerIsBetter: result.lowerIsBetter,
      gamesPlayed: (prev?.gamesPlayed ?? 0) + 1,
      lastDifficulty: result.difficulty ?? prev?.lastDifficulty,
      achievements: nextAchievements,
      updatedAt: new Date().toISOString(),
    };
    setCloudGameStats((cur) => ({ ...cur, [result.gameId]: nextDoc }));
    saveCloudGameProgress(firebaseUser, nextDoc);
    if (result.unlockedAchievement) {
      logCloudActivity(firebaseUser, {
        kind: 'game',
        targetId: result.gameId,
        label: `Achievement: ${result.unlockedAchievement}`,
        detail: `${result.gameId} · Score ${result.score}`,
      });
    }
  };

  const renderToolCard = (
    tool: ToolDefinition,
    options: { showArtwork?: boolean; horizontalBento?: boolean } = {}
  ) => {
    const isFav = favoriteIds.includes(tool.id);
    const { showArtwork = false, horizontalBento = false } = options;

    if (horizontalBento) {
      return (
        <ToolCard3D key={tool.id} variant={variant} className="md:col-span-2">
          <article
            onClick={() => handleOpenTool(tool.id)}
            className={`group h-full rounded-2xl border transition-colors grid md:grid-cols-[1.05fr_1fr] items-stretch overflow-hidden cursor-pointer ${
              isDark
                ? 'bg-[#0C0C10] border-slate-800/90 hover:border-orange-500/50'
                : 'bg-white border-stone-200 hover:border-orange-400/60'
            }`}
          >
            <div
              className={`relative overflow-hidden border-b md:border-b-0 md:border-r min-h-[210px] ${
                isDark ? 'border-slate-800 bg-[#07070A]' : 'border-stone-200 bg-stone-100'
              }`}
            >
              {tool.imageUrl ? (
                <img
                  src={tool.imageUrl}
                  alt={tool.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <ToolCardArtwork tool={tool} variant={variant} className="w-full h-full min-h-[210px]" />
              )}
            </div>

            <div className="p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className={`text-xs flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                    <span className="font-mono tabular-nums">{tool.indexNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{translateCategory(tool.category, lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{tool.kindLabel}</span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleFavorite(tool.id);
                    }}
                    aria-label={isFav ? `Remove ${tool.title} from favorites` : `Favorite ${tool.title}`}
                    className={`relative z-20 p-1.5 rounded-md transition-colors cursor-pointer ${
                      isFav
                        ? isDark
                          ? 'text-amber-300'
                          : 'text-amber-600'
                        : isDark
                          ? 'text-slate-500 hover:text-slate-300'
                          : 'text-stone-400 hover:text-stone-700'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <h2 className={`text-xl font-display font-semibold tracking-tight ${isDark ? 'text-white' : 'text-stone-900'}`}>
                  {tool.title}
                </h2>

                <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                  {tool.description}
                </p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenTool(tool.id);
                  }}
                  className={`relative z-20 inline-flex items-center gap-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isDark ? 'text-orange-400 hover:text-orange-300' : 'text-orange-600 hover:text-orange-700'
                  }`}
                >
                  {tr.openTool}
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </article>
        </ToolCard3D>
      );
    }

    return (
      <ToolCard3D key={tool.id} variant={variant}>
        <article
          onClick={() => handleOpenTool(tool.id)}
          className={`group h-full rounded-2xl border transition-colors flex flex-col justify-between overflow-hidden cursor-pointer ${
            isDark
              ? 'bg-[#0C0C10] border-slate-800/90 hover:border-orange-500/50'
              : 'bg-white border-stone-200 hover:border-orange-400/60'
          }`}
        >
          {showArtwork && (
            <div
              className={`relative overflow-hidden border-b aspect-[16/9] ${
                isDark ? 'border-slate-800 bg-[#07070A]' : 'border-stone-200 bg-stone-100'
              }`}
            >
              {tool.imageUrl ? (
                <img
                  src={tool.imageUrl}
                  alt={tool.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
              ) : (
                <ToolCardArtwork tool={tool} variant={variant} className="w-full h-full" />
              )}
            </div>
          )}

          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className={`text-xs flex flex-wrap items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                  <span className="font-mono tabular-nums">{tool.indexNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>{translateCategory(tool.category, lang)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tool.kindLabel}</span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleFavorite(tool.id);
                  }}
                  aria-label={isFav ? `Remove ${tool.title} from favorites` : `Favorite ${tool.title}`}
                  className={`relative z-20 p-1.5 rounded-md transition-colors cursor-pointer ${
                    isFav
                      ? isDark
                        ? 'text-amber-300'
                        : 'text-amber-600'
                      : isDark
                        ? 'text-slate-500 hover:text-slate-300'
                        : 'text-stone-400 hover:text-stone-700'
                  }`}
                >
                  <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                </button>
              </div>

              <h2 className={`text-lg font-display font-semibold tracking-tight ${isDark ? 'text-white' : 'text-stone-900'}`}>
                {tool.title}
              </h2>

              <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                {tool.description}
              </p>
            </div>

            <div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenTool(tool.id);
                }}
                className={`relative z-20 inline-flex items-center gap-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDark ? 'text-orange-400 hover:text-orange-300' : 'text-orange-600 hover:text-orange-700'
                }`}
              >
                {tr.tryItNow}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </article>
      </ToolCard3D>
    );
  };

  const featuredTools = useMemo(() => catalog.filter((t) => t.featured).slice(0, 6), [catalog]);
  const arcadeShowcaseTools = useMemo(
    () => catalog.filter((t) => t.category === 'AI Games').slice(0, 4),
    [catalog]
  );
  const showCuratedOverview =
    category === 'All' && !searchQuery.trim() && !favoritesOnly && sortMode === 'featured';
  const showMidnightSpotlight = variant === 'midnight' && showCuratedOverview;
  const gridTools = showMidnightSpotlight
    ? displayedTools.filter((t) => !featuredTools.some((f) => f.id === t.id))
    : displayedTools;

  const accountButtonLabel =
    cloudProfile?.displayName ||
    firebaseUser?.displayName ||
    (firebaseUser ? 'Profile' : null);

  return (
    <div
      data-variant={variant}
      className={`min-h-screen overflow-x-hidden flex flex-col transition-colors ${
        isDark ? 'bg-[#050507] text-slate-100' : 'bg-[#F7F6F2] text-stone-900'
      }`}
    >
      <HeaderBar
        platformName={platformConfig.settings.platformName || 'Melord'}
        variant={variant}
        lang={lang}
        activeNav={viewMode}
        activeCategory={category}
        savedCount={savedCreations.length}
        userLabel={accountButtonLabel}
        accountTier={accountStatus?.tier || 'free'}
        onSelectHome={() => {
          setSplitTools(null);
          setActiveToolId(null);
          setViewMode('directory');
          setCategory('All');
        }}
        onSelectCategory={(cat) => {
          setSplitTools(null);
          setActiveToolId(null);
          setViewMode('directory');
          setCategory(cat);
        }}
        onSelectSaved={() => {
          setSplitTools(null);
          setActiveToolId(null);
          setViewMode('saved');
        }}
        onSelectAccount={() => {
          setSplitTools(null);
          setActiveToolId(null);
          setViewMode('account');
        }}
        onOpenAssistant={() => setAssistantOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onWordmarkSecretTrigger={() => {
          setActiveToolId(null);
          setViewMode('admin');
        }}
      />

      {/* Mobile quick navigation bar (compact fit for 390px viewports without clipping) */}
      <div
        className={`md:hidden border-b px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-medium ${
          isDark ? 'border-slate-800 bg-[#050507]' : 'border-stone-200 bg-[#F7F6F2]'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setActiveToolId(null);
            setViewMode('directory');
            setCategory('All');
          }}
          className="whitespace-nowrap shrink-0 cursor-pointer"
        >
          {translateCategory('All', lang)} ({catalog.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveToolId(null);
            setViewMode('directory');
            setCategory('AI Games');
          }}
          className="whitespace-nowrap shrink-0 cursor-pointer"
        >
          {tr.navGames}
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveToolId(null);
            setViewMode('directory');
            setCategory('AI Image Studio');
          }}
          className="whitespace-nowrap shrink-0 cursor-pointer"
        >
          {tr.navStudio}
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveToolId(null);
            setViewMode('saved');
          }}
          className="whitespace-nowrap shrink-0 cursor-pointer"
        >
          {tr.navSaved} ({savedCreations.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveToolId(null);
            setViewMode('account');
          }}
          className="whitespace-nowrap shrink-0 cursor-pointer truncate max-w-[78px]"
        >
          {accountButtonLabel || tr.navAccount}
        </button>
      </div>

      {/* Live Announcements or Maintenance Banner from Admin */}
      {(platformConfig.settings.maintenanceBanner || platformConfig.announcements.length > 0) && (
        <div className={`border-b text-xs ${isDark ? 'bg-orange-950/30 border-orange-900/50 text-orange-200' : 'bg-orange-50 border-orange-200 text-orange-900'}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
            <span>
              {platformConfig.settings.maintenanceBanner ||
                `${platformConfig.announcements[0].title}: ${platformConfig.announcements[0].message}`}
            </span>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
        {viewMode === 'admin' ? (
          <AdminDashboard
            variant={variant}
            firebaseUser={firebaseUser}
            onBack={() => setViewMode('directory')}
            onConfigUpdated={(cfg) => setPlatformConfig(cfg)}
          />
        ) : viewMode === 'account' ? (
          <AccountDashboard
            variant={variant}
            firebaseUser={firebaseUser}
            authReady={authReady}
            cloudReachable={cloudReachable}
            accountStatus={accountStatus}
            onStatusUpdated={setAccountStatus}
            profile={cloudProfile}
            catalog={catalog}
            favoriteIds={favoriteIds}
            recentToolIds={recentToolIds}
            creations={savedCreations}
            imageHistory={cloudImageHistory}
            watchlist={cloudWatchlist}
            gameStats={cloudGameStats}
            activity={mergedActivity}
            onOpenTool={handleOpenTool}
            onToggleFavorite={handleToggleFavorite}
            onDeleteCreation={handleDeleteCreation}
            onDeleteImageHistory={handleDeleteImageHistory}
            onRemoveWatchlist={handleRemoveWatchlistVideo}
            onOpenAdmin={() => setViewMode('admin')}
            onProfileSaved={({ displayName, bio }) => {
              setCloudProfile((prev) =>
                prev
                  ? { ...prev, displayName, bio }
                  : firebaseUser
                    ? {
                        uid: firebaseUser.uid,
                        displayName,
                        bio,
                        email: firebaseUser.email ?? '',
                        preferredVariant: variant,
                        favoriteToolIds: favoriteIds,
                        recentToolIds,
                      }
                    : null
              );
            }}
            onAccountDeleted={() => {
              setCloudProfile(null);
              setCloudImageHistory([]);
              setCloudWatchlist([]);
              setCloudGameStats({});
              setCloudActivity([]);
              setViewMode('directory');
            }}
            onBack={() => setViewMode('directory')}
          />
        ) : viewMode === 'saved' ? (
          <SavedView
            variant={variant}
            lang={lang}
            creations={savedCreations}
            cloudSynced={Boolean(firebaseUser?.emailVerified)}
            onDelete={handleDeleteCreation}
            onOpenTool={handleOpenTool}
            onBack={() => setViewMode('directory')}
          />
        ) : splitTools && splitPrimaryTool && splitSecondaryTool ? (
          <MultiToolWorkspace
            primaryTool={splitPrimaryTool}
            secondaryTool={splitSecondaryTool}
            catalog={catalog}
            variant={variant}
            lang={lang}
            handoffPayload={handoffPayload}
            cloudImageHistory={mappedImageHistory}
            cloudWatchlist={cloudWatchlist}
            cloudGameStats={cloudGameStats}
            onChangePair={(pId, sId) => setSplitTools({ primaryId: pId, secondaryId: sId })}
            onExitSplit={() => {
              const p = splitPrimaryTool.id;
              setSplitTools(null);
              setActiveToolId(p);
            }}
            onBackToDirectory={() => {
              setSplitTools(null);
              setActiveToolId(null);
            }}
            onSaveCreation={handleSaveCreation}
            onImageGenerated={handleImageGenerated}
            onSaveWatchlistVideo={handleSaveWatchlistVideo}
            onRemoveWatchlistVideo={handleRemoveWatchlistVideo}
            onGameResult={handleGameResult}
            onSendToTool={handleSendToTool}
            onOpenTool={handleOpenTool}
            onQuestionAsked={handleQuestionAsked}
          />
        ) : activeTool ? (
          <ToolWorkspace
            tool={activeTool}
            catalog={catalog}
            variant={variant}
            lang={lang}
            isFavorite={favoriteIds.includes(activeTool.id)}
            handoffPayload={handoffPayload}
            cloudImageHistory={mappedImageHistory}
            cloudWatchlist={cloudWatchlist}
            cloudGameStats={cloudGameStats}
            onBack={() => setActiveToolId(null)}
            onToggleFavorite={() => handleToggleFavorite(activeTool.id)}
            onRandomNext={handleSurpriseMe}
            onOpenTool={handleOpenTool}
            onSaveCreation={(title, summary) => handleSaveCreation(activeTool, title, summary)}
            onImageGenerated={handleImageGenerated}
            onSaveWatchlistVideo={handleSaveWatchlistVideo}
            onRemoveWatchlistVideo={handleRemoveWatchlistVideo}
            onGameResult={handleGameResult}
            onSendToTool={handleSendToTool}
            onOpenSplitWith={(secondaryId, payload) => {
              if (payload) setHandoffPayload(payload);
              openSplitWorkspace(activeTool.id, secondaryId);
            }}
            onSelectCategory={(cat) => {
              setActiveToolId(null);
              setViewMode('directory');
              setCategory(cat);
            }}
            onQuestionAsked={handleQuestionAsked}
          />
        ) : (
          <>
            {/* Interactive 3D Black Hole Hero + Dual Variant Switcher */}
            <section
              aria-label="Playground Overview"
              className={`rounded-2xl border overflow-hidden grid lg:grid-cols-[1.15fr_0.85fr] items-stretch ${
                isDark ? 'bg-[#07080D] border-orange-500/25 shadow-2xl shadow-orange-950/20' : 'bg-white border-stone-200'
              }`}
            >
              <div className="p-5 sm:p-10 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className={`text-xs font-semibold tracking-wide leading-snug ${isDark ? 'text-orange-400' : 'text-rose-600'}`}>
                    {catalog.length} · {tr.heroEyebrow}
                  </div>

                  <h1
                    className={`text-3xl sm:text-5xl font-display font-bold tracking-tight text-balance leading-[1.08] ${
                      isDark ? 'text-white' : 'text-stone-900'
                    }`}
                  >
                    {variant === 'midnight'
                      ? lang === 'en'
                        ? platformConfig.settings.featuredHeadline || tr.heroTitleMidnight
                        : tr.heroTitleMidnight
                      : tr.heroTitleEditorial}
                  </h1>

                  <p className={`text-sm sm:text-base max-w-xl leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
                    {variant === 'midnight' ? tr.heroSubtitleMidnight : tr.heroSubtitleEditorial}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  {/* Dual Variant Switcher */}
                  <div
                    role="group"
                    aria-label="Design Variant"
                    className={`inline-flex max-w-full items-center p-1 rounded-xl border ${
                      isDark ? 'bg-[#050507] border-slate-800' : 'bg-stone-100 border-stone-200'
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={variant === 'midnight'}
                      onClick={() => handleVariantChange('midnight')}
                      className={`px-2.5 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        variant === 'midnight'
                          ? 'bg-orange-500 text-slate-950'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {tr.variantMidnight}
                    </button>
                    <button
                      type="button"
                      aria-pressed={variant === 'editorial'}
                      onClick={() => handleVariantChange('editorial')}
                      className={`px-2.5 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        variant === 'editorial'
                          ? 'bg-rose-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tr.variantEditorial}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSurpriseMe}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isDark
                          ? 'border-slate-700 text-slate-100 hover:border-orange-400'
                          : 'border-stone-300 text-stone-900 hover:border-rose-500'
                      }`}
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      {tr.surpriseMe}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenTool('melord-ai-assistant')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isDark
                          ? 'bg-orange-500/15 border-orange-500/50 text-orange-300 hover:border-orange-400'
                          : 'border-stone-300 text-rose-700 hover:border-rose-500'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Melord AI
                    </button>
                  </div>
                </div>
              </div>

              <div className={`relative min-h-[270px] ${isDark ? 'bg-[#040406]' : 'bg-stone-100'}`}>
                <HeroScene3D variant={variant} lang={lang} onLaunchFeatured={() => handleOpenTool('falling-sand')} />
              </div>
            </section>

            {/* Recently Used Quick Strip */}
            {recentTools.length > 0 && (
              <section aria-label="Recently Used" className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`inline-flex items-center gap-1.5 font-medium ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                  <Clock className="w-3.5 h-3.5" />
                  {tr.recentLabel}
                </span>
                {recentTools.map((rt) => (
                  <button
                    key={rt.id}
                    type="button"
                    onClick={() => handleOpenTool(rt.id)}
                    className={`px-3 py-1 rounded-lg border transition-colors cursor-pointer ${
                      isDark
                        ? 'bg-[#0C0C10] border-slate-800 text-slate-200 hover:border-orange-400'
                        : 'bg-white border-stone-200 text-stone-800 hover:border-orange-400'
                    }`}
                  >
                    {rt.title}
                  </button>
                ))}
              </section>
            )}

            {/* Variant 1 Layout: Midnight Arcade */}
            {variant === 'midnight' ? (
              <section aria-label="AI Tools Directory" className="space-y-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        recordSearchTerm(searchQuery);
                      }}
                      className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]"
                    >
                      <div className="relative flex-1 min-w-[220px] max-w-md">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setShowAllTools(false);
                          }}
                          onBlur={() => recordSearchTerm(searchQuery)}
                          placeholder={tr.searchPlaceholder}
                          aria-label={tr.searchPlaceholder}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-[#0C0C10] border border-slate-800 text-slate-100 placeholder:text-slate-500 outline-none focus:border-orange-400"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setSearchModalOpen(true)}
                        aria-label="Open AI Router and Command Search"
                        className="inline-flex items-center gap-1.5 px-2.5 py-2 text-[11px] font-medium rounded-lg border border-slate-800/80 bg-[#0C0C10] text-slate-300 hover:border-orange-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Command className="w-3 h-3 text-orange-400" />
                        {tr.quickJump}
                      </button>
                      <button
                        type="button"
                        onClick={() => openSplitWorkspace('global-library', 'document-studio')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-800 bg-[#0C0C10] text-orange-300 hover:border-orange-400 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Columns2 className="w-3.5 h-3.5" />
                        {tr.splitView}
                      </button>
                      <select
                        aria-label="Sort tools"
                        value={sortMode}
                        onChange={(e) => setSortMode(e.target.value as SortMode)}
                        className="px-3 py-2 text-xs rounded-lg bg-[#0C0C10] border border-slate-800 text-slate-200"
                      >
                        <option value="featured">{tr.sortFeatured}</option>
                        <option value="popular">{tr.sortPopular}</option>
                        <option value="alphabetical">{tr.sortAlpha}</option>
                        <option value="category">{tr.sortCategory}</option>
                      </select>
                      <button
                        type="button"
                        aria-pressed={favoritesOnly}
                        onClick={() => setFavoritesOnly((f) => !f)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                          favoritesOnly
                            ? 'bg-orange-500/15 border-orange-400/60 text-orange-300'
                            : 'bg-[#0C0C10] border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
                        {tr.favorites}
                      </button>
                    </form>

                    {recentSearches.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                        <span>{tr.searchesLabel}</span>
                        {recentSearches.slice(0, 4).map((rs) => (
                          <button
                            key={rs}
                            type="button"
                            onClick={() => setSearchQuery(rs)}
                            className="px-2 py-0.5 rounded border border-slate-800 bg-[#0C0C10] hover:border-orange-400 cursor-pointer"
                          >
                            {rs}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Category filter">
                    {TOOL_CATEGORIES.map((cat) => {
                      const active = category === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setCategory(cat);
                            setShowAllTools(false);
                          }}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-orange-500/20 text-orange-300 border border-orange-500/50'
                              : 'bg-[#0C0C10] text-slate-400 border border-slate-800 hover:text-slate-200 hover:border-slate-700'
                          }`}
                        >
                          {translateCategory(cat, lang)} <span className="font-mono tabular-nums opacity-75">({categoryCounts[cat]})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {visibleTools.length === 0 ? (
                  <div className="rounded-2xl border border-slate-800 bg-[#0C0C10] p-12 text-center space-y-3">
                    <p className="text-sm text-slate-300">{tr.noToolsMatched}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory('All');
                        setSearchQuery('');
                        setFavoritesOnly(false);
                      }}
                      className="px-4 py-2 text-xs font-medium rounded-lg bg-orange-500 text-slate-950 cursor-pointer"
                    >
                      {tr.showAll}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-10">
                    {showMidnightSpotlight && featuredTools.length > 0 && (
                      <div className="space-y-3">
                        <h2 className="text-sm font-semibold text-slate-300">{tr.featuredStudios}</h2>
                        <div className="grid gap-5 md:grid-cols-3">
                          {featuredTools.map((tool) => renderToolCard(tool, { showArtwork: true }))}
                        </div>
                      </div>
                    )}

                    {showCuratedOverview && arcadeShowcaseTools.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-sm font-semibold text-slate-300 inline-flex items-center gap-2">
                            <Gamepad2 className="w-4 h-4 text-orange-400" />
                            {tr.arcadeShowcase}
                          </h2>
                          <button
                            type="button"
                            onClick={() => setCategory('AI Games')}
                            className="text-xs text-orange-400 hover:underline cursor-pointer"
                          >
                            {tr.viewAllGames} ({categoryCounts['AI Games']}) →
                          </button>
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                          {arcadeShowcaseTools.map((tool) => renderToolCard(tool, { showArtwork: true }))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>
                          {tr.showingTools} {displayedTools.length} / {visibleTools.length}
                        </span>
                      </div>
                      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {gridTools.map((tool) => renderToolCard(tool, { showArtwork: true }))}
                      </div>
                      {visibleTools.length > PAGE_SIZE && (
                        <div className="text-center pt-2">
                          <button
                            type="button"
                            onClick={() => setShowAllTools((s) => !s)}
                            className="px-5 py-2.5 text-xs font-semibold rounded-lg border border-slate-700 bg-[#0C0C10] text-orange-300 hover:border-orange-400 cursor-pointer"
                          >
                            {showAllTools
                              ? `${tr.collapseTop} ${PAGE_SIZE}`
                              : `${tr.showAll} (${visibleTools.length})`}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </section>
            ) : (
              /* Variant 2 Layout: Editorial Split Workbench Rail + Bento Directory */
              <section aria-label="Editorial Workbench Directory" className="grid gap-8 lg:grid-cols-[270px_1fr] items-start">
                <aside className="rounded-2xl border border-stone-200 bg-white p-5 space-y-5 lg:sticky lg:top-6">
                  <div className="space-y-2">
                    <label htmlFor="editorial-search" className="block text-xs font-semibold text-stone-700">
                      Search {catalog.length} Experiments
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="editorial-search"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setShowAllTools(false);
                        }}
                        onBlur={() => recordSearchTerm(searchQuery)}
                        placeholder={tr.searchPlaceholder}
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-stone-50 border border-stone-200 text-stone-900 placeholder:text-stone-400 outline-none focus:border-rose-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSearchModalOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 bg-stone-50 text-stone-700 hover:border-rose-400 cursor-pointer"
                    >
                      <Command className="w-3.5 h-3.5 text-rose-600" />
                      {tr.quickJump} (⌘K)
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="editorial-sort" className="block text-xs font-semibold text-stone-500">
                      Sort
                    </label>
                    <select
                      id="editorial-sort"
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as SortMode)}
                      className="w-full px-2.5 py-2 text-xs rounded-lg bg-stone-50 border border-stone-200 text-stone-800"
                    >
                      <option value="featured">{tr.sortFeatured}</option>
                      <option value="popular">{tr.sortPopular}</option>
                      <option value="alphabetical">{tr.sortAlpha}</option>
                      <option value="category">{tr.sortCategory}</option>
                    </select>
                  </div>

                  <div className="space-y-1 max-h-[340px] overflow-y-auto pr-1">
                    <div className="text-xs font-semibold text-stone-500 pb-1">{categoryCount} Categories</div>
                    {TOOL_CATEGORIES.map((cat) => {
                      const active = category === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setCategory(cat);
                            setShowAllTools(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                            active ? 'bg-rose-50 text-rose-700' : 'text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          <span className="truncate pr-2">{translateCategory(cat, lang)}</span>
                          <span className="font-mono tabular-nums text-[11px] opacity-75">
                            {categoryCounts[cat]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-stone-200">
                    <button
                      type="button"
                      aria-pressed={favoritesOnly}
                      onClick={() => setFavoritesOnly((f) => !f)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        favoritesOnly
                          ? 'bg-amber-50 border-amber-400 text-amber-900'
                          : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Star className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
                        {tr.starredOnly}
                      </span>
                      <span className="font-mono tabular-nums">{favoriteIds.length}</span>
                    </button>
                  </div>
                </aside>

                <div className="space-y-6">
                  {visibleTools.length === 0 ? (
                    <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center space-y-3">
                      <p className="text-sm text-stone-700">No experiments matched your search.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setCategory('All');
                          setSearchQuery('');
                          setFavoritesOnly(false);
                        }}
                        className="px-4 py-2 text-xs font-medium rounded-lg bg-rose-600 text-white cursor-pointer"
                      >
                        Show All Tools
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="grid gap-5 md:grid-cols-2">
                        {displayedTools.map((tool, index) =>
                          renderToolCard(tool, {
                            showArtwork: index !== 0,
                            horizontalBento: index === 0,
                          })
                        )}
                      </div>
                      {visibleTools.length > PAGE_SIZE && (
                        <div className="text-center pt-2">
                          <button
                            type="button"
                            onClick={() => setShowAllTools((s) => !s)}
                            className="px-5 py-2.5 text-xs font-semibold rounded-lg border border-stone-300 bg-white text-rose-700 hover:border-rose-500 cursor-pointer"
                          >
                            {showAllTools
                              ? `${tr.collapseTop} ${PAGE_SIZE}`
                              : `${tr.showAll} (${visibleTools.length})`}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <footer
        className={`border-t mt-12 ${
          isDark
            ? 'border-slate-800/80 bg-[#050507] text-slate-400'
            : 'border-stone-200 bg-[#F7F6F2] text-stone-600'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <span>
            {platformConfig.settings.platformName || 'Melord'} · {catalog.length} {tr.navDirectory}
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => handleVariantChange(variant === 'midnight' ? 'editorial' : 'midnight')}
              className="hover:underline cursor-pointer"
            >
              {variant === 'midnight' ? tr.variantEditorial : tr.variantMidnight}
            </button>
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              className="hover:underline cursor-pointer"
            >
              {tr.replayIntro}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hover:underline cursor-pointer"
            >
              {tr.settings}
            </button>
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="hover:underline cursor-pointer"
            >
              {tr.quickJump} (⌘K)
            </button>
            <button
              type="button"
              onClick={() => handleOpenTool('melord-ai-assistant')}
              className="hover:underline cursor-pointer"
            >
              {tr.askAssistant}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveToolId(null);
                setViewMode('saved');
              }}
              className="hover:underline cursor-pointer"
            >
              {tr.navSaved} ({savedCreations.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveToolId(null);
                setViewMode('account');
              }}
              className="inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5" />
              {accountButtonLabel || tr.signInUp}
            </button>
          </div>
        </div>
      </footer>

      <PlatformAssistant
        open={assistantOpen}
        variant={variant}
        catalog={catalog}
        activeTool={activeTool}
        onClose={() => setAssistantOpen(false)}
        onOpenTool={handleOpenTool}
        onSelectCategory={(cat) => {
          setActiveToolId(null);
          setViewMode('directory');
          setCategory(cat);
        }}
        onQuestionAsked={handleQuestionAsked}
      />

      <UniversalSearchModal
        open={searchModalOpen}
        variant={variant}
        catalog={catalog}
        savedCreations={savedCreations}
        recentSearches={recentSearches}
        onClose={() => setSearchModalOpen(false)}
        onSelectTool={handleOpenTool}
        onOpenSplitWorkspace={openSplitWorkspace}
        onSelectCategory={(cat) => {
          setSplitTools(null);
          setActiveToolId(null);
          setViewMode('directory');
          setCategory(cat);
        }}
        onSelectSaved={() => {
          setSplitTools(null);
          setActiveToolId(null);
          setViewMode('saved');
        }}
        onRecordSearch={recordSearchTerm}
      />

      <ToolLaunchOverlay
        tool={launchingTool}
        variant={variant}
        onComplete={handleLaunchComplete}
        onCancel={() => setLaunchingToolId(null)}
      />

      <SettingsModal
        open={settingsOpen}
        variant={variant}
        lang={lang}
        onChangeLang={handleLanguageChange}
        onChangeVariant={handleVariantChange}
        onReplayIntro={() => setShowIntro(true)}
        onClose={() => setSettingsOpen(false)}
      />

      <OfflineIndicator lang={lang} />

      {showIntro && (
        <IntroSplash
          platformName={platformConfig.settings.platformName || 'Melord'}
          toolCount={catalog.length}
          variant={variant}
          lang={lang}
          onComplete={() => setShowIntro(false)}
        />
      )}
    </div>
  );
}
