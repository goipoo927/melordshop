import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, Columns2, StickyNote, X } from 'lucide-react';
import type { ToolDefinition, ToolId, VariantId } from '../utils/toolsCatalog';
import { getTranslations, type AppLanguage } from '../utils/i18n';
import type { SavedVideo } from '../utils/creationsStore';
import type { GameProgressDoc } from '../utils/firebaseClient';
import type { GeneratedImageRecord } from './tools/PictureStudioTool';
import type { YouTubeVideoItem } from './tools/YouTubeFinderTool';
import type { GameResultPayload } from './tools/GamesHubTool';
import type { WorkspaceHandoffPayload } from './tools/DynamicAiTool';
import { ToolEngineRenderer } from './ToolEngineRenderer';

const SCRATCHPAD_KEY = 'boredhumans_shared_scratchpad_v1';

interface MultiToolWorkspaceProps {
  primaryTool: ToolDefinition;
  secondaryTool: ToolDefinition;
  catalog: ToolDefinition[];
  variant: VariantId;
  lang?: AppLanguage;
  handoffPayload?: WorkspaceHandoffPayload | null;
  cloudImageHistory?: GeneratedImageRecord[];
  cloudWatchlist?: SavedVideo[];
  cloudGameStats?: Record<string, GameProgressDoc>;
  onChangePair: (primaryId: ToolId, secondaryId: ToolId) => void;
  onExitSplit: () => void;
  onBackToDirectory: () => void;
  onSaveCreation: (tool: ToolDefinition, title: string, summary: string) => void;
  onImageGenerated?: (item: GeneratedImageRecord) => void;
  onSaveWatchlistVideo?: (video: YouTubeVideoItem) => void;
  onRemoveWatchlistVideo?: (videoId: string) => void;
  onGameResult?: (result: GameResultPayload) => void;
  onSendToTool: (targetToolId: ToolId, payload: WorkspaceHandoffPayload) => void;
  onOpenTool?: (id: ToolId) => void;
  onQuestionAsked?: (question: string) => void;
}

const PRESET_PAIRS: Array<{ label: string; primaryId: ToolId; secondaryId: ToolId }> = [
  { label: 'Library + Docs', primaryId: 'global-library', secondaryId: 'document-studio' },
  { label: 'Math Graph + Calc', primaryId: 'academy-math-grapher', secondaryId: 'scientific-calculator-pro' },
  { label: 'Translator + Whiteboard', primaryId: 'ai-translator-pro', secondaryId: 'interactive-whiteboard' },
  { label: 'SQL + Chart Studio', primaryId: 'sql-playground-pro', secondaryId: 'data-chart-studio' },
];

export const MultiToolWorkspace: React.FC<MultiToolWorkspaceProps> = ({
  primaryTool,
  secondaryTool,
  catalog,
  variant,
  lang = 'en',
  handoffPayload,
  cloudImageHistory,
  cloudWatchlist,
  cloudGameStats,
  onChangePair,
  onExitSplit,
  onBackToDirectory,
  onSaveCreation,
  onImageGenerated,
  onSaveWatchlistVideo,
  onRemoveWatchlistVideo,
  onGameResult,
  onSendToTool,
  onOpenTool,
  onQuestionAsked,
}) => {
  const isDark = variant === 'midnight';
  const tr = getTranslations(lang);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [scratchpad, setScratchpad] = useState<string>(() => {
    try {
      return localStorage.getItem(SCRATCHPAD_KEY) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SCRATCHPAD_KEY, scratchpad);
    } catch {
      // ignore storage quota errors
    }
  }, [scratchpad]);

  const panelCls = `rounded-2xl border p-4 sm:p-5 space-y-4 min-w-0 ${
    isDark ? 'bg-[#0B0B10] border-orange-500/15' : 'bg-white border-stone-200'
  }`;

  const selectCls = `flex-1 min-w-[160px] px-2.5 py-1.5 text-xs font-medium rounded-lg border outline-none ${
    isDark
      ? 'bg-[#050507] border-slate-800 text-slate-100 focus:border-orange-400'
      : 'bg-stone-50 border-stone-200 text-stone-900 focus:border-orange-500'
  }`;

  return (
    <section aria-label="Split Tool Workspace" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToDirectory}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
              isDark
                ? 'bg-[#0C0C10] border-slate-800 text-slate-200 hover:border-orange-500/40'
                : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {tr.navDirectory}
          </button>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
              isDark
                ? 'bg-orange-500/15 border-orange-500/40 text-orange-300'
                : 'bg-orange-50 border-orange-200 text-orange-700'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            {tr.splitWorkspace}
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_PAIRS.map((pair) => (
              <button
                key={pair.label}
                type="button"
                onClick={() => onChangePair(pair.primaryId, pair.secondaryId)}
                className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                  primaryTool.id === pair.primaryId && secondaryTool.id === pair.secondaryId
                    ? isDark
                      ? 'bg-orange-500/15 border-orange-400 text-orange-200'
                      : 'bg-orange-50 border-orange-400 text-orange-800'
                    : isDark
                      ? 'bg-[#050507] border-slate-800 text-slate-400 hover:text-slate-200'
                      : 'bg-white border-stone-200 text-stone-600 hover:text-stone-900'
                }`}
              >
                {pair.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScratchpadOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
              scratchpadOpen
                ? isDark
                  ? 'bg-orange-500/15 border-orange-400/50 text-orange-200'
                  : 'bg-orange-50 border-orange-400 text-orange-900'
                : isDark
                  ? 'bg-[#0C0C10] border-slate-800 text-slate-300 hover:border-slate-700'
                  : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
            {tr.scratchpad}
          </button>

          <button
            type="button"
            onClick={() => onChangePair(secondaryTool.id, primaryTool.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
              isDark
                ? 'bg-[#0C0C10] border-slate-800 text-slate-300 hover:border-orange-400'
                : 'bg-white border-stone-200 text-stone-700 hover:border-orange-400'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {tr.swapPanes}
          </button>

          <button
            type="button"
            onClick={onExitSplit}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
              isDark
                ? 'bg-[#0C0C10] border-slate-800 text-orange-300 hover:border-orange-400'
                : 'bg-white border-stone-200 text-stone-700 hover:border-stone-400'
            }`}
          >
            <X className="w-3.5 h-3.5" />
            {tr.exitSplit}
          </button>
        </div>
      </div>

      {scratchpadOpen && (
        <div
          className={`rounded-2xl border p-4 space-y-2 ${
            isDark ? 'bg-[#09090D] border-orange-500/30' : 'bg-amber-50/50 border-amber-300'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className={`font-semibold ${isDark ? 'text-orange-300' : 'text-amber-900'}`}>
              Shared Workspace Scratchpad (auto-saved across tools)
            </span>
            <button
              type="button"
              onClick={() =>
                onSendToTool('document-studio', {
                  title: 'Scratchpad Notes',
                  text: scratchpad,
                  sourceToolId: 'shared-scratchpad',
                })
              }
              disabled={!scratchpad.trim()}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border disabled:opacity-40 cursor-pointer ${
                isDark
                  ? 'bg-[#0C0C10] border-slate-700 text-orange-300 hover:border-orange-400'
                  : 'bg-white border-stone-300 text-orange-700 hover:border-orange-400'
              }`}
            >
              Send Scratchpad to Document Studio
            </button>
          </div>
          <textarea
            value={scratchpad}
            onChange={(e) => setScratchpad(e.target.value)}
            rows={3}
            placeholder="Paste notes, research snippets, calculations, or prompts to move between left and right panes..."
            className={`w-full px-3 py-2 text-xs rounded-lg border outline-none ${
              isDark
                ? 'bg-[#050507] border-slate-800 text-slate-100 placeholder:text-slate-500'
                : 'bg-white border-stone-200 text-stone-900 placeholder:text-stone-400'
            }`}
          />
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2 items-start">
        <div className={panelCls} data-testid="split-pane-primary">
          <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${isDark ? 'border-slate-800' : 'border-stone-200'}`}>
            <label htmlFor="split-left-select" className={`text-[11px] font-semibold uppercase tracking-wide ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>
              Left Pane
            </label>
            <select
              id="split-left-select"
              value={primaryTool.id}
              onChange={(e) => onChangePair(e.target.value, secondaryTool.id)}
              className={selectCls}
            >
              {catalog.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.indexNumber} · {t.title}
                </option>
              ))}
            </select>
          </div>

          <ToolEngineRenderer
            tool={primaryTool}
            catalog={catalog}
            variant={variant}
            lang={lang}
            handoffPayload={handoffPayload}
            cloudImageHistory={cloudImageHistory}
            cloudWatchlist={cloudWatchlist}
            cloudGameStats={cloudGameStats}
            onSaveCreation={(title, summary) => onSaveCreation(primaryTool, title, summary)}
            onImageGenerated={onImageGenerated}
            onSaveWatchlistVideo={onSaveWatchlistVideo}
            onRemoveWatchlistVideo={onRemoveWatchlistVideo}
            onGameResult={onGameResult}
            onSendToTool={onSendToTool}
            onOpenSplitWith={(targetId) => onChangePair(primaryTool.id, targetId)}
            onOpenTool={onOpenTool}
            onQuestionAsked={onQuestionAsked}
          />
        </div>

        <div className={panelCls} data-testid="split-pane-secondary">
          <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${isDark ? 'border-slate-800' : 'border-stone-200'}`}>
            <label htmlFor="split-right-select" className={`text-[11px] font-semibold uppercase tracking-wide ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>
              Right Pane
            </label>
            <select
              id="split-right-select"
              value={secondaryTool.id}
              onChange={(e) => onChangePair(primaryTool.id, e.target.value)}
              className={selectCls}
            >
              {catalog.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.indexNumber} · {t.title}
                </option>
              ))}
            </select>
          </div>

          <ToolEngineRenderer
            tool={secondaryTool}
            catalog={catalog}
            variant={variant}
            lang={lang}
            handoffPayload={handoffPayload}
            cloudImageHistory={cloudImageHistory}
            cloudWatchlist={cloudWatchlist}
            cloudGameStats={cloudGameStats}
            onSaveCreation={(title, summary) => onSaveCreation(secondaryTool, title, summary)}
            onImageGenerated={onImageGenerated}
            onSaveWatchlistVideo={onSaveWatchlistVideo}
            onRemoveWatchlistVideo={onRemoveWatchlistVideo}
            onGameResult={onGameResult}
            onSendToTool={onSendToTool}
            onOpenSplitWith={(targetId) => onChangePair(targetId, secondaryTool.id)}
            onOpenTool={onOpenTool}
            onQuestionAsked={onQuestionAsked}
          />
        </div>
      </div>
    </section>
  );
};
