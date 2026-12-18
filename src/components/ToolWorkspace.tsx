import React, { useEffect, useState } from 'react';
import { ArrowLeft, Columns2, Shuffle, Star, StickyNote } from 'lucide-react';
import {
  type ToolCategory,
  type ToolDefinition,
  type ToolId,
  type VariantId,
} from '../utils/toolsCatalog';
import { getTranslations, translateCategory, type AppLanguage } from '../utils/i18n';
import type { SavedVideo } from '../utils/creationsStore';
import type { GameProgressDoc } from '../utils/firebaseClient';
import type { GeneratedImageRecord } from './tools/PictureStudioTool';
import type { YouTubeVideoItem } from './tools/YouTubeFinderTool';
import type { GameResultPayload } from './tools/GamesHubTool';
import type { WorkspaceHandoffPayload } from './tools/DynamicAiTool';
import { ToolEngineRenderer } from './ToolEngineRenderer';

const SCRATCHPAD_KEY = 'boredhumans_shared_scratchpad_v1';

interface ToolWorkspaceProps {
  tool: ToolDefinition;
  catalog: ToolDefinition[];
  variant: VariantId;
  lang?: AppLanguage;
  isFavorite: boolean;
  handoffPayload?: WorkspaceHandoffPayload | null;
  cloudImageHistory?: GeneratedImageRecord[];
  cloudWatchlist?: SavedVideo[];
  cloudGameStats?: Record<string, GameProgressDoc>;
  onBack: () => void;
  onToggleFavorite: () => void;
  onRandomNext: () => void;
  onOpenTool: (id: ToolId) => void;
  onSaveCreation: (title: string, summary: string) => void;
  onImageGenerated?: (item: GeneratedImageRecord) => void;
  onSaveWatchlistVideo?: (video: YouTubeVideoItem) => void;
  onRemoveWatchlistVideo?: (videoId: string) => void;
  onGameResult?: (result: GameResultPayload) => void;
  onSendToTool?: (targetToolId: ToolId, payload: WorkspaceHandoffPayload) => void;
  onOpenSplitWith?: (secondaryToolId: ToolId, payload?: WorkspaceHandoffPayload) => void;
  onSelectCategory?: (category: ToolCategory) => void;
  onQuestionAsked?: (question: string) => void;
}

const SPLIT_PARTNERS: Array<{ id: ToolId; label: string }> = [
  { id: 'document-studio', label: 'Document Studio' },
  { id: 'ai-translator-pro', label: 'Translator' },
  { id: 'interactive-whiteboard', label: 'Whiteboard' },
  { id: 'scientific-calculator-pro', label: 'Calculator' },
  { id: 'global-library', label: 'Global Library' },
];

export const ToolWorkspace: React.FC<ToolWorkspaceProps> = ({
  tool,
  catalog,
  variant,
  lang = 'en',
  isFavorite,
  handoffPayload,
  cloudImageHistory,
  cloudWatchlist,
  cloudGameStats,
  onBack,
  onToggleFavorite,
  onRandomNext,
  onOpenTool,
  onSaveCreation,
  onImageGenerated,
  onSaveWatchlistVideo,
  onRemoveWatchlistVideo,
  onGameResult,
  onSendToTool,
  onOpenSplitWith,
  onSelectCategory,
  onQuestionAsked,
}) => {
  const isDark = variant === 'midnight';
  const tr = getTranslations(lang);
  const [partnerId, setPartnerId] = useState<ToolId>(() =>
    tool.id === 'document-studio' ? 'global-library' : 'document-studio'
  );
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [scratchpad, setScratchpad] = useState<string>(() => {
    try {
      return localStorage.getItem(SCRATCHPAD_KEY) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    setPartnerId(tool.id === 'document-studio' ? 'global-library' : 'document-studio');
  }, [tool.id]);

  useEffect(() => {
    try {
      localStorage.setItem(SCRATCHPAD_KEY, scratchpad);
    } catch {
      // ignore storage errors
    }
  }, [scratchpad]);

  return (
    <section aria-label={tool.title} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isDark
              ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-700'
              : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {tr.backToDirectory}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScratchpadOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              scratchpadOpen
                ? isDark
                  ? 'bg-orange-500/15 border-orange-400/60 text-orange-200'
                  : 'bg-orange-50 border-orange-400 text-orange-900'
                : isDark
                  ? 'bg-[#0C0C10] border-slate-800 text-slate-300 hover:border-orange-500/40'
                  : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
            {tr.scratchpad}
          </button>

          {onOpenSplitWith && (
            <button
              type="button"
              onClick={() => onOpenSplitWith(partnerId)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'bg-[#0C0C10] border-slate-800 text-orange-300 hover:border-orange-400'
                  : 'bg-white border-stone-200 text-orange-700 hover:border-orange-400'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              {tr.splitWorkspace}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorite ? `Remove ${tool.title} from favorites` : `Favorite ${tool.title}`}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isFavorite
                ? isDark
                  ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
                  : 'bg-amber-50 border-amber-500 text-amber-800'
                : isDark
                  ? 'bg-[#0C0C10] border-slate-800 text-slate-300 hover:border-slate-700'
                  : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
            {tr.favorites}
          </button>

          <button
            type="button"
            onClick={onRandomNext}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isDark
                ? 'bg-[#0C0C10] border-slate-800 text-orange-300 hover:border-orange-400'
                : 'bg-white border-stone-200 text-orange-700 hover:border-orange-400'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" />
            {tr.nextRandomTool}
          </button>
        </div>
      </div>

      {scratchpadOpen && (
        <div
          className={`rounded-2xl border p-4 space-y-2 ${
            isDark ? 'bg-[#0E1118] border-amber-500/30' : 'bg-amber-50/50 border-amber-300'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className={`font-semibold ${isDark ? 'text-amber-300' : 'text-amber-900'}`}>
              Shared Workspace Scratchpad (persisted across tools)
            </span>
            {onSendToTool && (
              <button
                type="button"
                onClick={() =>
                  onSendToTool('document-studio', {
                    title: `${tool.title} Notes`,
                    text: scratchpad,
                    sourceToolId: tool.id,
                  })
                }
                disabled={!scratchpad.trim()}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border disabled:opacity-40 cursor-pointer ${
                  isDark
                    ? 'bg-[#0C0C10] border-slate-700 text-orange-300 hover:border-orange-400'
                    : 'bg-white border-stone-300 text-orange-700 hover:border-orange-400'
                }`}
              >
                Send to Document Studio
              </button>
            )}
          </div>
          <textarea
            value={scratchpad}
            onChange={(e) => setScratchpad(e.target.value)}
            rows={3}
            placeholder="Jot notes, prompts, equations, or copied outputs while switching tools..."
            className={`w-full px-3 py-2 text-xs rounded-lg border outline-none ${
              isDark
                ? 'bg-[#050507] border-slate-800 text-slate-100 placeholder:text-slate-500'
                : 'bg-white border-stone-200 text-stone-900 placeholder:text-stone-400'
            }`}
          />
        </div>
      )}

      <div
        className={`rounded-2xl border p-6 sm:p-8 space-y-6 ${
          isDark ? 'bg-[#0B0B10] border-orange-500/15' : 'bg-white border-stone-200'
        }`}
      >
        <div className={`space-y-1.5 pb-5 border-b ${isDark ? 'border-slate-800' : 'border-stone-200'}`}>
          <div className={`text-xs flex flex-wrap items-center gap-2 ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            <span className="font-mono tabular-nums">{tool.indexNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{translateCategory(tool.category, lang)}</span>
            <span aria-hidden="true">·</span>
            <span>{tool.subcategory}</span>
            <span aria-hidden="true">·</span>
            <span>{tool.kindLabel}</span>
          </div>
          <h1 className={`text-2xl sm:text-3xl font-display font-bold tracking-tight ${isDark ? 'text-white' : 'text-stone-900'}`}>
            {tool.title}
          </h1>
          <p className={`text-sm max-w-2xl ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
            {tool.description}
          </p>
        </div>

        <ToolEngineRenderer
          tool={tool}
          catalog={catalog}
          variant={variant}
          lang={lang}
          handoffPayload={handoffPayload}
          cloudImageHistory={cloudImageHistory}
          cloudWatchlist={cloudWatchlist}
          cloudGameStats={cloudGameStats}
          onSaveCreation={onSaveCreation}
          onImageGenerated={onImageGenerated}
          onSaveWatchlistVideo={onSaveWatchlistVideo}
          onRemoveWatchlistVideo={onRemoveWatchlistVideo}
          onGameResult={onGameResult}
          onSendToTool={onSendToTool}
          onOpenSplitWith={onOpenSplitWith}
          onOpenTool={onOpenTool}
          onSelectCategory={onSelectCategory}
          onQuestionAsked={onQuestionAsked}
        />
      </div>

      {/* Multi-Tool Split Continuity Bar */}
      {onOpenSplitWith && (
        <div
          className={`rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 ${
            isDark ? 'bg-[#09090D] border-slate-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <div className="space-y-1">
            <div className={`text-xs font-semibold inline-flex items-center gap-1.5 ${isDark ? 'text-orange-400' : 'text-orange-700'}`}>
              <Columns2 className="w-3.5 h-3.5" />
              {tr.openAlongside}
            </div>
            <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Run {tool.title} side-by-side with notes, translation, calculator, whiteboard, or any tool in the catalog.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SPLIT_PARTNERS.filter((p) => p.id !== tool.id).map((partner) => (
              <button
                key={partner.id}
                type="button"
                onClick={() => onOpenSplitWith(partner.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#0C0C10] border-slate-800 text-slate-200 hover:border-orange-400'
                    : 'bg-white border-stone-200 text-stone-800 hover:border-orange-400'
                }`}
              >
                + {partner.label}
              </button>
            ))}

            <div className="inline-flex items-center gap-1.5">
              <select
                aria-label="Choose custom split tool"
                value={partnerId}
                onChange={(e) => setPartnerId(e.target.value)}
                className={`px-2.5 py-1.5 text-xs rounded-lg border max-w-[190px] ${
                  isDark ? 'bg-[#050507] border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
                }`}
              >
                {catalog
                  .filter((c) => c.id !== tool.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={() => onOpenSplitWith(partnerId)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  isDark ? 'bg-orange-500 text-slate-950 hover:bg-orange-400' : 'bg-orange-600 text-white'
                }`}
              >
                {tr.launchSplit}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
