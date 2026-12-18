import React, { useState } from 'react';
import { Check, Download, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { getTranslations, type AppLanguage } from '../utils/i18n';
import type { VariantId } from '../utils/toolsCatalog';

interface PWAInstallButtonProps {
  variant: VariantId;
  lang: AppLanguage;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant, lang, compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const tr = getTranslations(lang);
  const isDark = variant === 'midnight';

  if (isInstalled) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium ${
          isDark
            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            : 'bg-emerald-50 border-emerald-300 text-emerald-700'
        }`}
      >
        <Check className="w-3.5 h-3.5" />
        {tr.installedBadge}
      </span>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
          isDark
            ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
            : 'bg-rose-600 text-white hover:bg-rose-700'
        }`}
      >
        <Download className="w-3.5 h-3.5" />
        {compact ? tr.installApp : tr.installApp}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
            isDark
              ? 'border-slate-700 text-slate-200 hover:border-cyan-400'
              : 'border-stone-300 text-stone-800 hover:border-rose-400'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          {tr.installIOS}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div
              className={`w-full max-w-sm rounded-2xl border p-6 shadow-2xl space-y-3 ${
                isDark ? 'bg-[#12141B] border-slate-800 text-slate-100' : 'bg-white border-stone-200 text-stone-900'
              }`}
            >
              <h3 className="text-base font-display font-bold">{tr.installIOS}</h3>
              <p className="text-xs leading-relaxed opacity-85">
                1. Tap the <strong>Share</strong> icon in Safari toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong> to launch offline anytime.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className={`w-full rounded-lg py-2 text-xs font-semibold cursor-pointer ${
                  isDark ? 'bg-cyan-500 text-slate-950' : 'bg-rose-600 text-white'
                }`}
              >
                {tr.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{ lang: AppLanguage }> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  const tr = getTranslations(lang);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-400/50 bg-[#0B0D12] px-3.5 py-2 text-xs font-medium text-amber-300 shadow-2xl"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{tr.offlineBanner}</span>
    </div>
  );
};
