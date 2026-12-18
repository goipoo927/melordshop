import React, { useEffect, useRef } from 'react';
import { ArrowLeft, FastForward, Gamepad2, Layers, Palette, PlaySquare, Sparkles } from 'lucide-react';
import type { ToolDefinition, VariantId } from '../utils/toolsCatalog';

interface ToolLaunchOverlayProps {
  tool: ToolDefinition | null;
  variant: VariantId;
  onComplete: () => void;
  onCancel: () => void;
}

export const ToolLaunchOverlay: React.FC<ToolLaunchOverlayProps> = ({
  tool,
  variant,
  onComplete,
  onCancel,
}) => {
  const isDark = variant === 'midnight';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!tool) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(onComplete, reduced ? 80 : 780);
    return () => window.clearTimeout(timer);
  }, [tool, onComplete]);

  useEffect(() => {
    if (!tool) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rays = Array.from({ length: 42 }, (_, i) => ({
      angle: (i / 42) * Math.PI * 2,
      speed: 2.8 + (i % 5) * 0.9,
      dist: 24 + (i % 4) * 35,
      len: 18 + (i % 3) * 16,
    }));

    let raf = 0;
    const draw = () => {
      ctx.fillStyle = isDark ? 'rgba(5, 5, 7, 0.35)' : 'rgba(247, 246, 242, 0.35)';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const stroke = isDark ? '#f97316' : '#e11d48';

      for (const ray of rays) {
        ray.dist += ray.speed * 7.5;
        const x1 = cx + Math.cos(ray.angle) * ray.dist;
        const y1 = cy + Math.sin(ray.angle) * ray.dist;
        const x2 = cx + Math.cos(ray.angle) * (ray.dist + ray.len);
        const y2 = cy + Math.sin(ray.angle) * (ray.dist + ray.len);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = stroke;
        ctx.globalAlpha = Math.max(0.08, 0.65 - ray.dist / Math.max(width, height));
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [tool, isDark]);

  if (!tool) return null;

  const isGame = tool.engineType === 'game';
  const isSand = tool.engineType === 'falling-sand' || tool.engineType === 'simulation';
  const isPicture = tool.engineType === 'picture-studio';
  const isVideo = tool.engineType === 'youtube';

  const icon = isGame ? (
    <Gamepad2 className="w-8 h-8" />
  ) : isSand ? (
    <Layers className="w-8 h-8" />
  ) : isPicture ? (
    <Palette className="w-8 h-8" />
  ) : isVideo ? (
    <PlaySquare className="w-8 h-8" />
  ) : (
    <Sparkles className="w-8 h-8" />
  );

  const stageLabel = isGame
    ? 'Loading Tactical & Arcade Arena'
    : isSand
      ? 'Synchronizing Physics & Particle Matrix'
      : isPicture
        ? 'Calibrating Picture Studio Layers'
        : isVideo
          ? 'Connecting Video Discovery Deck'
          : 'Launching Interactive Workspace';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 ${
        isDark ? 'bg-[#050507] text-white' : 'bg-[#F7F6F2] text-stone-900'
      }`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" aria-hidden="true" />

      <div
        className={`relative z-10 max-w-md w-full rounded-2xl border p-8 text-center space-y-5 shadow-2xl bh-rise-in ${
          isDark ? 'bg-[#09090D]/95 border-neutral-800' : 'bg-white/95 border-stone-200'
        }`}
      >
        <div
          className={`w-16 h-16 mx-auto rounded-2xl border flex items-center justify-center ${
            isDark
              ? 'bg-orange-500/15 border-orange-500/40 text-orange-400'
              : 'bg-rose-50 border-rose-200 text-rose-600'
          }`}
        >
          {icon}
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-wider opacity-70">
            {stageLabel}
          </div>
          <h2 className="text-2xl font-display font-bold tracking-tight">{tool.title}</h2>
          <p className="text-xs opacity-75">
            {tool.category} · {tool.kindLabel}
          </p>
        </div>

        <div className={`h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-neutral-800' : 'bg-stone-200'}`}>
          <div
            className={`h-full w-1/2 rounded-full bh-sweep-bar ${
              isDark ? 'bg-gradient-to-r from-orange-600 via-amber-400 to-orange-500' : 'bg-rose-600'
            }`}
          />
        </div>

        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
              isDark ? 'border-neutral-700 text-neutral-300 hover:border-neutral-500' : 'border-stone-300 text-stone-700'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <button
            type="button"
            onClick={onComplete}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              isDark ? 'bg-orange-500 text-black hover:bg-orange-400' : 'bg-rose-600 text-white hover:bg-rose-700'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" />
            Enter Now
          </button>
        </div>
      </div>
    </div>
  );
};
