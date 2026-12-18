import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Bookmark, Columns2, FolderOpen, Search, Sparkles, Wand2, X } from 'lucide-react';
import type { SavedCreation } from '../utils/creationsStore';
import { TOOL_CATEGORIES, type ToolCategory, type ToolDefinition, type ToolId, type VariantId } from '../utils/toolsCatalog';

interface UniversalSearchModalProps {
  open: boolean;
  variant: VariantId;
  catalog: ToolDefinition[];
  savedCreations: SavedCreation[];
  recentSearches: string[];
  onClose: () => void;
  onSelectTool: (id: ToolId) => void;
  onOpenSplitWorkspace?: (primaryId: ToolId, secondaryId: ToolId) => void;
  onSelectCategory: (cat: ToolCategory) => void;
  onSelectSaved: () => void;
  onRecordSearch: (query: string) => void;
}

interface AiRoutePlan {
  reply: string;
  recommendedTools: ToolDefinition[];
  workflowSteps: string[];
}

export const UniversalSearchModal: React.FC<UniversalSearchModalProps> = ({
  open,
  variant,
  catalog,
  savedCreations,
  recentSearches,
  onClose,
  onSelectTool,
  onOpenSplitWorkspace,
  onSelectCategory,
  onSelectSaved,
  onRecordSearch,
}) => {
  const isDark = variant === 'midnight';
  const [query, setQuery] = useState('');
  const [aiRouting, setAiRouting] = useState(false);
  const [aiPlan, setAiPlan] = useState<AiRoutePlan | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setAiPlan(null);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const trimmed = query.trim().toLowerCase();

  const matchingCategories = useMemo(() => {
    const cats = TOOL_CATEGORIES.filter((c) => c !== 'All');
    if (!trimmed) return cats.slice(0, 6);
    return cats.filter((c) => c.toLowerCase().includes(trimmed)).slice(0, 4);
  }, [trimmed]);

  const matchingTools = useMemo(() => {
    if (!trimmed) {
      return catalog.filter((t) => t.featured).concat(catalog.filter((t) => !t.featured)).slice(0, 8);
    }
    const tokens = trimmed.split(/\s+/).filter(Boolean);
    return catalog
      .map((t) => {
        const hay = `${t.title} ${t.category} ${t.subcategory} ${t.description} ${t.tags.join(' ')}`.toLowerCase();
        let score = 0;
        if (hay.includes(trimmed)) score += 6;
        for (const tok of tokens) {
          if (t.title.toLowerCase().includes(tok)) score += 3;
          else if (t.tags.some((tg) => tg.toLowerCase().includes(tok))) score += 2;
          else if (hay.includes(tok)) score += 1;
        }
        return { tool: t, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((x) => x.tool);
  }, [catalog, trimmed]);

  const matchingSaved = useMemo(() => {
    if (!trimmed) return savedCreations.slice(0, 3);
    return savedCreations
      .filter((c) => `${c.title} ${c.toolTitle} ${c.summary}`.toLowerCase().includes(trimmed))
      .slice(0, 4);
  }, [savedCreations, trimmed]);

  const runAiRouter = async () => {
    const clean = query.trim();
    if (!clean || aiRouting) return;
    onRecordSearch(clean);
    setAiRouting(true);
    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          catalogSummary: catalog.map((t) => ({
            id: t.id,
            title: t.title,
            category: t.category,
            description: t.description,
          })),
          history: [],
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        recommendedToolIds?: string[];
        workflowSteps?: string[];
      };
      const recTools = (data.recommendedToolIds ?? [])
        .map((id) => catalog.find((t) => t.id === id))
        .filter((t): t is ToolDefinition => Boolean(t));

      const resolvedTools = recTools.length > 0 ? recTools : matchingTools.slice(0, 3);
      setAiPlan({
        reply: data.reply || `Matched ${resolvedTools.length} tools for "${clean}".`,
        recommendedTools: resolvedTools,
        workflowSteps:
          data.workflowSteps && data.workflowSteps.length > 0
            ? data.workflowSteps
            : resolvedTools.map((t, i) => `Step ${i + 1}: Launch ${t.title} (${t.kindLabel})`),
      });
    } catch {
      const fallback = matchingTools.slice(0, 3);
      setAiPlan({
        reply: `Instant local intent match for "${clean}":`,
        recommendedTools: fallback,
        workflowSteps: fallback.map((t, i) => `Open ${t.title} for ${t.subcategory.toLowerCase()}`),
      });
    } finally {
      setAiRouting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh] px-4 bg-black/70"
      role="dialog"
      aria-label="AI Command & Workflow Router"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden ${
          isDark ? 'bg-[#12141B] border-slate-700 text-slate-100' : 'bg-white border-stone-200 text-stone-900'
        }`}
      >
        <div className={`flex items-center gap-2.5 px-4 py-3.5 border-b ${isDark ? 'border-slate-800' : 'border-stone-200'}`}>
          <Search className={`w-4 h-4 shrink-0 ${isDark ? 'text-cyan-400' : 'text-rose-600'}`} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (aiPlan) setAiPlan(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (query.trim().split(/\s+/).length >= 3 && !e.shiftKey) {
                  e.preventDefault();
                  runAiRouter();
                } else if (matchingTools.length > 0) {
                  if (query.trim()) onRecordSearch(query.trim());
                  onSelectTool(matchingTools[0].id);
                  onClose();
                }
              }
            }}
            placeholder={`Ask in natural language ("prep IELTS + write notes") or search ${catalog.length} apps...`}
            aria-label="Command search input"
            className="flex-1 bg-transparent text-sm outline-none placeholder:opacity-55"
          />
          {query.trim().length > 1 && (
            <button
              type="button"
              disabled={aiRouting}
              onClick={runAiRouter}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer shrink-0 disabled:opacity-50 ${
                isDark ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400' : 'bg-rose-600 text-white hover:bg-rose-700'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              {aiRouting ? 'Routing...' : 'AI Route'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className={`p-1.5 rounded-lg cursor-pointer ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-stone-100 text-stone-500'}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[68vh] overflow-y-auto p-4 space-y-5">
          {aiPlan && (
            <div className={`rounded-xl border p-4 space-y-3 ${isDark ? 'bg-cyan-950/20 border-cyan-500/40' : 'bg-rose-50/70 border-rose-200'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <Wand2 className={`w-3.5 h-3.5 ${isDark ? 'text-cyan-400' : 'text-rose-600'}`} />
                  AI Workflow Plan
                </div>
                {onOpenSplitWorkspace && aiPlan.recommendedTools.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenSplitWorkspace(aiPlan.recommendedTools[0].id, aiPlan.recommendedTools[1].id);
                      onClose();
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg cursor-pointer ${
                      isDark ? 'bg-cyan-500 text-slate-950' : 'bg-rose-600 text-white'
                    }`}
                  >
                    <Columns2 className="w-3 h-3" />
                    Launch Split Pipeline
                  </button>
                )}
              </div>
              <p className="text-xs leading-relaxed opacity-90">{aiPlan.reply}</p>
              {aiPlan.recommendedTools.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {aiPlan.recommendedTools.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        onSelectTool(tool.id);
                        onClose();
                      }}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border text-left text-xs cursor-pointer ${
                        isDark ? 'bg-slate-900 border-slate-800 hover:border-cyan-400' : 'bg-white border-stone-200 hover:border-rose-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{tool.title}</div>
                        <div className="text-[11px] opacity-65 truncate">{tool.category}</div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    </button>
                  ))}
                </div>
              )}
              {aiPlan.workflowSteps.length > 0 && (
                <ol className="text-[11px] space-y-1 opacity-85 pl-1">
                  {aiPlan.workflowSteps.map((st, idx) => (
                    <li key={idx}>
                      <strong>{idx + 1}.</strong> {st}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}

          {recentSearches.length > 0 && !trimmed && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider opacity-60">Recent Queries</div>
              <div className="flex flex-wrap gap-1.5">
                {recentSearches.slice(0, 6).map((rs) => (
                  <button
                    key={rs}
                    type="button"
                    onClick={() => setQuery(rs)}
                    className={`px-2.5 py-1 text-xs rounded-lg border cursor-pointer ${
                      isDark ? 'bg-slate-900 border-slate-800 hover:border-cyan-400' : 'bg-stone-50 border-stone-200 hover:border-rose-400'
                    }`}
                  >
                    {rs}
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingTools.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                {trimmed ? `Matching Studios & Tools (${matchingTools.length})` : 'Featured & Popular Studios'}
              </div>
              <div className="space-y-1">
                {matchingTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      if (query.trim()) onRecordSearch(query.trim());
                      onSelectTool(tool.id);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                      isDark ? 'hover:bg-slate-900' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold flex items-center gap-2">
                        <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-cyan-400' : 'text-rose-600'}`} />
                        <span className="truncate">{tool.title}</span>
                      </div>
                      <div className="text-[11px] opacity-65 truncate pl-5">
                        {tool.category} · {tool.description}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingCategories.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider opacity-60">Categories</div>
              <div className="flex flex-wrap gap-1.5">
                {matchingCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat);
                      onClose();
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                      isDark
                        ? 'bg-slate-900 border-slate-800 hover:border-cyan-400'
                        : 'bg-stone-50 border-stone-200 hover:border-rose-400'
                    }`}
                  >
                    <FolderOpen className="w-3.5 h-3.5 opacity-70" />
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingSaved.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider opacity-60">Saved Creations</div>
              <div className="space-y-1">
                {matchingSaved.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSaved();
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs cursor-pointer ${
                      isDark ? 'hover:bg-slate-900' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <Bookmark className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      <span className="font-medium truncate">{item.title}</span>
                      <span className="opacity-60 text-[11px] truncate">({item.toolTitle})</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-50" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingTools.length === 0 && matchingCategories.length === 0 && matchingSaved.length === 0 && (
            <div className="py-8 text-center text-xs space-y-2 opacity-80">
              <p>No exact catalog match for "{query}".</p>
              <button
                type="button"
                onClick={runAiRouter}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  isDark ? 'bg-cyan-500 text-slate-950' : 'bg-rose-600 text-white'
                }`}
              >
                Ask AI Intent Router instead
              </button>
            </div>
          )}
        </div>

        <div
          className={`px-4 py-2.5 border-t flex items-center justify-between text-[11px] opacity-65 ${
            isDark ? 'border-slate-800 bg-[#090A0E]' : 'border-stone-200 bg-stone-50'
          }`}
        >
          <span>Enter (1–2 words) launches top match · 3+ words invokes AI Intent Router</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
