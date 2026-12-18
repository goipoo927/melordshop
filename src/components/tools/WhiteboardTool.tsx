import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Circle, Download, Eraser, Grid, Highlighter, Pen, Redo2, Sparkles, Square, StickyNote, Trash2, Type, Undo2 } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface WhiteboardToolProps {
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

type ToolKind = 'pen' | 'highlighter' | 'rect' | 'circle' | 'arrow' | 'text' | 'sticky' | 'eraser';

interface DrawAction {
  kind: ToolKind;
  color: string;
  size: number;
  points?: Array<{ x: number; y: number }>;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  text?: string;
}

export const WhiteboardTool: React.FC<WhiteboardToolProps> = ({ variant, onSaveCreation }) => {
  const isDark = variant === 'midnight';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [tool, setTool] = useState<ToolKind>('pen');
  const [color, setColor] = useState('#22d3ee');
  const [brushSize, setBrushSize] = useState(3);
  const [showGrid, setShowGrid] = useState(true);
  const [actions, setActions] = useState<DrawAction[]>([]);
  const [redoStack, setRedoStack] = useState<DrawAction[]>([]);
  const [draftAction, setDraftAction] = useState<DrawAction | null>(null);
  const [textInput, setTextInput] = useState('Architecture Flow');
  const [diagramPrompt, setDiagramPrompt] = useState('User Request -> API Gateway -> Gemini Model -> Cached Response');
  const [diagramLoading, setDiagramLoading] = useState(false);

  const redraw = (list: DrawAction[], activeDraft: DrawAction | null) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    ctx.fillStyle = '#090D16';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (showGrid) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
      for (let gx = 20; gx < canvas.width; gx += 24) {
        for (let gy = 20; gy < canvas.height; gy += 24) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }
    }

    const renderAction = (a: DrawAction) => {
      ctx.save();
      ctx.strokeStyle = a.kind === 'eraser' ? '#090D16' : a.color;
      ctx.fillStyle = a.color;
      ctx.lineWidth = a.kind === 'highlighter' ? a.size * 4 : a.kind === 'eraser' ? a.size * 5 : a.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (a.kind === 'highlighter') ctx.globalAlpha = 0.28;

      if ((a.kind === 'pen' || a.kind === 'highlighter' || a.kind === 'eraser') && a.points && a.points.length > 0) {
        ctx.beginPath();
        ctx.moveTo(a.points[0].x, a.points[0].y);
        for (let i = 1; i < a.points.length; i++) ctx.lineTo(a.points[i].x, a.points[i].y);
        ctx.stroke();
      } else if (a.kind === 'rect' && a.x1 !== undefined && a.x2 !== undefined && a.y1 !== undefined && a.y2 !== undefined) {
        ctx.strokeRect(a.x1, a.y1, a.x2 - a.x1, a.y2 - a.y1);
      } else if (a.kind === 'circle' && a.x1 !== undefined && a.x2 !== undefined && a.y1 !== undefined && a.y2 !== undefined) {
        const r = Math.hypot(a.x2 - a.x1, a.y2 - a.y1);
        ctx.beginPath();
        ctx.arc(a.x1, a.y1, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (a.kind === 'arrow' && a.x1 !== undefined && a.x2 !== undefined && a.y1 !== undefined && a.y2 !== undefined) {
        ctx.beginPath();
        ctx.moveTo(a.x1, a.y1);
        ctx.lineTo(a.x2, a.y2);
        const angle = Math.atan2(a.y2 - a.y1, a.x2 - a.x1);
        ctx.lineTo(a.x2 - 12 * Math.cos(angle - 0.4), a.y2 - 12 * Math.sin(angle - 0.4));
        ctx.moveTo(a.x2, a.y2);
        ctx.lineTo(a.x2 - 12 * Math.cos(angle + 0.4), a.y2 - 12 * Math.sin(angle + 0.4));
        ctx.stroke();
      } else if (a.kind === 'text' && a.x1 !== undefined && a.y1 !== undefined) {
        ctx.font = 'bold 16px system-ui, sans-serif';
        ctx.fillText(a.text || 'Label', a.x1, a.y1);
      } else if (a.kind === 'sticky' && a.x1 !== undefined && a.y1 !== undefined) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(a.x1, a.y1, 150, 74);
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(a.x1, a.y1, 150, 74);
        ctx.fillStyle = '#1c1917';
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.fillText((a.text || 'Sticky Note').slice(0, 22), a.x1 + 10, a.y1 + 26);
      }
      ctx.restore();
    };

    list.forEach(renderAction);
    if (activeDraft) renderAction(activeDraft);
  };

  useEffect(() => {
    redraw(actions, draftAction);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions, draftAction, showGrid]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  const generateAiFlowchart = async () => {
    if (!diagramPrompt.trim() || diagramLoading) return;
    setDiagramLoading(true);
    try {
      const parts = diagramPrompt.split(/\s*->\s*/).filter(Boolean).slice(0, 5);
      const nodes = parts.length >= 2 ? parts : ['Input', 'Process', 'Validate', 'Output'];
      const newActions: DrawAction[] = [];
      const startX = 40;
      const stepW = Math.min(180, Math.floor(720 / nodes.length));
      nodes.forEach((label, idx) => {
        const bx = startX + idx * stepW;
        const by = 180;
        newActions.push({ kind: 'sticky', color: '#fde047', size: 2, x1: bx, y1: by, text: label });
        if (idx < nodes.length - 1) {
          newActions.push({
            kind: 'arrow',
            color: '#22d3ee',
            size: 2.5,
            x1: bx + 150,
            y1: by + 37,
            x2: bx + stepW - 4,
            y2: by + 37,
          });
        }
      });
      setActions((prev) => [...prev, ...newActions]);
    } finally {
      setDiagramLoading(false);
    }
  };

  const toolBtn = (id: ToolKind, icon: React.ReactNode, label: string) => (
    <button
      key={id}
      type="button"
      onClick={() => setTool(id)}
      title={label}
      aria-label={label}
      className={`p-2 rounded-lg border text-xs cursor-pointer ${
        tool === id
          ? isDark
            ? 'bg-cyan-500 text-slate-950 border-cyan-400'
            : 'bg-rose-600 text-white border-rose-600'
          : isDark
            ? 'bg-slate-900 border-slate-800 text-slate-300'
            : 'bg-white border-stone-200 text-stone-800'
      }`}
    >
      {icon}
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {toolBtn('pen', <Pen className="w-3.5 h-3.5" />, 'Pen')}
          {toolBtn('highlighter', <Highlighter className="w-3.5 h-3.5" />, 'Highlighter')}
          {toolBtn('rect', <Square className="w-3.5 h-3.5" />, 'Rectangle')}
          {toolBtn('circle', <Circle className="w-3.5 h-3.5" />, 'Circle')}
          {toolBtn('arrow', <ArrowRight className="w-3.5 h-3.5" />, 'Arrow')}
          {toolBtn('text', <Type className="w-3.5 h-3.5" />, 'Text')}
          {toolBtn('sticky', <StickyNote className="w-3.5 h-3.5" />, 'Sticky Note')}
          {toolBtn('eraser', <Eraser className="w-3.5 h-3.5" />, 'Eraser')}

          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Stroke color" className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent" />
          <input type="range" min={1} max={10} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} aria-label="Brush size" className="w-20 accent-cyan-400" />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button type="button" onClick={() => setShowGrid((g) => !g)} className="px-2.5 py-1.5 rounded-lg border border-slate-700 cursor-pointer">
            <Grid className="w-3.5 h-3.5 inline mr-1" /> Grid
          </button>
          <button
            type="button"
            disabled={actions.length === 0}
            onClick={() => {
              const last = actions[actions.length - 1];
              if (!last) return;
              setActions((a) => a.slice(0, -1));
              setRedoStack((r) => [...r, last]);
            }}
            className="p-2 rounded-lg border border-slate-700 disabled:opacity-40 cursor-pointer"
            aria-label="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={redoStack.length === 0}
            onClick={() => {
              const item = redoStack[redoStack.length - 1];
              if (!item) return;
              setRedoStack((r) => r.slice(0, -1));
              setActions((a) => [...a, item]);
            }}
            className="p-2 rounded-lg border border-slate-700 disabled:opacity-40 cursor-pointer"
            aria-label="Redo"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => { setActions([]); setRedoStack([]); }} className="p-2 rounded-lg border border-slate-700 cursor-pointer" aria-label="Clear board">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              const canvas = canvasRef.current;
              if (!canvas) return;
              const a = document.createElement('a');
              a.href = canvas.toDataURL('image/png');
              a.download = 'whiteboard-board.png';
              a.click();
            }}
            className={`inline-flex items-center gap-1 px-3 py-1.5 font-semibold rounded-lg cursor-pointer ${
              isDark ? 'bg-cyan-500 text-slate-950' : 'bg-rose-600 text-white'
            }`}
          >
            <Download className="w-3.5 h-3.5" /> PNG
          </button>
        </div>
      </div>

      {(tool === 'text' || tool === 'sticky') && (
        <div className="flex items-center gap-2 text-xs">
          <span>Click anywhere on board to place label:</span>
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            className={`px-2.5 py-1 rounded border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'}`}
          />
        </div>
      )}

      <canvas
        ref={canvasRef}
        width={820}
        height={420}
        onPointerDown={(e) => {
          const pt = toCanvasCoords(e);
          if (tool === 'text' || tool === 'sticky') {
            setActions((prev) => [...prev, { kind: tool, color, size: brushSize, x1: pt.x, y1: pt.y, text: textInput }]);
            setRedoStack([]);
            return;
          }
          if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
            setDraftAction({ kind: tool, color, size: brushSize, points: [pt] });
          } else {
            setDraftAction({ kind: tool, color, size: brushSize, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
          }
        }}
        onPointerMove={(e) => {
          if (!draftAction) return;
          const pt = toCanvasCoords(e);
          if (draftAction.points) {
            setDraftAction({ ...draftAction, points: [...draftAction.points, pt] });
          } else {
            setDraftAction({ ...draftAction, x2: pt.x, y2: pt.y });
          }
        }}
        onPointerUp={() => {
          if (draftAction) {
            setActions((prev) => [...prev, draftAction]);
            setRedoStack([]);
            setDraftAction(null);
          }
        }}
        className="w-full rounded-xl border border-slate-800 bg-[#090D16] cursor-crosshair touch-none"
      />

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={diagramPrompt}
          onChange={(e) => setDiagramPrompt(e.target.value)}
          placeholder="Step A -> Step B -> Step C"
          className={`flex-1 min-w-[220px] px-3 py-2 text-xs rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'}`}
        />
        <button
          type="button"
          disabled={diagramLoading}
          onClick={generateAiFlowchart}
          className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
            isDark ? 'bg-slate-900 border border-cyan-500/40 text-cyan-300' : 'bg-white border border-rose-300 text-rose-700'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Draw Flowchart Nodes
        </button>
        {onSaveCreation && (
          <button
            type="button"
            onClick={() => onSaveCreation('Whiteboard Diagram', `${actions.length} elements sketched (${diagramPrompt})`)}
            className="px-3 py-2 text-xs rounded-lg border border-slate-700 cursor-pointer"
          >
            Save Snapshot
          </button>
        )}
      </div>
    </div>
  );
};
