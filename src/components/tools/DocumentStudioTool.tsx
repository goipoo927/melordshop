import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  Download,
  FileText,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Printer,
  Redo2,
  Replace,
  ShieldCheck,
  Sparkles,
  Underline,
  Undo2,
  Wand2,
} from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';
import type { WorkspaceHandoffPayload } from './DynamicAiTool';

interface DocumentStudioToolProps {
  variant: VariantId;
  initialHandoff?: WorkspaceHandoffPayload | null;
  onSaveCreation?: (title: string, summary: string) => void;
}

interface ProofreadIssue {
  original: string;
  suggestion: string;
  reason: string;
  type: string;
}

const DOC_STORAGE_KEY = 'boredhumans_doc_studio_v2';

type PageSizeMode = 'compact' | 'a4' | 'wide' | 'full';

const PAGE_WIDTH_MAP: Record<PageSizeMode, string> = {
  compact: 'max-w-[600px]',
  a4: 'max-w-[780px]',
  wide: 'max-w-[1020px]',
  full: 'max-w-full',
};

const FONT_FAMILIES = [
  { label: 'Calibri / Sans', value: '"Plus Jakarta Sans", Arial, sans-serif' },
  { label: 'Georgia Serif', value: 'Georgia, serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Arial Clean', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Mono Code', value: '"JetBrains Mono", monospace' },
];

const FONT_SIZES = ['13px', '15px', '17px', '20px', '24px', '28px'];

async function buildDocxBlob(title: string, plainText: string): Promise<Blob> {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const paragraphs = [title, ...plainText.split(/\r?\n/)].map(
    (line) => `<w:p><w:r><w:t xml:space="preserve">${esc(line)}</w:t></w:r></w:p>`
  );

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphs.join('\n    ')}
    <w:sectPr><w:pgSz w:w="12240" w:h="15840"/></w:sectPr>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const zip = new JSZip();
  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', relsXml);
  zip.file('word/document.xml', documentXml);
  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export const DocumentStudioTool: React.FC<DocumentStudioToolProps> = ({
  initialHandoff,
  onSaveCreation,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const autoProofTimerRef = useRef<number | null>(null);

  const [docTitle, setDocTitle] = useState('Untitled Project Brief');
  const [wordStats, setWordStats] = useState({ words: 0, chars: 0 });
  const [fontFamily, setFontFamily] = useState(FONT_FAMILIES[0].value);
  const [fontSize, setFontSize] = useState('15px');
  const [textColor, setTextColor] = useState('#111827');
  const [highlightColor, setHighlightColor] = useState('#FEF08A');
  const [pageSize, setPageSize] = useState<PageSizeMode>('a4');
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [showFind, setShowFind] = useState(false);

  // AI Co-Writer & Proofread toggle
  const [aiProofEnabled, setAiProofEnabled] = useState(true);
  const [proofBusy, setProofBusy] = useState(false);
  const [proofSummary, setProofSummary] = useState<string | null>(null);
  const [proofCorrected, setProofCorrected] = useState('');
  const [proofIssues, setProofIssues] = useState<ProofreadIssue[]>([]);
  const [proofError, setProofError] = useState<string | null>(null);

  const [aiPrompt, setAiPrompt] = useState('Expand this document with clear structured recommendations');
  const [aiBusy, setAiBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const recomputeStats = (scheduleProofread = false) => {
    const txt = editorRef.current?.innerText ?? '';
    const trimmed = txt.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    setWordStats({ words, chars: txt.length });
    try {
      localStorage.setItem(
        DOC_STORAGE_KEY,
        JSON.stringify({ title: docTitle, html: editorRef.current?.innerHTML ?? '' })
      );
    } catch {
      // ignore storage quota errors
    }

    if (scheduleProofread && aiProofEnabled && trimmed.length >= 12) {
      if (autoProofTimerRef.current) window.clearTimeout(autoProofTimerRef.current);
      autoProofTimerRef.current = window.setTimeout(() => {
        runProofreadCheck(true);
      }, 2600);
    }
  };

  useEffect(() => {
    return () => {
      if (autoProofTimerRef.current) window.clearTimeout(autoProofTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (initialHandoff?.text) {
      setDocTitle(initialHandoff.title || 'Imported Draft');
      el.innerHTML = initialHandoff.text
        .split(/\r?\n/)
        .map((line) => `<p>${escapeHtml(line)}</p>`)
        .join('');
      recomputeStats(false);
      return;
    }
    try {
      const raw = localStorage.getItem(DOC_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { title?: string; html?: string };
        if (parsed.title) setDocTitle(parsed.title);
        if (parsed.html) {
          el.innerHTML = parsed.html;
          recomputeStats(false);
          return;
        }
      }
    } catch {
      // ignore
    }
    el.innerHTML =
      '<h2>Executive Summary</h2><p>Start typing, highlighting, formatting, or importing research from the Global Library. Export directly to Microsoft Word (.docx), HTML, Markdown, or Print/PDF.</p><ul><li>Use ribbon controls for font, size, text color, highlight color, lists, and page width.</li><li>Toggle AI Auto-Fix ON to catch spelling and grammar slips as you write, or ask AI Co-Write to expand sections.</li></ul>';
    recomputeStats(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialHandoff]);

  const execCmd = (cmd: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    recomputeStats(false);
  };

  const applyFontFamily = (fam: string) => {
    setFontFamily(fam);
    execCmd('fontName', fam.split(',')[0].replace(/"/g, ''));
  };

  const applyFontSize = (sz: string) => {
    setFontSize(sz);
    const sizeIdx =
      sz === '13px' ? '2' : sz === '15px' ? '3' : sz === '17px' ? '4' : sz === '20px' ? '5' : sz === '24px' ? '6' : '7';
    execCmd('fontSize', sizeIdx);
  };

  const handleFindReplaceAll = () => {
    if (!findText || !editorRef.current) return;
    const html = editorRef.current.innerHTML;
    const safeFind = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    editorRef.current.innerHTML = html.replace(new RegExp(safeFind, 'g'), escapeHtml(replaceText));
    recomputeStats(false);
    setStatusNotice(`Replaced occurrences of "${findText}".`);
  };

  const runProofreadCheck = async (silent = false) => {
    const currentText = (editorRef.current?.innerText ?? '').trim();
    if (!currentText || proofBusy) return;
    if (!silent) {
      setProofError(null);
      setStatusError(null);
    }
    setProofBusy(true);
    try {
      const res = await fetch('/api/ai/proofread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: currentText,
          mode: 'spelling-grammar-clarity',
        }),
      });
      const data = (await res.json()) as {
        correctedText?: string;
        summary?: string;
        issues?: ProofreadIssue[];
        error?: string;
      };
      if (!res.ok || !data.correctedText) {
        if (!silent) setProofError(data.error || 'Could not run spelling & grammar check.');
        return;
      }
      setProofCorrected(data.correctedText);
      setProofSummary(data.summary || 'Review completed.');
      setProofIssues(Array.isArray(data.issues) ? data.issues : []);
    } catch {
      if (!silent) setProofError('Network timeout while checking spelling & grammar.');
    } finally {
      setProofBusy(false);
    }
  };

  const applySingleFix = (issue: ProofreadIssue) => {
    const el = editorRef.current;
    if (!el || !issue.original) return;
    const safeRegex = new RegExp(issue.original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    el.innerHTML = el.innerHTML.replace(safeRegex, escapeHtml(issue.suggestion));
    setProofIssues((prev) => prev.filter((item) => item.original !== issue.original));
    recomputeStats(false);
    setStatusNotice(`Fixed "${issue.original}" → "${issue.suggestion}".`);
  };

  const applyAllProofFixes = () => {
    const el = editorRef.current;
    if (!el || !proofCorrected) return;
    el.innerHTML = proofCorrected
      .split(/\n+/)
      .filter((line) => line.trim())
      .map((line) => `<p>${escapeHtml(line)}</p>`)
      .join('');
    setProofIssues([]);
    recomputeStats(false);
    setStatusNotice('Applied all AI spelling and grammar fixes to your document.');
  };

  const handleAiCoWrite = async () => {
    if (aiBusy) return;
    setAiBusy(true);
    setStatusNotice(null);
    setStatusError(null);
    try {
      const currentText = editorRef.current?.innerText ?? '';
      const res = await fetch('/api/ai/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolTitle: `Word Document Studio (${docTitle})`,
          category: 'AI Writing',
          promptGuidance: aiPrompt || 'Expand and polish the document with structured, high-clarity prose.',
          userInput: (currentText.slice(0, 3500) || docTitle).trim(),
        }),
      });
      const data = (await res.json()) as {
        headline?: string;
        summary?: string;
        sections?: Array<{ title: string; items: string[] }>;
        actionTip?: string;
        error?: string;
      };
      if (!res.ok || !data.headline) {
        throw new Error(data.error || 'Could not generate AI continuation.');
      }

      if (editorRef.current) {
        const blocks: string[] = [];
        blocks.push(`<h3>${escapeHtml(data.headline)}</h3>`);
        if (data.summary) blocks.push(`<p>${escapeHtml(data.summary)}</p>`);
        for (const sec of data.sections ?? []) {
          blocks.push(`<h4>${escapeHtml(sec.title)}</h4><ul>${sec.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul>`);
        }
        if (data.actionTip) {
          blocks.push(`<p><strong>Editorial Note:</strong> ${escapeHtml(data.actionTip)}</p>`);
        }
        editorRef.current.innerHTML += `<hr/>${blocks.join('')}`;
        recomputeStats(false);
        setStatusNotice('Appended structured AI draft into your document.');
      }
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'AI Co-Write request failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const rBtn =
    'p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700 transition-colors cursor-pointer';

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-300 bg-[#E5E7EB] text-slate-900 shadow-lg">
      {/* Authentic Word Title & Export Header Bar */}
      <div className="bg-[#2563EB] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-[220px]">
          <div className="w-7 h-7 rounded bg-white/15 flex items-center justify-center font-bold text-sm">W</div>
          <input
            type="text"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            aria-label="Document Title"
            className="flex-1 max-w-md px-2.5 py-1 text-sm font-semibold rounded bg-white/15 border border-white/25 text-white placeholder:text-blue-100 outline-none focus:bg-white focus:text-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={async () => {
              const blob = await buildDocxBlob(docTitle, editorRef.current?.innerText ?? '');
              downloadBlob(blob, `${docTitle.replace(/[^a-z0-9-_]+/gi, '_')}.docx`);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold rounded bg-white text-blue-700 hover:bg-blue-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export .docx
          </button>
          <button
            type="button"
            onClick={() => {
              const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(docTitle)}</title></head><body><h1>${escapeHtml(docTitle)}</h1>${editorRef.current?.innerHTML ?? ''}</body></html>`;
              downloadBlob(new Blob([html], { type: 'text/html' }), `${docTitle.replace(/[^a-z0-9-_]+/gi, '_')}.html`);
            }}
            className="px-2.5 py-1.5 rounded bg-blue-700/70 hover:bg-blue-800 text-white border border-white/20 cursor-pointer"
          >
            .HTML
          </button>
          <button
            type="button"
            onClick={() => {
              const txt = `# ${docTitle}\n\n${editorRef.current?.innerText ?? ''}`;
              downloadBlob(new Blob([txt], { type: 'text/markdown' }), `${docTitle.replace(/[^a-z0-9-_]+/gi, '_')}.md`);
            }}
            className="px-2.5 py-1.5 rounded bg-blue-700/70 hover:bg-blue-800 text-white border border-white/20 cursor-pointer"
          >
            .MD
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-blue-700/70 hover:bg-blue-800 text-white border border-white/20 cursor-pointer"
            aria-label="Print / Save PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            PDF
          </button>
        </div>
      </div>

      {/* Office-Style Formatting Ribbon */}
      <div className="bg-[#F3F4F6] border-b border-slate-300 px-3 py-2 flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-1 pr-2 border-r border-slate-300">
          <button type="button" onClick={() => execCmd('undo')} className={rBtn} aria-label="Undo"><Undo2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => execCmd('redo')} className={rBtn} aria-label="Redo"><Redo2 className="w-3.5 h-3.5" /></button>
        </div>

        {/* Font Family & Size */}
        <div className="flex items-center gap-1.5 pr-2 border-r border-slate-300">
          <select
            aria-label="Font family"
            value={fontFamily}
            onChange={(e) => applyFontFamily(e.target.value)}
            className="px-2 py-1 text-xs rounded border border-slate-300 bg-white text-slate-800 outline-none"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.label} value={f.value}>{f.label}</option>
            ))}
          </select>
          <select
            aria-label="Font size"
            value={fontSize}
            onChange={(e) => applyFontSize(e.target.value)}
            className="px-2 py-1 text-xs rounded border border-slate-300 bg-white text-slate-800 font-mono outline-none"
          >
            {FONT_SIZES.map((sz) => (
              <option key={sz} value={sz}>{sz}</option>
            ))}
          </select>
        </div>

        {/* Text Formatting & Colors */}
        <div className="flex items-center gap-1 pr-2 border-r border-slate-300">
          <button type="button" onClick={() => execCmd('bold')} className={rBtn} aria-label="Bold"><Bold className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => execCmd('italic')} className={rBtn} aria-label="Italic"><Italic className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => execCmd('underline')} className={rBtn} aria-label="Underline"><Underline className="w-3.5 h-3.5" /></button>

          <label className="inline-flex items-center gap-1 px-1.5 py-1 rounded border border-slate-300 bg-white text-[11px] text-slate-700 cursor-pointer" title="Text color">
            <span className="font-bold" style={{ color: textColor }}>A</span>
            <input
              type="color"
              aria-label="Text color"
              value={textColor}
              onChange={(e) => {
                setTextColor(e.target.value);
                execCmd('foreColor', e.target.value);
              }}
              className="w-4 h-4 p-0 border-0 cursor-pointer"
            />
          </label>

          <label className="inline-flex items-center gap-1 px-1.5 py-1 rounded border border-slate-300 bg-white text-[11px] text-slate-700 cursor-pointer" title="Highlight color">
            <Highlighter className="w-3.5 h-3.5 text-amber-600" />
            <input
              type="color"
              aria-label="Highlight color"
              value={highlightColor}
              onChange={(e) => {
                setHighlightColor(e.target.value);
                execCmd('hiliteColor', e.target.value);
              }}
              className="w-4 h-4 p-0 border-0 cursor-pointer"
            />
          </label>
        </div>

        {/* Structure & Alignment */}
        <div className="flex items-center gap-1 pr-2 border-r border-slate-300">
          <button type="button" onClick={() => execCmd('formatBlock', '<h1>')} className={`${rBtn} px-2 font-bold text-[11px]`}>H1</button>
          <button type="button" onClick={() => execCmd('formatBlock', '<h2>')} className={`${rBtn} px-2 font-bold text-[11px]`}>H2</button>
          <button type="button" onClick={() => execCmd('formatBlock', '<p>')} className={`${rBtn} px-2 text-[11px]`}>Body</button>
          <button type="button" onClick={() => execCmd('insertUnorderedList')} className={rBtn} aria-label="Bullet list"><List className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => execCmd('insertOrderedList')} className={rBtn} aria-label="Numbered list"><ListOrdered className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => execCmd('justifyLeft')} className={rBtn} aria-label="Align Left"><AlignLeft className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => execCmd('justifyCenter')} className={rBtn} aria-label="Align Center"><AlignCenter className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => execCmd('justifyRight')} className={rBtn} aria-label="Align Right"><AlignRight className="w-3.5 h-3.5" /></button>
        </div>

        {/* Page / Pad Size Switcher */}
        <div className="flex items-center gap-1 pr-2 border-r border-slate-300 text-[11px]">
          <span className="text-slate-500 font-medium px-1">Page:</span>
          {(['compact', 'a4', 'wide', 'full'] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setPageSize(sz)}
              className={`px-2 py-1 rounded capitalize cursor-pointer font-medium ${
                pageSize === sz ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {sz === 'a4' ? 'A4' : sz}
            </button>
          ))}
        </div>

        <button type="button" onClick={() => setShowFind((f) => !f)} className={`${rBtn} px-2 inline-flex items-center gap-1`}>
          <Replace className="w-3.5 h-3.5" /> Find/Replace
        </button>

        {/* AI Spelling & Grammar Auto-Fix Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={aiProofEnabled}
          onClick={() => {
            const next = !aiProofEnabled;
            setAiProofEnabled(next);
            if (!next) {
              setProofIssues([]);
              setProofSummary(null);
            }
          }}
          className={`ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
            aiProofEnabled
              ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
              : 'bg-slate-200 border-slate-300 text-slate-600'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          AI Auto-Fix: {aiProofEnabled ? 'ON' : 'OFF'}
        </button>
      </div>

      {showFind && (
        <div className="bg-[#F9FAFB] border-b border-slate-300 px-4 py-2 flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            placeholder="Find text..."
            className="px-2.5 py-1.5 rounded border border-slate-300 bg-white text-slate-900"
          />
          <input
            type="text"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder="Replace with..."
            className="px-2.5 py-1.5 rounded border border-slate-300 bg-white text-slate-900"
          />
          <button type="button" onClick={handleFindReplaceAll} className="px-3 py-1.5 rounded bg-blue-600 text-white font-medium cursor-pointer">
            Replace All
          </button>
        </div>
      )}

      {/* Word Desk + Crisp Paper Page */}
      <div className="p-4 sm:p-8 bg-[#E5E7EB] min-h-[420px] max-h-[620px] overflow-y-auto">
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={() => recomputeStats(true)}
          aria-label="Rich Document Editor"
          style={{ fontFamily, fontSize }}
          className={`mx-auto ${PAGE_WIDTH_MAP[pageSize]} min-h-[460px] rounded-sm border border-slate-300 bg-white text-slate-900 p-8 sm:p-12 shadow-md outline-none prose prose-sm max-w-none leading-relaxed transition-all`}
        />
      </div>

      {/* AI Co-Writer + Live Proofread Assistant Strip */}
      <div className="bg-[#F3F4F6] border-t border-slate-300 px-4 py-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span className="font-mono tabular-nums">
            {wordStats.words} words · {wordStats.chars} chars · Auto-saved locally
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {aiProofEnabled && (
              <button
                type="button"
                disabled={proofBusy}
                onClick={() => runProofreadCheck(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
              >
                <Wand2 className="w-3.5 h-3.5" />
                {proofBusy ? 'Checking Spelling...' : 'Check & Fix Spelling'}
              </button>
            )}
            {onSaveCreation && (
              <button
                type="button"
                onClick={() => onSaveCreation(docTitle, (editorRef.current?.innerText ?? '').slice(0, 400))}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded border border-slate-300 bg-white text-slate-800 hover:border-blue-500 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                Save to Vault
              </button>
            )}
          </div>
        </div>

        {/* Proofread Issues Drawer (when AI Auto-Fix ON) */}
        {aiProofEnabled && (proofIssues.length > 0 || proofSummary || proofError) && (
          <div className="rounded-xl border border-slate-300 bg-white p-3 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-800">
                {proofError ? proofError : proofSummary || 'AI Proofreader Report'}
              </span>
              {proofCorrected && proofIssues.length > 0 && (
                <button
                  type="button"
                  onClick={applyAllProofFixes}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Apply All Fixes ({proofIssues.length})
                </button>
              )}
            </div>
            {proofIssues.length > 0 && (
              <div className="grid gap-1.5 sm:grid-cols-2">
                {proofIssues.slice(0, 6).map((issue, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 p-2 rounded border border-amber-200 bg-amber-50/70">
                    <div className="min-w-0">
                      <div>
                        <span className="line-through text-rose-700">{issue.original}</span>{' '}
                        → <span className="font-semibold text-emerald-800">{issue.suggestion}</span>
                      </div>
                      <div className="text-[11px] text-slate-600 truncate">{issue.reason}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => applySingleFix(issue)}
                      className="px-2 py-1 rounded bg-white border border-amber-300 text-[11px] font-semibold text-slate-800 hover:bg-emerald-600 hover:text-white shrink-0 cursor-pointer"
                    >
                      Fix
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Tell AI Co-Writer what section to draft or expand..."
            className="flex-1 min-w-[220px] px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 outline-none focus:border-blue-500"
          />
          <button
            type="button"
            disabled={aiBusy}
            onClick={handleAiCoWrite}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#2563EB] text-white hover:bg-blue-700 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {aiBusy ? 'Drafting...' : 'AI Co-Write & Append'}
          </button>
        </div>

        {statusNotice && <div className="text-xs font-medium text-emerald-700">{statusNotice}</div>}
        {statusError && <div className="text-xs font-medium text-rose-700">{statusError}</div>}
      </div>
    </div>
  );
};
