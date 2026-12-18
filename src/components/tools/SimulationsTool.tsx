import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, StepForward, Sparkles, ShieldAlert } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';
import { stepGameOfLife } from '../../utils/gameLogic';

interface SimulationsToolProps {
  preset?: string;
  variant: VariantId;
}

export const SimulationsTool: React.FC<SimulationsToolProps> = ({
  preset = 'game-of-life',
  variant,
}) => {
  const isDark = variant === 'midnight';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveOffCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(true);
  const [paramA, setParamA] = useState(50);

  // Game of Life state
  const lifeCols = 64;
  const lifeRows = 40;
  const lifeGridRef = useRef<Uint8Array>(new Uint8Array(lifeCols * lifeRows));
  const [lifeGen, setLifeGen] = useState(0);
  const [lifeAliveCount, setLifeAliveCount] = useState(0);

  // Gravity Orbits state
  const bodiesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; m: number; anchored?: boolean; color: string }>>([
    { x: 260, y: 170, vx: 0, vy: 0, m: 1200, anchored: true, color: '#F59E0B' },
    { x: 260, y: 70, vx: 3.1, vy: 0, m: 12, color: '#22D3EE' },
    { x: 140, y: 170, vx: 0, vy: -2.8, m: 16, color: '#F43F5E' },
  ]);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  // Boids state
  const boidsRef = useRef<Array<{ x: number; y: number; vx: number; vy: number }>>(
    Array.from({ length: 52 }, () => ({
      x: Math.random() * 520,
      y: Math.random() * 340,
      vx: (Math.random() - 0.5) * 3,
      vy: (Math.random() - 0.5) * 3,
    }))
  );
  const predatorRef = useRef<{ x: number; y: number; vx: number; vy: number }>({
    x: 260,
    y: 170,
    vx: 1.9,
    vy: 1.4,
  });
  const [predatorEnabled, setPredatorEnabled] = useState(false);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);

  // Wave tank state
  const waveW = 104;
  const waveH = 68;
  const waveCurrRef = useRef<Float32Array>(new Float32Array(waveW * waveH));
  const wavePrevRef = useRef<Float32Array>(new Float32Array(waveW * waveH));
  const [dualSlitOsc, setDualSlitOsc] = useState(false);

  const countAlive = (g: Uint8Array) => {
    let total = 0;
    for (let i = 0; i < g.length; i++) total += g[i];
    return total;
  };

  const seedLife = (kind: 'random' | 'glider' | 'pulsar' | 'gun') => {
    const g = new Uint8Array(lifeCols * lifeRows);
    if (kind === 'random') {
      for (let i = 0; i < g.length; i++) g[i] = Math.random() < 0.28 ? 1 : 0;
    } else if (kind === 'glider') {
      const pts = [[10, 10], [11, 11], [9, 12], [10, 12], [11, 12], [25, 16], [26, 17], [24, 18], [25, 18], [26, 18]];
      pts.forEach(([x, y]) => { g[y * lifeCols + x] = 1; });
    } else if (kind === 'gun') {
      // Gosper glider gun
      const gunPts = [
        [2, 6], [2, 7], [3, 6], [3, 7],
        [12, 6], [12, 7], [12, 8], [13, 5], [13, 9], [14, 4], [14, 10], [15, 4], [15, 10],
        [16, 7], [17, 5], [17, 9], [18, 6], [18, 7], [18, 8], [19, 7],
        [22, 4], [22, 5], [22, 6], [23, 4], [23, 5], [23, 6], [24, 3], [24, 7],
        [26, 2], [26, 3], [26, 7], [26, 8],
        [36, 4], [36, 5], [37, 4], [37, 5],
      ];
      gunPts.forEach(([x, y]) => {
        if (x < lifeCols && y < lifeRows) g[y * lifeCols + x] = 1;
      });
    } else {
      const cx = 32;
      const cy = 20;
      const offsets = [-4, -3, -2, 2, 3, 4];
      offsets.forEach((o) => {
        g[(cy - 6) * lifeCols + (cx + o)] = 1;
        g[(cy + 6) * lifeCols + (cx + o)] = 1;
        g[(cy - 1) * lifeCols + (cx + o)] = 1;
        g[(cy + 1) * lifeCols + (cx + o)] = 1;
        g[(cy + o) * lifeCols + (cx - 6)] = 1;
        g[(cy + o) * lifeCols + (cx + 6)] = 1;
      });
    }
    lifeGridRef.current = g;
    setLifeGen(0);
    setLifeAliveCount(countAlive(g));
  };

  useEffect(() => {
    if (preset === 'game-of-life') seedLife('random');
  }, [preset]);

  useEffect(() => {
    let raf = 0;
    let tick = 0;

    if (!waveOffCanvasRef.current && typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = waveW;
      c.height = waveH;
      waveOffCanvasRef.current = c;
    }

    const frame = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) {
        raf = requestAnimationFrame(frame);
        return;
      }

      if (preset === 'game-of-life') {
        if (running && tick % Math.max(2, Math.round((110 - paramA) / 10)) === 0) {
          const next = stepGameOfLife(lifeGridRef.current, lifeCols, lifeRows);
          lifeGridRef.current = next;
          setLifeGen((g) => g + 1);
          setLifeAliveCount(countAlive(next));
        }
        ctx.fillStyle = '#090A0E';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const cw = canvas.width / lifeCols;
        const ch = canvas.height / lifeRows;
        ctx.fillStyle = '#22D3EE';
        const g = lifeGridRef.current;
        for (let y = 0; y < lifeRows; y++) {
          for (let x = 0; x < lifeCols; x++) {
            if (g[y * lifeCols + x]) {
              ctx.fillRect(x * cw + 0.5, y * ch + 0.5, cw - 1, ch - 1);
            }
          }
        }
      } else if (preset === 'gravity-orbits') {
        // Symplectic leapfrog-style integration + substeps
        const G = 0.55 + paramA * 0.025;
        const bodies = bodiesRef.current;
        if (running) {
          const substeps = 2;
          const dt = 0.5;
          for (let s = 0; s < substeps; s++) {
            for (let i = 0; i < bodies.length; i++) {
              for (let j = i + 1; j < bodies.length; j++) {
                const dx = bodies[j].x - bodies[i].x;
                const dy = bodies[j].y - bodies[i].y;
                const distSq = Math.max(140, dx * dx + dy * dy);
                const f = (G / distSq) * dt;
                const dist = Math.sqrt(distSq);
                const nx = dx / dist;
                const ny = dy / dist;
                if (!bodies[i].anchored) {
                  bodies[i].vx += nx * f * bodies[j].m;
                  bodies[i].vy += ny * f * bodies[j].m;
                }
                if (!bodies[j].anchored) {
                  bodies[j].vx -= nx * f * bodies[i].m;
                  bodies[j].vy -= ny * f * bodies[i].m;
                }
              }
            }
            for (const b of bodies) {
              if (b.anchored) continue;
              b.x += b.vx * dt;
              b.y += b.vy * dt;
            }
          }
        }
        ctx.fillStyle = 'rgba(9, 10, 14, 0.22)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        bodies.forEach((b) => {
          // Velocity vector indicator
          if (!b.anchored) {
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(b.x + b.vx * 6, b.y + b.vy * 6);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.m > 500 ? 11 : 5, 0, Math.PI * 2);
          ctx.fillStyle = b.color;
          ctx.fill();
        });
      } else if (preset === 'boids-swarm') {
        const boids = boidsRef.current;
        const cohesion = paramA / 1500;
        const pred = predatorRef.current;
        if (running) {
          if (predatorEnabled) {
            pred.x = (pred.x + pred.vx + canvas.width) % canvas.width;
            pred.y = (pred.y + pred.vy + canvas.height) % canvas.height;
          }
          boids.forEach((b) => {
            let avgX = 0;
            let avgY = 0;
            let alignVx = 0;
            let alignVy = 0;
            let sepX = 0;
            let sepY = 0;
            let count = 0;
            boids.forEach((o) => {
              if (o === b) return;
              const dx = o.x - b.x;
              const dy = o.y - b.y;
              const d = Math.hypot(dx, dy);
              if (d < 65) {
                avgX += o.x;
                avgY += o.y;
                alignVx += o.vx;
                alignVy += o.vy;
                count++;
                if (d < 22 && d > 0.1) {
                  sepX -= dx / d;
                  sepY -= dy / d;
                }
              }
            });
            if (count > 0) {
              b.vx += ((avgX / count) - b.x) * cohesion + ((alignVx / count) - b.vx) * 0.04 + sepX * 0.07;
              b.vy += ((avgY / count) - b.y) * cohesion + ((alignVy / count) - b.vy) * 0.04 + sepY * 0.07;
            }
            if (pointerRef.current) {
              const pdx = b.x - pointerRef.current.x;
              const pdy = b.y - pointerRef.current.y;
              const pd = Math.hypot(pdx, pdy);
              if (pd < 80 && pd > 1) {
                b.vx += (pdx / pd) * 0.35;
                b.vy += (pdy / pd) * 0.35;
              }
            }
            if (predatorEnabled) {
              const fdx = b.x - pred.x;
              const fdy = b.y - pred.y;
              const fd = Math.hypot(fdx, fdy);
              if (fd < 95 && fd > 1) {
                b.vx += (fdx / fd) * 0.55;
                b.vy += (fdy / fd) * 0.55;
              }
            }
            const spd = Math.hypot(b.vx, b.vy);
            if (spd > 3.2) {
              b.vx = (b.vx / spd) * 3.2;
              b.vy = (b.vy / spd) * 3.2;
            }
            b.x = (b.x + b.vx + canvas.width) % canvas.width;
            b.y = (b.y + b.vy + canvas.height) % canvas.height;
          });
        }
        ctx.fillStyle = '#090A0E';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#22D3EE';
        boids.forEach((b) => {
          const angle = Math.atan2(b.vy, b.vx);
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(-4, 3);
          ctx.lineTo(-4, -3);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
        if (predatorEnabled) {
          ctx.beginPath();
          ctx.arc(pred.x, pred.y, 7, 0, Math.PI * 2);
          ctx.fillStyle = '#F43F5E';
          ctx.fill();
        }
      } else {
        // Wave tank (reusing persistent offscreen canvas)
        if (running) {
          if (dualSlitOsc) {
            const osc = Math.sin(tick * 0.25) * 2.2;
            wavePrevRef.current[Math.floor(waveH * 0.35) * waveW + 24] = osc;
            wavePrevRef.current[Math.floor(waveH * 0.65) * waveW + 24] = osc;
          }
          const curr = waveCurrRef.current;
          const prev = wavePrevRef.current;
          const damping = 0.965 + paramA * 0.0003;
          for (let y = 1; y < waveH - 1; y++) {
            for (let x = 1; x < waveW - 1; x++) {
              const i = y * waveW + x;
              const val = (prev[i - 1] + prev[i + 1] + prev[i - waveW] + prev[i + waveW]) / 2 - curr[i];
              curr[i] = val * damping;
            }
          }
          waveCurrRef.current = prev;
          wavePrevRef.current = curr;
        }
        const img = ctx.createImageData(waveW, waveH);
        const curr = waveCurrRef.current;
        for (let i = 0; i < curr.length; i++) {
          const v = Math.max(-120, Math.min(120, curr[i] * 140));
          const off = i * 4;
          img.data[off] = Math.max(8, 12 + v);
          img.data[off + 1] = Math.max(20, 70 + v * 1.4);
          img.data[off + 2] = Math.max(40, 120 + v * 1.6);
          img.data[off + 3] = 255;
        }
        const offCanvas = waveOffCanvasRef.current;
        if (offCanvas) {
          offCanvas.getContext('2d')?.putImageData(img, 0, 0);
          ctx.drawImage(offCanvas, 0, 0, canvas.width, canvas.height);
        }
      }

      tick++;
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [preset, running, paramA, predatorEnabled, dualSlitOsc]);

  const btnCls = `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
    isDark ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-cyan-400' : 'bg-white border-stone-200 text-stone-800 hover:border-rose-400'
  }`;

  return (
    <div className="space-y-4">
      <div className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setRunning((r) => !r)} className={btnCls}>
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Pause' : 'Play'}
          </button>

          {preset === 'game-of-life' && (
            <>
              <button
                type="button"
                onClick={() => {
                  const next = stepGameOfLife(lifeGridRef.current, lifeCols, lifeRows);
                  lifeGridRef.current = next;
                  setLifeGen((g) => g + 1);
                  setLifeAliveCount(countAlive(next));
                }}
                className={btnCls}
              >
                <StepForward className="w-3.5 h-3.5" />
                Step
              </button>
              <button type="button" onClick={() => seedLife('random')} className={btnCls}>Random</button>
              <button type="button" onClick={() => seedLife('glider')} className={btnCls}>Gliders</button>
              <button type="button" onClick={() => seedLife('pulsar')} className={btnCls}>Pulsar</button>
              <button type="button" onClick={() => seedLife('gun')} className={btnCls}>Glider Gun</button>
              <span className="text-xs font-mono opacity-75">Gen {lifeGen} · Alive {lifeAliveCount}</span>
            </>
          )}

          {preset === 'gravity-orbits' && (
            <>
              <button
                type="button"
                onClick={() => {
                  bodiesRef.current = [
                    { x: 260, y: 170, vx: 0, vy: 0, m: 1200, anchored: true, color: '#F59E0B' },
                    { x: 260, y: 70, vx: 3.1, vy: 0, m: 12, color: '#22D3EE' },
                    { x: 140, y: 170, vx: 0, vy: -2.8, m: 16, color: '#F43F5E' },
                  ];
                }}
                className={btnCls}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Single Star
              </button>
              <button
                type="button"
                onClick={() => {
                  bodiesRef.current = [
                    { x: 215, y: 170, vx: 0, vy: -1.15, m: 520, color: '#F59E0B' },
                    { x: 305, y: 170, vx: 0, vy: 1.15, m: 520, color: '#38BDF8' },
                    { x: 260, y: 50, vx: 2.95, vy: 0, m: 8, color: '#34D399' },
                  ];
                }}
                className={btnCls}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Binary Stars
              </button>
            </>
          )}

          {preset === 'boids-swarm' && (
            <button
              type="button"
              onClick={() => setPredatorEnabled((p) => !p)}
              className={`${btnCls} ${predatorEnabled ? 'border-rose-500 text-rose-400' : ''}`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {predatorEnabled ? 'Predator: Active' : 'Spawn Predator'}
            </button>
          )}

          {preset === 'wave-tank' && (
            <>
              <button
                type="button"
                onClick={() => {
                  wavePrevRef.current[Math.floor(waveH / 2) * waveW + Math.floor(waveW / 2)] = 3.5;
                }}
                className={btnCls}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Center Pulse
              </button>
              <button
                type="button"
                onClick={() => setDualSlitOsc((v) => !v)}
                className={`${btnCls} ${dualSlitOsc ? 'border-cyan-400 text-cyan-300' : ''}`}
              >
                {dualSlitOsc ? 'Stop Dual-Slit' : 'Dual-Slit Wavefront'}
              </button>
            </>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs">
          <span>
            {preset === 'game-of-life'
              ? 'Speed'
              : preset === 'gravity-orbits'
                ? 'Gravity'
                : preset === 'boids-swarm'
                  ? 'Cohesion'
                  : 'Damping'}
          </span>
          <input
            type="range"
            min={10}
            max={100}
            value={paramA}
            onChange={(e) => setParamA(Number(e.target.value))}
            className="w-28 accent-cyan-400"
          />
        </label>
      </div>

      <canvas
        ref={canvasRef}
        width={520}
        height={340}
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 520;
          const y = ((e.clientY - rect.top) / rect.height) * 340;
          if (preset === 'game-of-life') {
            const gx = Math.floor((x / 520) * lifeCols);
            const gy = Math.floor((y / 340) * lifeRows);
            lifeGridRef.current[gy * lifeCols + gx] = lifeGridRef.current[gy * lifeCols + gx] ? 0 : 1;
            setLifeAliveCount(countAlive(lifeGridRef.current));
          } else if (preset === 'gravity-orbits') {
            dragStartRef.current = { x, y };
          } else if (preset === 'wave-tank') {
            const wx = Math.min(waveW - 2, Math.max(1, Math.floor((x / 520) * waveW)));
            const wy = Math.min(waveH - 2, Math.max(1, Math.floor((y / 340) * waveH)));
            wavePrevRef.current[wy * waveW + wx] = 4.0;
          }
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          pointerRef.current = {
            x: ((e.clientX - rect.left) / rect.width) * 520,
            y: ((e.clientY - rect.top) / rect.height) * 340,
          };
        }}
        onPointerUp={(e) => {
          if (preset === 'gravity-orbits' && dragStartRef.current) {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 520;
            const y = ((e.clientY - rect.top) / rect.height) * 340;
            const vx = (dragStartRef.current.x - x) * 0.04;
            const vy = (dragStartRef.current.y - y) * 0.04;
            bodiesRef.current.push({
              x: dragStartRef.current.x,
              y: dragStartRef.current.y,
              vx: vx || 2.1,
              vy: vy || -1.4,
              m: 14,
              color: '#34D399',
            });
            dragStartRef.current = null;
          }
        }}
        className="w-full max-w-3xl mx-auto block rounded-xl border border-slate-800 bg-[#090A0E] cursor-crosshair"
      />

      <p className={`text-xs text-center ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
        {preset === 'game-of-life'
          ? 'Click cells to toggle life or load Gosper Glider Gun / Pulsar patterns.'
          : preset === 'gravity-orbits'
            ? 'Click and drag inside space to slingshot a new planet into orbit or switch to Binary Stars.'
            : preset === 'boids-swarm'
              ? 'Move your pointer across the canvas to scatter the flocking swarm or toggle a live predator.'
              : 'Click anywhere in the water tank or activate Dual-Slit Wavefront interference.'}
      </p>
    </div>
  );
};
