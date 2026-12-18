import React, { useMemo, useRef, useState } from 'react';
import { BarChart3, Code2, Cpu, Database, GitBranch, Kanban, Mic, Play, Send, Table2, Volume2 } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';
import { createStarterSqlDatabase, executeSqlStatement } from '../../utils/sqlEngine';
import { evaluateMathExpression } from '../../utils/mathParser';

interface ProWorkspaceToolsSuiteProps {
  preset?: string;
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

export function evaluateSpreadsheetCell(raw: string, cells: Record<string, string>, depth = 0): string {
  const val = (raw ?? '').trim();
  if (!val.startsWith('=')) return val;
  if (depth > 8) return '#CYCLE!';
  const expr = val.slice(1).trim();

  const resolveRange = (a: string, b: string): number[] => {
    const mA = a.match(/^([A-F])([1-8])$/i);
    const mB = b.match(/^([A-F])([1-8])$/i);
    if (!mA || !mB) return [];
    const c1 = mA[1].toUpperCase().charCodeAt(0);
    const r1 = Number(mA[2]);
    const c2 = mB[1].toUpperCase().charCodeAt(0);
    const r2 = Number(mB[2]);
    const nums: number[] = [];
    for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
      for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
        const key = `${String.fromCharCode(c)}${r}`;
        const n = Number(evaluateSpreadsheetCell(cells[key] ?? '', cells, depth + 1));
        if (Number.isFinite(n) && (cells[key] ?? '').trim() !== '') nums.push(n);
      }
    }
    return nums;
  };

  const fnMatch = expr.match(/^(SUM|AVG|MIN|MAX|COUNT)\s*\(\s*([A-F][1-8])\s*:\s*([A-F][1-8])\s*\)$/i);
  if (fnMatch) {
    const fn = fnMatch[1].toUpperCase();
    const nums = resolveRange(fnMatch[2], fnMatch[3]);
    if (fn === 'COUNT') return String(nums.length);
    if (nums.length === 0) return '0';
    if (fn === 'SUM') return String(nums.reduce((a, b) => a + b, 0));
    if (fn === 'AVG') return String(Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100);
    if (fn === 'MIN') return String(Math.min(...nums));
    if (fn === 'MAX') return String(Math.max(...nums));
  }

  // Replace standalone cell refs like A1 with numeric values cleanly
  let cycleDetected = false;
  const substituted = expr.replace(/\b([A-F][1-8])\b/gi, (ref) => {
    const v = evaluateSpreadsheetCell(cells[ref.toUpperCase()] ?? '0', cells, depth + 1);
    if (v === '#CYCLE!') {
      cycleDetected = true;
      return '0';
    }
    const num = Number(v);
    return Number.isFinite(num) ? String(num) : '0';
  });
  if (cycleDetected) return '#CYCLE!';
  const res = evaluateMathExpression(substituted);
  return res.ok && res.value !== undefined ? String(Math.round(res.value * 10000) / 10000) : '#ERR!';
}

export const ProWorkspaceToolsSuite: React.FC<ProWorkspaceToolsSuiteProps> = ({
  preset = 'sql',
  variant,
  onSaveCreation,
}) => {
  const isDark = variant === 'midnight';

  // 1. SQL Playground
  const dbRef = useRef(createStarterSqlDatabase());
  const [sqlText, setSqlText] = useState('SELECT agency, COUNT(*) AS count, SUM(budget_m) AS total_budget FROM missions GROUP BY agency ORDER BY total_budget DESC');
  const sqlRes = useMemo(() => executeSqlStatement(dbRef.current, sqlText), [sqlText]);

  // 2. Spreadsheet
  const [sheetCells, setSheetCells] = useState<Record<string, string>>({
    A1: 'Item', B1: 'Cost', C1: 'Qty', D1: 'Subtotal',
    A2: 'Solar Cell', B2: '45', C2: '4', D2: '=B2*C2',
    A3: 'MCU Board', B3: '18', C3: '6', D3: '=B3*C3',
    A4: 'Battery', B4: '32', C4: '3', D4: '=B4*C4',
    A5: 'TOTAL', D5: '=SUM(D2:D4)',
  });

  // 3. Sandboxed Code Playground
  const [codeHtml, setCodeHtml] = useState(
    `<div style="font-family:system-ui;padding:18px;background:#0f172a;color:#e2e8f0;border-radius:12px">\n  <h2 style="color:#22d3ee;margin-top:0">Live Sandbox Widget</h2>\n  <p id="out">Click the counter button below:</p>\n  <button onclick="inc()" style="padding:8px 14px;background:#22d3ee;border:0;border-radius:6px;font-weight:bold;cursor:pointer">Increment</button>\n</div>\n<script>\n  let n = 0;\n  function inc(){ n++; document.getElementById('out').textContent = 'Clicks: ' + n; }\n</script>`
  );

  // 4. API Tester
  const [apiMethod, setApiMethod] = useState<'GET' | 'POST'>('GET');
  const [apiUrl, setApiUrl] = useState('https://api.frankfurter.app/latest?from=USD&to=EUR');
  const [apiResp, setApiResp] = useState('');

  // 5. Logic Gate Circuit
  const [inA, setInA] = useState(true);
  const [inB, setInB] = useState(false);
  const [gateType, setGateType] = useState<'AND' | 'OR' | 'XOR' | 'NAND'>('XOR');
  const gateOut =
    gateType === 'AND' ? inA && inB : gateType === 'OR' ? inA || inB : gateType === 'XOR' ? inA !== inB : !(inA && inB);

  // 6. Git Visualizer
  const [gitCommits, setGitCommits] = useState<Array<{ id: string; msg: string; branch: string }>>([
    { id: 'c1', msg: 'init project', branch: 'main' },
    { id: 'c2', msg: 'add 3D hero', branch: 'main' },
    { id: 'c3', msg: 'feat: split workspace', branch: 'feature' },
  ]);
  const [gitBranch, setGitBranch] = useState<'main' | 'feature'>('feature');

  // 7. Kanban Board
  const [kanbanCards, setKanbanCards] = useState<Array<{ id: string; title: string; col: 'todo' | 'doing' | 'done' }>>([
    { id: 'k1', title: 'Test Sand Lab Plasma', col: 'todo' },
    { id: 'k2', title: 'Draft Research Essay', col: 'doing' },
    { id: 'k3', title: 'Export .docx Summary', col: 'done' },
  ]);
  const [newTask, setNewTask] = useState('');

  // 8. Data Visualizer
  const [chartInput, setChartInput] = useState('Physics, 42\nGames, 36\nStudio, 28\nLibrary, 51');
  const chartPairs = useMemo(
    () =>
      chartInput
        .split(/\r?\n/)
        .map((line) => line.split(','))
        .filter((p) => p.length >= 2 && Number.isFinite(Number(p[1])))
        .map((p) => ({ label: p[0].trim(), val: Number(p[1]) })),
    [chartInput]
  );

  // 9. Voice & Audio AI Lab (STT + TTS)
  const [ttsInput, setTtsInput] = useState('Welcome to the BoredHumans AI Voice & Audio Laboratory.');
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [sttTranscript, setSttTranscript] = useState('');
  const [sttLoading, setSttLoading] = useState(false);

  const btnCls = `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
    isDark ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-cyan-400' : 'bg-white border-stone-200 text-stone-800 hover:border-rose-400'
  }`;

  if (preset === 'sql') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold"><Database className="w-3.5 h-3.5 text-cyan-400" /> Tables: missions, books</span>
          <div className="flex flex-wrap gap-1.5">
            {[
              'SELECT * FROM missions ORDER BY year DESC',
              'SELECT agency, COUNT(*) AS count, SUM(budget_m) AS total_budget FROM missions GROUP BY agency',
              'SELECT * FROM books WHERE year > 1800',
            ].map((q, i) => (
              <button key={i} type="button" onClick={() => setSqlText(q)} className={btnCls}>Preset {i + 1}</button>
            ))}
          </div>
        </div>
        <textarea rows={3} value={sqlText} onChange={(e) => setSqlText(e.target.value)} className={`w-full p-3 text-xs font-mono rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800 text-cyan-300' : 'bg-white border-stone-300'}`} />
        {!sqlRes.ok ? (
          <div className="text-xs text-red-400">{sqlRes.error}</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-xs text-left">
              <thead className={isDark ? 'bg-slate-900 text-slate-300' : 'bg-stone-100 text-stone-700'}>
                <tr>{sqlRes.columns.map((c) => <th key={c} className="px-3 py-2 font-mono">{c}</th>)}</tr>
              </thead>
              <tbody>
                {sqlRes.rows.map((r, i) => (
                  <tr key={i} className="border-t border-slate-800/40">
                    {sqlRes.columns.map((c) => <td key={c} className="px-3 py-2 font-mono">{String(r[c] ?? '')}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  if (preset === 'spreadsheet') {
    const cols = ['A', 'B', 'C', 'D', 'E', 'F'];
    return (
      <div className="space-y-3">
        <div className="text-xs opacity-80 flex items-center gap-2"><Table2 className="w-3.5 h-3.5 text-cyan-400" /> Supports live formulas: =B2*C2, =SUM(D2:D4), =AVG(...), =MIN(...), =MAX(...), =COUNT(...)</div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs font-mono">
            <thead>
              <tr>
                <th className="w-8 border border-slate-800 p-1 opacity-50">#</th>
                {cols.map((c) => <th key={c} className="border border-slate-800 p-1 bg-slate-900/50">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((r) => (
                <tr key={r}>
                  <td className="border border-slate-800 p-1 text-center opacity-50">{r}</td>
                  {cols.map((c) => {
                    const key = `${c}${r}`;
                    const raw = sheetCells[key] ?? '';
                    const computed = evaluateSpreadsheetCell(raw, sheetCells);
                    return (
                      <td key={key} className="border border-slate-800 p-0">
                        <input
                          type="text"
                          value={raw}
                          onChange={(e) => setSheetCells((prev) => ({ ...prev, [key]: e.target.value }))}
                          title={raw.startsWith('=') ? `Value: ${computed}` : undefined}
                          className={`w-full px-2 py-1.5 bg-transparent outline-none ${raw.startsWith('=') ? 'text-cyan-400 font-bold' : ''}`}
                        />
                        {raw.startsWith('=') && <div className="px-2 pb-1 text-[10px] text-emerald-400">= {computed}</div>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (preset === 'code-playground') {
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="text-xs font-semibold flex items-center gap-1.5"><Code2 className="w-3.5 h-3.5 text-cyan-400" /> HTML / CSS / JS Source (Sandboxed)</div>
          <textarea rows={14} value={codeHtml} onChange={(e) => setCodeHtml(e.target.value)} className={`w-full p-3 text-xs font-mono rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-stone-300'}`} />
        </div>
        <div className="space-y-2">
          <div className="text-xs font-semibold">Live Sandboxed Preview (sandbox="allow-scripts")</div>
          <iframe
            title="Live Code Sandbox Preview"
            sandbox="allow-scripts"
            srcDoc={codeHtml}
            className="w-full h-[300px] rounded-xl border border-slate-800 bg-white"
          />
        </div>
      </div>
    );
  }

  if (preset === 'api-tester') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <select value={apiMethod} onChange={(e) => setApiMethod(e.target.value as 'GET' | 'POST')} className={`px-3 py-2 text-xs font-mono rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'}`}>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
          </select>
          <input type="url" value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} className={`flex-1 min-w-[200px] px-3 py-2 text-xs font-mono rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'}`} />
          <button
            type="button"
            onClick={async () => {
              setApiResp('Sending request...');
              const res = await fetch('/api/proxy/http', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: apiUrl, method: apiMethod }),
              });
              const d = await res.json();
              setApiResp(JSON.stringify(d, null, 2));
            }}
            className={btnCls}
          >
            <Send className="w-3.5 h-3.5" /> Send Request
          </button>
        </div>
        <pre className={`p-3 rounded-xl border text-xs font-mono overflow-x-auto max-h-72 ${isDark ? 'bg-[#0B0D12] border-slate-800 text-emerald-300' : 'bg-stone-50 border-stone-200'}`}>
          {apiResp || 'Click Send Request to inspect status, latency, and JSON body.'}
        </pre>
      </div>
    );
  }

  if (preset === 'logic-circuit') {
    return (
      <div className={`rounded-xl border p-5 space-y-4 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <span className="font-semibold">Gate Type:</span>
          {(['AND', 'OR', 'XOR', 'NAND'] as const).map((g) => (
            <button key={g} type="button" onClick={() => setGateType(g)} className={btnCls}>{g}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6 py-4">
          <div className="space-y-3">
            <button type="button" onClick={() => setInA((v) => !v)} className={`block px-4 py-2 rounded-lg font-mono text-xs font-bold cursor-pointer ${inA ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>Input A = {inA ? '1' : '0'}</button>
            <button type="button" onClick={() => setInB((v) => !v)} className={`block px-4 py-2 rounded-lg font-mono text-xs font-bold cursor-pointer ${inB ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>Input B = {inB ? '1' : '0'}</button>
          </div>
          <div className="px-6 py-5 rounded-xl border-2 border-cyan-500/60 font-mono font-bold text-base">{gateType}</div>
          <div className={`w-16 h-16 rounded-full flex items-center justify-center font-mono font-bold text-sm border-2 ${gateOut ? 'bg-emerald-400 text-slate-950 border-emerald-200 shadow-[0_0_24px_rgba(52,211,153,0.6)]' : 'bg-slate-900 text-slate-500 border-slate-700'}`}>
            LED {gateOut ? 'ON' : 'OFF'}
          </div>
        </div>
      </div>
    );
  }

  if (preset === 'git-viz') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 text-xs">
          <button type="button" onClick={() => setGitBranch(gitBranch === 'main' ? 'feature' : 'main')} className={btnCls}>
            <GitBranch className="w-3.5 h-3.5" /> Active Branch: {gitBranch} (Switch)
          </button>
          <button
            type="button"
            onClick={() => setGitCommits((c) => [...c, { id: `c${c.length + 1}`, msg: `update #${c.length + 1}`, branch: gitBranch }])}
            className={btnCls}
          >
            git commit
          </button>
          <button
            type="button"
            onClick={() => setGitCommits((c) => [...c, { id: `c${c.length + 1}`, msg: 'merge feature -> main', branch: 'main' }])}
            className={btnCls}
          >
            git merge
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl border border-slate-800 bg-[#0B0D12]">
          {gitCommits.map((c, idx) => (
            <div key={c.id} className="flex items-center gap-2">
              <div className={`px-3 py-2 rounded-lg border text-xs font-mono ${c.branch === 'main' ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200' : 'border-amber-400 bg-amber-500/15 text-amber-200'}`}>
                <div>{c.id} ({c.branch})</div>
                <div className="text-[10px] opacity-80">{c.msg}</div>
              </div>
              {idx < gitCommits.length - 1 && <span className="opacity-50">→</span>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (preset === 'kanban') {
    return (
      <div className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTask.trim()) return;
            setKanbanCards((k) => [...k, { id: `k_${Date.now()}`, title: newTask.trim(), col: 'todo' }]);
            setNewTask('');
          }}
          className="flex gap-2"
        >
          <input type="text" value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="New sprint task..." className={`flex-1 px-3 py-2 text-xs rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'}`} />
          <button type="submit" className={btnCls}><Kanban className="w-3.5 h-3.5" /> Add Task</button>
        </form>
        <div className="grid gap-3 md:grid-cols-3">
          {(['todo', 'doing', 'done'] as const).map((col) => (
            <div key={col} className={`rounded-xl border p-3 space-y-2 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
              <div className="text-xs font-bold uppercase opacity-70">{col}</div>
              {kanbanCards.filter((c) => c.col === col).map((card) => (
                <div key={card.id} className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200'}`}>
                  <span>{card.title}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextCol = col === 'todo' ? 'doing' : col === 'doing' ? 'done' : 'todo';
                      setKanbanCards((all) => all.map((x) => (x.id === card.id ? { ...x, col: nextCol } : x)));
                    }}
                    className="text-[11px] text-cyan-400 hover:underline cursor-pointer shrink-0"
                  >
                    Move →
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (preset === 'data-viz') {
    const maxVal = Math.max(1, ...chartPairs.map((p) => p.val));
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="text-xs font-semibold flex items-center gap-1.5"><BarChart3 className="w-3.5 h-3.5 text-cyan-400" /> Paste CSV Pairs (Label, Value)</div>
          <textarea rows={8} value={chartInput} onChange={(e) => setChartInput(e.target.value)} className={`w-full p-3 text-xs font-mono rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'}`} />
        </div>
        <div className={`rounded-xl border p-4 space-y-2.5 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
          <div className="text-xs font-semibold">Live SVG Distribution Chart</div>
          {chartPairs.map((p, idx) => (
            <div key={idx} className="space-y-1 text-xs">
              <div className="flex justify-between font-mono">
                <span>{p.label}</span>
                <span>{p.val}</span>
              </div>
              <div className="h-3 rounded bg-slate-800 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan-400 to-indigo-400" style={{ width: `${(p.val / maxVal) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 9 & 10: Voice & Audio + Transcript Chapters (drag & drop audio/video/text + live mic + chapters)
  const [chapterText, setChapterText] = useState(
    '0:00 Introduction & Demo Setup\n2:15 How to optimize latency in production\n5:40 Live debugging & common pitfalls\n9:10 Final takeaways'
  );
  const [chapterResult, setChapterResult] = useState<{
    transcript?: string;
    summary?: string;
    chapters?: Array<{ timestamp: string; title: string; notes?: string }>;
    quotes?: string[];
  } | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const transcribeUploadedFile = async (file: File, includeChapters: boolean) => {
    setSttLoading(true);
    setSttTranscript('');
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.txt') || lower.endsWith('.srt') || lower.endsWith('.vtt') || lower.endsWith('.md')) {
        const text = await file.text();
        setChapterText(text);
        const res = await fetch('/api/ai/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transcriptText: text, fileName: file.name, includeChapters: true }),
        });
        const d = await res.json();
        setSttTranscript(d.transcript || d.text || text);
        setChapterResult(d);
        onSaveCreation?.(`Transcript: ${file.name}`, (d.transcript || text).slice(0, 140));
        return;
      }

      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let bin = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        bin += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      const b64 = btoa(bin);
      const res = await fetch('/api/ai/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: b64,
          mimeType: file.type || (lower.endsWith('.mp4') ? 'video/mp4' : 'audio/mp3'),
          fileName: file.name,
          includeChapters,
        }),
      });
      const d = (await res.json()) as {
        transcript?: string;
        text?: string;
        summary?: string;
        chapters?: Array<{ timestamp: string; title: string; notes?: string }>;
        quotes?: string[];
        error?: string;
      };
      const cleanTranscript = d.transcript || d.text || '';
      setSttTranscript(cleanTranscript || d.error || 'No speech detected.');
      if (cleanTranscript) {
        setChapterText(cleanTranscript);
        setChapterResult(d);
        onSaveCreation?.(`Transcript: ${file.name}`, cleanTranscript.slice(0, 140));
      }
    } catch (err) {
      setSttTranscript(err instanceof Error ? err.message : 'Transcription error.');
    } finally {
      setSttLoading(false);
    }
  };

  const toggleMicRecording = async (includeChapters: boolean) => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const recordedFile = new File([blob], 'mic-recording.webm', { type: blob.type });
        void transcribeUploadedFile(recordedFile, includeChapters);
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setSttTranscript('Microphone permission was denied or unavailable in this browser.');
    }
  };

  if (preset === 'transcript-chapters') {
    return (
      <div className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDropActive(true);
          }}
          onDragLeave={() => setDropActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDropActive(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void transcribeUploadedFile(f, true);
          }}
          className={`rounded-xl border-2 border-dashed p-5 text-center space-y-2 transition ${
            dropActive
              ? 'border-cyan-400 bg-cyan-500/10'
              : isDark
                ? 'border-slate-700 bg-[#0B0D12]'
                : 'border-stone-300 bg-stone-50'
          }`}
        >
          <input
            ref={uploadInputRef}
            type="file"
            accept="audio/*,video/*,.txt,.srt,.vtt,.md"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void transcribeUploadedFile(f, true);
            }}
            className="hidden"
          />
          <p className="text-xs font-semibold">
            Drag &amp; drop an Audio/Video/Transcript file here (MP3, WAV, M4A, MP4, WebM, SRT, TXT)
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={() => uploadInputRef.current?.click()} className={btnCls}>
              Choose File to Transcribe &amp; Chapterize
            </button>
            <button
              type="button"
              onClick={() => void toggleMicRecording(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                recording ? 'bg-red-600 text-white border-red-500' : btnCls
              }`}
            >
              <Mic className="w-3.5 h-3.5" /> {recording ? 'Stop Recording' : 'Record Voice Note'}
            </button>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="text-xs font-semibold">Transcript or Raw Outline</div>
            <textarea
              rows={8}
              value={chapterText}
              onChange={(e) => setChapterText(e.target.value)}
              className={`w-full p-3 text-xs rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-stone-300'}`}
            />
            <button
              type="button"
              disabled={sttLoading || !chapterText.trim()}
              onClick={async () => {
                setSttLoading(true);
                try {
                  const res = await fetch('/api/ai/transcribe', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ transcriptText: chapterText, includeChapters: true }),
                  });
                  const d = await res.json();
                  setChapterResult(d);
                  setSttTranscript(d.transcript || chapterText);
                } finally {
                  setSttLoading(false);
                }
              }}
              className={btnCls}
            >
              {sttLoading ? 'Processing...' : 'Generate Chapters, Summary & Quotes'}
            </button>
          </div>

          <div className={`rounded-xl border p-4 space-y-3 text-xs ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
            <div className="font-semibold">Chapters &amp; Summary</div>
            {sttLoading ? (
              <div className="opacity-70">Analyzing audio / transcript with AI...</div>
            ) : chapterResult ? (
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {chapterResult.summary && <p className="leading-relaxed opacity-90">{chapterResult.summary}</p>}
                {chapterResult.chapters && chapterResult.chapters.length > 0 && (
                  <div className="space-y-1.5">
                    {chapterResult.chapters.map((ch, idx) => (
                      <div key={idx} className="p-2 rounded border border-slate-800/40">
                        <span className="font-mono font-bold text-cyan-400 mr-2">{ch.timestamp}</span>
                        <span className="font-semibold">{ch.title}</span>
                        {ch.notes && <div className="text-[11px] opacity-75 mt-0.5">{ch.notes}</div>}
                      </div>
                    ))}
                  </div>
                )}
                {chapterResult.quotes && chapterResult.quotes.length > 0 && (
                  <div>
                    <div className="font-bold text-[11px] uppercase opacity-65 mb-1">Key Quotes</div>
                    <ul className="list-disc pl-4 space-y-1 opacity-85">
                      {chapterResult.quotes.map((q, idx) => (
                        <li key={idx}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="opacity-65">Upload a file or click Generate Chapters to see structured timestamps, quotes, and summary.</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Default: voice-audio (Gemini TTS + File/Mic Audio Transcription)
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className={`rounded-xl border p-4 space-y-3 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
        <div className="text-xs font-semibold flex items-center gap-1.5"><Volume2 className="w-3.5 h-3.5 text-cyan-400" /> Neural Text-to-Speech Studio</div>
        <textarea rows={4} value={ttsInput} onChange={(e) => setTtsInput(e.target.value)} className={`w-full p-3 text-xs rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'}`} />
        <button
          type="button"
          disabled={ttsPlaying}
          onClick={async () => {
            setTtsPlaying(true);
            try {
              const res = await fetch('/api/ai/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: ttsInput, voice: 'Kore' }),
              });
              const d = (await res.json()) as { audioBase64?: string; mimeType?: string };
              if (d.audioBase64) new Audio(`data:${d.mimeType || 'audio/wav'};base64,${d.audioBase64}`).play().catch(() => {});
            } finally {
              setTtsPlaying(false);
            }
          }}
          className={btnCls}
        >
          <Play className="w-3.5 h-3.5" /> {ttsPlaying ? 'Synthesizing...' : 'Generate & Play Speech'}
        </button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDropActive(true);
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDropActive(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void transcribeUploadedFile(f, true);
        }}
        className={`rounded-xl border p-4 space-y-3 ${dropActive ? 'border-cyan-400 bg-cyan-500/10' : isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}
      >
        <div className="text-xs font-semibold flex items-center gap-1.5"><Mic className="w-3.5 h-3.5 text-cyan-400" /> Drop / Upload Audio, Video, or Record Live</div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={uploadInputRef}
            type="file"
            accept="audio/*,video/*,.txt,.srt,.vtt"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void transcribeUploadedFile(f, true);
            }}
            className="hidden"
          />
          <button type="button" onClick={() => uploadInputRef.current?.click()} className={btnCls}>
            Upload File (MP3/WAV/M4A/MP4)
          </button>
          <button
            type="button"
            onClick={() => void toggleMicRecording(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              recording ? 'bg-red-600 text-white border-red-500' : btnCls
            }`}
          >
            <Mic className="w-3.5 h-3.5" /> {recording ? 'Stop Recording' : 'Record Mic'}
          </button>
        </div>
        <div className="p-3 rounded-lg border border-slate-800 text-xs min-h-[110px] whitespace-pre-wrap max-h-60 overflow-y-auto">
          {sttLoading ? 'Transcribing audio with Gemini...' : sttTranscript || 'Drop a file here or click Upload File / Record Mic to transcribe accurately.'}
        </div>
      </div>
    </div>
  );
};
