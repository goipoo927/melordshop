import React, { useMemo, useState } from 'react';
import { Copy, Check, RefreshCw } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface DevToolsSuiteProps {
  preset?: string;
  variant: VariantId;
}

export const DevToolsSuite: React.FC<DevToolsSuiteProps> = ({ preset = 'json', variant }) => {
  const isDark = variant === 'midnight';
  const [copied, setCopied] = useState(false);

  // JSON
  const [jsonIn, setJsonIn] = useState('{"platform":"BoredHumans 2.0","tools":106,"status":"ready"}');
  // Regex
  const [regexPat, setRegexPat] = useState('\\b[A-Z][a-z]+\\b');
  const [regexFlags, setRegexFlags] = useState('g');
  const [regexSample, setRegexSample] = useState('BoredHumans 2.0 runs Falling Sand and Picture Studio cleanly.');
  // Encode / Hash
  const [encodeIn, setEncodeIn] = useState('BoredHumans 2.0');
  const [shaHash, setShaHash] = useState('');
  // Diff
  const [diffA, setDiffA] = useState('Line 1: Alpha\nLine 2: Beta\nLine 3: Gamma');
  const [diffB, setDiffB] = useState('Line 1: Alpha\nLine 2: Beta Updated\nLine 3: Gamma\nLine 4: Delta');
  // Markdown
  const [mdText, setMdText] = useState('# Playground Notes\n\n- Built with React & Vite\n- Safe client-side rendering\n- **Zero external tracking**');
  // UUID & Password
  const [uuids, setUuids] = useState<string[]>(() => Array.from({ length: 5 }, () => crypto.randomUUID()));
  const [pwdLen, setPwdLen] = useState(18);
  const [pwdOut, setPwdOut] = useState('');

  const copyVal = (txt: string) => {
    navigator.clipboard?.writeText(txt).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const jsonParsed = useMemo(() => {
    try {
      const obj = JSON.parse(jsonIn);
      return { ok: true as const, formatted: JSON.stringify(obj, null, 2), minified: JSON.stringify(obj) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Invalid JSON' };
    }
  }, [jsonIn]);

  const regexMatches = useMemo(() => {
    try {
      const re = new RegExp(regexPat, regexFlags);
      return { ok: true as const, matches: Array.from(regexSample.matchAll(re)).map((m) => m[0]) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Invalid regex' };
    }
  }, [regexPat, regexFlags, regexSample]);

  const computeSha = async (txt: string) => {
    const bytes = new TextEncoder().encode(txt);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    setShaHash(hex);
  };

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
    const arr = new Uint32Array(pwdLen);
    crypto.getRandomValues(arr);
    setPwdOut(Array.from(arr, (n) => chars[n % chars.length]).join(''));
  };

  const boxCls = `w-full px-3.5 py-2.5 text-xs font-mono rounded-lg border outline-none ${
    isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-stone-300 text-stone-900'
  }`;
  const btnCls = `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
    isDark ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-cyan-400' : 'bg-white border-stone-200 text-stone-800 hover:border-rose-400'
  }`;

  if (preset === 'regex') {
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_100px]">
          <input value={regexPat} onChange={(e) => setRegexPat(e.target.value)} placeholder="Pattern" className={boxCls} />
          <input value={regexFlags} onChange={(e) => setRegexFlags(e.target.value)} placeholder="Flags" className={boxCls} />
        </div>
        <textarea rows={4} value={regexSample} onChange={(e) => setRegexSample(e.target.value)} className={boxCls} />
        {regexMatches.ok ? (
          <div className={`rounded-xl border p-4 text-xs space-y-2 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
            <div className="font-semibold">Matches Found: {regexMatches.matches.length}</div>
            <div className="flex flex-wrap gap-1.5 font-mono">
              {regexMatches.matches.map((m, i) => (
                <span key={i} className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300">{m}</span>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-xs text-red-400">{regexMatches.error}</div>
        )}
      </div>
    );
  }

  if (preset === 'encode') {
    const b64 = (() => {
      try {
        return btoa(unescape(encodeURIComponent(encodeIn)));
      } catch {
        return 'Error';
      }
    })();
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={3} value={encodeIn} onChange={(e) => setEncodeIn(e.target.value)} className={boxCls} />
        <div className="grid gap-3 md:grid-cols-2">
          <div className={`rounded-xl border p-3 space-y-1 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
            <div className="font-semibold">Base64</div>
            <div className="font-mono break-all opacity-85">{b64}</div>
          </div>
          <div className={`rounded-xl border p-3 space-y-1 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
            <div className="font-semibold">URL Encoded</div>
            <div className="font-mono break-all opacity-85">{encodeURIComponent(encodeIn)}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => computeSha(encodeIn)} className={btnCls}>
            Compute WebCrypto SHA-256
          </button>
          {shaHash && <span className="font-mono break-all text-[11px]">{shaHash}</span>}
        </div>
      </div>
    );
  }

  if (preset === 'diff') {
    const linesA = diffA.split('\n');
    const linesB = diffB.split('\n');
    const maxLen = Math.max(linesA.length, linesB.length);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 md:grid-cols-2">
          <textarea rows={6} value={diffA} onChange={(e) => setDiffA(e.target.value)} className={boxCls} aria-label="Original text" />
          <textarea rows={6} value={diffB} onChange={(e) => setDiffB(e.target.value)} className={boxCls} aria-label="Modified text" />
        </div>
        <div className={`rounded-xl border p-3 font-mono space-y-1 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
          {Array.from({ length: maxLen }, (_, i) => {
            const a = linesA[i];
            const b = linesB[i];
            if (a === b) return <div key={i} className="opacity-70">  {a}</div>;
            return (
              <div key={i} className="space-y-0.5">
                {a !== undefined && <div className="text-red-400">- {a}</div>}
                {b !== undefined && <div className="text-emerald-400">+ {b}</div>}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (preset === 'markdown') {
    const lines = mdText.split('\n');
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <textarea rows={10} value={mdText} onChange={(e) => setMdText(e.target.value)} className={boxCls} />
        <div className={`rounded-xl border p-4 space-y-2 text-sm ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
          {lines.map((ln, idx) => {
            if (ln.startsWith('# ')) return <h3 key={idx} className="text-lg font-display font-bold">{ln.slice(2)}</h3>;
            if (ln.startsWith('## ')) return <h4 key={idx} className="text-base font-semibold">{ln.slice(3)}</h4>;
            if (ln.startsWith('- ')) return <div key={idx}>• {ln.slice(2)}</div>;
            return <p key={idx} className="text-xs leading-relaxed opacity-90">{ln}</p>;
          })}
        </div>
      </div>
    );
  }

  if (preset === 'uuid') {
    return (
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUuids(Array.from({ length: 5 }, () => crypto.randomUUID()))}
            className={btnCls}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Generate 5 UUIDs
          </button>
          <button type="button" onClick={() => copyVal(uuids.join('\n'))} className={btnCls}>
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            Copy All
          </button>
        </div>
        <div className={`rounded-xl border p-3 font-mono space-y-1 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
          {uuids.map((u) => <div key={u}>{u}</div>)}
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <label className="flex items-center gap-2">
            <span>Password Length ({pwdLen})</span>
            <input type="range" min={10} max={36} value={pwdLen} onChange={(e) => setPwdLen(Number(e.target.value))} />
          </label>
          <button type="button" onClick={generatePassword} className={btnCls}>
            Generate CSPRNG Password
          </button>
          {pwdOut && <code className="font-mono px-2.5 py-1 rounded bg-cyan-500/15 text-cyan-300">{pwdOut}</code>}
        </div>
      </div>
    );
  }

  // Default: JSON Formatter
  return (
    <div className="space-y-4">
      <textarea rows={5} value={jsonIn} onChange={(e) => setJsonIn(e.target.value)} className={boxCls} aria-label="Raw JSON input" />
      {jsonParsed.ok ? (
        <div className="space-y-2">
          <div className="flex gap-2">
            <button type="button" onClick={() => setJsonIn(jsonParsed.formatted)} className={btnCls}>Prettify</button>
            <button type="button" onClick={() => setJsonIn(jsonParsed.minified)} className={btnCls}>Minify</button>
            <button type="button" onClick={() => copyVal(jsonParsed.formatted)} className={btnCls}>
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              Copy JSON
            </button>
          </div>
          <pre className={`rounded-xl border p-4 text-xs font-mono overflow-x-auto ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
            {jsonParsed.formatted}
          </pre>
        </div>
      ) : (
        <div role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          Syntax Error: {jsonParsed.error}
        </div>
      )}
    </div>
  );
};
