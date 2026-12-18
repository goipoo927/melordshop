import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  Gamepad2,
  Image as ImageIcon,
  Infinity as InfinityIcon,
  KeyRound,
  LogIn,
  LogOut,
  MailCheck,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  User as UserIcon,
  Youtube,
} from 'lucide-react';
import type { SavedCreation } from '../utils/creationsStore';
import type { ToolDefinition, ToolId, VariantId } from '../utils/toolsCatalog';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  deleteCurrentAccountAndCloudData,
  fetchAccountTierStatus,
  formatFirebaseAuthError,
  redeemTelegramStarsCode,
  resendVerificationEmail,
  sendAccountPasswordReset,
  signInWithEmailPassword,
  signInWithGooglePopup,
  signOutAccount,
  signUpWithEmailPassword,
  updateCloudUserProfile,
  type AccountTierStatus,
  type ActivityEntryDoc,
  type GameProgressDoc,
  type ImageHistoryDoc,
  type UserProfileDoc,
  type WatchlistVideoDoc,
} from '../utils/firebaseClient';

interface AccountDashboardProps {
  variant: VariantId;
  firebaseUser: User | null;
  authReady: boolean;
  cloudReachable: boolean;
  accountStatus?: AccountTierStatus | null;
  onStatusUpdated?: (status: AccountTierStatus) => void;
  profile: UserProfileDoc | null;
  catalog: ToolDefinition[];
  favoriteIds: ToolId[];
  recentToolIds: ToolId[];
  creations: SavedCreation[];
  imageHistory: ImageHistoryDoc[];
  watchlist: WatchlistVideoDoc[];
  gameStats: Record<string, GameProgressDoc>;
  activity: ActivityEntryDoc[];
  onOpenTool: (id: ToolId) => void;
  onToggleFavorite: (id: ToolId) => void;
  onDeleteCreation: (id: string) => void;
  onDeleteImageHistory: (id: string) => void;
  onRemoveWatchlist: (videoId: string) => void;
  onOpenAdmin: () => void;
  onProfileSaved: (patch: { displayName: string; bio: string }) => void;
  onAccountDeleted: () => void;
  onBack: () => void;
}

export const AccountDashboard: React.FC<AccountDashboardProps> = ({
  variant,
  firebaseUser,
  authReady,
  cloudReachable,
  accountStatus,
  onStatusUpdated,
  profile,
  catalog,
  favoriteIds,
  recentToolIds,
  creations,
  imageHistory,
  watchlist,
  gameStats,
  activity,
  onOpenTool,
  onToggleFavorite,
  onDeleteCreation,
  onDeleteImageHistory,
  onRemoveWatchlist,
  onOpenAdmin,
  onProfileSaved,
  onAccountDeleted,
  onBack,
}) => {
  const isDark = variant === 'midnight';
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'overview' | 'collections' | 'media' | 'games'>('overview');
  const [activityFilter, setActivityFilter] = useState<'all' | 'tool_open' | 'search' | 'ai_ask' | 'video' | 'creation'>('all');
  const [editName, setEditName] = useState(profile?.displayName ?? firebaseUser?.displayName ?? '');
  const [editBio, setEditBio] = useState(profile?.bio ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [starsCode, setStarsCode] = useState('');
  const [redeemingCode, setRedeemingCode] = useState(false);
  const [redeemFeedback, setRedeemFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setEditName(profile?.displayName || firebaseUser?.displayName || '');
    setEditBio(profile?.bio || '');
  }, [profile?.displayName, profile?.bio, firebaseUser?.displayName]);

  const cardCls = `rounded-2xl border p-5 sm:p-6 ${
    isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-100' : 'bg-white border-stone-200 text-stone-900'
  }`;
  const subCardCls = `rounded-xl border p-3.5 ${
    isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-50 border-stone-200'
  }`;
  const inputCls = `w-full px-3.5 py-2.5 text-sm rounded-lg border outline-none ${
    isDark
      ? 'bg-[#050507] border-neutral-800 text-white placeholder:text-neutral-500 focus:border-orange-500'
      : 'bg-stone-50 border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-orange-600'
  }`;
  const btnCls = `inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
    isDark
      ? 'bg-[#09090D] border-neutral-800 text-neutral-200 hover:border-orange-500 hover:text-orange-300'
      : 'bg-white border-stone-200 text-stone-800 hover:border-orange-500 hover:text-orange-700'
  }`;
  const primaryBtnCls = `inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
    isDark
      ? 'bg-orange-500 text-black hover:bg-orange-400'
      : 'bg-orange-600 text-white hover:bg-orange-700'
  }`;

  const favoriteTools = favoriteIds
    .map((id) => catalog.find((t) => t.id === id))
    .filter((t): t is ToolDefinition => Boolean(t));

  const recentTools = recentToolIds
    .map((id) => catalog.find((t) => t.id === id))
    .filter((t): t is ToolDefinition => Boolean(t));

  const isBootstrappedAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const resolvedTier: 'free' | 'premium' | 'admin' =
    accountStatus?.tier ?? (isBootstrappedAdmin ? 'admin' : 'free');
  const dailyLimit = accountStatus?.dailyLimit ?? (resolvedTier === 'premium' ? 100 : resolvedTier === 'admin' ? null : 8);
  const usedToday = accountStatus?.usedToday ?? 0;
  const remaining =
    accountStatus?.isUnlimited || resolvedTier === 'admin'
      ? null
      : Math.max(0, (dailyLimit ?? 8) - usedToday);
  const usagePct =
    dailyLimit && dailyLimit > 0 ? Math.min(100, Math.round((usedToday / dailyLimit) * 100)) : 0;

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    if (!email.trim()) {
      setAuthError('Enter your email address.');
      return;
    }
    setAuthLoading(true);
    try {
      if (authMode === 'reset') {
        await sendAccountPasswordReset(email);
        setAuthNotice('Password reset instructions were sent if that account exists.');
      } else if (authMode === 'signup') {
        if (password.length < 6) {
          setAuthError('Password must be at least 6 characters.');
          setAuthLoading(false);
          return;
        }
        const res = await signUpWithEmailPassword({
          email,
          password,
          displayName: displayNameInput || email.split('@')[0],
        });
        setAuthNotice(
          res.verificationSent
            ? 'Account created! Check your inbox and click the verification link to unlock cloud sync.'
            : 'Account created! Verify your email address to enable cloud sync.'
        );
      } else {
        await signInWithEmailPassword(email, password);
      }
      setPassword('');
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!editName.trim()) {
      setProfileNotice('Display name cannot be empty.');
      return;
    }
    setProfileSaving(true);
    setProfileNotice(null);
    const ok = await updateCloudUserProfile(firebaseUser, {
      displayName: editName.trim(),
      bio: editBio.trim(),
    });
    setProfileSaving(false);
    if (ok) {
      onProfileSaved({ displayName: editName.trim(), bio: editBio.trim() });
      setProfileNotice('Profile saved to cloud.');
    } else {
      setProfileNotice(
        firebaseUser.emailVerified
          ? 'Could not update cloud profile right now.'
          : 'Verify your email address first to sync profile changes to the cloud.'
      );
    }
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    try {
      await resendVerificationEmail(firebaseUser);
      setProfileNotice('Verification email sent. Refresh or sign back in after confirming.');
    } catch (err) {
      setProfileNotice(formatFirebaseAuthError(err));
    }
  };

  const handleDeleteAccount = async () => {
    if (!firebaseUser) return;
    setDeletingAccount(true);
    setProfileNotice(null);
    try {
      await deleteCurrentAccountAndCloudData(firebaseUser);
      setConfirmDeleteAccount(false);
      onAccountDeleted();
    } catch (err) {
      setProfileNotice(formatFirebaseAuthError(err));
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleRedeemStarsCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = starsCode.trim();
    if (!cleaned) {
      setRedeemFeedback({ ok: false, text: 'Enter your MLD-STAR-... Telegram Stars code.' });
      return;
    }
    setRedeemingCode(true);
    setRedeemFeedback(null);
    try {
      const res = await redeemTelegramStarsCode(cleaned);
      if (!res.ok) {
        setRedeemFeedback({ ok: false, text: res.error || 'Activation code could not be redeemed.' });
      } else {
        const fresh = res.status ?? (await fetchAccountTierStatus());
        onStatusUpdated?.(fresh);
        setStarsCode('');
        setRedeemFeedback({
          ok: true,
          text: 'Telegram Stars Premium unlocked! Your account now receives 100 heavy AI requests/day and the Prismatic Badge.',
        });
      }
    } catch (err) {
      setRedeemFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Network error validating code.',
      });
    } finally {
      setRedeemingCode(false);
    }
  };

  const renderTierQuotaCard = () => (
    <div
      className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${
        resolvedTier === 'admin'
          ? isDark
            ? 'bg-gradient-to-br from-[#0C0C10] via-[#131008] to-[#0C0C10] border-amber-500/50 text-neutral-100'
            : 'bg-gradient-to-br from-amber-50 to-white border-amber-300 text-stone-900'
          : resolvedTier === 'premium'
            ? isDark
              ? 'bg-gradient-to-br from-[#0C0C10] via-[#140D08] to-[#0C0C10] border-orange-500/50 text-neutral-100'
              : 'bg-gradient-to-br from-orange-50 to-white border-orange-300 text-stone-900'
            : cardCls
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {resolvedTier === 'admin' ? (
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-black flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.35)]">
              <Crown className="w-5 h-5" />
            </div>
          ) : resolvedTier === 'premium' ? (
            <div className="bh-rainbow-ring w-11 h-11 rounded-full p-[2px]">
              <div className="w-full h-full rounded-full bg-[#050507] flex items-center justify-center text-orange-400">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>
          ) : (
            <div
              className={`w-11 h-11 rounded-full border flex items-center justify-center ${
                isDark ? 'bg-[#050507] border-neutral-800 text-neutral-400' : 'bg-stone-100 border-stone-200 text-stone-600'
              }`}
            >
              <UserIcon className="w-5 h-5" />
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-display font-bold">
                {resolvedTier === 'admin'
                  ? 'Master Admin · Golden Crown'
                  : resolvedTier === 'premium'
                    ? 'Telegram Stars Premium'
                    : 'Free Explorer Tier'}
              </span>
              {resolvedTier === 'admin' && (
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Crown Admin
                </span>
              )}
              {resolvedTier === 'premium' && (
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-orange-500/20 text-orange-300 border border-orange-500/40">
                  Stars Rainbow
                </span>
              )}
            </div>
            <p className="text-xs opacity-75 mt-0.5">
              {resolvedTier === 'admin'
                ? 'Unrestricted access to all Heavy AI studios, generation pipelines, and admin tools.'
                : resolvedTier === 'premium'
                  ? '100 Heavy AI calls per day. Offline tools, chess, voxel world, and simulators are always unlimited.'
                  : '8 Heavy AI requests per day. Offline tools, games, simulators, and saved libraries are unlimited.'}
            </p>
          </div>
        </div>

        <div className="text-right">
          {resolvedTier === 'admin' ? (
            <div className="inline-flex items-center gap-1.5 text-amber-400 font-mono text-sm font-bold">
              <InfinityIcon className="w-5 h-5" />
              Unlimited AI ({usedToday} today)
            </div>
          ) : (
            <div className="space-y-1 min-w-[160px]">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="opacity-70">Heavy AI today</span>
                <span className="font-bold text-orange-400">
                  {usedToday} / {dailyLimit}
                </span>
              </div>
              <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-neutral-900' : 'bg-stone-200'}`}>
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-300"
                  style={{ width: `${usagePct}%` }}
                />
              </div>
              <div className="text-[11px] opacity-65">{remaining} remaining until midnight UTC</div>
            </div>
          )}
        </div>
      </div>

      {resolvedTier === 'free' && (
        <div
          className={`rounded-xl border p-4 grid gap-4 md:grid-cols-[1.1fr_0.9fr] items-center ${
            isDark ? 'bg-[#050507] border-neutral-800' : 'bg-white border-stone-200'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-orange-400">
              <Star className="w-4 h-4 fill-current" />
              Upgrade to Premium (100/day + Rainbow Ring) via Telegram Stars
            </div>
            <p className="text-xs opacity-75 leading-relaxed">
              Send Telegram Stars through the Melord Telegram Bot or contact Admin to receive a single-use{' '}
              <span className="font-mono text-orange-300">MLD-STAR-XXXX-XXXX</span> activation key.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href="https://t.me/melord_stars_bot"
                target="_blank"
                rel="noreferrer"
                className={btnCls}
              >
                <Send className="w-3.5 h-3.5 text-orange-400" />
                Open Telegram Stars Bot
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
            </div>
          </div>

          {firebaseUser && firebaseUser.emailVerified ? (
            <form onSubmit={handleRedeemStarsCode} className="space-y-2">
              <label htmlFor="stars-code-input" className="block text-[11px] font-semibold uppercase tracking-wider opacity-75">
                Redeem Telegram Stars Code
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <KeyRound className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                  <input
                    id="stars-code-input"
                    type="text"
                    value={starsCode}
                    onChange={(e) => setStarsCode(e.target.value.toUpperCase())}
                    placeholder="MLD-STAR-A1B2-C3D4"
                    className={`${inputCls} pl-8 font-mono text-xs uppercase`}
                  />
                </div>
                <button type="submit" disabled={redeemingCode} className={primaryBtnCls}>
                  {redeemingCode ? 'Checking...' : 'Activate'}
                </button>
              </div>
              {redeemFeedback && (
                <div
                  role="status"
                  className={`text-[11px] rounded-lg px-2.5 py-1.5 border ${
                    redeemFeedback.ok
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-red-500/10 border-red-500/30 text-red-400'
                  }`}
                >
                  {redeemFeedback.text}
                </div>
              )}
            </form>
          ) : (
            <div className="text-xs opacity-75 border border-dashed border-neutral-800 rounded-xl p-3">
              Sign in and verify your email first to link a Telegram Stars activation code to your account.
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <section aria-label="Account & Workspace Sync" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className={`text-2xl sm:text-3xl font-display font-bold tracking-tight ${isDark ? 'text-white' : 'text-stone-900'}`}>
            {firebaseUser ? 'Creator Account & Cloud Sync' : 'Account & Cloud Sync'}
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-neutral-400' : 'text-stone-600'}`}>
            {firebaseUser
              ? 'Manage your profile, AI tier quota, synced creations, AI artwork history, watchlist, and game scores.'
              : 'Sign in to sync favorites, saved creations, AI images, watchlist videos, and high scores across devices.'}
          </p>
        </div>

        <button type="button" onClick={onBack} className={btnCls}>
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Directory
        </button>
      </div>

      {authReady && renderTierQuotaCard()}

      {!authReady ? (
        <div className={cardCls}>
          <p className="text-xs opacity-70">Checking authentication session...</p>
        </div>
      ) : !firebaseUser ? (
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] items-start">
          <div className={`${cardCls} space-y-5`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <LogIn className="w-4 h-4 text-orange-400" />
                <h2 className="text-lg font-display font-semibold">
                  {authMode === 'signin'
                    ? 'Sign In to Melord'
                    : authMode === 'signup'
                      ? 'Create Melord Account'
                      : 'Reset Password'}
                </h2>
              </div>
              {!cloudReachable && <span className="text-[11px] text-amber-400">Offline mode</span>}
            </div>

            <button
              type="button"
              disabled={authLoading}
              onClick={handleGoogleSignIn}
              className={`w-full py-2.5 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                isDark
                  ? 'bg-white text-black border-white hover:bg-neutral-200'
                  : 'bg-stone-900 text-white border-stone-900 hover:bg-stone-800'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              Continue with Google
            </button>

            <div className="relative flex items-center py-1">
              <div className={`flex-grow border-t ${isDark ? 'border-neutral-800' : 'border-stone-200'}`} />
              <span className="px-3 text-[11px] uppercase tracking-wider opacity-55">or with email</span>
              <div className={`flex-grow border-t ${isDark ? 'border-neutral-800' : 'border-stone-200'}`} />
            </div>

            <div className="flex gap-2 text-xs">
              {(['signin', 'signup', 'reset'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setAuthMode(m);
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                    authMode === m
                      ? isDark
                        ? 'bg-orange-500/15 border-orange-500 text-orange-300'
                        : 'bg-orange-50 border-orange-500 text-orange-700'
                      : isDark
                        ? 'border-neutral-800 text-neutral-400'
                        : 'border-stone-200 text-stone-600'
                  }`}
                >
                  {m === 'signin' ? 'Sign In' : m === 'signup' ? 'Create Account' : 'Reset Password'}
                </button>
              ))}
            </div>

            <form onSubmit={handleEmailAuthSubmit} className="space-y-3">
              {authMode === 'signup' && (
                <div>
                  <label htmlFor="acc-name" className="block text-xs font-medium mb-1">
                    Display Name
                  </label>
                  <input
                    id="acc-name"
                    type="text"
                    value={displayNameInput}
                    onChange={(e) => setDisplayNameInput(e.target.value)}
                    placeholder="Alex Mercer"
                    className={inputCls}
                  />
                </div>
              )}

              <div>
                <label htmlFor="acc-email" className="block text-xs font-medium mb-1">
                  Email Address
                </label>
                <input
                  id="acc-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputCls}
                />
              </div>

              {authMode !== 'reset' && (
                <div>
                  <label htmlFor="acc-password" className="block text-xs font-medium mb-1">
                    Password
                  </label>
                  <input
                    id="acc-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className={inputCls}
                  />
                </div>
              )}

              {authError && (
                <div role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  {authError}
                </div>
              )}
              {authNotice && (
                <div role="status" className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3">
                  {authNotice}
                </div>
              )}

              <button type="submit" disabled={authLoading} className={`w-full ${primaryBtnCls}`}>
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'signin'
                    ? 'Sign In'
                    : authMode === 'signup'
                      ? 'Create Account'
                      : 'Send Reset Link'}
              </button>
            </form>
          </div>

          <div className={`${cardCls} space-y-4`}>
            <h2 className="text-base font-display font-semibold">Guest Browser Workspace</h2>
            <p className="text-xs opacity-75 leading-relaxed">
              Every tool on Melord works immediately without an account. Your local browser currently holds:
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className={subCardCls}>
                <div className="opacity-65">Starred Tools</div>
                <div className="text-lg font-mono font-bold mt-0.5 text-orange-400">{favoriteIds.length}</div>
              </div>
              <div className={subCardCls}>
                <div className="opacity-65">Saved Creations</div>
                <div className="text-lg font-mono font-bold mt-0.5 text-orange-400">{creations.length}</div>
              </div>
              <div className={subCardCls}>
                <div className="opacity-65">Recent Tools</div>
                <div className="text-lg font-mono font-bold mt-0.5 text-orange-400">{recentToolIds.length}</div>
              </div>
              <div className={subCardCls}>
                <div className="opacity-65">Activity Log</div>
                <div className="text-lg font-mono font-bold mt-0.5 text-orange-400">{activity.length}</div>
              </div>
            </div>

            {activity.length > 0 && (
              <div className={`pt-3 border-t space-y-2.5 ${isDark ? 'border-neutral-800' : 'border-stone-200'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-orange-400" />
                    Recent Activity ({activity.length})
                  </span>
                  <div className="flex flex-wrap gap-1 text-[10px]">
                    {(['all', 'tool_open', 'search', 'ai_ask', 'video'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setActivityFilter(f)}
                        className={`px-2 py-0.5 rounded border cursor-pointer ${
                          activityFilter === f
                            ? isDark
                              ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                              : 'bg-orange-50 border-orange-400 text-orange-700'
                            : isDark
                              ? 'border-neutral-800 text-neutral-400'
                              : 'border-stone-200 text-stone-600'
                        }`}
                      >
                        {f === 'all' ? 'All' : f === 'tool_open' ? 'Tools' : f === 'search' ? 'Searches' : f === 'ai_ask' ? 'AI' : 'Videos'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                  {activity
                    .filter((a) => activityFilter === 'all' || a.kind === activityFilter)
                    .slice(0, 15)
                    .map((entry) => {
                      const canOpen = catalog.some((t) => t.id === entry.targetId);
                      return (
                        <div
                          key={entry.id}
                          className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 text-xs ${
                            isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-50 border-stone-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-medium truncate">{entry.label}</div>
                            {entry.detail && <div className="text-[11px] opacity-65 truncate">{entry.detail}</div>}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {canOpen && (
                              <button
                                type="button"
                                onClick={() => onOpenTool(entry.targetId)}
                                className="text-[11px] text-orange-400 hover:underline cursor-pointer"
                              >
                                Open
                              </button>
                            )}
                            <span className="text-[10px] font-mono opacity-55">
                              {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Signed-in Banner */}
          <div className={`${cardCls} flex flex-wrap items-center justify-between gap-4`}>
            <div className="flex items-center gap-3.5">
              <div
                className={
                  resolvedTier === 'premium'
                    ? 'bh-rainbow-ring rounded-full p-[2.5px]'
                    : resolvedTier === 'admin'
                      ? 'rounded-full p-[2.5px] bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600'
                      : ''
                }
              >
                {firebaseUser.photoURL ? (
                  <img
                    src={firebaseUser.photoURL}
                    alt={profile?.displayName || firebaseUser.displayName || 'Account avatar'}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-neutral-800 bg-[#050507]"
                  />
                ) : (
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center font-display font-bold text-lg ${
                      isDark ? 'bg-orange-500/20 text-orange-300' : 'bg-orange-100 text-orange-700'
                    }`}
                  >
                    {(profile?.displayName || firebaseUser.displayName || firebaseUser.email || 'U')[0].toUpperCase()}
                  </div>
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-display font-bold">
                    {profile?.displayName || firebaseUser.displayName || 'Creator'}
                  </h2>
                  {resolvedTier === 'admin' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">
                      <Crown className="w-3 h-3" /> Admin
                    </span>
                  )}
                  {resolvedTier === 'premium' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-500/40 text-[10px] font-bold">
                      <Star className="w-3 h-3 fill-current" /> Premium
                    </span>
                  )}
                  {firebaseUser.emailVerified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                      <MailCheck className="w-3.5 h-3.5" />
                      Cloud Sync Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-400">
                      Email Verification Needed
                    </span>
                  )}
                </div>
                <p className="text-xs opacity-70">{firebaseUser.email}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!firebaseUser.emailVerified && (
                <button type="button" onClick={handleResendVerification} className={btnCls}>
                  Resend Verification Email
                </button>
              )}
              {isBootstrappedAdmin && (
                <button type="button" onClick={onOpenAdmin} className={primaryBtnCls}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin Console
                </button>
              )}
              <button type="button" onClick={() => signOutAccount()} className={btnCls}>
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          {!firebaseUser.emailVerified && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
              Your account is signed in locally, but cloud Firestore sync requires a verified email address. Check your inbox for the verification link, then refresh this page.
            </div>
          )}

          {/* Account Sub-navigation */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['overview', 'Profile & Activity', <UserIcon key="u" className="w-3.5 h-3.5" />],
                ['collections', `Favorites & Saved (${favoriteTools.length + creations.length})`, <Bookmark key="b" className="w-3.5 h-3.5" />],
                ['media', `Images & Watchlist (${imageHistory.length + watchlist.length})`, <ImageIcon key="i" className="w-3.5 h-3.5" />],
                ['games', `Games & Achievements (${Object.keys(gameStats).length})`, <Gamepad2 key="g" className="w-3.5 h-3.5" />],
              ] as const
            ).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                  activeTab === id
                    ? isDark
                      ? 'bg-orange-500 text-black border-orange-500'
                      : 'bg-orange-600 text-white border-orange-600'
                    : isDark
                      ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300 hover:border-orange-500/50'
                      : 'bg-white border-stone-200 text-stone-700'
                }`}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div className="grid gap-6 lg:grid-cols-2 items-start">
              <div className={`${cardCls} space-y-4`}>
                <h3 className="text-base font-display font-semibold">Edit Creator Profile</h3>
                <form onSubmit={handleSaveProfile} className="space-y-3">
                  <div>
                    <label htmlFor="edit-display-name" className="block text-xs font-medium mb-1">
                      Display Name
                    </label>
                    <input
                      id="edit-display-name"
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      maxLength={80}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-bio" className="block text-xs font-medium mb-1">
                      Bio / Creative Focus
                    </label>
                    <textarea
                      id="edit-bio"
                      rows={3}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      maxLength={300}
                      placeholder="Particle physics tinkerer, arcade speedrunner, pixel artist..."
                      className={inputCls}
                    />
                  </div>
                  {profileNotice && <p className="text-xs opacity-85">{profileNotice}</p>}
                  <button type="submit" disabled={profileSaving} className={primaryBtnCls}>
                    {profileSaving ? 'Saving...' : 'Save Profile'}
                  </button>
                </form>

                <div className={`pt-4 border-t ${isDark ? 'border-neutral-800' : 'border-stone-200'} space-y-2`}>
                  <div className="text-xs font-semibold text-red-400">Danger Zone</div>
                  {!confirmDeleteAccount ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAccount(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Account & Cloud Data
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={deletingAccount}
                        onClick={handleDeleteAccount}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600 text-white cursor-pointer"
                      >
                        {deletingAccount ? 'Deleting...' : 'Confirm Permanent Deletion'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAccount(false)}
                        className={btnCls}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className={`${cardCls} space-y-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-orange-400" />
                    <h3 className="text-base font-display font-semibold">Recent Activity Timeline</h3>
                  </div>
                  <div className="flex flex-wrap gap-1 text-[11px]">
                    {(['all', 'tool_open', 'search', 'ai_ask', 'video', 'creation'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setActivityFilter(f)}
                        className={`px-2 py-0.5 rounded-md border cursor-pointer ${
                          activityFilter === f
                            ? isDark
                              ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                              : 'bg-orange-50 border-orange-400 text-orange-700'
                            : isDark
                              ? 'border-neutral-800 text-neutral-400'
                              : 'border-stone-200 text-stone-600'
                        }`}
                      >
                        {f === 'all'
                          ? 'All'
                          : f === 'tool_open'
                            ? 'Tools'
                            : f === 'search'
                              ? 'Searches'
                              : f === 'ai_ask'
                                ? 'AI Chats'
                                : f === 'video'
                                  ? 'Videos'
                                  : 'Creations'}
                      </button>
                    ))}
                  </div>
                </div>
                {activity.length === 0 ? (
                  <p className="text-xs opacity-70">
                    Launch tools, search the catalog, ask Melord AI, or save videos to populate your activity timeline.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {activity
                      .filter((entry) => activityFilter === 'all' || entry.kind === activityFilter)
                      .slice(0, 40)
                      .map((entry) => {
                        const canOpen = catalog.some((t) => t.id === entry.targetId);
                        return (
                          <div
                            key={entry.id}
                            className={`rounded-xl border p-3 flex items-center justify-between gap-3 text-xs ${
                              isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-50 border-stone-200'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-semibold truncate">{entry.label}</div>
                              {entry.detail && <div className="opacity-70 truncate">{entry.detail}</div>}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {canOpen && (
                                <button
                                  type="button"
                                  onClick={() => onOpenTool(entry.targetId)}
                                  className="text-orange-400 hover:underline cursor-pointer"
                                >
                                  Open
                                </button>
                              )}
                              <span className="text-[11px] font-mono opacity-60">
                                {new Date(entry.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'collections' && (
            <div className="space-y-6">
              <div className={`${cardCls} space-y-3`}>
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-400" />
                  <h3 className="text-base font-display font-semibold">Starred Tools ({favoriteTools.length})</h3>
                </div>
                {favoriteTools.length === 0 ? (
                  <p className="text-xs opacity-70">Star any tool card to pin it here.</p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {favoriteTools.map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-xl border p-3.5 flex items-center justify-between gap-2 text-xs ${
                          isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-50 border-stone-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onOpenTool(t.id)}
                          className="text-left font-semibold hover:underline truncate cursor-pointer"
                        >
                          {t.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(t.id)}
                          aria-label={`Remove ${t.title} from favorites`}
                          className="text-amber-400 cursor-pointer shrink-0"
                        >
                          <Star className="w-4 h-4 fill-current" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={`${cardCls} space-y-3`}>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 opacity-70" />
                  <h3 className="text-base font-display font-semibold">Recently Opened ({recentTools.length})</h3>
                </div>
                {recentTools.length === 0 ? (
                  <p className="text-xs opacity-70">No tools opened yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {recentTools.map((t) => (
                      <button key={t.id} type="button" onClick={() => onOpenTool(t.id)} className={btnCls}>
                        {t.title}
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className={`${cardCls} space-y-3`}>
                <h3 className="text-base font-display font-semibold">Saved Creations ({creations.length})</h3>
                {creations.length === 0 ? (
                  <p className="text-xs opacity-70">No saved creations yet.</p>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2">
                    {creations.map((c) => (
                      <div
                        key={c.id}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 text-xs ${
                          isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-50 border-stone-200'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="opacity-65">{c.toolTitle}</div>
                          <div className="font-semibold text-sm">{c.title}</div>
                          <p className="opacity-80 line-clamp-3">{c.summary}</p>
                        </div>
                        <div className="flex items-center justify-between">
                          <button type="button" onClick={() => onOpenTool(c.toolId)} className="text-orange-400 hover:underline cursor-pointer">
                            Open Tool
                          </button>
                          <button type="button" onClick={() => onDeleteCreation(c.id)} className="text-red-400 hover:underline cursor-pointer">
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'media' && (
            <div className="space-y-6">
              <div className={`${cardCls} space-y-4`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-orange-400" />
                    <h3 className="text-base font-display font-semibold">AI Image Generation History ({imageHistory.length})</h3>
                  </div>
                  <button type="button" onClick={() => onOpenTool('picture-studio')} className={btnCls}>
                    Open Picture Studio
                  </button>
                </div>

                {imageHistory.length === 0 ? (
                  <p className="text-xs opacity-70">
                    Generate vector artwork in Picture Studio to store prompts and previews in your account.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {imageHistory.map((img) => (
                      <div
                        key={img.id}
                        className={`rounded-xl border p-3.5 space-y-2.5 text-xs ${
                          isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-50 border-stone-200'
                        }`}
                      >
                        {img.svgMarkup && (
                          <img
                            src={`data:image/svg+xml;utf8,${encodeURIComponent(img.svgMarkup)}`}
                            alt={img.title}
                            className="w-full h-32 rounded-lg object-contain border border-neutral-800/60 bg-black"
                          />
                        )}
                        <div className="font-semibold truncate">{img.title}</div>
                        <div className="opacity-70 line-clamp-2">{img.prompt}</div>
                        <div className="flex items-center justify-between text-[11px] opacity-65">
                          <span>{img.stylePreset} · {img.aspectRatio}</span>
                          <button
                            type="button"
                            onClick={() => onDeleteImageHistory(img.id)}
                            className="text-red-400 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={`${cardCls} space-y-4`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Youtube className="w-4 h-4 text-red-500" />
                    <h3 className="text-base font-display font-semibold">Saved YouTube Watchlist ({watchlist.length})</h3>
                  </div>
                  <button type="button" onClick={() => onOpenTool('youtube-finder')} className={btnCls}>
                    Open YouTube Finder
                  </button>
                </div>

                {watchlist.length === 0 ? (
                  <p className="text-xs opacity-70">Save videos from YouTube Finder to access them here across devices.</p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {watchlist.map((v) => (
                      <div
                        key={v.videoId}
                        className={`rounded-xl border p-3 flex gap-3 items-center text-xs ${
                          isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-50 border-stone-200'
                        }`}
                      >
                        <img
                          src={v.thumbnailUrl}
                          alt={v.title}
                          referrerPolicy="no-referrer"
                          className="w-24 h-14 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-semibold truncate">{v.title}</div>
                          <div className="opacity-65 truncate">
                            {v.channelTitle}
                            {v.durationLabel ? ` · ${v.durationLabel}` : ''}
                          </div>
                          <div className="flex items-center gap-3 pt-0.5">
                            <a
                              href={v.watchUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-orange-400 hover:underline"
                            >
                              Watch <ExternalLink className="w-3 h-3" />
                            </a>
                            <button
                              type="button"
                              onClick={() => onRemoveWatchlist(v.videoId)}
                              className="text-red-400 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'games' && (
            <div className={`${cardCls} space-y-4`}>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <h3 className="text-base font-display font-semibold">Arcade High Scores & Achievements</h3>
              </div>

              {Object.keys(gameStats).length === 0 ? (
                <p className="text-xs opacity-70">Play any game in the AI Games Hub while signed in to sync scores and badges.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.values(gameStats).map((g) => (
                    <div
                      key={g.gameId}
                      className={`rounded-xl border p-4 space-y-2 text-xs ${
                        isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-50 border-stone-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold uppercase tracking-wide">{g.gameId}</span>
                        <span className="font-mono font-bold text-amber-400">
                          Best: {g.bestScore}{g.lowerIsBetter && g.gameId === 'reaction' ? ' ms' : ''}
                        </span>
                      </div>
                      <div className="opacity-70">Matches recorded: {g.gamesPlayed}</div>
                      {g.achievements.length > 0 && (
                        <div className="text-[11px] text-emerald-400">
                          Badges: {g.achievements.join(' · ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
