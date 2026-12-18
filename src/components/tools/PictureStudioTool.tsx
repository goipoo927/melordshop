import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  Download,
  Undo2,
  Redo2,
  Sparkles,
  Pipette,
  Copy,
  Check,
  Layers,
  Grid3X3,
  Palette,
  Type,
  Sliders,
  Crop,
  Eraser,
  Wand2,
  Maximize,
  Shuffle,
  Info,
} from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';
import {
  computeAspectResize,
  formatBytes,
  luminanceToAsciiChar,
  rgbColorDistance,
} from '../../utils/imageProcessor';

export interface GeneratedImageRecord {
  id: string;
  prompt: string;
  stylePreset: string;
  aspectRatio: string;
  mode: string;
  title: string;
  svgMarkup?: string;
  dataUrl: string;
  createdAt: string;
}

interface PictureStudioToolProps {
  preset?: string;
  variant: VariantId;
  cloudImageHistory?: GeneratedImageRecord[];
  onSaveCreation: (title: string, summary: string) => void;
  onImageGenerated?: (item: GeneratedImageRecord) => void;
}

type StudioTab =
  | 'ai-create'
  | 'editor'
  | 'background'
  | 'crop'
  | 'compress'
  | 'filters'
  | 'text'
  | 'batch'
  | 'pixel-art'
  | 'ascii-art'
  | 'palette';

const SAMPLE_IMAGES = [
  { label: 'Playground Cabinet', url: '/src/assets/images/hero_bored_playground_1797366857480.jpg' },
  { label: 'Sand Chamber', url: '/src/assets/images/tool_falling_sand_1797366857217.jpg' },
  { label: 'Hybrid Fauna', url: '/src/assets/images/tool_impossible_animals_1797366857216.jpg' },
  { label: 'Noir Mystery', url: '/src/assets/images/tool_murder_mystery_1797366857249.jpg' },
];

const AI_STYLE_PRESETS = [
  'Editorial Poster',
  'Isometric Tech',
  'Retro Arcade',
  'Botanical Print',
  'Monochrome Blueprint',
];

const AI_ASPECT_RATIOS: Array<'1:1' | '16:9' | '4:3' | '3:4'> = ['1:1', '16:9', '4:3', '3:4'];

const FILTER_PRESETS: Record<string, { brightness: number; contrast: number; saturate: number; sepia: number; grayscale: number; hue: number }> = {
  crisp: { brightness: 106, contrast: 118, saturate: 112, sepia: 0, grayscale: 0, hue: 0 },
  warm: { brightness: 104, contrast: 106, saturate: 120, sepia: 24, grayscale: 0, hue: 0 },
  noir: { brightness: 98, contrast: 132, saturate: 0, sepia: 0, grayscale: 100, hue: 0 },
  vivid: { brightness: 104, contrast: 115, saturate: 155, sepia: 0, grayscale: 0, hue: 0 },
  matte: { brightness: 105, contrast: 88, saturate: 88, sepia: 8, grayscale: 0, hue: 0 },
  reset: { brightness: 100, contrast: 100, saturate: 100, sepia: 0, grayscale: 0, hue: 0 },
};

const PIXEL_PALETTE = ['#090A0E', '#FFFFFF', '#22D3EE', '#F43F5E', '#F59E0B', '#22C55E', '#6366F1', '#A855F7', '#94A3B8'];
const LOCAL_GEN_HISTORY_KEY = 'boredhumans_v2_picture_history';

function svgMarkupToDataUrl(svgMarkup: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
}

export const PictureStudioTool: React.FC<PictureStudioToolProps> = ({
  preset = 'ai-create',
  variant,
  cloudImageHistory,
  onSaveCreation,
  onImageGenerated,
}) => {
  const isDark = variant === 'midnight';
  const validTabs: StudioTab[] = [
    'ai-create',
    'editor',
    'background',
    'crop',
    'compress',
    'filters',
    'text',
    'batch',
    'pixel-art',
    'ascii-art',
    'palette',
  ];
  const initialTab = (validTabs.includes(preset as StudioTab) ? preset : 'ai-create') as StudioTab;

  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [sourceUrl, setSourceUrl] = useState<string>(SAMPLE_IMAGES[0].url);
  const [origSize, setOrigSize] = useState<{ w: number; h: number }>({ w: 800, h: 500 });
  const [history, setHistory] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  // AI Image Creator & Remix State
  const [aiPrompt, setAiPrompt] = useState('Midnight observatory dome glowing beneath twin cyan moons');
  const [aiStyle, setAiStyle] = useState(AI_STYLE_PRESETS[0]);
  const [aiAspect, setAiAspect] = useState<'1:1' | '16:9' | '4:3' | '3:4'>('1:1');
  const [aiMode, setAiMode] = useState<'vector' | 'generative'>('vector');
  const [variationCounter, setVariationCounter] = useState(0);
  const [aiCreateLoading, setAiCreateLoading] = useState(false);
  const [aiCreateError, setAiCreateError] = useState<string | null>(null);
  const [aiCreateInfo, setAiCreateInfo] = useState<{ title: string; styleNotes: string; palette: string[] } | null>(null);
  const [remixInstruction, setRemixInstruction] = useState('');
  const [isSourceGeneratedSvg, setIsSourceGeneratedSvg] = useState(false);
  const [localGenHistory, setLocalGenHistory] = useState<GeneratedImageRecord[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_GEN_HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const generationHistory =
    cloudImageHistory && cloudImageHistory.length > 0 ? cloudImageHistory : localGenHistory;

  // Adjustments & Filter state
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [sepia, setSepia] = useState(0);
  const [grayscale, setGrayscale] = useState(0);
  const [hue, setHue] = useState(0);
  const [blurPx, setBlurPx] = useState(0);
  const [crispUpscale, setCrispUpscale] = useState(false);

  // Resize & Crop
  const [targetW, setTargetW] = useState<number>(800);
  const [targetH, setTargetH] = useState<number>(500);
  const [lockAspect, setLockAspect] = useState(true);
  const [cropRatio, setCropRatio] = useState<'original' | '1:1' | '16:9' | '4:3'>('original');

  // Background Remover / Replacer
  const [bgRemoveEnabled, setBgRemoveEnabled] = useState(false);
  const [keyColor, setKeyColor] = useState('#12141b');
  const [tolerance, setTolerance] = useState(55);
  const [bgReplaceMode, setBgReplaceMode] = useState<'transparent' | 'solid' | 'gradient'>('transparent');
  const [bgSolidColor, setBgSolidColor] = useState('#f8fafc');
  const [eyedropperActive, setEyedropperActive] = useState(false);

  // Text Overlay
  const [overlayText, setOverlayText] = useState('');
  const [overlaySize, setOverlaySize] = useState(36);
  const [overlayColor, setOverlayColor] = useState('#ffffff');
  const [overlayPos, setOverlayPos] = useState<'top' | 'center' | 'bottom'>('bottom');

  // Compare & Export
  const [comparePct, setComparePct] = useState(100);
  const [exportFormat, setExportFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [exportQuality, setExportQuality] = useState(0.9);
  const [outputBytes, setOutputBytes] = useState<number>(0);
  const [processedDataUrl, setProcessedDataUrl] = useState<string>('');

  // Batch files
  const [batchItems, setBatchItems] = useState<Array<{ name: string; url: string; size: number }>>([]);

  // Pixel art
  const [pixelGridSize, setPixelGridSize] = useState<16 | 32>(16);
  const [pixels, setPixels] = useState<string[]>(() => Array(16 * 16).fill(''));
  const [pixelColor, setPixelColor] = useState(PIXEL_PALETTE[2]);

  // ASCII & Palette
  const [asciiOutput, setAsciiOutput] = useState('');
  const [asciiWidth, setAsciiWidth] = useState(64);
  const [paletteColors, setPaletteColors] = useState<string[]>([]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  // Gemini AI Analysis
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiFeedback, setAiFeedback] = useState<{
    caption: string;
    dominantMood: string;
    suggestedFilterPreset: string;
    tips: string[];
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const recordGeneration = (rec: GeneratedImageRecord) => {
    const next = [rec, ...localGenHistory.filter((x) => x.id !== rec.id)].slice(0, 18);
    setLocalGenHistory(next);
    try {
      localStorage.setItem(LOCAL_GEN_HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore quota
    }
    onImageGenerated?.(rec);
  };

  // Load current source image & render canvas
  const renderCanvas = () => {
    const img = loadedImgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;

    const srcW = img.naturalWidth || 800;
    const srcH = img.naturalHeight || 500;

    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (cropRatio !== 'original') {
      const [rw, rh] = cropRatio.split(':').map(Number);
      const want = rw / rh;
      const cur = srcW / srcH;
      if (cur > want) {
        sw = Math.round(srcH * want);
        sx = Math.round((srcW - sw) / 2);
      } else {
        sh = Math.round(srcW / want);
        sy = Math.round((srcH - sh) / 2);
      }
    }

    const outW = Math.max(32, Math.min(2048, targetW || sw));
    const outH = Math.max(32, Math.min(2048, targetH || sh));
    canvas.width = outW;
    canvas.height = outH;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.clearRect(0, 0, outW, outH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.save();
    const effectiveContrast = crispUpscale ? Math.min(200, contrast + 12) : contrast;
    ctx.filter = `brightness(${brightness}%) contrast(${effectiveContrast}%) saturate(${saturate}%) sepia(${sepia}%) grayscale(${grayscale}%) hue-rotate(${hue}deg) blur(${blurPx}px)`;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    ctx.restore();

    if (bgRemoveEnabled) {
      const hex = keyColor.replace('#', '');
      const kr = parseInt(hex.slice(0, 2), 16) || 0;
      const kg = parseInt(hex.slice(2, 4), 16) || 0;
      const kb = parseInt(hex.slice(4, 6), 16) || 0;
      const imgData = ctx.getImageData(0, 0, outW, outH);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        if (rgbColorDistance(d[i], d[i + 1], d[i + 2], kr, kg, kb) <= tolerance) {
          d[i + 3] = 0;
        }
      }
      ctx.putImageData(imgData, 0, 0);

      if (bgReplaceMode !== 'transparent') {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-over';
        if (bgReplaceMode === 'solid') {
          ctx.fillStyle = bgSolidColor;
        } else {
          const grad = ctx.createLinearGradient(0, 0, outW, outH);
          grad.addColorStop(0, '#0f172a');
          grad.addColorStop(1, '#0891b2');
          ctx.fillStyle = grad;
        }
        ctx.fillRect(0, 0, outW, outH);
        ctx.restore();
      }
    }

    if (overlayText.trim()) {
      ctx.save();
      ctx.font = `700 ${overlaySize}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = overlayColor;
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 10;
      const y =
        overlayPos === 'top'
          ? Math.max(overlaySize + 16, 40)
          : overlayPos === 'center'
            ? outH / 2
            : outH - 28;
      ctx.fillText(overlayText.trim(), outW / 2, y);
      ctx.restore();
    }

    const sampleData = ctx.getImageData(0, 0, outW, outH);
    const px = sampleData.data;
    const buckets = new Map<string, number>();
    const step = Math.max(4, Math.floor((outW * outH) / 900)) * 4;
    for (let i = 0; i < px.length; i += step) {
      if (px[i + 3] < 120) continue;
      const r = Math.round(px[i] / 24) * 24;
      const g = Math.round(px[i + 1] / 24) * 24;
      const b = Math.round(px[i + 2] / 24) * 24;
      const hex = `#${[r, g, b].map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('')}`;
      buckets.set(hex, (buckets.get(hex) ?? 0) + 1);
    }
    setPaletteColors(
      [...buckets.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([hex]) => hex)
    );

    const cols = Math.min(asciiWidth, outW);
    const rows = Math.max(8, Math.round((cols * outH) / outW / 2));
    const lines: string[] = [];
    for (let r = 0; r < rows; r++) {
      let line = '';
      const py = Math.min(outH - 1, Math.floor((r / rows) * outH));
      for (let c = 0; c < cols; c++) {
        const pxX = Math.min(outW - 1, Math.floor((c / cols) * outW));
        const idx = (py * outW + pxX) * 4;
        line += luminanceToAsciiChar(px[idx], px[idx + 1], px[idx + 2]);
      }
      lines.push(line);
    }
    setAsciiOutput(lines.join('\n'));

    try {
      const url = canvas.toDataURL(exportFormat, exportQuality);
      setProcessedDataUrl(url);
      const base64Len = url.split(',')[1]?.length ?? 0;
      setOutputBytes(Math.round((base64Len * 3) / 4));
    } catch {
      // ignore tainted canvas edge case
    }
  };

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadedImgRef.current = img;
      const w = img.naturalWidth || 720;
      const h = img.naturalHeight || 720;
      setOrigSize({ w, h });
      setTargetW(Math.min(1200, w));
      setTargetH(Math.round((Math.min(1200, w) / Math.max(1, w)) * h));
      setTimeout(renderCanvas, 20);
    };
    img.src = sourceUrl;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceUrl]);

  useEffect(() => {
    renderCanvas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    brightness,
    contrast,
    saturate,
    sepia,
    grayscale,
    hue,
    blurPx,
    crispUpscale,
    targetW,
    targetH,
    cropRatio,
    bgRemoveEnabled,
    keyColor,
    tolerance,
    bgReplaceMode,
    bgSolidColor,
    overlayText,
    overlaySize,
    overlayColor,
    overlayPos,
    exportFormat,
    exportQuality,
    asciiWidth,
  ]);

  const generateAiArtwork = async (isVariation = false, overrideMode?: 'vector' | 'generative') => {
    if (!aiPrompt.trim() || aiCreateLoading) return;
    setAiCreateLoading(true);
    setAiCreateError(null);
    const nextSeed = isVariation ? variationCounter + 1 : 0;
    if (isVariation) setVariationCounter(nextSeed);
    const chosenMode = overrideMode ?? aiMode;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 42000);
    try {
      const res = await fetch('/api/ai/image-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: aiPrompt.trim(),
          stylePreset: aiStyle,
          aspectRatio: aiAspect,
          variationSeed: nextSeed,
          mode: chosenMode,
        }),
      });
      const data = (await res.json()) as {
        title?: string;
        palette?: string[];
        styleNotes?: string;
        aspectRatio?: string;
        svgMarkup?: string;
        mode?: string;
        error?: string;
      };
      if (!res.ok || !data.svgMarkup) {
        throw new Error(data.error || 'Artwork generation failed.');
      }
      const url = svgMarkupToDataUrl(data.svgMarkup);
      setHistory((h) => [...h.slice(-10), sourceUrl]);
      setRedoStack([]);
      setSourceUrl(url);
      setIsSourceGeneratedSvg(true);
      setAiCreateInfo({
        title: data.title ?? 'Generated Artwork',
        styleNotes: data.styleNotes ?? '',
        palette: data.palette ?? [],
      });
      recordGeneration({
        id: `img_${Date.now()}`,
        prompt: aiPrompt.trim(),
        stylePreset: aiStyle,
        aspectRatio: data.aspectRatio ?? aiAspect,
        mode: data.mode ?? chosenMode,
        title: data.title ?? 'AI Artwork',
        svgMarkup: data.svgMarkup,
        dataUrl: url,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setAiCreateError('AI generation timed out after 42s. Retry or switch to Procedural Poster mode.');
      } else {
        setAiCreateError(err instanceof Error ? err.message : 'Network error.');
      }
    } finally {
      window.clearTimeout(timer);
      setAiCreateLoading(false);
    }
  };

  const applyAiRemixEdit = async () => {
    if (!remixInstruction.trim() || aiCreateLoading) return;
    setAiCreateLoading(true);
    setAiCreateError(null);

    try {
      const editType = isSourceGeneratedSvg ? 'vector-remix' : 'photo-grade';
      const res = await fetch('/api/ai/image-edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          editType,
          instruction: remixInstruction.trim(),
          prompt: aiPrompt,
          stylePreset: aiStyle,
          aspectRatio: aiAspect,
          ...(editType === 'photo-grade' && processedDataUrl
            ? { imageBase64: processedDataUrl, mimeType: exportFormat }
            : {}),
        }),
      });
      const data = (await res.json()) as {
        editType?: 'vector-remix' | 'photo-grade';
        title?: string;
        editSummary?: string;
        palette?: string[];
        svgMarkup?: string;
        brightness?: number;
        contrast?: number;
        saturate?: number;
        sepia?: number;
        grayscale?: number;
        hue?: number;
        overlayText?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'AI edit failed.');

      if (data.editType === 'vector-remix' && data.svgMarkup) {
        const url = svgMarkupToDataUrl(data.svgMarkup);
        setHistory((h) => [...h.slice(-10), sourceUrl]);
        setRedoStack([]);
        setSourceUrl(url);
        setIsSourceGeneratedSvg(true);
        setAiCreateInfo({
          title: data.title ?? 'Remixed Artwork',
          styleNotes: data.editSummary ?? '',
          palette: data.palette ?? [],
        });
        recordGeneration({
          id: `remix_${Date.now()}`,
          prompt: `${aiPrompt} (${remixInstruction.trim()})`,
          stylePreset: aiStyle,
          aspectRatio: aiAspect,
          mode: 'ai-remix',
          title: data.title ?? 'Remixed Artwork',
          svgMarkup: data.svgMarkup,
          dataUrl: url,
          createdAt: new Date().toISOString(),
        });
      } else if (data.editType === 'photo-grade') {
        if (typeof data.brightness === 'number') setBrightness(data.brightness);
        if (typeof data.contrast === 'number') setContrast(data.contrast);
        if (typeof data.saturate === 'number') setSaturate(data.saturate);
        if (typeof data.sepia === 'number') setSepia(data.sepia);
        if (typeof data.grayscale === 'number') setGrayscale(data.grayscale);
        if (typeof data.hue === 'number') setHue(data.hue);
        if (typeof data.overlayText === 'string' && data.overlayText.trim()) {
          setOverlayText(data.overlayText.trim());
        }
        setAiCreateInfo({
          title: data.title ?? 'AI Photo Grade Applied',
          styleNotes: data.editSummary ?? 'Color adjustments updated live on canvas.',
          palette: paletteColors,
        });
      }
      setRemixInstruction('');
    } catch (err) {
      setAiCreateError(err instanceof Error ? err.message : 'AI edit failed.');
    } finally {
      setAiCreateLoading(false);
    }
  };

  const applySupersampleUpscale = (factor: 1.5 | 2) => {
    const nextW = Math.min(2048, Math.round(targetW * factor));
    const nextH = Math.min(2048, Math.round(targetH * factor));
    setTargetW(nextW);
    setTargetH(nextH);
    setCrispUpscale(true);
    setAiCreateInfo({
      title: `Upscaled ${factor}x (${nextW}×${nextH}px)`,
      styleNotes: 'High-quality canvas bicubic resampling with micro-contrast clarity enabled.',
      palette: paletteColors,
    });
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setHistory((h) => [...h.slice(-10), sourceUrl]);
        setRedoStack([]);
        setSourceUrl(reader.result);
        setIsSourceGeneratedSvg(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBatchUpload = async (files: FileList) => {
    const processed: Array<{ name: string; url: string; size: number }> = [];
    for (const file of Array.from(files).slice(0, 8)) {
      const dataUrl = await new Promise<string>((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.readAsDataURL(file);
      });
      const img = await new Promise<HTMLImageElement>((resolve) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.src = dataUrl;
      });
      const c = document.createElement('canvas');
      const resized = computeAspectResize(img.naturalWidth, img.naturalHeight, targetW, null, true);
      c.width = resized.width;
      c.height = resized.height;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const out = c.toDataURL(exportFormat, exportQuality);
        const bytes = Math.round(((out.split(',')[1]?.length ?? 0) * 3) / 4);
        processed.push({ name: file.name, url: out, size: bytes });
      }
    }
    setBatchItems(processed);
  };

  const applyFilterPreset = (name: string) => {
    const p = FILTER_PRESETS[name];
    if (!p) return;
    setBrightness(p.brightness);
    setContrast(p.contrast);
    setSaturate(p.saturate);
    setSepia(p.sepia);
    setGrayscale(p.grayscale);
    setHue(p.hue);
    setCrispUpscale(false);
  };

  const bakeCurrentSnapshot = () => {
    if (!processedDataUrl) return;
    setHistory((h) => [...h.slice(-10), sourceUrl]);
    setRedoStack([]);
    setSourceUrl(processedDataUrl);
    setIsSourceGeneratedSvg(false);
    applyFilterPreset('reset');
    setBgRemoveEnabled(false);
    setOverlayText('');
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!eyedropperActive || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const px = ctx.getImageData(x, y, 1, 1).data;
    const hex = `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    setKeyColor(hex);
    setBgRemoveEnabled(true);
    setEyedropperActive(false);
  };

  const analyzeWithAi = async () => {
    if (!processedDataUrl) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/picture-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: processedDataUrl,
          mimeType: exportFormat,
          task: tab,
        }),
      });
      const data = (await res.json()) as {
        caption?: string;
        dominantMood?: string;
        suggestedFilterPreset?: string;
        tips?: string[];
        error?: string;
      };
      if (!res.ok || !data.caption) throw new Error(data.error || 'Image analysis failed.');
      setAiFeedback({
        caption: data.caption,
        dominantMood: data.dominantMood ?? 'Balanced',
        suggestedFilterPreset: data.suggestedFilterPreset ?? 'crisp',
        tips: data.tips ?? [],
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setAiLoading(false);
    }
  };

  const downloadCanvas = () => {
    if (!processedDataUrl) return;
    const ext = exportFormat.split('/')[1] || 'png';
    const a = document.createElement('a');
    a.href = processedDataUrl;
    a.download = `picture-studio-${Date.now()}.${ext}`;
    a.click();
  };

  const exportPixelArt = () => {
    const c = document.createElement('canvas');
    const scale = 16;
    c.width = pixelGridSize * scale;
    c.height = pixelGridSize * scale;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    pixels.forEach((col, i) => {
      if (!col) return;
      const x = (i % pixelGridSize) * scale;
      const y = Math.floor(i / pixelGridSize) * scale;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, scale, scale);
    });
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `sprite-${pixelGridSize}x${pixelGridSize}.png`;
    a.click();
  };

  const tabClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
      active
        ? isDark
          ? 'bg-cyan-500 text-slate-950 border-cyan-400'
          : 'bg-rose-600 text-white border-rose-600'
        : isDark
          ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
          : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
    }`;

  return (
    <div className="space-y-5">
      {/* Unified Picture Studio Mode Tabs */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Picture Studio tools">
        {[
          ['ai-create', 'AI Creator & Remix', Wand2],
          ['editor', 'Color & Resize', Sliders],
          ['background', 'Background Key', Eraser],
          ['crop', 'Crop & Aspect', Crop],
          ['filters', 'Filter Presets', Sparkles],
          ['text', 'Text Overlay', Type],
          ['compress', 'Convert & Compress', Download],
          ['batch', 'Batch Export', Layers],
          ['pixel-art', 'Pixel Sprite', Grid3X3],
          ['ascii-art', 'Photo to ASCII', Copy],
          ['palette', 'Color Palette', Palette],
        ].map(([id, label, Icon]) => {
          const Comp = Icon as React.ComponentType<{ className?: string }>;
          return (
            <button
              key={String(id)}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id as StudioTab)}
              className={tabClass(tab === id)}
            >
              <Comp className="w-3.5 h-3.5" />
              {String(label)}
            </button>
          );
        })}
      </div>

      {tab === 'pixel-art' ? (
        <div className={`rounded-xl border p-5 space-y-4 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {PIXEL_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setPixelColor(c)}
                  aria-label={`Color ${c}`}
                  className={`w-7 h-7 rounded-md border-2 cursor-pointer ${pixelColor === c ? 'border-cyan-400 scale-110' : 'border-black/20'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <button
                type="button"
                onClick={() => setPixelColor('')}
                className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                  pixelColor === '' ? 'border-cyan-400 text-cyan-300' : isDark ? 'border-slate-700 text-slate-300' : 'border-stone-300 text-stone-700'
                }`}
              >
                Eraser
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const nextSize = pixelGridSize === 16 ? 32 : 16;
                  setPixelGridSize(nextSize);
                  setPixels(Array(nextSize * nextSize).fill(''));
                }}
                className={tabClass(false)}
              >
                Grid: {pixelGridSize}×{pixelGridSize}
              </button>
              <button
                type="button"
                onClick={() => setPixels(Array(pixelGridSize * pixelGridSize).fill(''))}
                className={tabClass(false)}
              >
                Clear
              </button>
              <button type="button" onClick={exportPixelArt} className={tabClass(true)}>
                <Download className="w-3.5 h-3.5" />
                Export PNG
              </button>
            </div>
          </div>

          <div
            className="grid mx-auto max-w-[420px] border border-slate-700 bg-white/5"
            style={{ gridTemplateColumns: `repeat(${pixelGridSize}, minmax(0, 1fr))` }}
          >
            {pixels.map((c, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Pixel ${idx}`}
                onClick={() =>
                  setPixels((prev) => {
                    const next = [...prev];
                    next[idx] = pixelColor;
                    return next;
                  })
                }
                className="aspect-square border border-slate-800/30 cursor-crosshair"
                style={{ backgroundColor: c || 'transparent' }}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] items-start">
          {/* Left: Drop Zone, Before/After Canvas, History */}
          <div className="space-y-3">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file && file.type.startsWith('image/')) handleFileUpload(file);
              }}
              className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 ${
                isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <label className={tabClass(true)}>
                  <Upload className="w-3.5 h-3.5" />
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f);
                    }}
                    className="hidden"
                  />
                </label>
                {SAMPLE_IMAGES.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      setHistory((h) => [...h.slice(-10), sourceUrl]);
                      setSourceUrl(s.url);
                      setIsSourceGeneratedSvg(false);
                    }}
                    className={`px-2.5 py-1.5 text-[11px] rounded-lg border cursor-pointer ${
                      sourceUrl === s.url
                        ? isDark
                          ? 'border-cyan-400 text-cyan-300 bg-slate-900'
                          : 'border-rose-500 text-rose-700 bg-rose-50'
                        : isDark
                          ? 'border-slate-800 text-slate-400 bg-slate-900'
                          : 'border-stone-200 text-stone-600 bg-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={() => {
                    const prev = history[history.length - 1];
                    if (!prev) return;
                    setRedoStack((r) => [...r, sourceUrl]);
                    setHistory((h) => h.slice(0, -1));
                    setSourceUrl(prev);
                  }}
                  className={`${tabClass(false)} disabled:opacity-40`}
                  aria-label="Undo edit"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={redoStack.length === 0}
                  onClick={() => {
                    const next = redoStack[redoStack.length - 1];
                    if (!next) return;
                    setHistory((h) => [...h, sourceUrl]);
                    setRedoStack((r) => r.slice(0, -1));
                    setSourceUrl(next);
                  }}
                  className={`${tabClass(false)} disabled:opacity-40`}
                  aria-label="Redo edit"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Canvas Preview with Before/After Split */}
            <div className={`relative rounded-xl overflow-hidden border ${isDark ? 'border-slate-800 bg-[#0B0E14]' : 'border-stone-300 bg-stone-200'}`}>
              <div className="relative w-full flex items-center justify-center min-h-[280px] max-h-[460px]">
                <canvas
                  ref={canvasRef}
                  onClick={handleCanvasClick}
                  className={`max-w-full max-h-[460px] object-contain ${eyedropperActive ? 'cursor-crosshair' : ''}`}
                />
                {comparePct < 100 && (
                  <div
                    className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center"
                    style={{ clipPath: `inset(0 ${comparePct}% 0 0)` }}
                  >
                    <img src={sourceUrl} alt="Original comparison" className="max-w-full max-h-[460px] object-contain" />
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <label className={`flex items-center gap-2 ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                <span>Before / After</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={comparePct}
                  onChange={(e) => setComparePct(Number(e.target.value))}
                  className="w-28 accent-cyan-400"
                />
              </label>
              <div className={`font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                {targetW}×{targetH}px · {formatBytes(outputBytes)}
              </div>
            </div>

            {/* Generation History Gallery */}
            {generationHistory.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider opacity-65">
                  AI Studio History ({generationHistory.length})
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {generationHistory.map((item) => {
                    const thumbSrc = item.svgMarkup ? svgMarkupToDataUrl(item.svgMarkup) : item.dataUrl;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setHistory((h) => [...h.slice(-10), sourceUrl]);
                          setSourceUrl(thumbSrc);
                          setIsSourceGeneratedSvg(Boolean(item.svgMarkup));
                          setAiPrompt(item.prompt);
                        }}
                        className={`shrink-0 w-24 rounded-lg border overflow-hidden text-left cursor-pointer ${
                          isDark ? 'bg-slate-900 border-slate-800 hover:border-cyan-400' : 'bg-white border-stone-200 hover:border-rose-400'
                        }`}
                      >
                        {thumbSrc && (
                          <img src={thumbSrc} alt={item.title} className="w-full h-14 object-cover" />
                        )}
                        <div className="p-1.5 text-[10px] truncate font-medium">{item.title}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right: Active Tool Controls & AI Studio */}
          <div className={`rounded-xl border p-5 space-y-4 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
            {tab === 'ai-create' && (
              <div className="space-y-4 text-xs">
                <div className="space-y-1">
                  <div className="font-semibold text-sm flex items-center gap-1.5">
                    <Wand2 className="w-4 h-4 text-cyan-400" />
                    AI Vector Artwork &amp; Poster Creator
                  </div>
                  <p className="opacity-70 leading-relaxed">
                    Generates multi-layered SVG artwork with Gemini and renders live onto the canvas for cropping, grading, upscaling, and PNG/WebP export.
                  </p>
                </div>

                <label className="block space-y-1.5">
                  <span className="font-medium">Creative Prompt</span>
                  <textarea
                    rows={3}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Describe a poster, scene, creature, or geometric emblem..."
                    className={`w-full px-3 py-2 rounded-lg border outline-none ${
                      isDark ? 'bg-slate-900 border-slate-800 text-slate-100 focus:border-cyan-400' : 'bg-white border-stone-300 text-stone-900'
                    }`}
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="font-medium">Style Preset</span>
                  <div className="flex flex-wrap gap-1.5">
                    {AI_STYLE_PRESETS.map((st) => (
                      <button key={st} type="button" onClick={() => setAiStyle(st)} className={tabClass(aiStyle === st)}>
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-medium">Aspect Ratio</span>
                  <div className="flex flex-wrap gap-1.5">
                    {AI_ASPECT_RATIOS.map((r) => (
                      <button key={r} type="button" onClick={() => setAiAspect(r)} className={tabClass(aiAspect === r)}>
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-medium">Generation Mode</span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAiMode('vector')}
                      className={tabClass(aiMode === 'vector')}
                    >
                      Gemini AI Vector
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiMode('generative')}
                      className={tabClass(aiMode === 'generative')}
                    >
                      Instant Procedural Poster
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={aiCreateLoading || !aiPrompt.trim()}
                    onClick={() => generateAiArtwork(false)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50 ${
                      isDark ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400' : 'bg-rose-600 text-white hover:bg-rose-700'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiCreateLoading ? 'Generating...' : 'Generate Artwork'}
                  </button>
                  <button
                    type="button"
                    disabled={aiCreateLoading || !aiPrompt.trim()}
                    onClick={() => generateAiArtwork(true)}
                    className={tabClass(false)}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Variation
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-800/30 space-y-2">
                  <div className="font-medium">AI Remix / Guided Canvas Edit</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={remixInstruction}
                      onChange={(e) => setRemixInstruction(e.target.value)}
                      placeholder={isSourceGeneratedSvg ? 'e.g., shift palette to warm dusk gold' : 'e.g., moody cyber cyan film grade'}
                      className={`flex-1 px-3 py-2 rounded-lg border outline-none ${
                        isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-stone-300'
                      }`}
                    />
                    <button
                      type="button"
                      disabled={aiCreateLoading || !remixInstruction.trim()}
                      onClick={applyAiRemixEdit}
                      className={tabClass(true)}
                    >
                      Apply Edit
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/30 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium flex items-center gap-1.5">
                    <Maximize className="w-3.5 h-3.5" />
                    Canvas Upscale
                  </span>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => applySupersampleUpscale(1.5)} className={tabClass(false)}>
                      1.5× Clarity
                    </button>
                    <button type="button" onClick={() => applySupersampleUpscale(2)} className={tabClass(false)}>
                      2× Crisp
                    </button>
                  </div>
                </div>

                {aiCreateError && (
                  <div role="alert" className="p-2.5 rounded-lg border border-red-500/40 bg-red-500/10 text-red-400 space-y-2">
                    <div>{aiCreateError}</div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => generateAiArtwork(false)}
                        className="px-2.5 py-1 rounded border border-red-400/50 text-red-200 cursor-pointer"
                      >
                        Retry AI
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAiMode('generative');
                          generateAiArtwork(false, 'generative');
                        }}
                        className="px-2.5 py-1 rounded border border-cyan-400/50 text-cyan-200 cursor-pointer"
                      >
                        Render Instant Poster
                      </button>
                    </div>
                  </div>
                )}

                {aiCreateInfo && (
                  <div className={`p-3 rounded-lg border space-y-1.5 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200'}`}>
                    <div className="font-semibold">{aiCreateInfo.title}</div>
                    {aiCreateInfo.styleNotes && <p className="opacity-80">{aiCreateInfo.styleNotes}</p>}
                  </div>
                )}

                <div className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 opacity-75 ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-stone-200 bg-white'}`}>
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    AI Vector Artwork runs directly on Gemini, or switch to Instant Procedural Poster for offline deterministic vector rendering.
                  </span>
                </div>
              </div>
            )}

            {(tab === 'editor' || tab === 'filters') && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {Object.keys(FILTER_PRESETS).map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => applyFilterPreset(name)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border capitalize cursor-pointer ${
                        isDark ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-cyan-400' : 'bg-white border-stone-200 text-stone-800 hover:border-rose-400'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                {(
                  [
                    ['Brightness', brightness, setBrightness, 40, 180, '%'],
                    ['Contrast', contrast, setContrast, 50, 180, '%'],
                    ['Saturation', saturate, setSaturate, 0, 200, '%'],
                    ['Sepia', sepia, setSepia, 0, 100, '%'],
                    ['Grayscale', grayscale, setGrayscale, 0, 100, '%'],
                    ['Hue Shift', hue, setHue, -180, 180, '°'],
                    ['Blur', blurPx, setBlurPx, 0, 12, 'px'],
                  ] as const
                ).map(([label, val, setter, min, max, unit]) => (
                  <label key={label} className="block space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className={isDark ? 'text-slate-300' : 'text-stone-700'}>{label}</span>
                      <span className="font-mono tabular-nums opacity-75">
                        {val}
                        {unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={val}
                      onChange={(e) => setter(Number(e.target.value))}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                ))}
              </div>
            )}

            {tab === 'background' && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Chroma Background Removal</span>
                  <button
                    type="button"
                    onClick={() => setBgRemoveEnabled((v) => !v)}
                    className={tabClass(bgRemoveEnabled)}
                  >
                    {bgRemoveEnabled ? 'Active' : 'Enable'}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2">
                    <span>Key Color</span>
                    <input type="color" value={keyColor} onChange={(e) => setKeyColor(e.target.value)} />
                  </label>
                  <button
                    type="button"
                    onClick={() => setEyedropperActive((v) => !v)}
                    className={tabClass(eyedropperActive)}
                  >
                    <Pipette className="w-3.5 h-3.5" />
                    {eyedropperActive ? 'Click Canvas...' : 'Pick From Image'}
                  </button>
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span>Color Tolerance</span>
                    <span className="font-mono">{tolerance}</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={150}
                    value={tolerance}
                    onChange={(e) => setTolerance(Number(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </label>
                <div className="space-y-1.5">
                  <span>Replacement Backdrop</span>
                  <div className="flex flex-wrap gap-2">
                    {(['transparent', 'solid', 'gradient'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setBgReplaceMode(m)}
                        className={tabClass(bgReplaceMode === m)}
                      >
                        {m}
                      </button>
                    ))}
                    {bgReplaceMode === 'solid' && (
                      <input type="color" value={bgSolidColor} onChange={(e) => setBgSolidColor(e.target.value)} />
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'crop' && (
              <div className="space-y-3 text-xs">
                <div className="font-semibold">Aspect Crop &amp; Resize</div>
                <div className="flex flex-wrap gap-1.5">
                  {(['original', '1:1', '16:9', '4:3'] as const).map((r) => (
                    <button key={r} type="button" onClick={() => setCropRatio(r)} className={tabClass(cropRatio === r)}>
                      {r}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span>Width (px)</span>
                    <input
                      type="number"
                      min={32}
                      max={2048}
                      value={targetW}
                      onChange={(e) => {
                        const w = Number(e.target.value) || 32;
                        const next = computeAspectResize(origSize.w, origSize.h, w, targetH, lockAspect);
                        setTargetW(next.width);
                        setTargetH(next.height);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-stone-300'}`}
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Height (px)</span>
                    <input
                      type="number"
                      min={32}
                      max={2048}
                      value={targetH}
                      onChange={(e) => {
                        const h = Number(e.target.value) || 32;
                        const next = computeAspectResize(origSize.w, origSize.h, lockAspect ? null : targetW, h, lockAspect);
                        setTargetW(next.width);
                        setTargetH(next.height);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-stone-300'}`}
                    />
                  </label>
                </div>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={lockAspect} onChange={(e) => setLockAspect(e.target.checked)} />
                  <span>Lock Original Aspect Ratio</span>
                </label>
              </div>
            )}

            {tab === 'text' && (
              <div className="space-y-3 text-xs">
                <div className="font-semibold">Caption &amp; Poster Text Overlay</div>
                <input
                  type="text"
                  value={overlayText}
                  onChange={(e) => setOverlayText(e.target.value)}
                  placeholder="Enter overlay text..."
                  className={`w-full px-3 py-2 rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'}`}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2">
                    <span>Color</span>
                    <input type="color" value={overlayColor} onChange={(e) => setOverlayColor(e.target.value)} />
                  </label>
                  <label className="flex items-center gap-2">
                    <span>Size {overlaySize}px</span>
                    <input type="range" min={16} max={96} value={overlaySize} onChange={(e) => setOverlaySize(Number(e.target.value))} />
                  </label>
                </div>
                <div className="flex gap-1.5">
                  {(['top', 'center', 'bottom'] as const).map((pos) => (
                    <button key={pos} type="button" onClick={() => setOverlayPos(pos)} className={tabClass(overlayPos === pos)}>
                      {pos}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'compress' && (
              <div className="space-y-3 text-xs">
                <div className="font-semibold">Format Conversion &amp; Compression</div>
                <div className="flex gap-2">
                  {(
                    [
                      ['image/png', 'PNG'],
                      ['image/jpeg', 'JPEG'],
                      ['image/webp', 'WebP'],
                    ] as const
                  ).map(([fmt, label]) => (
                    <button key={fmt} type="button" onClick={() => setExportFormat(fmt)} className={tabClass(exportFormat === fmt)}>
                      {label}
                    </button>
                  ))}
                </div>
                {exportFormat !== 'image/png' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span>Compression Quality</span>
                      <span className="font-mono">{Math.round(exportQuality * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={exportQuality}
                      onChange={(e) => setExportQuality(Number(e.target.value))}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                )}
                <p className={isDark ? 'text-slate-400' : 'text-stone-600'}>
                  Estimated file size: <strong className="font-mono">{formatBytes(outputBytes)}</strong>
                </p>
              </div>
            )}

            {tab === 'batch' && (
              <div className="space-y-3 text-xs">
                <div className="font-semibold">Batch Image Resizer &amp; Converter</div>
                <label className={tabClass(true)}>
                  <Upload className="w-3.5 h-3.5" />
                  Select Multiple Images
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => e.target.files && handleBatchUpload(e.target.files)}
                    className="hidden"
                  />
                </label>
                {batchItems.length > 0 && (
                  <div className="space-y-2 max-h-52 overflow-y-auto">
                    {batchItems.map((b, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 p-2 rounded border border-slate-800/40">
                        <span className="truncate">{b.name} ({formatBytes(b.size)})</span>
                        <a href={b.url} download={`processed-${b.name}`} className="text-cyan-400 underline shrink-0">
                          Download
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'ascii-art' && (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">ASCII Mosaic</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(asciiOutput).catch(() => {});
                      setCopiedHex('ascii');
                      setTimeout(() => setCopiedHex(null), 1500);
                    }}
                    className={tabClass(false)}
                  >
                    {copiedHex === 'ascii' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy ASCII
                  </button>
                </div>
                <label className="flex items-center gap-2">
                  <span>Columns ({asciiWidth})</span>
                  <input type="range" min={32} max={100} value={asciiWidth} onChange={(e) => setAsciiWidth(Number(e.target.value))} />
                </label>
                <pre className="p-2 rounded bg-black text-emerald-300 font-mono text-[8px] leading-[8px] overflow-x-auto max-h-60">
                  {asciiOutput}
                </pre>
              </div>
            )}

            {tab === 'palette' && (
              <div className="space-y-3 text-xs">
                <div className="font-semibold">Dominant Extracted Palette</div>
                <div className="grid grid-cols-2 gap-2">
                  {paletteColors.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(hex).catch(() => {});
                        setCopiedHex(hex);
                        setTimeout(() => setCopiedHex(null), 1500);
                      }}
                      className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer ${
                        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded border border-black/20" style={{ backgroundColor: hex }} />
                        <span className="font-mono">{hex}</span>
                      </span>
                      <span className="text-[10px] opacity-70">{copiedHex === hex ? 'Copied' : 'Copy'}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Shared Studio Actions & Gemini Critique */}
            <div className="pt-3 border-t border-slate-800/20 flex flex-wrap gap-2">
              <button type="button" onClick={downloadCanvas} className={tabClass(true)}>
                <Download className="w-3.5 h-3.5" />
                Export {exportFormat.split('/')[1].toUpperCase()}
              </button>
              <button type="button" onClick={bakeCurrentSnapshot} className={tabClass(false)}>
                Commit Layer
              </button>
              <button
                type="button"
                disabled={aiLoading}
                onClick={analyzeWithAi}
                className={tabClass(false)}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? 'Analyzing...' : 'AI Critique'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onSaveCreation(
                    `Studio Export (${targetW}×${targetH})`,
                    aiFeedback?.caption || aiCreateInfo?.title || `Edited in Picture Studio (${exportFormat.split('/')[1].toUpperCase()}, ${formatBytes(outputBytes)})`
                  )
                }
                className={tabClass(false)}
              >
                Save Info
              </button>
            </div>

            {aiError && (
              <div role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-2.5">
                {aiError}
              </div>
            )}

            {aiFeedback && (
              <div className={`rounded-lg border p-3 space-y-2 text-xs ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200'}`}>
                <div className="font-semibold">AI Studio Critique · {aiFeedback.dominantMood}</div>
                <p className={isDark ? 'text-slate-300' : 'text-stone-700'}>{aiFeedback.caption}</p>
                <ul className="space-y-1 opacity-85">
                  {aiFeedback.tips.map((t, i) => (
                    <li key={i}>• {t}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => applyFilterPreset(aiFeedback.suggestedFilterPreset)}
                  className={tabClass(true)}
                >
                  Apply Suggested “{aiFeedback.suggestedFilterPreset}” Look
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
