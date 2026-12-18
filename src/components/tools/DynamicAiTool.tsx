import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  BookmarkPlus,
  RotateCcw,
  RefreshCw,
  FileText,
  Languages,
  Columns2,
} from 'lucide-react';
import type { ToolDefinition, ToolId, VariantId } from '../../utils/toolsCatalog';

export interface WorkspaceHandoffPayload {
  title: string;
  text: string;
  sourceToolId: string;
}

interface DynamicAiToolProps {
  tool: ToolDefinition;
  variant: VariantId;
  initialHandoffText?: string;
  onSaveCreation: (title: string, summary: string) => void;
  onSendToTool?: (targetToolId: ToolId, payload: WorkspaceHandoffPayload) => void;
  onOpenSplitWith?: (secondaryToolId: ToolId, payload?: WorkspaceHandoffPayload) => void;
}

interface AiToolResponse {
  headline: string;
  summary: string;
  sections: Array<{ title: string; items: string[] }>;
  actionTip: string;
}

export const DynamicAiTool: React.FC<DynamicAiToolProps> = ({
  tool,
  variant,
  initialHandoffText,
  onSaveCreation,
  onSendToTool,
  onOpenSplitWith,
}) => {
  const isDark = variant === 'midnight';
  const cfg = tool.aiConfig ?? {
    inputLabel: 'Your Input or Topic',
    inputPlaceholder: 'Describe what you want to generate...',
    exampleInputs: ['Show me a creative example'],
    promptGuidance: tool.description,
  };

  const [userInput, setUserInput] = useState(initialHandoffText || cfg.exampleInputs[0] || '');
  const [selectedOption, setSelectedOption] = useState(cfg.options?.[0] ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiToolResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setUserInput(initialHandoffText || tool.aiConfig?.exampleInputs[0] || '');
    setSelectedOption(tool.aiConfig?.options?.[0] ?? '');
    setResult(null);
    setError(null);
    setSaved(false);
  }, [tool.id, tool.aiConfig, initialHandoffText]);

  const handleRun = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!userInput.trim() || loading) return;
    setLoading(true);
    setError(null);
    setSaved(false);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 45000);
    try {
      const res = await fetch('/api/ai/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          toolTitle: tool.title,
          category: tool.category,
          promptGuidance: cfg.promptGuidance,
          userInput: userInput.trim(),
          optionsSummary: selectedOption ? `${cfg.optionLabel ?? 'Mode'}: ${selectedOption}` : 'Standard',
        }),
      });
      const data = (await res.json()) as AiToolResponse & { error?: string };
      if (!res.ok || !data.headline) throw new Error(data.error || 'Could not generate response.');
      setResult(data);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setError('Request exceeded the 45s browser limit. Please retry.');
      } else {
        setError(err instanceof Error ? err.message : 'Network error.');
      }
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  };

  const formatResultText = (): string => {
    if (!result) return '';
    return [
      result.headline,
      result.summary,
      ...result.sections.map((s) => `${s.title}:\n${s.items.map((i) => `• ${i}`).join('\n')}`),
      `Pro Tip: ${result.actionTip}`,
    ].join('\n\n');
  };

  const copyAll = () => {
    const text = formatResultText();
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const buildPayload = (): WorkspaceHandoffPayload => ({
    title: result?.headline || tool.title,
    text: formatResultText(),
    sourceToolId: tool.id,
  });

  return (
    <div className="space-y-5">
      <form onSubmit={handleRun} className="space-y-3">
        <div className="grid gap-3 md:grid-cols-[1fr_auto] items-end">
          <div className="space-y-1.5">
            <label htmlFor={`ai-input-${tool.id}`} className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              {cfg.inputLabel}
            </label>
            <input
              id={`ai-input-${tool.id}`}
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder={cfg.inputPlaceholder}
              className={`w-full px-3.5 py-2.5 text-sm rounded-lg border outline-none ${
                isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400'
                  : 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-rose-500'
              }`}
            />
          </div>

          {cfg.options && cfg.options.length > 0 && (
            <div className="space-y-1.5">
              <label htmlFor={`ai-opt-${tool.id}`} className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                {cfg.optionLabel ?? 'Style'}
              </label>
              <select
                id={`ai-opt-${tool.id}`}
                value={selectedOption}
                onChange={(e) => setSelectedOption(e.target.value)}
                className={`px-3 py-2.5 text-sm rounded-lg border outline-none ${
                  isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-stone-300 text-stone-900'
                }`}
              >
                {cfg.options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {cfg.exampleInputs.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setUserInput(ex)}
                className={`px-2.5 py-1 text-[11px] rounded-md border cursor-pointer ${
                  isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-cyan-400' : 'bg-stone-50 border-stone-200 text-stone-700 hover:border-rose-400'
                }`}
              >
                Example: {ex}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {result && (
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setError(null);
                }}
                className={`inline-flex items-center gap-1 px-3 py-2 text-xs rounded-lg border cursor-pointer ${
                  isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-white border-stone-200 text-stone-600'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !userInput.trim()}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg cursor-pointer disabled:opacity-50 ${
                isDark ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400' : 'bg-rose-600 text-white hover:bg-rose-700'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Generating...' : `Run ${tool.title}`}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-400 flex flex-wrap items-center justify-between gap-2"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => handleRun()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-400/50 text-red-200 hover:bg-red-500/20 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        </div>
      )}

      {result && (
        <div className={`rounded-xl border p-6 space-y-5 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-xl font-display font-semibold">{result.headline}</h3>
              <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>{result.summary}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyAll}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                  isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveCreation(result.headline, result.summary);
                  setSaved(true);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                  isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
                }`}
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                {saved ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {result.sections.map((sec, i) => (
              <div key={i} className={`rounded-lg border p-4 space-y-2 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200'}`}>
                <div className={`text-xs font-semibold ${isDark ? 'text-cyan-300' : 'text-rose-700'}`}>{sec.title}</div>
                <ul className="space-y-1.5 text-xs leading-relaxed">
                  {sec.items.map((item, j) => (
                    <li key={j}>• {item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className={`text-xs pt-2 border-t flex flex-wrap items-center justify-between gap-3 ${isDark ? 'border-slate-800 text-slate-400' : 'border-stone-200 text-stone-600'}`}>
            <span>Pro Tip: {result.actionTip}</span>

            {(onSendToTool || onOpenSplitWith) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {onSendToTool && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSendToTool('document-studio', buildPayload())}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-md border cursor-pointer ${
                        isDark ? 'bg-slate-900 border-slate-700 text-cyan-300 hover:border-cyan-400' : 'bg-white border-stone-300 text-rose-700'
                      }`}
                    >
                      <FileText className="w-3 h-3" />
                      Continue in Docs
                    </button>
                    <button
                      type="button"
                      onClick={() => onSendToTool('ai-translator-pro', buildPayload())}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-md border cursor-pointer ${
                        isDark ? 'bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-400' : 'bg-white border-stone-300 text-stone-700'
                      }`}
                    >
                      <Languages className="w-3 h-3" />
                      Translate
                    </button>
                  </>
                )}
                {onOpenSplitWith && (
                  <button
                    type="button"
                    onClick={() => onOpenSplitWith('document-studio', buildPayload())}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-md border cursor-pointer ${
                      isDark ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200' : 'bg-rose-50 border-rose-300 text-rose-800'
                    }`}
                  >
                    <Columns2 className="w-3 h-3" />
                    Split Workspace
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
