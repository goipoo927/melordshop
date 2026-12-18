import crypto from 'node:crypto';

export type AccountTier = 'free' | 'premium' | 'admin';

export interface UserTierRecord {
  email: string;
  tier: 'free' | 'premium';
  source: 'admin' | 'telegram-stars';
  grantedBy: string;
  updatedAt: string;
}

export interface TelegramStarsVoucher {
  code: string;
  createdBy: string;
  note: string;
  createdAt: string;
  redeemedByEmail?: string;
  redeemedAt?: string;
}

export interface AdminToolOverride {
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
  updatedAt: string;
}

export interface PlatformAnnouncement {
  id: string;
  title: string;
  message: string;
  active: boolean;
  createdAt: string;
}

export interface AnalyticsEventRecord {
  id: string;
  type: 'tool_open' | 'search' | 'error';
  toolId?: string;
  query?: string;
  message?: string;
  timestamp: string;
}

export interface PlatformSettings {
  platformName: string;
  featuredHeadline: string;
  maintenanceBanner: string;
}

const BOOTSTRAPPED_ADMIN_EMAIL = 'nuriddinlegend0101@gmail.com';
export const DAILY_AI_LIMITS = {
  free: 8,
  premium: 100,
  admin: 999999,
} as const;

interface PlatformStoreState {
  overrides: Record<string, AdminToolOverride>;
  deletedIds: string[];
  announcements: PlatformAnnouncement[];
  events: AnalyticsEventRecord[];
  toolUsageCounts: Record<string, number>;
  recentSearches: Array<{ query: string; timestamp: string }>;
  errorLogs: Array<{ id: string; source: string; message: string; timestamp: string }>;
  settings: PlatformSettings;
  userTiers: Record<string, UserTierRecord>;
  dailyAiUsage: Record<string, { date: string; count: number }>;
  telegramVouchers: Record<string, TelegramStarsVoucher>;
}

const state: PlatformStoreState = {
  overrides: {},
  deletedIds: [],
  announcements: [],
  events: [],
  toolUsageCounts: {},
  recentSearches: [],
  errorLogs: [],
  settings: {
    platformName: 'Melord',
    featuredHeadline: 'Interactive AI Toys, Games & Creative Studios',
    maintenanceBanner: '',
  },
  userTiers: {},
  dailyAiUsage: {},
  telegramVouchers: {},
};

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function getQuotaActorKey(email?: string | null, clientIp?: string): string {
  const normalized = (email || '').trim().toLowerCase();
  if (normalized) return `email:${normalized}`;
  return `ip:${(clientIp || '127.0.0.1').trim()}`;
}

export function resolveAccountTier(email?: string | null): AccountTier {
  const normalized = (email || '').trim().toLowerCase();
  if (normalized === BOOTSTRAPPED_ADMIN_EMAIL) return 'admin';
  if (normalized && state.userTiers[normalized]?.tier === 'premium') return 'premium';
  return 'free';
}

export function getAccountQuotaStatus(email?: string | null, clientIp?: string) {
  const tier = resolveAccountTier(email);
  const actorKey = getQuotaActorKey(email, clientIp);
  const today = todayIsoDate();
  const usageRec = state.dailyAiUsage[actorKey];
  const usedToday = usageRec && usageRec.date === today ? usageRec.count : 0;
  const dailyLimit = DAILY_AI_LIMITS[tier];
  const isUnlimited = tier === 'admin';
  return {
    tier,
    badge: tier === 'admin' ? 'crown' : tier === 'premium' ? 'rainbow' : 'standard',
    isAdmin: tier === 'admin',
    isUnlimited,
    dailyLimit: isUnlimited ? null : dailyLimit,
    usedToday,
    remaining: isUnlimited ? null : Math.max(0, dailyLimit - usedToday),
    resetDate: today,
  };
}

export function consumeHeavyAiQuota(email?: string | null, clientIp?: string): {
  allowed: boolean;
  status: ReturnType<typeof getAccountQuotaStatus>;
} {
  const current = getAccountQuotaStatus(email, clientIp);
  if (current.isUnlimited) {
    const actorKey = getQuotaActorKey(email, clientIp);
    const today = todayIsoDate();
    const prev = state.dailyAiUsage[actorKey]?.date === today ? state.dailyAiUsage[actorKey].count : 0;
    state.dailyAiUsage[actorKey] = { date: today, count: prev + 1 };
    return { allowed: true, status: getAccountQuotaStatus(email, clientIp) };
  }
  const limit = current.dailyLimit ?? DAILY_AI_LIMITS.free;
  if (current.usedToday >= limit) {
    return { allowed: false, status: current };
  }
  const actorKey = getQuotaActorKey(email, clientIp);
  const today = todayIsoDate();
  state.dailyAiUsage[actorKey] = { date: today, count: current.usedToday + 1 };
  return { allowed: true, status: getAccountQuotaStatus(email, clientIp) };
}

export function setUserTierByAdmin(
  email: string,
  tier: 'free' | 'premium',
  grantedBy = BOOTSTRAPPED_ADMIN_EMAIL
): UserTierRecord {
  const normalized = email.trim().toLowerCase();
  const record: UserTierRecord = {
    email: normalized,
    tier,
    source: 'admin',
    grantedBy,
    updatedAt: new Date().toISOString(),
  };
  state.userTiers[normalized] = record;
  return record;
}

export function mintTelegramStarsVoucher(createdBy = BOOTSTRAPPED_ADMIN_EMAIL, note = 'Telegram Stars Premium'): TelegramStarsVoucher {
  const partA = crypto.randomBytes(2).toString('hex').toUpperCase();
  const partB = crypto.randomBytes(2).toString('hex').toUpperCase();
  const code = `MLD-STAR-${partA}-${partB}`;
  const voucher: TelegramStarsVoucher = {
    code,
    createdBy,
    note: note.trim().slice(0, 120) || 'Telegram Stars Premium',
    createdAt: new Date().toISOString(),
  };
  state.telegramVouchers[code] = voucher;
  return voucher;
}

export function redeemTelegramStarsVoucher(codeRaw: string, email: string): {
  ok: boolean;
  error?: string;
  record?: UserTierRecord;
} {
  const code = codeRaw.trim().toUpperCase();
  const voucher = state.telegramVouchers[code];
  if (!voucher) {
    return { ok: false, error: 'Activation code not found. Request a valid Telegram Stars code from support.' };
  }
  if (voucher.redeemedByEmail) {
    return { ok: false, error: 'This Telegram Stars activation code has already been redeemed.' };
  }
  const normalizedEmail = email.trim().toLowerCase();
  voucher.redeemedByEmail = normalizedEmail;
  voucher.redeemedAt = new Date().toISOString();
  const record: UserTierRecord = {
    email: normalizedEmail,
    tier: 'premium',
    source: 'telegram-stars',
    grantedBy: voucher.createdBy,
    updatedAt: new Date().toISOString(),
  };
  state.userTiers[normalizedEmail] = record;
  return { ok: true, record };
}

export function getAdminTiersSnapshot() {
  const today = todayIsoDate();
  const activeUsage = Object.entries(state.dailyAiUsage)
    .filter(([, u]) => u.date === today)
    .map(([actor, u]) => ({ actor, count: u.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 30);

  return {
    adminEmail: BOOTSTRAPPED_ADMIN_EMAIL,
    quotas: DAILY_AI_LIMITS,
    userTiers: Object.values(state.userTiers).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    vouchers: Object.values(state.telegramVouchers).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    activeUsage,
  };
}

export function getPublicPlatformConfig() {
  return {
    overrides: Object.values(state.overrides),
    deletedIds: state.deletedIds,
    announcements: state.announcements.filter((a) => a.active),
    settings: state.settings,
    popularTools: Object.entries(state.toolUsageCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([toolId, count]) => ({ toolId, count })),
  };
}

export function upsertToolOverride(override: AdminToolOverride) {
  state.deletedIds = state.deletedIds.filter((id) => id !== override.id);
  state.overrides[override.id] = {
    ...override,
    updatedAt: new Date().toISOString(),
  };
  return state.overrides[override.id];
}

export function deleteToolOverride(id: string) {
  delete state.overrides[id];
  if (!state.deletedIds.includes(id)) {
    state.deletedIds.push(id);
  }
}

export function restoreDeletedTool(id: string) {
  state.deletedIds = state.deletedIds.filter((x) => x !== id);
}

export function addAnnouncement(title: string, message: string): PlatformAnnouncement {
  const item: PlatformAnnouncement = {
    id: `ann_${Date.now()}`,
    title: title.trim(),
    message: message.trim(),
    active: true,
    createdAt: new Date().toISOString(),
  };
  state.announcements.unshift(item);
  return item;
}

export function toggleAnnouncement(id: string): PlatformAnnouncement | null {
  const found = state.announcements.find((a) => a.id === id);
  if (!found) return null;
  found.active = !found.active;
  return found;
}

export function removeAnnouncement(id: string) {
  state.announcements = state.announcements.filter((a) => a.id !== id);
}

export function updatePlatformSettings(next: Partial<PlatformSettings>) {
  state.settings = {
    ...state.settings,
    ...(typeof next.platformName === 'string' && next.platformName.trim()
      ? { platformName: next.platformName.trim() }
      : {}),
    ...(typeof next.featuredHeadline === 'string' && next.featuredHeadline.trim()
      ? { featuredHeadline: next.featuredHeadline.trim() }
      : {}),
    ...(typeof next.maintenanceBanner === 'string'
      ? { maintenanceBanner: next.maintenanceBanner.trim() }
      : {}),
  };
  return state.settings;
}

export function recordAnalyticsEvent(
  event: Omit<AnalyticsEventRecord, 'id' | 'timestamp'>
) {
  const timestamp = new Date().toISOString();
  const rec: AnalyticsEventRecord = {
    ...event,
    id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp,
  };
  state.events.unshift(rec);
  if (state.events.length > 200) state.events.length = 200;

  if (event.type === 'tool_open' && event.toolId) {
    state.toolUsageCounts[event.toolId] = (state.toolUsageCounts[event.toolId] ?? 0) + 1;
  } else if (event.type === 'search' && event.query) {
    state.recentSearches.unshift({ query: event.query, timestamp });
    if (state.recentSearches.length > 50) state.recentSearches.length = 50;
  } else if (event.type === 'error' && event.message) {
    recordErrorLog(event.toolId || 'client', event.message);
  }
}

export function recordErrorLog(source: string, message: string) {
  state.errorLogs.unshift({
    id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    source,
    message,
    timestamp: new Date().toISOString(),
  });
  if (state.errorLogs.length > 100) state.errorLogs.length = 100;
}

export function getAdminDashboardSnapshot() {
  const totalUsage = Object.values(state.toolUsageCounts).reduce((sum, n) => sum + n, 0);
  const topTools = Object.entries(state.toolUsageCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([toolId, count]) => ({ toolId, count }));

  return {
    overrides: Object.values(state.overrides),
    deletedIds: state.deletedIds,
    announcements: state.announcements,
    settings: state.settings,
    tiersSummary: getAdminTiersSnapshot(),
    analytics: {
      totalToolOpens: totalUsage,
      topTools,
      recentSearches: state.recentSearches.slice(0, 20),
      recentEvents: state.events.slice(0, 30),
      errorCount: state.errorLogs.length,
    },
    errorLogs: state.errorLogs.slice(0, 30),
    integrations: {
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY && process.env.YOUTUBE_API_KEY.trim().length > 0),
      adminPasscodeFromEnv: Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0),
      uptimeSeconds: Math.floor(process.uptime()),
    },
  };
}
