import React, { useEffect, useState } from 'react';
import { Globe, HardDrive, Palette, RotateCcw, Wifi, WifiOff, X } from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  getTranslations,
  type AppLanguage,
} from '../utils/i18n';
import type { VariantId } from '../utils/toolsCatalog';
import { listOfflineVideos } from '../utils/offlineVideoStore';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  open: boolean;
  variant: VariantId;
  lang: AppLanguage;
  onChangeLang: (lang: AppLanguage) => void;
  onChangeVariant: (variant: VariantId) => void;
  onReplayIntro: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  variant,
  lang,
  onChangeLang,
  onChangeVariant,
  onReplayIntro,
  onClose,
}) => {
  const isDark = variant === 'midnight';
  const tr = getTranslations(lang);
  const isOnline = useOnlineStatus();
  const [offlineVideoCount, setOfflineVideoCount] = useState(0);
  const [swReady, setSwReady] = useState(false);

  useEffect(() => {
    if (!open) return;
    listOfflineVideos().then((list) => setOfflineVideoCount(list.length)).catch(() => {});
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        setSwReady(Boolean(reg?.active || reg?.waiting || reg?.installing));
      }).catch(() => {});
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={tr.settingsTitle}
    >
      <div
        className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto ${
          isDark ? 'bg-[#0C0C10] border-orange-500/20 text-slate-100' : 'bg-white border-stone-200 text-stone-900'
        }`}
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-800/40">
          <div>
            <h2 className="text-lg font-display font-bold">{tr.settingsTitle}</h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              {tr.settingsSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr.close}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              isDark ? 'border-slate-800 text-slate-400 hover:text-white' : 'border-stone-200 text-stone-500 hover:text-stone-900'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Language Selector */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Globe className={`w-4 h-4 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
            <span>{tr.languageLabel}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SUPPORTED_LANGUAGES.map((item) => {
              const active = lang === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onChangeLang(item.code)}
                  className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? isDark
                        ? 'bg-orange-500/20 border-orange-400 text-orange-200'
                        : 'bg-orange-50 border-orange-500 text-orange-800'
                      : isDark
                        ? 'bg-[#050507] border-slate-800 text-slate-300 hover:border-slate-700'
                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:border-stone-300'
                  }`}
                >
                  <div className="text-xs font-semibold">{item.native}</div>
                  <div className="text-[10px] opacity-70">{item.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme Variant */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Palette className={`w-4 h-4 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
            <span>{tr.themeLabel}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeVariant('midnight')}
              className={`px-3 py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                variant === 'midnight'
                  ? 'bg-orange-500 text-slate-950 border-orange-400'
                  : isDark
                    ? 'bg-[#050507] border-slate-800 text-slate-300'
                    : 'bg-stone-50 border-stone-200 text-stone-700'
              }`}
            >
              {tr.variantMidnight}
            </button>
            <button
              type="button"
              onClick={() => onChangeVariant('editorial')}
              className={`px-3 py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                variant === 'editorial'
                  ? 'bg-orange-600 text-white border-orange-600'
                  : isDark
                    ? 'bg-[#050507] border-slate-800 text-slate-300'
                    : 'bg-stone-50 border-stone-200 text-stone-700'
              }`}
            >
              {tr.variantEditorial}
            </button>
          </div>
        </div>

        {/* Offline / PWA Readiness */}
        <div
          className={`rounded-xl border p-4 space-y-3 ${
            isDark ? 'bg-[#08080C] border-slate-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-2">
              <HardDrive className={`w-4 h-4 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
              {tr.offlineReadyLabel}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] opacity-80">
              {isOnline ? <Wifi className="w-3.5 h-3.5 text-emerald-400" /> : <WifiOff className="w-3.5 h-3.5 text-amber-400" />}
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
          <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
            {tr.offlineReadyDesc}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono opacity-80">
            <span>Service Worker: {swReady ? 'Active' : 'Registering'}</span>
            <span>Offline Videos: {offlineVideoCount}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <PWAInstallButton variant={variant} lang={lang} />
            <button
              type="button"
              onClick={() => {
                onClose();
                onReplayIntro();
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                isDark ? 'border-slate-700 text-slate-300 hover:border-orange-400' : 'border-stone-300 text-stone-700 hover:border-orange-400'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {tr.replayIntro}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
