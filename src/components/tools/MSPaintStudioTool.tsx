import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Brush,
  Circle,
  Download,
  Eraser,
  FlipHorizontal,
  FlipVertical,
  Minus,
  PaintBucket,
  Pencil,
  Pipette,
  Redo2,
  RotateCw,
  Search,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface MSPaintStudioToolProps {
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

type PaintTool =
  | 'pencil'
  | 'brush'
  | 'airbrush'
  | 'fill'
  | 'picker'
  | 'eraser'
  | 'text'
  | 'line'
  | 'rect'
  | 'rounded-rect'
  | 'ellipse'
  | 'magnifier';

// Exact classic 28-swatch MS Paint palette (2 rows x 10 + custom slots)
const MS_PAINT_PALETTE = [
  '#000000', '#7F7F7F', '#880015', '#ED1C24', '#FF7F27', '#FFF200', '#22B14C', '#00A2E8', '#3F48CC', '#A349A4',
  '#FFFFFF', '#C3C3C3', '#B97A57', '#FFAEC9', '#FFC90E', '#EFE4B0', '#B5E61D', '#99D9EA', '#7092BE', '#C8BFE7',
  '#4A4A4A', '#DC2626', '#EA580C', '#CA8A04', '#16A34A', '#0284C7', '#4F46E5', '#9333EA',
];

const CANVAS_W = 860;
const CANVAS_H = 500;

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export const MSPaintStudioTool: React.FC<MSPaintStudioToolProps> = ({ variant, onSaveCreation }) => {
  const isDark = variant === 'midnight';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  const [tool, setTool] = useState<PaintTool>('brush');
  const [color1, setColor1] = useState('#000000');
  const [color2, setColor2] = useState('#FFFFFF');
  const [activeSlot, setActiveSlot] = useState<1 | 2>(1);
  const [size, setSize] = useState(4);
  const [shapeFill, setShapeFill] = useState<'outline' | 'filled' | 'both'>('outline');
  const [zoom, setZoom] = useState<1 | 2 | 4>(1);
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const [customColors, setCustomColors] = useState<string[]>(['#0F172A', '#14B8A6']);

  // Rich multiline text overlay state
  const [textPos, setTextPos] = useState<{ x: number; y: number } | null>(null);
  const [textBoxSize, setTextBoxSize] = useState<{ w: number; h: number }>({ w: 280, h: 110 });
  const [textDraft, setTextDraft] = useState('');
  const [textFont, setTextFont] = useState('Segoe UI');
  const [textSizePx, setTextSizePx] = useState(28);
  const [textBold, setTextBold] = useState(true);
  const [textItalic, setTextItalic] = useState(false);
  const [textUnderline, setTextUnderline] = useState(false);
  const [textOpaqueBg, setTextOpaqueBg] = useState(false);
  const textDragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Undo / redo history
  const historyRef = useRef<ImageData[]>([]);
  const historyIdxRef = useRef(-1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const drawingRef = useRef(false);
  const startPtRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastPtRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const buttonRef = useRef(0);

  const pushHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const trimmed = historyRef.current.slice(0, historyIdxRef.current + 1);
    trimmed.push(snap);
    if (trimmed.length > 30) trimmed.shift();
    historyRef.current = trimmed;
    historyIdxRef.current = trimmed.length - 1;
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(false);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    pushHistory();
  }, [pushHistory]);

  const undo = () => {
    if (historyIdxRef.current <= 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    historyIdxRef.current -= 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(historyIdxRef.current < historyRef.current.length - 1);
  };

  const redo = () => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    historyIdxRef.current += 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(historyIdxRef.current < historyRef.current.length - 1);
  };

  const getPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * canvas.height);
    return {
      x: Math.max(0, Math.min(canvas.width - 1, x)),
      y: Math.max(0, Math.min(canvas.height - 1, y)),
    };
  };

  const floodFill = (x: number, y: number, fillHex: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = img.data;
    const w = canvas.width;
    const h = canvas.height;
    const startIdx = (y * w + x) * 4;
    const sr = data[startIdx];
    const sg = data[startIdx + 1];
    const sb = data[startIdx + 2];
    const sa = data[startIdx + 3];
    const [fr, fg, fb, fa] = hexToRgba(fillHex);
    if (sr === fr && sg === fg && sb === fb && sa === fa) return;

    const tol = 18;
    const matches = (idx: number) =>
      Math.abs(data[idx] - sr) <= tol &&
      Math.abs(data[idx + 1] - sg) <= tol &&
      Math.abs(data[idx + 2] - sb) <= tol &&
      Math.abs(data[idx + 3] - sa) <= tol;

    const visited = new Uint8Array(w * h);
    const stack: number[] = [x, y];

    while (stack.length > 0) {
      const cy = stack.pop()!;
      const cx = stack.pop()!;
      let lx = cx;
      while (lx >= 0 && !visited[cy * w + lx] && matches((cy * w + lx) * 4)) lx--;
      lx++;
      let spanAbove = false;
      let spanBelow = false;
      while (lx < w && !visited[cy * w + lx] && matches((cy * w + lx) * 4)) {
        const p = cy * w + lx;
        visited[p] = 1;
        const i = p * 4;
        data[i] = fr;
        data[i + 1] = fg;
        data[i + 2] = fb;
        data[i + 3] = fa;

        if (cy > 0) {
          const aboveMatch = !visited[(cy - 1) * w + lx] && matches(((cy - 1) * w + lx) * 4);
          if (!spanAbove && aboveMatch) {
            stack.push(lx, cy - 1);
            spanAbove = true;
          } else if (spanAbove && !aboveMatch) {
            spanAbove = false;
          }
        }
        if (cy < h - 1) {
          const belowMatch = !visited[(cy + 1) * w + lx] && matches(((cy + 1) * w + lx) * 4);
          if (!spanBelow && belowMatch) {
            stack.push(lx, cy + 1);
            spanBelow = true;
          } else if (spanBelow && !belowMatch) {
            spanBelow = false;
          }
        }
        lx++;
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  const sprayAirbrush = (ctx: CanvasRenderingContext2D, x: number, y: number, hex: string, radius: number) => {
    ctx.fillStyle = hex;
    const density = Math.max(18, radius * 4);
    for (let i = 0; i < density; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * radius * 2.2;
      ctx.fillRect(Math.round(x + Math.cos(ang) * rad), Math.round(y + Math.sin(ang) * rad), 1.5, 1.5);
    }
  };

  const drawShape = (
    ctx: CanvasRenderingContext2D,
    kind: 'line' | 'rect' | 'rounded-rect' | 'ellipse',
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    strokeCol: string,
    fillCol: string
  ) => {
    ctx.save();
    ctx.strokeStyle = strokeCol;
    ctx.fillStyle = shapeFill === 'filled' ? strokeCol : fillCol;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (kind === 'line') {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const left = Math.min(x1, x2);
    const top = Math.min(y1, y2);
    const w = Math.abs(x2 - x1);
    const h = Math.abs(y2 - y1);

    ctx.beginPath();
    if (kind === 'rect') {
      ctx.rect(left, top, w, h);
    } else if (kind === 'rounded-rect') {
      const r = Math.min(18, w / 4, h / 4);
      ctx.roundRect(left, top, w, h, r);
    } else {
      ctx.ellipse(left + w / 2, top + h / 2, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
    }
    if (shapeFill === 'filled' || shapeFill === 'both') ctx.fill();
    if (shapeFill === 'outline' || shapeFill === 'both') ctx.stroke();
    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const pt = getPt(e);
    buttonRef.current = e.button;
    const strokeCol = e.button === 2 ? color2 : color1;
    const fillCol = e.button === 2 ? color1 : color2;

    if (tool === 'magnifier') {
      setZoom((prev) => (prev === 1 ? 2 : prev === 2 ? 4 : 1));
      return;
    }

    if (tool === 'text') {
      if (!textPos) {
        setTextPos({
          x: Math.min(pt.x, CANVAS_W - 140),
          y: Math.min(pt.y, CANVAS_H - 70),
        });
        setTextDraft('');
      } else {
        setTextPos({
          x: Math.min(pt.x, CANVAS_W - 140),
          y: Math.min(pt.y, CANVAS_H - 70),
        });
      }
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    if (tool === 'picker') {
      const px = ctx.getImageData(pt.x, pt.y, 1, 1).data;
      const picked = rgbToHex(px[0], px[1], px[2]);
      if (e.button === 2 || activeSlot === 2) setColor2(picked);
      else setColor1(picked);
      return;
    }

    if (tool === 'fill') {
      floodFill(pt.x, pt.y, strokeCol);
      pushHistory();
      return;
    }

    drawingRef.current = true;
    startPtRef.current = pt;
    lastPtRef.current = pt;
    e.currentTarget.setPointerCapture(e.pointerId);

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.save();
      ctx.fillStyle = tool === 'eraser' ? color2 : strokeCol;
      const r = tool === 'pencil' ? 1 : tool === 'eraser' ? size * 2.2 : size;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.8, r / 2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (tool === 'airbrush') {
      sprayAirbrush(ctx, pt.x, pt.y, strokeCol, size + 5);
    } else if (tool === 'line' || tool === 'rect' || tool === 'rounded-rect' || tool === 'ellipse') {
      const pCtx = previewRef.current?.getContext('2d');
      if (pCtx) {
        pCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        drawShape(pCtx, tool, pt.x, pt.y, pt.x, pt.y, strokeCol, fillCol);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getPt(e);
    setCursorCoords(pt);
    if (!drawingRef.current) return;

    const strokeCol = buttonRef.current === 2 ? color2 : color1;
    const fillCol = buttonRef.current === 2 ? color1 : color2;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.save();
      ctx.strokeStyle = tool === 'eraser' ? color2 : strokeCol;
      ctx.lineWidth = tool === 'pencil' ? 1.5 : tool === 'eraser' ? size * 2.5 : size * 1.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
      lastPtRef.current = pt;
    } else if (tool === 'airbrush') {
      sprayAirbrush(ctx, pt.x, pt.y, strokeCol, size + 5);
      lastPtRef.current = pt;
    } else if (tool === 'line' || tool === 'rect' || tool === 'rounded-rect' || tool === 'ellipse') {
      const pCtx = previewRef.current?.getContext('2d');
      if (pCtx) {
        pCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        drawShape(pCtx, tool, startPtRef.current.x, startPtRef.current.y, pt.x, pt.y, strokeCol, fillCol);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const pt = getPt(e);
    const strokeCol = buttonRef.current === 2 ? color2 : color1;
    const fillCol = buttonRef.current === 2 ? color1 : color2;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    const pCtx = previewRef.current?.getContext('2d');

    if (ctx && (tool === 'line' || tool === 'rect' || tool === 'rounded-rect' || tool === 'ellipse')) {
      pCtx?.clearRect(0, 0, CANVAS_W, CANVAS_H);
      drawShape(ctx, tool, startPtRef.current.x, startPtRef.current.y, pt.x, pt.y, strokeCol, fillCol);
    }
    pushHistory();
  };

  const commitText = () => {
    if (!textPos || !textDraft.trim()) {
      setTextPos(null);
      return;
    }
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.save();
      const fontSpec = `${textItalic ? 'italic ' : ''}${textBold ? 'bold ' : ''}${textSizePx}px "${textFont}", Arial, sans-serif`;
      ctx.font = fontSpec;
      ctx.textBaseline = 'top';

      const maxLineWidth = Math.max(80, textBoxSize.w - 16);
      const lineHeight = Math.round(textSizePx * 1.24);
      const paragraphs = textDraft.split('\n');
      const wrappedLines: string[] = [];

      for (const para of paragraphs) {
        if (!para) {
          wrappedLines.push('');
          continue;
        }
        const words = para.split(' ');
        let line = '';
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > maxLineWidth && line) {
            wrappedLines.push(line);
            line = w;
          } else {
            line = test;
          }
        }
        if (line) wrappedLines.push(line);
      }

      if (textOpaqueBg) {
        ctx.fillStyle = color2;
        ctx.fillRect(
          textPos.x - 4,
          textPos.y - 4,
          textBoxSize.w + 8,
          Math.max(textBoxSize.h, wrappedLines.length * lineHeight + 12)
        );
      }

      ctx.fillStyle = color1;
      ctx.strokeStyle = color1;
      ctx.lineWidth = Math.max(1.5, textSizePx / 14);
      wrappedLines.forEach((line, idx) => {
        const drawY = textPos.y + 4 + idx * lineHeight;
        ctx.fillText(line, textPos.x + 6, drawY);
        if (textUnderline && line.trim()) {
          const m = ctx.measureText(line);
          const underY = drawY + textSizePx + 1;
          ctx.beginPath();
          ctx.moveTo(textPos.x + 6, underY);
          ctx.lineTo(textPos.x + 6 + m.width, underY);
          ctx.stroke();
        }
      });

      ctx.restore();
      pushHistory();
    }
    setTextPos(null);
    setTextDraft('');
  };

  const transformCanvas = (mode: 'flip-h' | 'flip-v' | 'rotate-90') => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    const tmp = document.createElement('canvas');
    tmp.width = canvas.width;
    tmp.height = canvas.height;
    tmp.getContext('2d')?.drawImage(canvas, 0, 0);
    ctx.save();
    ctx.fillStyle = color2;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (mode === 'flip-h') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(tmp, 0, 0);
    } else if (mode === 'flip-v') {
      ctx.translate(0, canvas.height);
      ctx.scale(1, -1);
      ctx.drawImage(tmp, 0, 0);
    } else {
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(tmp, -canvas.height / 2, -canvas.width / 2, canvas.height, canvas.width);
    }
    ctx.restore();
    pushHistory();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    ctx.fillStyle = color2;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    pushHistory();
  };

  const exportImage = (ext: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL(ext === 'png' ? 'image/png' : 'image/jpeg', 0.95);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ms-paint-artwork.${ext === 'png' ? 'png' : 'jpg'}`;
    a.click();
    onSaveCreation?.('MS Paint Artwork', `Created custom ${CANVAS_W}x${CANVAS_H} painting in MS Paint Studio`);
  };

  const selectSwatch = (hex: string) => {
    if (activeSlot === 1) setColor1(hex);
    else setColor2(hex);
  };

  const ribbonBg = isDark ? 'bg-[#1D2432] border-slate-700 text-slate-100' : 'bg-[#F5F6F7] border-[#D0D7E2] text-[#1E293B]';
  const toolBtn = (active: boolean) =>
    `flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded text-[10px] font-medium border cursor-pointer transition ${
      active
        ? 'bg-[#CCE4F7] border-[#3399FF] text-[#0F172A]'
        : isDark
          ? 'bg-[#262F40] border-slate-700 text-slate-200 hover:bg-slate-700'
          : 'bg-white border-stone-300 text-stone-800 hover:bg-[#E8F1FB]'
    }`;

  const toolsList: Array<{ id: PaintTool; label: string; icon: React.ReactNode }> = [
    { id: 'pencil', label: 'Pencil', icon: <Pencil className="w-3.5 h-3.5" /> },
    { id: 'brush', label: 'Brush', icon: <Brush className="w-3.5 h-3.5" /> },
    { id: 'airbrush', label: 'Airbrush', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'fill', label: 'Fill', icon: <PaintBucket className="w-3.5 h-3.5" /> },
    { id: 'eraser', label: 'Eraser', icon: <Eraser className="w-3.5 h-3.5" /> },
    { id: 'picker', label: 'Picker', icon: <Pipette className="w-3.5 h-3.5" /> },
    { id: 'text', label: 'Text', icon: <Type className="w-3.5 h-3.5" /> },
    { id: 'magnifier', label: 'Zoom', icon: <Search className="w-3.5 h-3.5" /> },
    { id: 'line', label: 'Line', icon: <Minus className="w-3.5 h-3.5" /> },
    { id: 'rect', label: 'Rect', icon: <Square className="w-3.5 h-3.5" /> },
    { id: 'rounded-rect', label: 'Round', icon: <Square className="w-3.5 h-3.5 rounded" /> },
    { id: 'ellipse', label: 'Oval', icon: <Circle className="w-3.5 h-3.5" /> },
  ];

  const allPalette = [...MS_PAINT_PALETTE, ...customColors];

  return (
    <div className={`rounded-xl border overflow-hidden select-none ${isDark ? 'border-slate-700 bg-[#151A24]' : 'border-[#B8C4D4] bg-[#DFE7F2]'}`}>
      {/* Classic Paint Top Title + Quick Access Bar */}
      <div className={`px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs ${isDark ? 'bg-[#0F172A] border-slate-700 text-slate-200' : 'bg-[#E3ECFA] border-[#B8C4D4] text-[#0F172A]'}`}>
        <div className="flex items-center gap-2 font-semibold">
          <span className="inline-block w-3.5 h-3.5 rounded-sm bg-gradient-to-br from-rose-500 via-amber-400 to-sky-500" />
          <span>Untitled — Paint</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={undo} disabled={!canUndo} className={toolBtn(false)} title="Undo">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} className={toolBtn(false)} title="Redo">
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => transformCanvas('flip-h')} className={toolBtn(false)} title="Flip Horizontal">
            <FlipHorizontal className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => transformCanvas('flip-v')} className={toolBtn(false)} title="Flip Vertical">
            <FlipVertical className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => transformCanvas('rotate-90')} className={toolBtn(false)} title="Rotate 90°">
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={clearCanvas} className={toolBtn(false)} title="Clear Canvas">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => exportImage('png')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Save PNG
          </button>
          <button
            type="button"
            onClick={() => exportImage('jpeg')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-white border border-stone-300 text-stone-800 hover:bg-stone-100 cursor-pointer"
          >
            Save JPG
          </button>
        </div>
      </div>

      {/* Classic Paint Ribbon: Tools | Shapes | Size | Colors */}
      <div className={`p-2.5 border-b flex flex-wrap items-center gap-3 ${ribbonBg}`}>
        {/* Tools & Shapes */}
        <div className="grid grid-cols-6 gap-1">
          {toolsList.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTool(item.id)}
              className={toolBtn(tool === item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Size & Shape Fill Controls */}
        <div className="flex flex-col gap-1.5 border-l pl-3 border-current/15 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="opacity-70 font-semibold">Size:</span>
            {[1, 3, 6, 12, 20].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`px-2 py-0.5 rounded border cursor-pointer font-mono ${
                  size === s ? 'bg-[#3399FF] text-white border-[#2563EB]' : isDark ? 'border-slate-600' : 'border-stone-300 bg-white text-stone-800'
                }`}
              >
                {s}px
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="opacity-70 font-semibold">Shape:</span>
            {(['outline', 'filled', 'both'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setShapeFill(m)}
                className={`px-2 py-0.5 rounded border capitalize cursor-pointer ${
                  shapeFill === m ? 'bg-[#3399FF] text-white border-[#2563EB]' : isDark ? 'border-slate-600' : 'border-stone-300 bg-white text-stone-800'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Color 1 / Color 2 + 28 Classic MS Paint Swatches + Edit Colors */}
        <div className="flex items-center gap-2.5 border-l pl-3 border-current/15">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSlot(1)}
              className={`flex flex-col items-center p-1 rounded border cursor-pointer ${
                activeSlot === 1 ? 'border-[#3399FF] bg-[#CCE4F7] text-slate-900' : 'border-transparent'
              }`}
            >
              <span className="w-7 h-7 rounded border border-slate-500 block" style={{ backgroundColor: color1 }} />
              <span className="text-[10px] font-semibold mt-0.5">Color 1</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSlot(2)}
              className={`flex flex-col items-center p-1 rounded border cursor-pointer ${
                activeSlot === 2 ? 'border-[#3399FF] bg-[#CCE4F7] text-slate-900' : 'border-transparent'
              }`}
            >
              <span className="w-7 h-7 rounded border border-slate-500 block" style={{ backgroundColor: color2 }} />
              <span className="text-[10px] font-semibold mt-0.5">Color 2</span>
            </button>
          </div>

          <div className="grid grid-cols-10 gap-1">
            {allPalette.map((hex, idx) => (
              <button
                key={`${hex}-${idx}`}
                type="button"
                onClick={() => selectSwatch(hex)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setColor2(hex);
                }}
                title={`${hex} (Left-click = active slot, Right-click = Color 2)`}
                className="w-5 h-5 border border-slate-500/80 hover:scale-110 transition-transform cursor-pointer"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          <label className="flex flex-col items-center gap-0.5 text-[10px] font-semibold cursor-pointer">
            <input
              type="color"
              value={activeSlot === 1 ? color1 : color2}
              onChange={(e) => {
                const picked = e.target.value.toUpperCase();
                selectSwatch(picked);
                setCustomColors((prev) => [picked, ...prev.slice(0, 1)]);
              }}
              className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
            />
            <span>Edit</span>
          </label>
        </div>

        {(tool === 'text' || textPos) && (
          <div className="w-full pt-2 mt-1 border-t border-current/15 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-bold opacity-80">Typography:</span>
            <select
              aria-label="Text font family"
              value={textFont}
              onChange={(e) => setTextFont(e.target.value)}
              className={`px-2 py-1 rounded border ${isDark ? 'bg-slate-800 border-slate-600 text-white' : 'bg-white border-stone-300 text-slate-900'}`}
            >
              <option value="Segoe UI">Segoe UI</option>
              <option value="Georgia">Georgia Serif</option>
              <option value="Courier New">Courier Mono</option>
              <option value="Impact">Impact Display</option>
              <option value="Verdana">Verdana</option>
            </select>
            <select
              aria-label="Text size"
              value={textSizePx}
              onChange={(e) => setTextSizePx(Number(e.target.value))}
              className={`px-2 py-1 rounded border font-mono ${isDark ? 'bg-slate-800 border-slate-600 text-white' : 'bg-white border-stone-300 text-slate-900'}`}
            >
              {[14, 18, 22, 28, 36, 48, 64, 80, 96].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}px
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setTextBold((v) => !v)}
              className={`px-2 py-1 rounded border font-bold cursor-pointer ${textBold ? 'bg-[#3399FF] text-white border-[#2563EB]' : isDark ? 'border-slate-600' : 'bg-white border-stone-300'}`}
            >
              B
            </button>
            <button
              type="button"
              onClick={() => setTextItalic((v) => !v)}
              className={`px-2 py-1 rounded border italic cursor-pointer ${textItalic ? 'bg-[#3399FF] text-white border-[#2563EB]' : isDark ? 'border-slate-600' : 'bg-white border-stone-300'}`}
            >
              I
            </button>
            <button
              type="button"
              onClick={() => setTextUnderline((v) => !v)}
              className={`px-2 py-1 rounded border underline cursor-pointer ${textUnderline ? 'bg-[#3399FF] text-white border-[#2563EB]' : isDark ? 'border-slate-600' : 'bg-white border-stone-300'}`}
            >
              U
            </button>
            <button
              type="button"
              onClick={() => setTextOpaqueBg((v) => !v)}
              className={`px-2 py-1 rounded border cursor-pointer ${textOpaqueBg ? 'bg-[#3399FF] text-white border-[#2563EB]' : isDark ? 'border-slate-600' : 'bg-white border-stone-300'}`}
            >
              {textOpaqueBg ? 'Opaque Box' : 'Transparent'}
            </button>
          </div>
        )}
      </div>

      {/* Scrollable White Paper Canvas Area */}
      <div className={`p-4 overflow-auto max-h-[580px] ${isDark ? 'bg-[#0F131C]' : 'bg-[#CFD8E6]'}`}>
        <div
          className="relative inline-block shadow-[2px_3px_12px_rgba(0,0,0,0.22)] bg-white"
          style={{ width: CANVAS_W * zoom, height: CANVAS_H * zoom }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onContextMenu={(e) => e.preventDefault()}
            style={{ width: '100%', height: '100%', imageRendering: zoom > 1 ? 'pixelated' : 'auto' }}
            className="block cursor-crosshair touch-none"
          />
          <canvas
            ref={previewRef}
            width={CANVAS_W}
            height={CANVAS_H}
            style={{ width: '100%', height: '100%' }}
            className="absolute inset-0 pointer-events-none"
          />

          {textPos && (
            <div
              className="absolute z-20 border-2 border-dashed border-blue-500 shadow-lg rounded-sm"
              style={{
                left: `${(textPos.x / CANVAS_W) * 100}%`,
                top: `${(textPos.y / CANVAS_H) * 100}%`,
                width: textBoxSize.w * zoom,
                backgroundColor: textOpaqueBg ? color2 : 'rgba(255,255,255,0.72)',
              }}
            >
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  textDragRef.current = {
                    active: true,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: textPos.x,
                    origY: textPos.y,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!textDragRef.current.active) return;
                  const dx = (e.clientX - textDragRef.current.startX) / zoom;
                  const dy = (e.clientY - textDragRef.current.startY) / zoom;
                  setTextPos({
                    x: Math.max(0, Math.min(CANVAS_W - 80, Math.round(textDragRef.current.origX + dx))),
                    y: Math.max(0, Math.min(CANVAS_H - 40, Math.round(textDragRef.current.origY + dy))),
                  });
                }}
                onPointerUp={() => {
                  textDragRef.current.active = false;
                }}
                className="flex items-center justify-between gap-2 px-2 py-1 bg-[#2563EB] text-white text-[10px] font-semibold cursor-move"
              >
                <span>Drag Text Box ({textSizePx}px)</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={commitText}
                    className="px-2 py-0.5 rounded bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                  >
                    Stamp
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTextPos(null);
                      setTextDraft('');
                    }}
                    className="px-1.5 py-0.5 rounded bg-white/20 text-white cursor-pointer"
                  >
                    Esc
                  </button>
                </div>
              </div>
              <textarea
                autoFocus
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    commitText();
                  }
                  if (e.key === 'Escape') {
                    setTextPos(null);
                    setTextDraft('');
                  }
                }}
                placeholder="Write paragraphs or titles... (Ctrl+Enter to stamp)"
                style={{
                  width: '100%',
                  minHeight: textBoxSize.h * zoom,
                  color: color1,
                  fontFamily: `"${textFont}", Arial, sans-serif`,
                  fontSize: `${textSizePx * zoom}px`,
                  lineHeight: 1.24,
                  fontWeight: textBold ? 700 : 400,
                  fontStyle: textItalic ? 'italic' : 'normal',
                  textDecoration: textUnderline ? 'underline' : 'none',
                  background: 'transparent',
                }}
                onMouseUp={(e) => {
                  const ta = e.currentTarget;
                  setTextBoxSize({
                    w: Math.max(140, Math.round(ta.offsetWidth / zoom)),
                    h: Math.max(70, Math.round(ta.offsetHeight / zoom)),
                  });
                }}
                className="p-1.5 outline-none resize block leading-tight"
              />
            </div>
          )}
        </div>
      </div>

      {/* Classic Paint Bottom Status Strip */}
      <div className={`px-3 py-1 border-t flex items-center justify-between text-[11px] font-mono ${isDark ? 'bg-[#161C28] border-slate-700 text-slate-300' : 'bg-[#F0F4F9] border-[#B8C4D4] text-slate-700'}`}>
        <div className="flex items-center gap-4">
          <span>{cursorCoords ? `${cursorCoords.x}, ${cursorCoords.y} px` : 'Ready'}</span>
          <span>Canvas: {CANVAS_W} × {CANVAS_H} px</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span>Zoom:</span>
          {([1, 2, 4] as const).map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZoom(z)}
              className={`px-1.5 py-0.5 rounded cursor-pointer ${zoom === z ? 'bg-[#3399FF] text-white' : 'hover:bg-black/10'}`}
            >
              {z * 100}%
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
