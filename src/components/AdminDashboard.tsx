import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ShieldCheck,
  Plus,
  Trash2,
  RotateCcw,
  Edit3,
  Lock,
  ArrowLeft,
  Crown,
  Star,
  Copy,
  Check,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  TOOL_CATEGORIES,
  TOOLS_CATALOG,
  mergeCatalogWithOverrides,
  type ToolDefinition,
  type VariantId,
} from '../utils/toolsCatalog';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../utils/firebaseClient';

interface AdminDashboardProps {
  variant: VariantId;
  firebaseUser?: User | null;
  onBack: () => void;
  onConfigUpdated: (config: {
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
  }) => void;
}

interface TiersSnapshot {
  adminEmail: string;
  quotas: { free: number; premium: number; admin: number };
  userTiers: Array<{
    email: string;
    tier: 'free' | 'premium';
    source: 'admin' | 'telegram-stars';
    grantedBy: string;
    updatedAt: string;
  }>;
  vouchers: Array<{
    code: string;
    createdBy: string;
    note: string;
    createdAt: string;
    redeemedByEmail?: string;
    redeemedAt?: string;
  }>;
  activeUsage: Array<{ actor: string; count: number }>;
}

interface DashboardSnapshot {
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
  tiersSummary?: TiersSnapshot;
  analytics: {
    totalToolOpens: number;
    topTools: Array<{ toolId: string; count: number }>;
    recentSearches: Array<{ query: string; timestamp: string }>;
    recentEvents: Array<{ id: string; type: string; toolId?: string; query?: string; timestamp: string }>;
    errorCount: number;
  };
  errorLogs: Array<{ id: string; source: string; message: string; timestamp: string }>;
  integrations: {
    geminiConfigured: boolean;
    youtubeConfigured: boolean;
    adminPasscodeFromEnv: boolean;
    uptimeSeconds: number;
  };
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  variant,
  firebaseUser,
  onBack,
  onConfigUpdated,
}) => {
  const isDark = variant === 'midnight';

  // Held strictly in React memory (never persisted in localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [firebaseAdminActive, setFirebaseAdminActive] = useState(false);
  const [setupRequired, setSetupRequired] = useState<boolean>(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<'catalog' | 'users' | 'content' | 'analytics' | 'health'>('catalog');
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [tiersSnapshot, setTiersSnapshot] = useState<TiersSnapshot | null>(null);

  // Catalog Editor state
  const [filterText, setFilterText] = useState('');
  const [editingTool, setEditingTool] = useState<{
    id: string;
    title: string;
    category: string;
    subcategory: string;
    kindLabel: string;
    description: string;
    tags: string;
    published: boolean;
    featured: boolean;
    isCustom: boolean;
    aiPromptTemplate: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Users, Tiers & Telegram Stars state
  const [grantEmail, setGrantEmail] = useState('');
  const [grantTier, setGrantTier] = useState<'premium' | 'free'>('premium');
  const [voucherNote, setVoucherNote] = useState('Telegram Stars Premium (50 Stars)');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Announcement & Settings forms
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [platformName, setPlatformName] = useState('Melord');
  const [featuredHeadline, setFeaturedHeadline] = useState('');
  const [maintenanceBanner, setMaintenanceBanner] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const getAdminHeaders = useCallback(async (bearerOverride?: string): Promise<Record<string, string>> => {
    const activeBearer = bearerOverride ?? token;
    if (activeBearer) {
      return { Authorization: `Bearer ${activeBearer}` };
    }
    if (
      firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
    ) {
      const idToken = await firebaseUser.getIdToken();
      return { 'X-Firebase-Id-Token': idToken };
    }
    return {};
  }, [token, firebaseUser]);

  const loadSnapshot = useCallback(async (bearerOverride?: string) => {
    const headers = await getAdminHeaders(bearerOverride);
    const [dashRes, tiersRes] = await Promise.all([
      fetch('/api/admin/dashboard', { headers }),
      fetch('/api/admin/tiers', { headers }),
    ]);
    if (!dashRes.ok) throw new Error('Session expired.');
    const data = (await dashRes.json()) as DashboardSnapshot;
    setSnapshot(data);
    setPlatformName(data.settings.platformName);
    setFeaturedHeadline(data.settings.featuredHeadline);
    setMaintenanceBanner(data.settings.maintenanceBanner);
    if (tiersRes.ok) {
      setTiersSnapshot((await tiersRes.json()) as TiersSnapshot);
    } else if (data.tiersSummary) {
      setTiersSnapshot(data.tiersSummary);
    }
  }, [getAdminHeaders]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const headers = await getAdminHeaders();
        const res = await fetch('/api/admin/auth-status', { headers });
        const d = (await res.json()) as {
          setupRequired?: boolean;
          authenticated?: boolean;
          via?: string;
        };
        if (!active) return;
        setSetupRequired(Boolean(d.setupRequired));
        if (d.authenticated && d.via === 'firebase') {
          setFirebaseAdminActive(true);
          await loadSnapshot();
        }
      } catch {
        // ignore network check failures
      }
    })();
    return () => {
      active = false;
    };
  }, [getAdminHeaders, loadSnapshot]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const endpoint = setupRequired ? '/api/admin/claim' : '/api/admin/login';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) throw new Error(data.error || 'Authentication failed.');
      setToken(data.token);
      setSetupRequired(false);
      setPasscodeInput('');
      await loadSnapshot(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Auth error.');
    }
  };

  const saveToolEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!token && !firebaseAdminActive) || !editingTool) return;
    const authHeaders = await getAdminHeaders();
    const res = await fetch(`/api/admin/tools/${encodeURIComponent(editingTool.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({
        ...editingTool,
        tags: editingTool.tags.split(',').map((t) => t.trim()).filter(Boolean),
      }),
    });
    const data = (await res.json()) as { config?: Parameters<AdminDashboardProps['onConfigUpdated']>[0]; error?: string };
    if (res.ok && data.config) {
      onConfigUpdated(data.config);
      setEditingTool(null);
      setFeedback('Tool updated in catalog.');
      await loadSnapshot();
    } else {
      setFeedback(data.error || 'Update failed.');
    }
  };

  const deleteTool = async (id: string) => {
    if (!token && !firebaseAdminActive) return;
    const authHeaders = await getAdminHeaders();
    const res = await fetch(`/api/admin/tools/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    const data = (await res.json()) as { config?: Parameters<AdminDashboardProps['onConfigUpdated']>[0] };
    if (res.ok && data.config) {
      onConfigUpdated(data.config);
      setConfirmDeleteId(null);
      await loadSnapshot();
    }
  };

  const restoreTool = async (id: string) => {
    if (!token && !firebaseAdminActive) return;
    const authHeaders = await getAdminHeaders();
    const res = await fetch(`/api/admin/tools/${encodeURIComponent(id)}/restore`, {
      method: 'POST',
      headers: authHeaders,
    });
    const data = (await res.json()) as { config?: Parameters<AdminDashboardProps['onConfigUpdated']>[0] };
    if (res.ok && data.config) {
      onConfigUpdated(data.config);
      await loadSnapshot();
    }
  };

  const handleSetUserTier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantEmail.trim()) return;
    const authHeaders = await getAdminHeaders();
    const res = await fetch('/api/admin/tiers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ email: grantEmail.trim(), tier: grantTier }),
    });
    const data = (await res.json()) as { snapshot?: TiersSnapshot; error?: string };
    if (res.ok && data.snapshot) {
      setTiersSnapshot(data.snapshot);
      setFeedback(`Updated ${grantEmail.trim()} to ${grantTier.toUpperCase()} tier.`);
      setGrantEmail('');
    } else {
      setFeedback(data.error || 'Could not update user tier.');
    }
  };

  const handleQuickToggleTier = async (email: string, nextTier: 'free' | 'premium') => {
    const authHeaders = await getAdminHeaders();
    const res = await fetch('/api/admin/tiers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ email, tier: nextTier }),
    });
    const data = (await res.json()) as { snapshot?: TiersSnapshot; error?: string };
    if (res.ok && data.snapshot) {
      setTiersSnapshot(data.snapshot);
      setFeedback(`Updated ${email} to ${nextTier.toUpperCase()} tier.`);
    }
  };

  const handleMintTelegramCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const authHeaders = await getAdminHeaders();
    const res = await fetch('/api/admin/telegram-codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ note: voucherNote }),
    });
    const data = (await res.json()) as {
      voucher?: { code: string };
      snapshot?: TiersSnapshot;
      error?: string;
    };
    if (res.ok && data.snapshot) {
      setTiersSnapshot(data.snapshot);
      setFeedback(`Minted Telegram Stars voucher: ${data.voucher?.code}`);
    } else {
      setFeedback(data.error || 'Could not generate activation code.');
    }
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const cardCls = `rounded-xl border ${
    isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-100' : 'bg-white border-stone-200 text-stone-900'
  }`;
  const inputCls = `px-3 py-2 text-xs rounded-lg border outline-none ${
    isDark
      ? 'bg-[#050507] border-neutral-800 text-white placeholder:text-neutral-500 focus:border-orange-500'
      : 'bg-stone-50 border-stone-300 text-stone-900 focus:border-orange-600'
  }`;
  const btnCls = `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
    isDark
      ? 'bg-[#09090D] border-neutral-800 text-neutral-200 hover:border-orange-500 hover:text-orange-300'
      : 'bg-white border-stone-200 text-stone-800 hover:border-orange-500'
  }`;
  const primaryBtnCls = `inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
    isDark ? 'bg-orange-500 text-black hover:bg-orange-400' : 'bg-orange-600 text-white hover:bg-orange-700'
  }`;

  if (!token && !firebaseAdminActive) {
    return (
      <section className="max-w-md mx-auto py-8 space-y-5">
        <button type="button" onClick={onBack} className={btnCls}>
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Directory
        </button>

        <form onSubmit={handleAuthSubmit} className={`rounded-2xl border p-6 space-y-4 ${cardCls}`}>
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-orange-400" />
            <h1 className="text-lg font-display font-bold">
              {setupRequired ? 'Initialize Admin Passcode' : 'Admin Console Sign-In'}
            </h1>
          </div>
          <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-400' : 'text-stone-600'}`}>
            {setupRequired
              ? 'No ADMIN_PASSCODE secret is set in the environment. Claim this instance by setting an admin passcode (minimum 6 characters).'
              : 'Enter your server admin passcode or sign in with the verified Admin account to manage tools, user tiers, and analytics.'}
          </p>
          <input
            type="password"
            value={passcodeInput}
            onChange={(e) => setPasscodeInput(e.target.value)}
            placeholder="Enter admin passcode..."
            aria-label="Admin passcode"
            className={`w-full px-3.5 py-2.5 text-sm rounded-lg border outline-none ${
              isDark ? 'bg-[#050507] border-neutral-800 text-white focus:border-orange-500' : 'bg-white border-stone-300 text-stone-900'
            }`}
          />
          {authError && <div role="alert" className="text-xs text-red-400">{authError}</div>}
          <button type="submit" className={`w-full justify-center py-2.5 ${primaryBtnCls}`}>
            {setupRequired ? 'Set Passcode & Open Admin' : 'Unlock Admin Console'}
          </button>
        </form>
      </section>
    );
  }

  const allManagedTools: ToolDefinition[] = snapshot
    ? mergeCatalogWithOverrides(TOOLS_CATALOG, snapshot.overrides, snapshot.deletedIds, true)
    : TOOLS_CATALOG;
  const filteredManaged = filterText.trim()
    ? allManagedTools.filter((t) =>
        `${t.title} ${t.category} ${t.id}`.toLowerCase().includes(filterText.trim().toLowerCase())
      )
    : allManagedTools;

  return (
    <section aria-label="Admin Dashboard" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-black flex items-center justify-center">
            <Crown className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">Platform Admin Console</h1>
            <p className="text-[11px] opacity-65">Master Admin · {BOOTSTRAPPED_ADMIN_EMAIL}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onBack} className={btnCls}>
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Site
          </button>
          <button
            type="button"
            onClick={() => {
              setToken(null);
              setFirebaseAdminActive(false);
              setSnapshot(null);
            }}
            className={btnCls}
          >
            Lock Session
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['catalog', `Catalog (${allManagedTools.length})`],
            ['users', `Users, Tiers & Stars (${tiersSnapshot?.userTiers.length ?? 0})`],
            ['content', 'Announcements & Settings'],
            ['analytics', 'Analytics & Logs'],
            ['health', 'System Health'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
              tab === id
                ? isDark
                  ? 'bg-orange-500 text-black border-orange-500'
                  : 'bg-orange-600 text-white border-orange-600'
                : isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300 hover:border-orange-500/50'
                  : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className={`rounded-lg border px-4 py-2 text-xs ${isDark ? 'bg-[#0C0C10] border-orange-500/40 text-orange-300' : 'bg-orange-50 border-orange-300 text-orange-900'}`}>
          {feedback}
        </div>
      )}

      {tab === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter tools by name, category, or ID..."
              className={`w-full sm:w-80 ${inputCls}`}
            />
            <button
              type="button"
              onClick={() =>
                setEditingTool({
                  id: `custom-${Date.now().toString(36)}`,
                  title: '',
                  category: 'AI Experiments',
                  subcategory: 'Custom Tool',
                  kindLabel: 'Custom AI',
                  description: '',
                  tags: 'custom, ai',
                  published: true,
                  featured: false,
                  isCustom: true,
                  aiPromptTemplate: '',
                })
              }
              className={primaryBtnCls}
            >
              <Plus className="w-3.5 h-3.5" />
              Create Custom Tool
            </button>
          </div>

          {editingTool && (
            <form
              onSubmit={saveToolEdit}
              className={`p-5 space-y-3 text-xs ${cardCls} border-orange-500/40`}
            >
              <div className="font-semibold text-sm">
                {editingTool.isCustom ? 'Create / Edit Custom Tool' : `Editing ${editingTool.id}`}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={editingTool.title}
                  onChange={(e) => setEditingTool({ ...editingTool, title: e.target.value })}
                  placeholder="Tool Title"
                  className={inputCls}
                />
                <select
                  value={editingTool.category}
                  onChange={(e) => setEditingTool({ ...editingTool, category: e.target.value })}
                  className={inputCls}
                >
                  {TOOL_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <textarea
                required
                rows={2}
                value={editingTool.description}
                onChange={(e) => setEditingTool({ ...editingTool, description: e.target.value })}
                placeholder="Tool description..."
                className={`w-full ${inputCls}`}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={editingTool.tags}
                  onChange={(e) => setEditingTool({ ...editingTool, tags: e.target.value })}
                  placeholder="Comma-separated tags"
                  className={inputCls}
                />
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={editingTool.published}
                      onChange={(e) => setEditingTool({ ...editingTool, published: e.target.checked })}
                    />
                    Published
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={editingTool.featured}
                      onChange={(e) => setEditingTool({ ...editingTool, featured: e.target.checked })}
                    />
                    Featured
                  </label>
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className={primaryBtnCls}>Save Tool</button>
                <button type="button" onClick={() => setEditingTool(null)} className={btnCls}>Cancel</button>
              </div>
            </form>
          )}

          {snapshot && snapshot.deletedIds.length > 0 && (
            <div className={`p-3 text-xs flex flex-wrap items-center gap-2 ${cardCls}`}>
              <span>Removed tools:</span>
              {snapshot.deletedIds.map((id) => (
                <button key={id} type="button" onClick={() => restoreTool(id)} className={btnCls}>
                  <RotateCcw className="w-3 h-3" />
                  Restore {id}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-2 max-h-[460px] overflow-y-auto">
            {filteredManaged.map((t) => (
              <div
                key={t.id}
                className={`p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${cardCls}`}
              >
                <div>
                  <div className="font-semibold">
                    {t.title} <span className="opacity-60 font-mono">({t.id})</span>
                  </div>
                  <div className="opacity-70">
                    {t.category} · {t.published === false ? 'Draft' : 'Published'}
                    {t.featured ? ' · Featured' : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTool({
                        id: t.id,
                        title: t.title,
                        category: t.category,
                        subcategory: t.subcategory,
                        kindLabel: t.kindLabel,
                        description: t.description,
                        tags: t.tags.join(', '),
                        published: t.published !== false,
                        featured: Boolean(t.featured),
                        isCustom: Boolean(t.isCustom),
                        aiPromptTemplate: t.aiConfig?.promptGuidance ?? '',
                      })
                    }
                    className={btnCls}
                  >
                    <Edit3 className="w-3 h-3" />
                    Edit
                  </button>
                  {confirmDeleteId === t.id ? (
                    <button
                      type="button"
                      onClick={() => deleteTool(t.id)}
                      className="px-2.5 py-1.5 text-xs rounded-lg bg-red-600 text-white cursor-pointer"
                    >
                      Confirm Remove
                    </button>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteId(t.id)} className={btnCls}>
                      <Trash2 className="w-3 h-3" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-5 text-xs">
          <div className="grid gap-5 md:grid-cols-2">
            {/* Direct Tier Assignment */}
            <form onSubmit={handleSetUserTier} className={`p-5 space-y-3.5 ${cardCls}`}>
              <div className="flex items-center gap-2 text-sm font-display font-semibold">
                <Users className="w-4 h-4 text-orange-400" />
                Grant or Revoke User AI Tier
              </div>
              <p className="opacity-70 leading-relaxed">
                Free accounts receive {tiersSnapshot?.quotas.free ?? 8} Heavy AI calls/day. Premium accounts receive{' '}
                {tiersSnapshot?.quotas.premium ?? 100}/day and the Prismatic Rainbow badge. Admin ({BOOTSTRAPPED_ADMIN_EMAIL}) is always Unlimited.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  required
                  value={grantEmail}
                  onChange={(e) => setGrantEmail(e.target.value)}
                  placeholder="user@example.com"
                  className={`flex-1 ${inputCls}`}
                />
                <select
                  value={grantTier}
                  onChange={(e) => setGrantTier(e.target.value as 'premium' | 'free')}
                  className={inputCls}
                >
                  <option value="premium">Premium (100/day + Rainbow)</option>
                  <option value="free">Free (8/day)</option>
                </select>
                <button type="submit" className={primaryBtnCls}>
                  Apply Tier
                </button>
              </div>

              <div className="space-y-2 pt-2 max-h-[260px] overflow-y-auto">
                {(!tiersSnapshot || tiersSnapshot.userTiers.length === 0) ? (
                  <p className="opacity-60">No custom user tier overrides recorded yet.</p>
                ) : (
                  tiersSnapshot.userTiers.map((u) => (
                    <div
                      key={u.email}
                      className={`rounded-lg border p-2.5 flex flex-wrap items-center justify-between gap-2 ${
                        isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-50 border-stone-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate flex items-center gap-1.5">
                          {u.tier === 'premium' && <Sparkles className="w-3.5 h-3.5 text-orange-400 shrink-0" />}
                          <span>{u.email}</span>
                        </div>
                        <div className="opacity-65 text-[11px]">
                          Tier: <span className="text-orange-400 font-semibold uppercase">{u.tier}</span> · Source: {u.source}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickToggleTier(u.email, u.tier === 'premium' ? 'free' : 'premium')}
                        className={btnCls}
                      >
                        {u.tier === 'premium' ? 'Downgrade to Free' : 'Upgrade to Premium'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </form>

            {/* Mint Telegram Stars Activation Codes */}
            <form onSubmit={handleMintTelegramCode} className={`p-5 space-y-3.5 ${cardCls}`}>
              <div className="flex items-center gap-2 text-sm font-display font-semibold">
                <Star className="w-4 h-4 text-amber-400 fill-current" />
                Mint Telegram Stars Premium Codes
              </div>
              <p className="opacity-70 leading-relaxed">
                Generate single-use <span className="font-mono text-orange-400">MLD-STAR-...</span> activation vouchers after verifying a user&apos;s Telegram Stars transfer.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherNote}
                  onChange={(e) => setVoucherNote(e.target.value)}
                  placeholder="Note (e.g., 50 Telegram Stars - @username)"
                  className={`flex-1 ${inputCls}`}
                />
                <button type="submit" className={primaryBtnCls}>
                  <Plus className="w-3.5 h-3.5" />
                  Mint Code
                </button>
              </div>

              <div className="space-y-2 pt-2 max-h-[260px] overflow-y-auto">
                {(!tiersSnapshot || tiersSnapshot.vouchers.length === 0) ? (
                  <p className="opacity-60">No Telegram Stars codes generated yet.</p>
                ) : (
                  tiersSnapshot.vouchers.map((v) => (
                    <div
                      key={v.code}
                      className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 ${
                        isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-50 border-stone-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-bold text-orange-400 truncate">{v.code}</div>
                        <div className="opacity-65 text-[11px] truncate">
                          {v.note} ·{' '}
                          {v.redeemedByEmail ? (
                            <span className="text-emerald-400">Redeemed by {v.redeemedByEmail}</span>
                          ) : (
                            <span className="text-amber-300">Available</span>
                          )}
                        </div>
                      </div>
                      <button type="button" onClick={() => copyCode(v.code)} className={btnCls}>
                        {copiedCode === v.code ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        {copiedCode === v.code ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </form>
          </div>

          {/* Today's Active Usage */}
          <div className={`p-5 space-y-3 ${cardCls}`}>
            <div className="font-semibold text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-orange-400" />
              Today&apos;s Heavy AI Consumption
            </div>
            {(!tiersSnapshot || tiersSnapshot.activeUsage.length === 0) ? (
              <p className="opacity-65">No heavy AI requests logged yet today.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {tiersSnapshot.activeUsage.map((u) => (
                  <div
                    key={u.actor}
                    className={`rounded-lg border px-3 py-2 flex items-center justify-between font-mono ${
                      isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-50 border-stone-200'
                    }`}
                  >
                    <span className="truncate">{u.actor}</span>
                    <span className="text-orange-400 font-bold">{u.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'content' && snapshot && (
        <div className="grid gap-5 md:grid-cols-2 text-xs">
          <div className={`p-5 space-y-3 ${cardCls}`}>
            <div className="font-semibold text-sm">Platform Announcements</div>
            <input
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement title"
              className={`w-full ${inputCls}`}
            />
            <input
              value={annMessage}
              onChange={(e) => setAnnMessage(e.target.value)}
              placeholder="Banner message..."
              className={`w-full ${inputCls}`}
            />
            <button
              type="button"
              onClick={async () => {
                if (!annTitle.trim() || !annMessage.trim()) return;
                const authHeaders = await getAdminHeaders();
                const res = await fetch('/api/admin/announcements', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', ...authHeaders },
                  body: JSON.stringify({ title: annTitle, message: annMessage }),
                });
                const d = (await res.json()) as { config?: Parameters<AdminDashboardProps['onConfigUpdated']>[0] };
                if (res.ok && d.config) {
                  onConfigUpdated(d.config);
                  setAnnTitle('');
                  setAnnMessage('');
                  await loadSnapshot();
                }
              }}
              className={primaryBtnCls}
            >
              Publish Announcement
            </button>

            <div className="space-y-2 pt-2">
              {snapshot.announcements.map((a) => (
                <div key={a.id} className="p-2.5 rounded border border-neutral-800/40 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{a.title}</div>
                    <div className="opacity-75">{a.message}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const authHeaders = await getAdminHeaders();
                      const res = await fetch(`/api/admin/announcements/${encodeURIComponent(a.id)}`, {
                        method: 'DELETE',
                        headers: authHeaders,
                      });
                      const d = (await res.json()) as { config?: Parameters<AdminDashboardProps['onConfigUpdated']>[0] };
                      if (res.ok && d.config) {
                        onConfigUpdated(d.config);
                        await loadSnapshot();
                      }
                    }}
                    className="text-red-400 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className={`p-5 space-y-3 ${cardCls}`}>
            <div className="font-semibold text-sm">Platform Settings</div>
            <label className="block space-y-1">
              <span>Platform Title</span>
              <input
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                className={`w-full ${inputCls}`}
              />
            </label>
            <label className="block space-y-1">
              <span>Featured Hero Headline</span>
              <input
                value={featuredHeadline}
                onChange={(e) => setFeaturedHeadline(e.target.value)}
                className={`w-full ${inputCls}`}
              />
            </label>
            <label className="block space-y-1">
              <span>Notice / Maintenance Banner (optional)</span>
              <input
                value={maintenanceBanner}
                onChange={(e) => setMaintenanceBanner(e.target.value)}
                className={`w-full ${inputCls}`}
              />
            </label>
            <button
              type="button"
              onClick={async () => {
                const authHeaders = await getAdminHeaders();
                const res = await fetch('/api/admin/settings', {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json', ...authHeaders },
                  body: JSON.stringify({ platformName, featuredHeadline, maintenanceBanner }),
                });
                const d = (await res.json()) as { config?: Parameters<AdminDashboardProps['onConfigUpdated']>[0] };
                if (res.ok && d.config) {
                  onConfigUpdated(d.config);
                  setFeedback('Platform settings saved.');
                  await loadSnapshot();
                }
              }}
              className={primaryBtnCls}
            >
              Save Settings
            </button>
          </div>
        </div>
      )}

      {tab === 'analytics' && snapshot && (
        <div className="grid gap-4 md:grid-cols-3 text-xs">
          <div className={`p-4 space-y-2 ${cardCls}`}>
            <div className="font-semibold">Recorded Tool Opens ({snapshot.analytics.totalToolOpens})</div>
            {snapshot.analytics.topTools.length === 0 ? (
              <p className="opacity-65">No runtime events recorded yet in this session.</p>
            ) : (
              snapshot.analytics.topTools.map((t) => (
                <div key={t.toolId} className="flex justify-between font-mono">
                  <span>{t.toolId}</span>
                  <span className="text-orange-400">{t.count}</span>
                </div>
              ))
            )}
          </div>
          <div className={`p-4 space-y-2 ${cardCls}`}>
            <div className="font-semibold">Recent Searches</div>
            {snapshot.analytics.recentSearches.length === 0 ? (
              <p className="opacity-65">No searches logged yet.</p>
            ) : (
              snapshot.analytics.recentSearches.map((s, i) => (
                <div key={i} className="truncate opacity-85">{s.query}</div>
              ))
            )}
          </div>
          <div className={`p-4 space-y-2 ${cardCls}`}>
            <div className="font-semibold">Server Error Logs ({snapshot.errorLogs.length})</div>
            {snapshot.errorLogs.length === 0 ? (
              <p className="opacity-65">Zero recorded server errors.</p>
            ) : (
              snapshot.errorLogs.map((e) => (
                <div key={e.id} className="text-red-400">
                  [{e.source}] {e.message}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'health' && snapshot && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className={`p-4 space-y-1 ${cardCls}`}>
            <div className="opacity-65">Gemini API</div>
            <div className="font-semibold text-orange-400">
              {snapshot.integrations.geminiConfigured ? 'Configured' : 'Missing Key'}
            </div>
          </div>
          <div className={`p-4 space-y-1 ${cardCls}`}>
            <div className="opacity-65">YouTube Data API v3</div>
            <div className="font-semibold">
              {snapshot.integrations.youtubeConfigured ? 'Configured' : 'Public Link Fallback'}
            </div>
          </div>
          <div className={`p-4 space-y-1 ${cardCls}`}>
            <div className="opacity-65">Admin Auth Mode</div>
            <div className="font-semibold">
              {snapshot.integrations.adminPasscodeFromEnv ? 'Env Secret + Firebase Crown' : 'Runtime Claimed + Firebase Crown'}
            </div>
          </div>
          <div className={`p-4 space-y-1 ${cardCls}`}>
            <div className="opacity-65">Server Uptime</div>
            <div className="font-semibold font-mono">{snapshot.integrations.uptimeSeconds}s</div>
          </div>
        </div>
      )}
    </section>
  );
};
