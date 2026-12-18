import React, { useMemo, useRef, useState } from 'react';
import { Calculator, Compass, Loader2, Plus, RotateCcw, Sparkles, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface MathGraphingStudioToolProps {
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

interface PlotFunction {
  id: string;
  expr: string;
  color: string;
  visible: boolean;
}

const FUNC_COLORS = ['#22d3ee', '#f59e0b', '#fb7185', '#10b981', '#a855f7'];

function compileSafeMathExpr(raw: string): ((x: number) => number) | null {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/^y\s*=\s*/i, '')
    .replace(/\^/g, '**')
    .replace(/\bpi\b/g, 'Math.PI')
    .replace(/\be\b/g, 'Math.E')
    .replace(/\b(sin|cos|tan|abs|sqrt|log|exp|floor|ceil|round)\b/g, 'Math.$1');

  if (!clean || /[^0-9x+\-*/().,% \tMathPIEsincoabqrglpfud]/i.test(clean)) return null;
  try {
    const fn = new Function('x', `"use strict"; return (${clean});`) as (x: number) => number;
    void fn(1);
    return fn;
  } catch {
    return null;
  }
}

export const MathGraphingStudioTool: React.FC<MathGraphingStudioToolProps> = ({ variant, onSaveCreation }) => {
  const isDark = variant === 'midnight';
  const [tab, setTab] = useState<'grapher' | 'solver' | 'unit-circle'>('grapher');

  // Interactive Multi-Function Plotter state
  const [funcs, setFuncs] = useState<PlotFunction[]>([
    { id: 'f1', expr: 'sin(x) + 0.25*x', color: '#22d3ee', visible: true },
    { id: 'f2', expr: '0.2*x^2 - 2', color: '#f59e0b', visible: true },
  ]);
  const [xRange, setXRange] = useState(8);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [hoverX, setHoverX] = useState<number | null>(1.5);
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; px: number; py: number }>({
    active: false,
    sx: 0,
    sy: 0,
    px: 0,
    py: 0,
  });

  // Unit Circle angle
  const [angleDeg, setAngleDeg] = useState(45);

  // Step-by-Step AI + Algebraic Solver
  const [problem, setProblem] = useState('Solve 2x^2 - 5x - 3 = 0 and find derivative f\'(x)');
  const [solveLoading, setSolveLoading] = useState(false);
  const [solution, setSolution] = useState<{
    title?: string;
    scoreLabel?: string;
    summary?: string;
    steps?: string[];
  } | null>({
    title: 'Quadratic & Derivative Breakdown',
    scoreLabel: 'Roots: x = 3, x = -0.5',
    summary: 'Factor 2x² - 5x - 3 = (2x + 1)(x - 3) = 0, giving x = 3 and x = -0.5. First derivative f′(x) = 4x - 5.',
    steps: [
      '1. Identify coefficients: a = 2, b = -5, c = -3.',
      '2. Compute discriminant: Δ = (-5)² - 4(2)(-3) = 25 + 24 = 49.',
      '3. Quadratic roots: x = (5 ± 7) / 4 → x₁ = 3, x₂ = -0.5.',
      '4. Power rule derivative: d/dx(2x² - 5x - 3) = 4x - 5.',
    ],
  });

  const compiled = useMemo(
    () =>
      funcs.map((f) => ({
        ...f,
        fn: compileSafeMathExpr(f.expr),
      })),
    [funcs]
  );

  // Numeric roots near visible grid for f1
  const primaryRoots = useMemo(() => {
    const f0 = compiled[0]?.fn;
    if (!f0) return [];
    const roots: number[] = [];
    const step = (xRange * 2) / 300;
    let prevX = panX - xRange;
    let prevY = f0(prevX);
    for (let x = prevX + step; x <= panX + xRange; x += step) {
      const y = f0(x);
      if (Number.isFinite(prevY) && Number.isFinite(y) && prevY * y <= 0 && Math.abs(y - prevY) < 12) {
        const root = Math.abs(y - prevY) > 1e-9 ? prevX - (prevY * step) / (y - prevY) : x;
        if (roots.length === 0 || Math.abs(roots[roots.length - 1] - root) > 0.25) {
          roots.push(Math.round(root * 100) / 100);
        }
      }
      prevX = x;
      prevY = y;
    }
    return roots.slice(0, 6);
  }, [compiled, xRange, panX]);

  const svgW = 680;
  const svgH = 380;
  const yRange = (xRange * svgH) / svgW;

  const toScreenX = (wx: number) => ((wx - (panX - xRange)) / (xRange * 2)) * svgW;
  const toScreenY = (wy: number) => svgH - ((wy - (panY - yRange)) / (yRange * 2)) * svgH;

  const runSolver = async () => {
    if (!problem.trim() || solveLoading) return;
    setSolveLoading(true);
    try {
      const res = await fetch('/api/ai/academy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ track: 'math', prompt: problem }),
      });
      const data = await res.json();
      setSolution(data);
      onSaveCreation?.('Math Step Solution', `${problem.slice(0, 60)} -> ${data.scoreLabel || 'Solved'}`);
    } finally {
      setSolveLoading(false);
    }
  };

  const cardBg = isDark ? 'bg-[#0B0F1A] border-slate-800 text-slate-100' : 'bg-white border-stone-200 text-stone-900';
  const inputBg = isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-stone-300 text-stone-900';
  const tabBtn = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition ${
      active
        ? isDark
          ? 'bg-cyan-500 text-slate-950 border-cyan-400'
          : 'bg-stone-900 text-white border-stone-900'
        : isDark
          ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-cyan-400'
          : 'bg-stone-50 border-stone-200 text-stone-700 hover:border-rose-400'
    }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setTab('grapher')} className={tabBtn(tab === 'grapher')}>
          <Calculator className="w-3.5 h-3.5" /> Multi-Function Grapher
        </button>
        <button type="button" onClick={() => setTab('unit-circle')} className={tabBtn(tab === 'unit-circle')}>
          <Compass className="w-3.5 h-3.5" /> Unit Circle Visualizer
        </button>
        <button type="button" onClick={() => setTab('solver')} className={tabBtn(tab === 'solver')}>
          <Sparkles className="w-3.5 h-3.5" /> Step-by-Step AI Math Solver
        </button>
      </div>

      {tab === 'grapher' && (
        <div className="grid gap-4 lg:grid-cols-[290px_1fr]">
          {/* Function Expressions Panel */}
          <div className={`rounded-xl border p-4 space-y-3 ${cardBg}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider opacity-75">Functions f(x)</h3>
              <button
                type="button"
                onClick={() =>
                  setFuncs((prev) => [
                    ...prev,
                    { id: `f_${Date.now()}`, expr: 'cos(x)', color: FUNC_COLORS[prev.length % FUNC_COLORS.length], visible: true },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Curve
              </button>
            </div>

            <div className="space-y-2">
              {funcs.map((f, idx) => (
                <div key={f.id} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFuncs((prev) => prev.map((x) => (x.id === f.id ? { ...x, visible: !x.visible } : x)))}
                    className="w-4 h-4 rounded-full shrink-0 border border-white/40 cursor-pointer"
                    style={{ backgroundColor: f.visible ? f.color : 'transparent' }}
                    title="Toggle visibility"
                  />
                  <span className="text-[11px] font-mono opacity-65">y{idx + 1}=</span>
                  <input
                    type="text"
                    value={f.expr}
                    onChange={(e) => setFuncs((prev) => prev.map((x) => (x.id === f.id ? { ...x, expr: e.target.value } : x)))}
                    className={`flex-1 px-2 py-1 text-xs font-mono rounded border outline-none ${inputBg}`}
                  />
                  {funcs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setFuncs((prev) => prev.filter((x) => x.id !== f.id))}
                      className="p-1 opacity-60 hover:text-red-400 cursor-pointer"
                      aria-label="Remove curve"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Live Inspector at Hover X */}
            <div className={`p-3 rounded-lg border text-xs space-y-1.5 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
              <div className="font-semibold flex justify-between">
                <span>Trace Value</span>
                <span className="font-mono text-cyan-400">x = {hoverX !== null ? hoverX.toFixed(2) : '—'}</span>
              </div>
              {hoverX !== null &&
                compiled.map((f, idx) => {
                  const val = f.visible && f.fn ? f.fn(hoverX) : NaN;
                  const deriv = f.visible && f.fn ? (f.fn(hoverX + 0.001) - f.fn(hoverX - 0.001)) / 0.002 : NaN;
                  return (
                    <div key={f.id} className="font-mono text-[11px] flex justify-between">
                      <span style={{ color: f.color }}>y{idx + 1}(x)</span>
                      <span>
                        {Number.isFinite(val) ? val.toFixed(3) : 'undef'}
                        {Number.isFinite(deriv) ? ` · m=${deriv.toFixed(2)}` : ''}
                      </span>
                    </div>
                  );
                })}
            </div>

            {primaryRoots.length > 0 && (
              <div className="text-[11px] space-y-1">
                <div className="font-semibold opacity-70">Detected y₁ Zeros (Roots):</div>
                <div className="font-mono text-emerald-400">{primaryRoots.map((r) => `x ≈ ${r}`).join(' , ')}</div>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                ['Sine + Slope', 'sin(x) + 0.25*x'],
                ['Parabola', 'x^2 - 4'],
                ['Sinc Wave', 'sin(3*x)/(abs(x)+0.4)'],
                ['Cubic', '0.2*x^3 - 1.5*x'],
              ].map(([label, expr]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setFuncs((prev) => [{ ...prev[0], expr, visible: true }, ...prev.slice(1)])}
                  className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                    isDark ? 'border-slate-800 bg-slate-900 hover:border-cyan-400' : 'border-stone-200 bg-stone-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive SVG Coordinate Plane */}
          <div className={`rounded-xl border p-3 space-y-2 ${cardBg}`}>
            <div className="flex items-center justify-between text-xs">
              <span className="opacity-70">Drag grid to pan · Hover curve to inspect f(x) &amp; slope</span>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setXRange((r) => Math.max(2, r * 0.75))} className={`p-1.5 rounded border cursor-pointer ${inputBg}`} title="Zoom in">
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => setXRange((r) => Math.min(40, r * 1.35))} className={`p-1.5 rounded border cursor-pointer ${inputBg}`} title="Zoom out">
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPanX(0);
                    setPanY(0);
                    setXRange(8);
                  }}
                  className={`p-1.5 rounded border cursor-pointer ${inputBg}`}
                  title="Reset origin"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className={`w-full rounded-lg border cursor-crosshair select-none ${isDark ? 'bg-[#070B14] border-slate-800' : 'bg-[#FAF9F5] border-stone-200'}`}
              onPointerDown={(e) => {
                dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, px: panX, py: panY };
              }}
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const normX = (e.clientX - rect.left) / rect.width;
                const wx = panX - xRange + normX * (xRange * 2);
                setHoverX(wx);
                if (dragRef.current.active) {
                  const dx = ((e.clientX - dragRef.current.sx) / rect.width) * (xRange * 2);
                  const dy = ((e.clientY - dragRef.current.sy) / rect.height) * (yRange * 2);
                  setPanX(dragRef.current.px - dx);
                  setPanY(dragRef.current.py + dy);
                }
              }}
              onPointerUp={() => {
                dragRef.current.active = false;
              }}
              onPointerLeave={() => {
                dragRef.current.active = false;
              }}
            >
              {/* Grid lines */}
              {Array.from({ length: Math.floor(xRange * 2) + 1 }, (_, i) => Math.floor(panX - xRange) + i).map((gx) => (
                <g key={`gx-${gx}`}>
                  <line x1={toScreenX(gx)} y1={0} x2={toScreenX(gx)} y2={svgH} stroke={isDark ? '#1E293B' : '#E7E5E4'} strokeWidth="1" />
                  {gx !== 0 && Math.abs(gx) % (xRange > 12 ? 4 : 2) === 0 && (
                    <text x={toScreenX(gx) + 3} y={Math.min(svgH - 6, Math.max(12, toScreenY(0) + 12))} fill="#64748B" fontSize="10" fontFamily="monospace">
                      {gx}
                    </text>
                  )}
                </g>
              ))}
              {Array.from({ length: Math.floor(yRange * 2) + 1 }, (_, i) => Math.floor(panY - yRange) + i).map((gy) => (
                <line key={`gy-${gy}`} x1={0} y1={toScreenY(gy)} x2={svgW} y2={toScreenY(gy)} stroke={isDark ? '#1E293B' : '#E7E5E4'} strokeWidth="1" />
              ))}

              {/* Main Axes */}
              <line x1={0} y1={toScreenY(0)} x2={svgW} y2={toScreenY(0)} stroke={isDark ? '#64748B' : '#78716C'} strokeWidth="1.6" />
              <line x1={toScreenX(0)} y1={0} x2={toScreenX(0)} y2={svgH} stroke={isDark ? '#64748B' : '#78716C'} strokeWidth="1.6" />

              {/* Plotted Functions */}
              {compiled.map((f) => {
                if (!f.visible || !f.fn) return null;
                const pts: string[] = [];
                for (let px = 0; px <= svgW; px += 3) {
                  const wx = panX - xRange + (px / svgW) * (xRange * 2);
                  const wy = f.fn(wx);
                  if (Number.isFinite(wy) && Math.abs(wy - panY) < yRange * 2.5) {
                    pts.push(`${px},${toScreenY(wy).toFixed(1)}`);
                  }
                }
                return <polyline key={f.id} fill="none" stroke={f.color} strokeWidth="2.5" points={pts.join(' ')} />;
              })}

              {/* Root markers */}
              {primaryRoots.map((r) => (
                <circle key={r} cx={toScreenX(r)} cy={toScreenY(0)} r="4.5" fill="#10b981" stroke="#FFFFFF" strokeWidth="1.5" />
              ))}

              {/* Hover Crosshair + Sample Points */}
              {hoverX !== null && (
                <g>
                  <line x1={toScreenX(hoverX)} y1={0} x2={toScreenX(hoverX)} y2={svgH} stroke="#94A3B8" strokeDasharray="4 4" strokeWidth="1" />
                  {compiled.map((f) => {
                    if (!f.visible || !f.fn) return null;
                    const y = f.fn(hoverX);
                    if (!Number.isFinite(y)) return null;
                    return <circle key={f.id} cx={toScreenX(hoverX)} cy={toScreenY(y)} r="5" fill={f.color} stroke="#FFFFFF" strokeWidth="1.5" />;
                  })}
                </g>
              )}
            </svg>
          </div>
        </div>
      )}

      {tab === 'unit-circle' && (() => {
        const rad = (angleDeg * Math.PI) / 180;
        const cx = 180;
        const cy = 180;
        const R = 130;
        const px = cx + Math.cos(rad) * R;
        const py = cy - Math.sin(rad) * R;
        return (
          <div className={`rounded-xl border p-5 grid gap-6 md:grid-cols-[380px_1fr] items-center ${cardBg}`}>
            <svg viewBox="0 0 360 360" className={`w-full max-w-[360px] rounded-xl border ${isDark ? 'bg-[#070B14] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
              <line x1="20" y1={cy} x2="340" y2={cy} stroke="#475569" strokeWidth="1.2" />
              <line x1={cx} y1="20" x2={cx} y2="340" stroke="#475569" strokeWidth="1.2" />
              <circle cx={cx} cy={cy} r={R} fill="none" stroke="#334155" strokeWidth="2" />
              {/* Cosine projection */}
              <line x1={cx} y1={cy} x2={px} y2={cy} stroke="#22d3ee" strokeWidth="3" />
              {/* Sine projection */}
              <line x1={px} y1={cy} x2={px} y2={py} stroke="#fb7185" strokeWidth="3" />
              {/* Radius */}
              <line x1={cx} y1={cy} x2={px} y2={py} stroke="#f59e0b" strokeWidth="2.5" />
              <circle cx={px} cy={py} r="7" fill="#f59e0b" stroke="#FFFFFF" strokeWidth="2" />
            </svg>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Angle θ</span>
                  <span className="font-mono text-amber-400">{angleDeg}° ({(angleDeg / 180).toFixed(2)}π rad)</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={angleDeg}
                  onChange={(e) => setAngleDeg(Number(e.target.value))}
                  className="w-full"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[0, 30, 45, 60, 90, 120, 180, 270].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setAngleDeg(d)}
                      className={`px-2 py-1 text-xs font-mono rounded border cursor-pointer ${
                        angleDeg === d ? 'bg-amber-500 text-slate-950 border-amber-400' : inputBg
                      }`}
                    >
                      {d}°
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3 rounded-lg border border-cyan-500/30 bg-cyan-500/10">
                  <div className="opacity-70">cos(θ)</div>
                  <div className="text-base font-bold text-cyan-400">{Math.cos(rad).toFixed(4)}</div>
                </div>
                <div className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/10">
                  <div className="opacity-70">sin(θ)</div>
                  <div className="text-base font-bold text-rose-400">{Math.sin(rad).toFixed(4)}</div>
                </div>
                <div className="p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10">
                  <div className="opacity-70">tan(θ)</div>
                  <div className="text-base font-bold text-emerald-400">
                    {Math.abs(Math.cos(rad)) < 1e-6 ? '∞' : Math.tan(rad).toFixed(4)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {tab === 'solver' && (
        <div className={`rounded-xl border p-5 space-y-4 ${cardBg}`}>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              placeholder="Enter algebra, integral, derivative, limit, or geometry question..."
              className={`flex-1 min-w-[240px] px-3 py-2 text-sm rounded-lg border outline-none ${inputBg}`}
            />
            <button
              type="button"
              disabled={solveLoading}
              onClick={() => void runSolver()}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                isDark ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400' : 'bg-rose-600 text-white hover:bg-rose-700'
              }`}
            >
              {solveLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Solve Step-by-Step
            </button>
          </div>

          {solution && (
            <div className={`p-4 rounded-xl border space-y-3 text-xs ${isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold">{solution.title || 'Step-by-Step Solution'}</span>
                {solution.scoreLabel && (
                  <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 font-mono font-bold">
                    {solution.scoreLabel}
                  </span>
                )}
              </div>
              {solution.summary && <p className="leading-relaxed opacity-90">{solution.summary}</p>}
              {solution.steps && solution.steps.length > 0 && (
                <ol className="space-y-1.5 list-decimal pl-5 font-mono text-[12px]">
                  {solution.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
