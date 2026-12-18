import React from 'react';
import { Crown, LogIn, Settings, Sparkles, User as UserIcon } from 'lucide-react';
import type { ToolCategory, VariantId } from '../utils/toolsCatalog';
import { getTranslations, type AppLanguage } from '../utils/i18n';
import type { AccountTierStatus } from '../utils/firebaseClient';

interface HeaderBarProps {
  platformName: string;
  variant: VariantId;
  lang?: AppLanguage;
  activeNav: 'directory' | 'saved' | 'account' | 'admin';
  activeCategory: ToolCategory;
  savedCount: number;
  userLabel?: string | null;
  accountTier?: AccountTierStatus['tier'];
  onSelectHome: () => void;
  onSelectCategory: (cat: ToolCategory) => void;
  onSelectSaved: () => void;
  onSelectAccount: () => void;
  onOpenAssistant?: () => void;
  onOpenSettings: () => void;
  onWordmarkSecretTrigger?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  platformName,
  variant,
  lang = 'en',
  activeNav,
  activeCategory,
  savedCount,
  userLabel,
  accountTier = 'free',
  onSelectHome,
  onSelectCategory,
  onSelectSaved,
  onSelectAccount,
  onOpenSettings,
  onWordmarkSecretTrigger,
}) => {
  const isDark = variant === 'midnight';
  const tr = getTranslations(lang);
  const tapTimesRef = React.useRef<number[]>([]);

  const handleWordmarkClick = () => {
    const now = Date.now();
    tapTimesRef.current = [...tapTimesRef.current.filter((t) => now - t < 2500), now];
    if (tapTimesRef.current.length >= 5) {
      tapTimesRef.current = [];
      onWordmarkSecretTrigger?.();
      return;
    }
    onSelectHome();
  };

  const navLinkClass = (isActive: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors cursor-pointer ${
      isActive
        ? isDark
          ? 'text-white border-orange-500'
          : 'text-stone-900 border-orange-600'
        : isDark
          ? 'text-neutral-400 border-transparent hover:text-neutral-100'
          : 'text-stone-600 border-transparent hover:text-stone-900'
    }`;

  const renderAccountCta = () => {
    if (!userLabel) {
      return (
        <button
          type="button"
          onClick={onSelectAccount}
          className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isDark
              ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-neutral-950 hover:from-orange-400 hover:to-amber-400'
              : 'bg-orange-600 text-white hover:bg-orange-700'
          }`}
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>{tr.signInUp}</span>
        </button>
      );
    }

    if (accountTier === 'admin') {
      return (
        <button
          type="button"
          onClick={onSelectAccount}
          title="Admin Tier — Unlimited Access"
          className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-bold rounded-lg border border-amber-400/75 bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-orange-500/20 text-amber-200 hover:border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.22)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Crown className="w-3.5 h-3.5 text-amber-300 fill-amber-400/30" />
          <span>{userLabel}</span>
        </button>
      );
    }

    if (accountTier === 'premium') {
      return (
        <span className="bh-rainbow-ring inline-flex rounded-lg p-[1.5px] shrink-0">
          <button
            type="button"
            onClick={onSelectAccount}
            title="Premium Tier — Telegram Stars"
            className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 text-xs font-bold rounded-[6.5px] whitespace-nowrap cursor-pointer ${
              isDark ? 'bg-[#09090D] text-white hover:bg-[#121218]' : 'bg-stone-950 text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{userLabel}</span>
          </button>
        </span>
      );
    }

    return (
      <button
        type="button"
        onClick={onSelectAccount}
        className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          isDark
            ? 'bg-[#101016] border border-orange-500/40 text-orange-200 hover:border-orange-400'
            : 'bg-stone-900 text-white hover:bg-stone-800'
        }`}
      >
        <UserIcon className="w-3.5 h-3.5" />
        <span>{userLabel}</span>
      </button>
    );
  };

  return (
    <header
      className={`border-b transition-colors ${
        isDark
          ? 'bg-[#050507] border-neutral-800/80 text-white'
          : 'bg-[#F7F6F2] border-stone-200 text-stone-900'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-6">
        {/* Zone 1: Single text element wordmark (5 rapid clicks unlocks Admin) */}
        <button
          type="button"
          onClick={handleWordmarkClick}
          className="text-xl font-display font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
        >
          <span className="inline-flex items-center justify-center w-7 h-7 shrink-0" aria-hidden="true">
            <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none">
              <defs>
                <linearGradient id="bhJetTop" x1="18" y1="18" x2="18" y2="1" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                  <stop offset="45%" stopColor="#FFE4B5" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="bhJetBot" x1="18" y1="18" x2="18" y2="35" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                  <stop offset="45%" stopColor="#FFE4B5" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="bhDisk" x1="2" y1="18" x2="34" y2="18" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#EA580C" />
                  <stop offset="32%" stopColor="#FB923C" />
                  <stop offset="50%" stopColor="#FFFFFF" />
                  <stop offset="68%" stopColor="#FB923C" />
                  <stop offset="100%" stopColor="#EA580C" />
                </linearGradient>
              </defs>
              {/* Luminous white relativistic polar jets */}
              <polygon points="16.2,18 19.8,18 18.6,1.5 17.4,1.5" fill="url(#bhJetTop)" />
              <polygon points="16.2,18 19.8,18 18.6,34.5 17.4,34.5" fill="url(#bhJetBot)" />
              {/* Tilted orange accretion disk back arc */}
              <ellipse cx="18" cy="18" rx="15" ry="4.4" transform="rotate(-14 18 18)" stroke="url(#bhDisk)" strokeWidth="2.6" />
              {/* White photon ring halo */}
              <circle cx="18" cy="18" r="6.8" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.95" />
              {/* Event horizon black core */}
              <circle cx="18" cy="18" r="5.6" fill="#000000" />
              {/* Crisp front accretion highlight */}
              <path d="M4.2 21.3 C10.8 23.6, 25.2 20.6, 31.8 14.7" stroke="#FDBA74" strokeWidth="1.3" strokeLinecap="round" opacity="0.9" />
            </svg>
          </span>
          <span>{platformName}</span>
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
          <button
            type="button"
            onClick={() => onSelectCategory('All')}
            className={navLinkClass(activeNav === 'directory' && activeCategory === 'All')}
          >
            {tr.navDirectory}
          </button>
          <button
            type="button"
            onClick={() => onSelectCategory('AI Games')}
            className={navLinkClass(activeNav === 'directory' && activeCategory === 'AI Games')}
          >
            {tr.navGames}
          </button>
          <button
            type="button"
            onClick={() => onSelectCategory('AI Image Studio')}
            className={navLinkClass(activeNav === 'directory' && activeCategory === 'AI Image Studio')}
          >
            {tr.navStudio}
          </button>
          <button
            type="button"
            onClick={onSelectSaved}
            className={navLinkClass(activeNav === 'saved')}
          >
            {tr.navSaved} ({savedCount})
          </button>
          <button
            type="button"
            onClick={onSelectAccount}
            className={navLinkClass(activeNav === 'account')}
          >
            {tr.navAccount}
          </button>
        </nav>

        {/* Zone 3: Settings Gear + Sign In / Account Badge */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={tr.settings}
            title={tr.settings}
            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
              isDark
                ? 'border-neutral-800 bg-[#0D0D12] text-neutral-300 hover:border-orange-500 hover:text-white'
                : 'border-stone-200 bg-white text-stone-700 hover:border-orange-500 hover:text-stone-900'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
          {renderAccountCta()}
        </div>
      </div>
    </header>
  );
};
