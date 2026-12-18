import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  Columns2,
  Copy,
  Download,
  FolderOpen,
  ImagePlus,
  Loader2,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { TOOL_CATEGORIES, type ToolCategory, type ToolDefinition, type ToolId, type VariantId } from '../utils/toolsCatalog';

interface PlatformAssistantProps {
  open: boolean;
  variant: VariantId;
  catalog: ToolDefinition[];
  activeTool?: ToolDefinition | null;
  embedded?: boolean;
  onClose: () => void;
  onOpenTool: (id: ToolId) => void;
  onSelectCategory?: (category: ToolCategory) => void;
  onQuestionAsked?: (question: string) => void;
}

type StudioMode = 'fast' | 'deep' | 'vision';

interface AssistantTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imagePreviewUrl?: string;
  generatedSvg?: string;
  recommendedToolIds?: string[];
  workflowSteps?: string[];
  actionType?: 'none' | 'open_tool' | 'filter_category';
  actionTargetId?: string;
  actionLabel?: string;
  pinned?: boolean;
}

interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  mode: StudioMode;
  turns: AssistantTurn[];
  pinned?: boolean;
}

const THREADS_STORAGE_KEY = 'melord_ai_threads_v1';

function createEmptyThread(mode: StudioMode = 'fast'): ChatThread {
  return {
    id: `thr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'New Conversation',
    updatedAt: new Date().toISOString(),
    mode,
    turns: [],
  };
}

function loadSavedThreads(): ChatThread[] {
  try {
    const raw = localStorage.getItem(THREADS_STORAGE_KEY);
    if (!raw) return [createEmptyThread('fast')];
    const parsed = JSON.parse(raw) as ChatThread[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed.slice(0, 25) : [createEmptyThread('fast')];
  } catch {
    return [createEmptyThread('fast')];
  }
}

const FormattedMarkdownBlock: React.FC<{ text: string; isDark: boolean }> = ({ text, isDark }) => {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const parts = text.split(/(```[\s\S]*?```)/g);

  const renderInline = (segment: string) => {
    const tokens = segment.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return tokens.map((tok, i) => {
      if (tok.startsWith('`') && tok.endsWith('`') && tok.length >= 2) {
        return (
          <code
            key={i}
            className={`px-1.5 py-0.5 rounded font-mono text-[11px] ${
              isDark ? 'bg-neutral-800 text-orange-300' : 'bg-stone-200 text-orange-800'
            }`}
          >
            {tok.slice(1, -1)}
          </code>
        );
      }
      if (tok.startsWith('**') && tok.endsWith('**') && tok.length >= 4) {
        return <strong key={i}>{tok.slice(2, -2)}</strong>;
      }
      return <React.Fragment key={i}>{tok}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-2 leading-relaxed">
      {parts.map((part, idx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const inner = part.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
          return (
            <div
              key={idx}
              className={`rounded-lg border overflow-hidden ${
                isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-900 text-stone-100 border-stone-700'
              }`}
            >
              <div className="flex items-center justify-between px-3 py-1 bg-black/40 border-b border-white/10 text-[10px] font-mono text-neutral-400">
                <span>Code</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(inner).catch(() => {});
                    setCopiedIdx(idx);
                    window.setTimeout(() => setCopiedIdx(null), 1500);
                  }}
                  className="inline-flex items-center gap-1 hover:text-orange-400 cursor-pointer"
                >
                  {copiedIdx === idx ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedIdx === idx ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="p-3 text-[11px] font-mono overflow-x-auto text-neutral-200 whitespace-pre">
                {inner.trim()}
              </pre>
            </div>
          );
        }
        return (
          <div key={idx} className="whitespace-pre-wrap">
            {renderInline(part)}
          </div>
        );
      })}
    </div>
  );
};

export const PlatformAssistant: React.FC<PlatformAssistantProps> = ({
  open,
  variant,
  catalog,
  activeTool,
  embedded = false,
  onClose,
  onOpenTool,
  onSelectCategory,
  onQuestionAsked,
}) => {
  const isDark = variant === 'midnight';
  const [threads, setThreads] = useState<ChatThread[]>(loadSavedThreads);
  const [activeThreadId, setActiveThreadId] = useState<string>(() => threads[0]?.id ?? '');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(embedded);
  const [sidebarView, setSidebarView] = useState<'chats' | 'vault'>('chats');
  const [mode, setMode] = useState<StudioMode>('fast');

  const [input, setInput] = useState('');
  const [secondaryInput, setSecondaryInput] = useState('');
  const [splitView, setSplitView] = useState(false);
  const [secondaryThreadId, setSecondaryThreadId] = useState<string>('');
  const [loadingThreadIds, setLoadingThreadIds] = useState<Record<string, boolean>>({});
  const [threadErrors, setThreadErrors] = useState<Record<string, string>>({});
  const [attachedImage, setAttachedImage] = useState<{
    dataUrl: string;
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(threads.slice(0, 25)));
    } catch {
      // ignore quota limits
    }
  }, [threads]);

  const sortedThreads = useMemo(
    () =>
      [...threads].sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      }),
    [threads]
  );

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? sortedThreads[0] ?? threads[0],
    [threads, sortedThreads, activeThreadId]
  );

  const secondaryThread = useMemo(() => {
    if (!splitView) return null;
    return (
      threads.find((t) => t.id === secondaryThreadId && t.id !== activeThread?.id) ??
      sortedThreads.find((t) => t.id !== activeThread?.id) ??
      null
    );
  }, [splitView, threads, sortedThreads, secondaryThreadId, activeThread?.id]);

  const pinnedTurns = useMemo(
    () =>
      threads.flatMap((th) =>
        th.turns
          .filter((t) => t.pinned)
          .map((t) => ({ threadId: th.id, threadTitle: th.title, turn: t }))
      ),
    [threads]
  );

  if (!open && !embedded) return null;

  const setError = (msg: string | null, threadId?: string) => {
    const tid = threadId || activeThread?.id || 'global';
    setThreadErrors((prev) => {
      if (!msg) {
        if (!(tid in prev)) return prev;
        const copy = { ...prev };
        delete copy[tid];
        return copy;
      }
      return { ...prev, [tid]: msg };
    });
  };

  const startNewThread = (assignToSecondary = false) => {
    const fresh = createEmptyThread(mode);
    setThreads((prev) => [fresh, ...prev.slice(0, 24)]);
    if (assignToSecondary) {
      setSecondaryThreadId(fresh.id);
    } else {
      setActiveThreadId(fresh.id);
    }
    setSidebarView('chats');
    setError(null, fresh.id);
    return fresh;
  };

  const toggleSplitView = () => {
    if (!splitView) {
      const existingOther = sortedThreads.find((t) => t.id !== activeThread?.id);
      if (existingOther) {
        setSecondaryThreadId(existingOther.id);
      } else {
        const fresh = createEmptyThread(mode);
        setThreads((prev) => [fresh, ...prev.slice(0, 24)]);
        setSecondaryThreadId(fresh.id);
      }
      setSplitView(true);
    } else {
      setSplitView(false);
    }
  };

  const togglePinThread = (id: string) => {
    setThreads((prev) =>
      prev.map((th) => (th.id === id ? { ...th, pinned: !th.pinned } : th))
    );
  };

  const deleteThread = (id: string) => {
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptyThread(mode);
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (id === activeThreadId) setActiveThreadId(remaining[0].id);
      if (id === secondaryThreadId) {
        const alt = remaining.find((r) => r.id !== activeThreadId) ?? remaining[0];
        setSecondaryThreadId(alt.id);
      }
      return remaining;
    });
    setLoadingThreadIds((prev) => {
      if (!prev[id]) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const togglePinTurn = (threadId: string, turnId: string) => {
    setThreads((prev) =>
      prev.map((th) =>
        th.id === threadId
          ? {
              ...th,
              turns: th.turns.map((tu) => (tu.id === turnId ? { ...tu, pinned: !tu.pinned } : tu)),
            }
          : th
      )
    );
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid PNG, JPEG, or WebP image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const commaIdx = dataUrl.indexOf(',');
      const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      setAttachedImage({
        dataUrl,
        base64,
        mimeType: file.type || 'image/png',
        name: file.name,
      });
      setMode('vision');
      setError(null);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const downloadSvg = (svgMarkup: string, index: number) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `melord-ai-svg-${index + 1}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sendQuery = async (overrideText?: string, targetThreadId?: string) => {
    const targetId = targetThreadId || activeThread?.id;
    const thread = threads.find((t) => t.id === targetId);
    if (!thread) return;

    const isSecondary = Boolean(secondaryThread && thread.id === secondaryThread.id && thread.id !== activeThread?.id);
    const rawDraft = overrideText ?? (isSecondary ? secondaryInput : input);
    const q = rawDraft.trim();
    const pendingImg = overrideText || isSecondary ? null : attachedImage;
    if ((!q && !pendingImg) || loadingThreadIds[thread.id]) return;

    const userText = q || 'Analyze this attached image and help me improve it.';
    onQuestionAsked?.(userText);

    const userTurn: AssistantTurn = {
      id: `tu-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      role: 'user',
      text: userText,
      imagePreviewUrl: pendingImg?.dataUrl,
    };

    const nextTurns = [...thread.turns, userTurn];
    const nextTitle =
      thread.turns.length === 0 ? userText.slice(0, 38) + (userText.length > 38 ? '…' : '') : thread.title;

    setThreads((prev) =>
      prev.map((th) =>
        th.id === thread.id
          ? { ...th, title: nextTitle, updatedAt: new Date().toISOString(), mode, turns: nextTurns }
          : th
      )
    );

    if (!overrideText) {
      if (isSecondary) {
        setSecondaryInput('');
      } else {
        setInput('');
        setAttachedImage(null);
      }
    }
    setLoadingThreadIds((prev) => ({ ...prev, [thread.id]: true }));
    setError(null, thread.id);

    try {
      const modeHint =
        mode === 'deep'
          ? '[Mode: Deep Reasoning — give thorough step-by-step analysis]\n'
          : mode === 'vision'
            ? '[Mode: Vision & SVG Art — provide rich visual analysis or clean inline SVG]\n'
            : '';

      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `${modeHint}${userText}`,
          deep: mode === 'deep',
          activeToolContext: activeTool
            ? { id: activeTool.id, title: activeTool.title, description: activeTool.description }
            : null,
          catalogSummary: catalog.map((t) => ({
            id: t.id,
            title: t.title,
            category: t.category,
          })),
          history: thread.turns.slice(-6).map((t) => ({ role: t.role, text: t.text })),
          ...(pendingImg
            ? {
                imageBase64: pendingImg.base64,
                mimeType: pendingImg.mimeType,
              }
            : {}),
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        recommendedToolIds?: string[];
        workflowSteps?: string[];
        actionType?: 'none' | 'open_tool' | 'filter_category';
        targetId?: string;
        generatedSvg?: string;
        error?: string;
      };
      if (!res.ok || !data.reply) throw new Error(data.error || 'Assistant unavailable.');

      const cleanSvg =
        data.generatedSvg && /<svg[\s\S]*<\/svg>/i.test(data.generatedSvg)
          ? data.generatedSvg.trim()
          : undefined;

      let actionLabel: string | undefined;
      if (data.actionType === 'open_tool' && data.targetId) {
        const targetTool = catalog.find((t) => t.id === data.targetId);
        if (targetTool) actionLabel = `Launch ${targetTool.title}`;
      } else if (data.actionType === 'filter_category' && data.targetId) {
        const matchedCat = TOOL_CATEGORIES.find((c) => c.toLowerCase() === data.targetId!.toLowerCase());
        if (matchedCat) actionLabel = `Open ${matchedCat}`;
      }

      const aiTurn: AssistantTurn = {
        id: `ta-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        role: 'assistant',
        text: data.reply,
        generatedSvg: cleanSvg,
        recommendedToolIds: data.recommendedToolIds,
        workflowSteps: data.workflowSteps,
        actionType: data.actionType,
        actionTargetId: data.targetId,
        actionLabel,
      };

      setThreads((prev) =>
        prev.map((th) =>
          th.id === thread.id
            ? { ...th, updatedAt: new Date().toISOString(), turns: [...th.turns, aiTurn] }
            : th
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.', thread.id);
    } finally {
      setLoadingThreadIds((prev) => {
        const copy = { ...prev };
        delete copy[thread.id];
        return copy;
      });
    }
  };

  const triggerTurnAction = (turn: AssistantTurn) => {
    if (turn.actionType === 'open_tool' && turn.actionTargetId) {
      const targetTool = catalog.find((t) => t.id === turn.actionTargetId);
      if (targetTool) {
        onOpenTool(targetTool.id);
        if (!embedded) onClose();
      }
    } else if (turn.actionType === 'filter_category' && turn.actionTargetId && onSelectCategory) {
      const matchedCat = TOOL_CATEGORIES.find(
        (c) => c.toLowerCase() === turn.actionTargetId!.toLowerCase()
      );
      if (matchedCat) {
        onSelectCategory(matchedCat);
        if (!embedded) onClose();
      }
    }
  };

  const activeThreadBusy = Boolean(activeThread && loadingThreadIds[activeThread.id]);
  const runningCount = Object.keys(loadingThreadIds).length;

  const renderChatPane = (thread: ChatThread | null | undefined, isSecondary = false) => {
    if (!thread) return null;
    const paneTurns = thread.turns ?? [];
    const paneLoading = Boolean(loadingThreadIds[thread.id]);
    const paneError = threadErrors[thread.id];
    const draft = isSecondary ? secondaryInput : input;
    const setDraft = isSecondary ? setSecondaryInput : setInput;

    return (
      <div className={`flex-1 flex flex-col min-w-0 ${isSecondary ? 'border-l border-neutral-800/80' : ''}`}>
        {splitView && (
          <div className={`px-3 py-1.5 border-b flex items-center justify-between gap-2 text-[11px] ${isDark ? 'bg-[#09090D] border-neutral-800 text-neutral-300' : 'bg-stone-100 border-stone-200 text-stone-700'}`}>
            <div className="flex items-center gap-1.5 min-w-0">
              {paneLoading && <Loader2 className="w-3 h-3 animate-spin text-orange-400 shrink-0" />}
              <span className="font-semibold truncate">{thread.title}</span>
            </div>
            {isSecondary ? (
              <button
                type="button"
                onClick={() => startNewThread(true)}
                className="text-[10px] text-orange-400 hover:underline shrink-0 cursor-pointer"
              >
                + New
              </button>
            ) : (
              <span className="text-[10px] opacity-55 shrink-0">Primary</span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {paneTurns.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto py-8 space-y-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${isDark ? 'bg-orange-500/10 border-orange-500/30 text-orange-400' : 'bg-orange-50 border-orange-200 text-orange-600'}`}>
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-display font-semibold">
                  {activeTool ? `Ready in ${activeTool.title}` : 'Start a conversation'}
                </h3>
                <p className="text-xs opacity-65">
                  Ask anything, solve math, write code, or attach an image. Multiple chats can run simultaneously.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 pt-2">
                {(activeTool
                  ? [
                      `Tips for ${activeTool.title}`,
                      'Solve 2x² - 8x + 6 = 0 step by step',
                    ]
                  : [
                      'TypeScript binary search',
                      'IELTS Task 2 structure',
                      'Vector eclipse SVG',
                    ]
                ).map((hint) => (
                  <button
                    key={hint}
                    type="button"
                    onClick={() => sendQuery(hint, thread.id)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] opacity-75 hover:opacity-100 cursor-pointer transition-colors ${
                      isDark ? 'bg-[#0D0D12] border-neutral-800 hover:border-orange-500/50 text-neutral-300' : 'bg-white border-stone-200 hover:border-orange-400 text-stone-700'
                    }`}
                  >
                    {hint}
                  </button>
                ))}
              </div>
            </div>
          )}

          {paneTurns.map((turn, i) => {
            const matchedTools = (turn.recommendedToolIds ?? [])
              .map((id) => catalog.find((t) => t.id === id))
              .filter((t): t is ToolDefinition => Boolean(t));

            return (
              <div key={turn.id || i} className={`space-y-2 ${turn.role === 'user' ? 'text-right' : 'text-left'}`}>
                <div
                  className={`inline-block max-w-[92%] rounded-xl px-4 py-2.5 text-xs text-left ${
                    turn.role === 'user'
                      ? isDark
                        ? 'bg-orange-500/20 text-orange-50 border border-orange-500/35'
                        : 'bg-stone-900 text-white'
                      : isDark
                        ? 'bg-[#0F0F14] border border-neutral-800 text-neutral-200'
                        : 'bg-white border border-stone-200 text-stone-800'
                  }`}
                >
                  {turn.imagePreviewUrl && (
                    <img
                      src={turn.imagePreviewUrl}
                      alt="Uploaded visual context"
                      className="mb-2 max-h-40 rounded-lg object-contain border border-white/10"
                    />
                  )}
                  <FormattedMarkdownBlock text={turn.text} isDark={isDark} />

                  {turn.role === 'assistant' && (
                    <div className="mt-2 pt-1.5 border-t border-white/10 flex justify-end">
                      <button
                        type="button"
                        onClick={() => togglePinTurn(thread.id, turn.id)}
                        className={`inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer ${
                          turn.pinned ? 'text-orange-400' : 'opacity-60 hover:opacity-100'
                        }`}
                      >
                        <Bookmark className={`w-3 h-3 ${turn.pinned ? 'fill-current' : ''}`} />
                        {turn.pinned ? 'Pinned to Vault' : 'Pin Reply'}
                      </button>
                    </div>
                  )}
                </div>

                {turn.generatedSvg && (
                  <div className={`rounded-xl border p-3 space-y-2 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
                    <img
                      src={`data:image/svg+xml;utf8,${encodeURIComponent(turn.generatedSvg)}`}
                      alt="Assistant generated graphic"
                      className="w-full max-h-56 rounded-lg object-contain bg-black/70"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => downloadSvg(turn.generatedSvg!, i)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                          isDark ? 'border-neutral-700 text-orange-300 hover:border-orange-400' : 'border-stone-300 text-stone-700'
                        }`}
                      >
                        <Download className="w-3 h-3" />
                        Download SVG
                      </button>
                    </div>
                  </div>
                )}

                {turn.actionLabel && (
                  <div className="text-left">
                    <button
                      type="button"
                      onClick={() => triggerTurnAction(turn)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer bg-orange-500 text-neutral-950 hover:bg-orange-400"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      {turn.actionLabel}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {matchedTools.length > 0 && (
                  <div className="space-y-1.5 text-left">
                    {matchedTools.map((tool) => (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          onOpenTool(tool.id);
                          if (!embedded) onClose();
                        }}
                        className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-lg border text-xs cursor-pointer ${
                          isDark ? 'bg-[#0D0D12] border-neutral-800 hover:border-orange-400' : 'bg-white border-stone-200 hover:border-orange-500'
                        }`}
                      >
                        <div>
                          <div className="font-semibold">{tool.title}</div>
                          <div className="text-[11px] opacity-70">{tool.category}</div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {turn.workflowSteps && turn.workflowSteps.length > 0 && (
                  <ol className={`text-left text-[11px] rounded-lg border p-3 space-y-1 ${isDark ? 'bg-[#0D0D12] border-neutral-800' : 'bg-stone-100 border-stone-200'}`}>
                    {turn.workflowSteps.map((step, sIdx) => (
                      <li key={sIdx}>
                        <strong>{sIdx + 1}.</strong> {step}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            );
          })}

          {paneLoading && (
            <div className="inline-flex items-center gap-2 text-xs text-orange-300 bg-orange-500/10 border border-orange-500/25 px-3 py-1.5 rounded-lg">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Thinking…
            </div>
          )}
          {paneError && <div className="text-xs text-red-400">{paneError}</div>}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery(undefined, thread.id);
          }}
          className={`p-3.5 border-t space-y-2 ${isDark ? 'border-neutral-800' : 'border-stone-200'}`}
        >
          {!isSecondary && attachedImage && (
            <div
              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] ${
                isDark ? 'bg-[#0D0D12] border-neutral-700 text-orange-200' : 'bg-white border-stone-300 text-stone-800'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <img src={attachedImage.dataUrl} alt="" className="w-7 h-7 rounded object-cover shrink-0" />
                <span className="truncate">{attachedImage.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label="Remove attached image"
                className="p-1 rounded hover:bg-red-500/20 text-red-400 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            {!isSecondary && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImagePick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  title="Attach image for analysis"
                  aria-label="Attach image"
                  className={`p-2 rounded-lg border cursor-pointer shrink-0 ${
                    isDark ? 'bg-[#0D0D12] border-neutral-800 text-neutral-300 hover:border-orange-400' : 'bg-white border-stone-300 text-stone-700 hover:border-orange-500'
                  }`}
                >
                  <ImagePlus className="w-4 h-4" />
                </button>
              </>
            )}
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={isSecondary ? 'Message second chat…' : 'Ask anything, generate code, or upload a photo…'}
              aria-label={isSecondary ? 'Ask second chat' : 'Ask platform assistant'}
              className={`flex-1 px-3 py-2 text-xs rounded-lg border outline-none ${
                isDark ? 'bg-[#0D0D12] border-neutral-800 focus:border-orange-500' : 'bg-white border-stone-300'
              }`}
            />
            <button
              type="submit"
              disabled={paneLoading || (!draft.trim() && (isSecondary || !attachedImage))}
              aria-label="Send message"
              className="px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer disabled:opacity-50 bg-orange-500 text-neutral-950 hover:bg-orange-400"
            >
              {paneLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            </button>
          </div>
        </form>
      </div>
    );
  };

  const panelBody = (
    <div
      className={`${
        embedded
          ? 'w-full h-[640px] rounded-2xl border shadow-xl'
          : `w-full ${splitView ? 'max-w-5xl' : sidebarOpen ? 'max-w-2xl' : 'max-w-lg'} h-full border-l shadow-2xl`
      } flex overflow-hidden ${
        isDark ? 'bg-[#07070A] border-neutral-800 text-neutral-100' : 'bg-[#F7F6F2] border-stone-200 text-stone-900'
      }`}
    >
      {/* Collapsible Left Thread & Pinned Vault Sidebar */}
      {sidebarOpen && (
        <aside
          className={`w-56 shrink-0 border-r flex flex-col ${
            isDark ? 'bg-[#050507] border-neutral-800' : 'bg-stone-100 border-stone-200'
          }`}
        >
          <div className="p-3 space-y-2 border-b border-neutral-800/40">
            <button
              type="button"
              onClick={() => startNewThread(false)}
              className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                isDark ? 'bg-orange-500 text-neutral-950 hover:bg-orange-400' : 'bg-orange-600 text-white hover:bg-orange-700'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              New Chat
            </button>
            <div className="grid grid-cols-2 gap-1 text-[11px]">
              <button
                type="button"
                onClick={() => setSidebarView('chats')}
                className={`py-1 rounded font-medium cursor-pointer ${
                  sidebarView === 'chats'
                    ? isDark
                      ? 'bg-[#121218] text-orange-300 border border-orange-500/40'
                      : 'bg-white text-stone-900 border border-stone-300'
                    : 'opacity-65'
                }`}
              >
                Chats ({threads.length})
              </button>
              <button
                type="button"
                onClick={() => setSidebarView('vault')}
                className={`py-1 rounded font-medium cursor-pointer ${
                  sidebarView === 'vault'
                    ? isDark
                      ? 'bg-[#121218] text-orange-300 border border-orange-500/40'
                      : 'bg-white text-stone-900 border border-stone-300'
                    : 'opacity-65'
                }`}
              >
                Pinned ({pinnedTurns.length})
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {sidebarView === 'chats' ? (
              sortedThreads.map((th) => {
                const isActive = th.id === activeThread?.id;
                const isBusy = Boolean(loadingThreadIds[th.id]);
                const isSecond = Boolean(splitView && secondaryThread?.id === th.id);
                return (
                  <div
                    key={th.id}
                    className={`group flex items-center justify-between gap-1 px-2 py-2 rounded-lg text-xs cursor-pointer ${
                      isActive
                        ? isDark
                          ? 'bg-orange-500/15 border border-orange-500/40 text-white'
                          : 'bg-white border border-orange-400 text-stone-900'
                        : isSecond
                          ? isDark
                            ? 'bg-neutral-900 border border-neutral-700 text-orange-200'
                            : 'bg-orange-50 border border-orange-200 text-stone-800'
                          : isDark
                            ? 'text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200 border border-transparent'
                            : 'text-stone-600 hover:bg-stone-200/70 border border-transparent'
                    }`}
                    onClick={() => setActiveThreadId(th.id)}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isBusy ? (
                        <Loader2 className="w-3 h-3 shrink-0 animate-spin text-orange-400" />
                      ) : th.pinned ? (
                        <Pin className="w-3 h-3 shrink-0 text-orange-400 fill-orange-400/40" />
                      ) : (
                        <MessageSquare className="w-3 h-3 shrink-0 opacity-70" />
                      )}
                      <span className="truncate">{th.title}</span>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePinThread(th.id);
                        }}
                        title={th.pinned ? 'Unpin chat' : 'Pin chat'}
                        aria-label={th.pinned ? `Unpin ${th.title}` : `Pin ${th.title}`}
                        className={`p-0.5 rounded cursor-pointer transition-opacity ${
                          th.pinned
                            ? 'opacity-100 text-orange-400'
                            : 'opacity-0 group-hover:opacity-100 hover:text-orange-400'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                      {threads.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteThread(th.id);
                          }}
                          aria-label={`Delete ${th.title}`}
                          className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            ) : pinnedTurns.length === 0 ? (
              <div className="p-3 text-[11px] opacity-60 text-center">
                Pin any AI answer to store snippets, formulas &amp; guides in your Vault.
              </div>
            ) : (
              pinnedTurns.map((item) => (
                <button
                  key={item.turn.id}
                  type="button"
                  onClick={() => {
                    setActiveThreadId(item.threadId);
                    setSidebarView('chats');
                  }}
                  className={`w-full text-left p-2 rounded-lg border text-[11px] space-y-0.5 cursor-pointer ${
                    isDark ? 'bg-[#0C0C10] border-neutral-800 hover:border-orange-500/50' : 'bg-white border-stone-200'
                  }`}
                >
                  <div className="font-semibold truncate text-orange-300">{item.threadTitle}</div>
                  <div className="line-clamp-2 opacity-80">{item.turn.text}</div>
                </button>
              ))
            )}
          </div>
        </aside>
      )}

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${isDark ? 'border-neutral-800' : 'border-stone-200'}`}>
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              title={sidebarOpen ? 'Hide chat history' : 'Show chat history'}
              aria-label="Toggle thread sidebar"
              className="p-1.5 rounded-lg hover:bg-neutral-800/40 cursor-pointer shrink-0"
            >
              {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-orange-400 shrink-0" />
                <h2 className="text-sm font-display font-bold truncate">Melord AI Studio</h2>
                {runningCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300 border border-orange-500/30">
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                    {runningCount}
                  </span>
                )}
              </div>
              <p className="text-[11px] opacity-65 truncate">Parallel chats · Pin threads · Code, Vision &amp; SVG</p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleSplitView}
              title={splitView ? 'Single chat view' : 'Open dual chat split view'}
              aria-label={splitView ? 'Close dual chat view' : 'Open dual chat view'}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                splitView
                  ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40'
                  : 'hover:bg-neutral-800/40 text-neutral-400'
              }`}
            >
              <Columns2 className="w-4 h-4" />
            </button>
            {(activeThread?.turns.length ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => startNewThread(false)}
                title="Start new chat thread"
                aria-label="New chat thread"
                className="p-1.5 rounded-lg hover:bg-neutral-800/40 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-orange-400" />
              </button>
            )}
            {!embedded && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Assistant"
                className="p-1.5 rounded-lg hover:bg-neutral-800/40 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Reasoning Mode Pills */}
        <div className={`px-4 py-2 border-b flex flex-wrap items-center gap-1.5 text-[11px] ${isDark ? 'bg-[#09090D] border-neutral-800' : 'bg-stone-100 border-stone-200'}`}>
          {([
            ['fast', 'Fast Chat'],
            ['deep', 'Deep Reasoning'],
            ['vision', 'Vision & Art'],
          ] as const).map(([mId, label]) => (
            <button
              key={mId}
              type="button"
              onClick={() => setMode(mId)}
              className={`px-2.5 py-1 rounded-md border font-semibold cursor-pointer transition-colors ${
                mode === mId
                  ? 'bg-orange-500 text-neutral-950 border-orange-400'
                  : isDark
                    ? 'bg-[#0D0D12] border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    : 'bg-white border-stone-200 text-stone-700'
              }`}
            >
              {label}
            </button>
          ))}
          {activeThreadBusy && !splitView && (
            <span className="ml-auto text-[10px] font-mono text-orange-300 opacity-85">
              Switch chats anytime — runs in background
            </span>
          )}
        </div>

        <div className={`flex-1 flex min-h-0 ${splitView ? 'flex-col md:flex-row' : 'flex-col'}`}>
          {renderChatPane(activeThread, false)}
          {splitView && renderChatPane(secondaryThread, true)}
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return panelBody;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55"
      role="dialog"
      aria-label="Melord AI Assistant"
    >
      {panelBody}
    </div>
  );
};
