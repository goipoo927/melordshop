import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Undo2,
  Redo2,
  Flame,
  Maximize2,
  Minimize2,
  Download,
  Upload,
  StepForward,
  Shuffle,
  BookmarkPlus,
  Star,
  PanelRightClose,
  PanelRightOpen,
  Sliders,
} from 'lucide-react';
import {
  ELEMENT,
  ELEMENT_BY_ID,
  SAND_ELEMENTS,
  createSandGrid,
  stampBrush,
  stepSandGrid,
  countParticles,
  buildSandPreset,
  buildStarterShowcase,
  type ElementId,
  type MaterialGroup,
  type BrushShape,
  type BrushMode,
  type SandPresetId,
} from '../../utils/fallingSand';
import type { VariantId } from '../../utils/toolsCatalog';

interface FallingSandToolProps {
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

const GRID_W = 220;
const GRID_H = 132;
const STORAGE_KEY = 'boredhumans_v2_sand_scene';
const PINNED_KEY = 'boredhumans_v2_sand_pinned';
const GROUPS: MaterialGroup[] = ['All', 'Basic', 'Liquids', 'Gases', 'Nature', 'Energy', 'Special'];

function tempToHeatRgb(temp: number): [number, number, number] {
  if (temp < 0) return [56, 189, 248];
  if (temp < 18) return [59, 130, 246];
  if (temp < 30) return [34, 197, 94];
  if (temp < 60) return [250, 204, 21];
  return [239, 68, 68];
}

export const FallingSandTool: React.FC<FallingSandToolProps> = ({ variant, onSaveCreation }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<Uint8Array>(buildStarterShowcase(GRID_W, GRID_H));
  const undoStackRef = useRef<Uint8Array[]>([]);
  const redoStackRef = useRef<Uint8Array[]>([]);
  const isDrawingRef = useRef(false);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);

  const activeElementRef = useRef<ElementId>(ELEMENT.SAND);
  const brushSizeRef = useRef<number>(4);
  const brushShapeRef = useRef<BrushShape>('circle');
  const brushModeRef = useRef<BrushMode>('draw');
  const pausedRef = useRef<boolean>(false);
  const speedRef = useRef<number>(1);
  const heatViewRef = useRef<boolean>(false);
  const gravityEnabledRef = useRef<boolean>(true);

  const [group, setGroup] = useState<MaterialGroup>('All');
  const [elementQuery, setElementQuery] = useState<string>('');
  const [activeElement, setActiveElement] = useState<ElementId>(ELEMENT.SAND);
  const [pinnedIds, setPinnedIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(PINNED_KEY);
      return raw ? JSON.parse(raw) : [ELEMENT.SAND, ELEMENT.WATER, ELEMENT.LAVA, ELEMENT.STARDUST, ELEMENT.PLASMA];
    } catch {
      return [ELEMENT.SAND, ELEMENT.WATER, ELEMENT.LAVA, ELEMENT.STARDUST];
    }
  });
  const [recentMaterialIds, setRecentMaterialIds] = useState<number[]>([ELEMENT.SAND, ELEMENT.WATER, ELEMENT.COPPER]);
  const [brushSize, setBrushSize] = useState<number>(4);
  const [brushShape, setBrushShape] = useState<BrushShape>('circle');
  const [brushMode, setBrushMode] = useState<BrushMode>('draw');
  const [paused, setPaused] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [zoom, setZoom] = useState<1 | 1.5 | 2>(1);
  const [heatView, setHeatView] = useState<boolean>(false);
  const [gravityEnabled, setGravityEnabled] = useState<boolean>(true);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [particleCount, setParticleCount] = useState<number>(() => countParticles(gridRef.current));
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const isDark = variant === 'midnight';
  const activeMaterialsCount = SAND_ELEMENTS.length - 1; // exclude Eraser

  useEffect(() => {
    activeElementRef.current = activeElement;
  }, [activeElement]);
  useEffect(() => {
    brushSizeRef.current = brushSize;
  }, [brushSize]);
  useEffect(() => {
    brushShapeRef.current = brushShape;
  }, [brushShape]);
  useEffect(() => {
    brushModeRef.current = brushMode;
  }, [brushMode]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);
  useEffect(() => {
    heatViewRef.current = heatView;
  }, [heatView]);
  useEffect(() => {
    gravityEnabledRef.current = gravityEnabled;
  }, [gravityEnabled]);

  const selectMaterial = (id: ElementId) => {
    setActiveElement(id);
    if (id !== ELEMENT.EMPTY) {
      setRecentMaterialIds((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 6));
    }
  };

  const togglePinMaterial = (id: number) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 12);
      try {
        localStorage.setItem(PINNED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const syncHistoryFlags = () => {
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(redoStackRef.current.length > 0);
  };

  const pushSnapshot = () => {
    undoStackRef.current.push(new Uint8Array(gridRef.current));
    if (undoStackRef.current.length > 20) undoStackRef.current.shift();
    redoStackRef.current = [];
    syncHistoryFlags();
  };

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grid = gridRef.current;
    const imgData = ctx.createImageData(GRID_W, GRID_H);
    const data = imgData.data;
    const showHeat = heatViewRef.current;
    const phase = Math.floor(performance.now() * 0.018);

    for (let i = 0; i < grid.length; i++) {
      const el = grid[i];
      const offset = i * 4;
      if (el === ELEMENT.EMPTY) {
        data[offset] = 9;
        data[offset + 1] = 12;
        data[offset + 2] = 20;
        data[offset + 3] = 255;
      } else {
        const meta = ELEMENT_BY_ID.get(el);
        const rgb = showHeat && meta ? tempToHeatRgb(meta.temp) : meta?.rgb ?? [245, 184, 65];
        let boost = 0;
        if (
          !showHeat &&
          (el === ELEMENT.FIRE ||
            el === ELEMENT.LAVA ||
            el === ELEMENT.PLASMA ||
            el === ELEMENT.STARDUST ||
            el === ELEMENT.ELECTRICITY ||
            el === ELEMENT.NOVA_CHARGE ||
            el === ELEMENT.PULSE_CORE ||
            el === ELEMENT.LIGHT)
        ) {
          boost = ((i * 13 + phase * 7) % 36) - 10;
        }
        data[offset] = Math.min(255, Math.max(0, rgb[0] + boost));
        data[offset + 1] = Math.min(255, Math.max(0, rgb[1] + boost));
        data[offset + 2] = Math.min(255, Math.max(0, rgb[2] + boost));
        data[offset + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }, []);

  const handleUndo = () => {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    redoStackRef.current.push(new Uint8Array(gridRef.current));
    gridRef.current = prev;
    syncHistoryFlags();
    setParticleCount(countParticles(prev));
    drawFrame();
  };

  const handleRedo = () => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current.push(new Uint8Array(gridRef.current));
    gridRef.current = next;
    syncHistoryFlags();
    setParticleCount(countParticles(next));
    drawFrame();
  };

  useEffect(() => {
    let animId = 0;
    let tick = 0;
    let accum = 0;

    const loop = () => {
      if (isDrawingRef.current && pointerPosRef.current && brushModeRef.current !== 'fill') {
        stampBrush(
          gridRef.current,
          GRID_W,
          GRID_H,
          pointerPosRef.current.x,
          pointerPosRef.current.y,
          brushSizeRef.current,
          activeElementRef.current,
          Math.random,
          brushShapeRef.current,
          brushModeRef.current
        );
      }

      if (!pausedRef.current && gravityEnabledRef.current) {
        accum += speedRef.current;
        const steps = Math.min(4, Math.floor(accum));
        if (steps > 0) accum -= steps;
        for (let s = 0; s < steps; s++) {
          stepSandGrid(gridRef.current, GRID_W, GRID_H);
        }
      }

      drawFrame();
      tick++;
      if (tick % 10 === 0) {
        setParticleCount(countParticles(gridRef.current));
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [drawFrame]);

  const toGridCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * GRID_W;
    const y = ((clientY - rect.top) / rect.height) * GRID_H;
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pushSnapshot();
    isDrawingRef.current = true;
    const coords = toGridCoords(e.clientX, e.clientY);
    if (coords) {
      pointerPosRef.current = coords;
      stampBrush(
        gridRef.current,
        GRID_W,
        GRID_H,
        coords.x,
        coords.y,
        brushSizeRef.current,
        activeElementRef.current,
        Math.random,
        brushShapeRef.current,
        brushModeRef.current
      );
      setParticleCount(countParticles(gridRef.current));
      drawFrame();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const coords = toGridCoords(e.clientX, e.clientY);
    if (coords) pointerPosRef.current = coords;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    pointerPosRef.current = null;
    setParticleCount(countParticles(gridRef.current));
  };

  const loadPreset = (preset: SandPresetId) => {
    pushSnapshot();
    const g = buildSandPreset(preset, GRID_W, GRID_H);
    gridRef.current = g;
    setParticleCount(countParticles(g));
    drawFrame();
    setStatusMsg(`Loaded ${preset.replace('-', ' ')} experiment.`);
  };

  const generateRandomWorld = () => {
    pushSnapshot();
    const g = createSandGrid(GRID_W, GRID_H);
    for (let x = 0; x < GRID_W; x++) {
      const h = Math.floor(14 + Math.sin(x * 0.08) * 6 + Math.cos(x * 0.03) * 4);
      for (let y = GRID_H - h; y < GRID_H; y++) {
        g[y * GRID_W + x] = y < GRID_H - h + 3 ? ELEMENT.DIRT : ELEMENT.STONE;
      }
      if (Math.random() < 0.2) g[(GRID_H - h - 1) * GRID_W + x] = ELEMENT.GRASS;
    }
    stampBrush(g, GRID_W, GRID_H, 50, 20, 12, ELEMENT.CLOUD);
    stampBrush(g, GRID_W, GRID_H, 145, 22, 10, ELEMENT.CLOUD);
    stampBrush(g, GRID_W, GRID_H, 100, 40, 8, ELEMENT.WATER);
    stampBrush(g, GRID_W, GRID_H, 38, 70, 5, ELEMENT.LAVA);
    gridRef.current = g;
    setParticleCount(countParticles(g));
    drawFrame();
    setStatusMsg('Generated random terrain.');
  };

  const saveLocalScene = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(gridRef.current)));
      setStatusMsg('Scene saved locally.');
      onSaveCreation?.(
        'Falling Sand Scene',
        `${countParticles(gridRef.current)} active particles across ${activeMaterialsCount} materials.`
      );
    } catch {
      setStatusMsg('Could not save scene to local storage.');
    }
  };

  const loadLocalScene = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        setStatusMsg('No locally saved sand scene found yet.');
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === GRID_W * GRID_H) {
        pushSnapshot();
        gridRef.current = Uint8Array.from(parsed);
        setParticleCount(countParticles(gridRef.current));
        drawFrame();
        setStatusMsg('Loaded saved scene.');
      }
    } catch {
      setStatusMsg('Invalid saved scene data.');
    }
  };

  const exportJsonScene = () => {
    const blob = new Blob([JSON.stringify({ width: GRID_W, height: GRID_H, cells: Array.from(gridRef.current) })], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `falling-sand-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJsonScene = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as { cells?: number[] };
        if (Array.isArray(parsed.cells) && parsed.cells.length === GRID_W * GRID_H) {
          pushSnapshot();
          gridRef.current = Uint8Array.from(parsed.cells);
          setParticleCount(countParticles(gridRef.current));
          drawFrame();
          setStatusMsg(`Imported ${file.name}`);
        } else {
          setStatusMsg(`Scene dimensions do not match ${GRID_W}×${GRID_H} grid.`);
        }
      } catch {
        setStatusMsg('Could not parse JSON scene file.');
      }
    };
    reader.readAsText(file);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const activeMeta = useMemo(() => ELEMENT_BY_ID.get(activeElement), [activeElement]);
  const groupCounts = useMemo(() => {
    const counts: Record<MaterialGroup, number> = {
      All: SAND_ELEMENTS.length,
      Basic: 0,
      Liquids: 0,
      Gases: 0,
      Nature: 0,
      Energy: 0,
      Special: 0,
    };
    for (const el of SAND_ELEMENTS) counts[el.group]++;
    return counts;
  }, []);

  const groupElements = useMemo(() => {
    const q = elementQuery.trim().toLowerCase();
    return SAND_ELEMENTS.filter((el) => {
      if (group !== 'All' && el.group !== group) return false;
      if (!q) return true;
      return (
        el.name.toLowerCase().includes(q) ||
        el.group.toLowerCase().includes(q) ||
        el.hint.toLowerCase().includes(q)
      );
    });
  }, [group, elementQuery]);

  const btnBase = `inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
    isDark
      ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-700'
      : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300'
  }`;

  const panelClass = `rounded-xl border p-3.5 ${
    isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
  }`;

  return (
    <div ref={containerRef} className={`space-y-3 ${isFullscreen ? 'p-4 bg-[#090A0E]' : ''}`}>
      {/* Compact Top Simulation Toolbar */}
      <div className={`${panelClass} flex flex-wrap items-center justify-between gap-2.5`}>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setPaused((p) => !p)} className={btnBase}>
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={() => {
              stepSandGrid(gridRef.current, GRID_W, GRID_H);
              setParticleCount(countParticles(gridRef.current));
              drawFrame();
            }}
            className={btnBase}
            title="Step 1 tick"
          >
            <StepForward className="w-3.5 h-3.5" />
            Step
          </button>
          <select
            aria-label="Simulation speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className={`px-2 py-1.5 text-xs rounded-lg border ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
            }`}
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={4}>4x</option>
          </select>
          <button
            type="button"
            onClick={() => setZoom((z) => (z === 1 ? 1.5 : z === 1.5 ? 2 : 1))}
            className={btnBase}
          >
            Zoom {zoom}x
          </button>
          <button
            type="button"
            onClick={() => setHeatView((h) => !h)}
            aria-pressed={heatView}
            className={`${btnBase} ${heatView ? (isDark ? 'border-amber-400 text-amber-300' : 'border-rose-500 text-rose-700') : ''}`}
          >
            <Flame className="w-3.5 h-3.5" />
            Heat
          </button>
          <button
            type="button"
            onClick={() => setGravityEnabled((g) => !g)}
            aria-pressed={gravityEnabled}
            className={`${btnBase} ${!gravityEnabled ? 'opacity-65' : ''}`}
            title="Toggle physics freeze without pausing canvas painting"
          >
            <Sliders className="w-3.5 h-3.5" />
            {gravityEnabled ? 'Physics On' : 'Freeze Grid'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs tabular-nums opacity-75 mr-1" data-testid="sand-particle-count">
            {particleCount.toLocaleString()} px
          </span>
          <button type="button" disabled={!canUndo} onClick={handleUndo} className={`${btnBase} disabled:opacity-40`} aria-label="Undo">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" disabled={!canRedo} onClick={handleRedo} className={`${btnBase} disabled:opacity-40`} aria-label="Redo">
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              pushSnapshot();
              gridRef.current = createSandGrid(GRID_W, GRID_H);
              setParticleCount(0);
              drawFrame();
            }}
            className={btnBase}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
          <button
            type="button"
            onClick={() => setInspectorOpen((v) => !v)}
            className={btnBase}
            aria-label={inspectorOpen ? 'Hide Inspector' : 'Show Inspector'}
          >
            {inspectorOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            Inspector
          </button>
          <button type="button" onClick={toggleFullscreen} className={btnBase} aria-label="Toggle fullscreen">
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 3-Pane Studio Grid */}
      <div
        className={`grid gap-3 items-start ${
          inspectorOpen ? 'lg:grid-cols-[260px_minmax(0,1fr)_250px]' : 'lg:grid-cols-[260px_minmax(0,1fr)]'
        }`}
      >
        {/* Left Pane: Material Library & Brush Settings */}
        <aside className={`${panelClass} space-y-3`}>
          <input
            type="search"
            value={elementQuery}
            onChange={(e) => setElementQuery(e.target.value)}
            placeholder="Search materials..."
            aria-label="Filter materials"
            className={`w-full px-2.5 py-1.5 text-xs rounded-lg border focus:outline-none ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-200 placeholder:text-slate-500 focus:border-cyan-400'
                : 'bg-white border-stone-200 text-stone-800 placeholder:text-stone-400 focus:border-rose-600'
            }`}
          />

          <div className="flex flex-wrap gap-1" role="tablist" aria-label="Material Groups">
            {GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={group === g}
                onClick={() => setGroup(g)}
                className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                  group === g
                    ? isDark
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-rose-600 text-white border-rose-600'
                    : isDark
                      ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      : 'bg-white border-stone-200 text-stone-600'
                }`}
              >
                {g} ({groupCounts[g]})
              </button>
            ))}
          </div>

          {/* Pinned & Recent Materials */}
          {pinnedIds.length > 0 && !elementQuery && group === 'All' && (
            <div className="space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider opacity-60">Pinned</div>
              <div className="flex flex-wrap gap-1">
                {pinnedIds.map((pid) => {
                  const el = ELEMENT_BY_ID.get(pid);
                  if (!el) return null;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => selectMaterial(el.id)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded border cursor-pointer ${
                        activeElement === el.id
                          ? isDark
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                            : 'bg-rose-50 border-rose-500 text-rose-800'
                          : isDark
                            ? 'bg-slate-900 border-slate-800 text-slate-300'
                            : 'bg-white border-stone-200 text-stone-700'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-xs" style={{ backgroundColor: el.swatch }} />
                      {el.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Scrollable Material List */}
          <div className="grid grid-cols-2 gap-1.5 max-h-[250px] overflow-y-auto pr-1" role="group" aria-label="Element selector">
            {groupElements.map((el) => {
              const selected = activeElement === el.id;
              return (
                <button
                  key={el.id}
                  type="button"
                  onClick={() => selectMaterial(el.id)}
                  className={`flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                    selected
                      ? isDark
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                        : 'bg-rose-50 border-rose-600 text-rose-900'
                      : isDark
                        ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0 border border-black/25"
                    style={{ backgroundColor: el.swatch }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{el.name}</span>
                </button>
              );
            })}
            {groupElements.length === 0 && (
              <span className="col-span-2 text-xs py-2 opacity-60">No elements match "{elementQuery}".</span>
            )}
          </div>

          {/* Brush Properties */}
          <div className="pt-2 border-t border-slate-800/30 space-y-2.5 text-xs">
            <label className="flex items-center justify-between gap-2">
              <span>Brush Size ({brushSize})</span>
              <input
                type="range"
                min={1}
                max={14}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-24 accent-cyan-400"
              />
            </label>
            <div className="flex gap-1" role="group" aria-label="Brush shape">
              {(['circle', 'square', 'spray'] as BrushShape[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setBrushShape(s)}
                  className={`flex-1 py-1 text-[11px] font-medium rounded capitalize cursor-pointer border ${
                    brushShape === s
                      ? isDark
                        ? 'bg-slate-800 border-cyan-400 text-cyan-200'
                        : 'bg-stone-900 border-stone-900 text-white'
                      : isDark
                        ? 'border-slate-800 text-slate-400'
                        : 'border-stone-200 text-stone-600 bg-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="flex gap-1" role="group" aria-label="Brush mode">
              {(['draw', 'replace', 'fill'] as BrushMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setBrushMode(m)}
                  className={`flex-1 py-1 text-[11px] font-medium rounded capitalize cursor-pointer border ${
                    brushMode === m
                      ? isDark
                        ? 'bg-slate-800 border-cyan-400 text-cyan-200'
                        : 'bg-stone-900 border-stone-900 text-white'
                      : isDark
                        ? 'border-slate-800 text-slate-400'
                        : 'border-stone-200 text-stone-600 bg-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Center Pane: Wide Simulation Canvas */}
        <div className="space-y-2.5">
          <div
            className={`relative rounded-xl overflow-auto border ${
              isDark ? 'border-slate-800 bg-[#0A0D14]' : 'border-stone-300 bg-[#0A0D14]'
            }`}
          >
            <div style={{ width: `${zoom * 100}%` }} className="mx-auto transition-[width] duration-150">
              <canvas
                ref={canvasRef}
                width={GRID_W}
                height={GRID_H}
                data-testid="falling-sand-canvas"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="w-full max-h-[540px] aspect-[5/3] block cursor-crosshair touch-none"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          </div>

          <div className={`flex flex-wrap items-center justify-between gap-2 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
            <span>{statusMsg || `${activeMaterialsCount} reacting materials + Eraser. Draw directly on the starter simulation!`}</span>
            {recentMaterialIds.length > 0 && (
              <div className="flex items-center gap-1">
                <span>Recent:</span>
                {recentMaterialIds.slice(0, 4).map((rid) => {
                  const el = ELEMENT_BY_ID.get(rid);
                  if (!el) return null;
                  return (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => selectMaterial(el.id)}
                      className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                        isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-stone-200 text-stone-700'
                      }`}
                    >
                      {el.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Collapsible Pane: Inspector, Presets, Save/Export */}
        {inspectorOpen && (
          <aside className={`${panelClass} space-y-4 text-xs`}>
            {activeMeta && (
              <div className="space-y-2 pb-3 border-b border-slate-800/30">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <span className="w-3.5 h-3.5 rounded border border-black/30" style={{ backgroundColor: activeMeta.swatch }} />
                    {activeMeta.name}
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePinMaterial(activeMeta.id)}
                    aria-label="Pin material"
                    className={`p-1 rounded cursor-pointer ${pinnedIds.includes(activeMeta.id) ? 'text-amber-400' : 'opacity-50 hover:opacity-100'}`}
                  >
                    <Star className={`w-3.5 h-3.5 ${pinnedIds.includes(activeMeta.id) ? 'fill-current' : ''}`} />
                  </button>
                </div>
                <div className="font-mono text-[11px] opacity-70">
                  Group: {activeMeta.group} · Temp: {activeMeta.temp}°C
                </div>
                <p className={`leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>{activeMeta.hint}</p>
              </div>
            )}

            <div className="space-y-2">
              <div className="font-semibold text-[11px] uppercase tracking-wider opacity-65">World Presets</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['volcano', 'Volcano'],
                    ['oil-fire', 'Oil & Fire'],
                    ['ecosystem', 'Garden'],
                    ['circuit', 'Magnet'],
                    ['tundra', 'Tundra'],
                    ['fireworks', 'Prisms'],
                    ['alchemy', 'Clone'],
                  ] as const
                ).map(([id, label]) => (
                  <button key={id} type="button" onClick={() => loadPreset(id)} className={`${btnBase} justify-start text-[11px]`}>
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>{label}</span>
                  </button>
                ))}
                <button type="button" onClick={generateRandomWorld} className={`${btnBase} justify-start text-[11px]`}>
                  <Shuffle className="w-3 h-3 shrink-0" />
                  Randomize
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800/30">
              <div className="font-semibold text-[11px] uppercase tracking-wider opacity-65">Scene Storage</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={saveLocalScene} className={`${btnBase} justify-center`}>
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  Save
                </button>
                <button type="button" onClick={loadLocalScene} className={`${btnBase} justify-center`}>
                  Load
                </button>
                <button type="button" onClick={exportJsonScene} className={`${btnBase} justify-center`}>
                  <Download className="w-3.5 h-3.5" />
                  JSON
                </button>
                <label className={`${btnBase} justify-center`}>
                  <Upload className="w-3.5 h-3.5" />
                  Import
                  <input type="file" accept=".json,application/json" onChange={importJsonScene} className="hidden" />
                </label>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
