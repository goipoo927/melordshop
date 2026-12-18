import React, { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  ArrowRightLeft,
  Calculator,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  HelpCircle,
  Languages,
  Newspaper,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';
import { evaluateMathExpression, formatMathNumber } from '../../utils/mathParser';

interface UtilitiesProSuiteProps {
  preset?: string;
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

const BINARY_OP_REGEX = /[+\−\-×*÷/^]$/;

export function getTrailingBinaryOperator(expr: string): string | null {
  const match = expr.match(BINARY_OP_REGEX);
  return match ? match[0] : null;
}

export function applyCalculatorToken(expr: string, tok: string): string {
  const isBinaryOp = /^[+\−\-×*÷/^]$/.test(tok);

  if (isBinaryOp) {
    if (!expr || expr === '0') {
      if (tok === '−' || tok === '-') return '-';
      return `0${tok}`;
    }
    if (expr === '-' && (tok === '−' || tok === '-')) return '-';
    if (expr.endsWith('(')) {
      return tok === '−' || tok === '-' ? `${expr}-` : expr;
    }
    if (BINARY_OP_REGEX.test(expr)) {
      return expr.slice(0, -1) + tok;
    }
    return expr + tok;
  }

  if (tok === '.') {
    const tailSegment = expr.split(/[+\−\-×*÷/^()]/).pop() ?? '';
    if (tailSegment.includes('.')) return expr;
    if (tailSegment === '') {
      return expr === '0' ? '0.' : `${expr}0.`;
    }
    return `${expr}.`;
  }

  if (
    expr === '0' &&
    (/^[0-9(]$/.test(tok) ||
      tok === 'sin(' ||
      tok === 'cos(' ||
      tok === 'tan(' ||
      tok === 'sqrt(' ||
      tok === 'log(' ||
      tok === 'ln(' ||
      tok === 'pi')
  ) {
    return tok;
  }

  return expr + tok;
}

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar' },
  { code: 'UZS', name: 'Uzbekistani Som' },
  { code: 'RUB', name: 'Russian Ruble' },
  { code: 'KZT', name: 'Kazakhstani Tenge' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'TRY', name: 'Turkish Lira' },
  { code: 'AED', name: 'UAE Dirham' },
  { code: 'CNY', name: 'Chinese Yuan' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'KRW', name: 'South Korean Won' },
  { code: 'TJS', name: 'Tajikistani Somoni' },
  { code: 'KGS', name: 'Kyrgyzstani Som' },
  { code: 'AZN', name: 'Azerbaijani Manat' },
  { code: 'GEL', name: 'Georgian Lari' },
  { code: 'UAH', name: 'Ukrainian Hryvnia' },
  { code: 'CHF', name: 'Swiss Franc' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'SAR', name: 'Saudi Riyal' },
];

const TRANSLATOR_LANGUAGES = [
  'Russian',
  'Uzbek',
  'English',
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Korean',
  'Chinese (Simplified)',
  'Arabic',
  'Turkish',
  'Kazakh',
  'Tajik',
  'Italian',
  'Portuguese',
  'Hindi',
  'Polish',
  'Ukrainian',
  'Dutch',
  'Persian',
];

const NEWS_CHANNELS = [
  { id: 'tech' as const, handle: '@TechWireGlobal', title: 'Technology & AI Wire', tag: 'Tech' },
  { id: 'world' as const, handle: '@WorldBreaking', title: 'World Headlines Live', tag: 'World' },
  { id: 'centralasia' as const, handle: '@SilkRoadDispatch', title: 'Uzbekistan & Central Asia', tag: 'CA' },
  { id: 'ru' as const, handle: '@NovostiRU', title: 'Новости · RU Desk', tag: 'RU' },
  { id: 'uz' as const, handle: '@YangiliklarUZ', title: 'Yangiliklar · UZ Desk', tag: 'UZ' },
  { id: 'science' as const, handle: '@ScienceOrbit', title: 'Science & Space Desk', tag: 'Sci' },
  { id: 'business' as const, handle: '@MarketsLedger', title: 'Global Finance & Markets', tag: 'FX' },
];

interface NewsArticleItem {
  title: string;
  link: string;
  pubDate: string;
  summary: string;
  source: string;
  imageUrl?: string;
}

interface FactCheckResult {
  verdict: string;
  confidencePercent: number;
  correctedClaim: string;
  spellingOrWritingIssues: string[];
  explanation: string;
  evidencePoints: string[];
  verificationSources: string[];
}

export const UtilitiesProSuite: React.FC<UtilitiesProSuiteProps> = ({
  preset,
  variant,
  onSaveCreation,
}) => {
  const isDark = variant === 'midnight';
  const showAllTabSwitcher = !preset || preset === 'hub';
  const [activeTab, setActiveTab] = useState(preset && preset !== 'hub' ? preset : 'calculator');

  useEffect(() => {
    if (preset && preset !== 'hub') {
      setActiveTab(preset);
    }
  }, [preset]);

  // 1. Apple iOS Calculator + Scientific Keys & Unit Converter
  const [calcExpr, setCalcExpr] = useState('0');
  const [calcSciMode, setCalcSciMode] = useState(false);
  const [calcHistory, setCalcHistory] = useState<Array<{ expr: string; ans: string }>>([]);
  const [calcUnitVal, setCalcUnitVal] = useState('10');
  const [calcUnitKind, setCalcUnitKind] = useState<'km-mi' | 'c-f' | 'kg-lb' | 'mb-gb' | 'm-ft'>('km-mi');

  const trailingOp = getTrailingBinaryOperator(calcExpr);
  const parsedEval = (() => {
    const cleanExpr = calcExpr.replace(BINARY_OP_REGEX, '') || '0';
    const normalized = cleanExpr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    return evaluateMathExpression(normalized);
  })();

  const appendCalcToken = (tok: string) => {
    setCalcExpr((prev) => applyCalculatorToken(prev, tok));
  };

  const evaluateAppleCalc = () => {
    if (parsedEval.ok && parsedEval.value !== undefined) {
      const ans = formatMathNumber(parsedEval.value);
      setCalcHistory((h) => [{ expr: calcExpr, ans }, ...h].slice(0, 8));
      setCalcExpr(ans);
    }
  };

  const applyPercentOrNegate = (kind: 'negate' | 'percent') => {
    if (kind === 'negate') {
      setCalcExpr((prev) => (prev.startsWith('-') ? prev.slice(1) : prev === '0' ? '0' : `-(${prev})`));
      return;
    }
    if (parsedEval.ok && parsedEval.value !== undefined) {
      setCalcExpr(formatMathNumber(parsedEval.value / 100));
    }
  };

  // 2. Live Currency Converter + Interactive Historical Chart (incl. USD/UZS, USD/RUB, USD/KZT)
  const [fxBase, setFxBase] = useState('USD');
  const [fxTarget, setFxTarget] = useState('UZS');
  const [fxAmount, setFxAmount] = useState('100');
  const [fxRange, setFxRange] = useState<'1D' | '5D' | '1M' | '1Y'>('1M');
  const [fxRates, setFxRates] = useState<Record<string, number>>({
    USD: 1,
    UZS: 12850,
    RUB: 92.5,
    KZT: 495,
    EUR: 0.92,
    GBP: 0.79,
    JPY: 153.2,
  });
  const [fxHistory, setFxHistory] = useState<Array<{ date: string; rate: number }>>([]);
  const [fxDate, setFxDate] = useState('');
  const [fxProvider, setFxProvider] = useState('Global Spot + CBU');
  const [fxLoading, setFxLoading] = useState(false);
  const [fxHoverT, setFxHoverT] = useState<number | null>(null);
  const [fxRefreshSec, setFxRefreshSec] = useState(300);
  const [fxNonce, setFxNonce] = useState(0);

  const loadFxRates = useCallback(() => {
    setFxLoading(true);
    fetch(
      `/api/finance/rates?base=${encodeURIComponent(fxBase)}&target=${encodeURIComponent(fxTarget)}&range=${encodeURIComponent(fxRange)}`
    )
      .then((r) => r.json())
      .then((d: { rates?: Record<string, number>; history?: Array<{ date: string; rate: number }>; date?: string; provider?: string }) => {
        if (d.rates) setFxRates(d.rates);
        setFxHistory(Array.isArray(d.history) ? d.history : []);
        if (d.date) setFxDate(d.date);
        if (d.provider) setFxProvider(d.provider);
        setFxHoverT(null);
        setFxRefreshSec(300);
      })
      .catch(() => {})
      .finally(() => setFxLoading(false));
  }, [fxBase, fxTarget, fxRange]);

  useEffect(() => {
    if (activeTab !== 'currency') return;
    loadFxRates();
  }, [activeTab, loadFxRates, fxNonce]);

  useEffect(() => {
    if (activeTab !== 'currency') return;
    const id = window.setInterval(() => {
      setFxRefreshSec((prev) => {
        if (prev <= 1) {
          setFxNonce((n) => n + 1);
          return 300;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTab]);

  // 3. Telegram-style Live News Reader (with Thumbnails & Inline AI Translate EN/RU/UZ)
  const [newsTopic, setNewsTopic] = useState<'tech' | 'world' | 'centralasia' | 'ru' | 'uz' | 'science' | 'business'>('tech');
  const [newsArticles, setNewsArticles] = useState<NewsArticleItem[]>([]);
  const [newsFetchedAt, setNewsFetchedAt] = useState('');
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsNonce, setNewsNonce] = useState(0);
  const [newsTranslateLang, setNewsTranslateLang] = useState<'Russian' | 'Uzbek' | 'English'>('Russian');
  const [newsTranslations, setNewsTranslations] = useState<Record<number, { title: string; summary: string; lang: string }>>({});
  const [newsTranslatingIdx, setNewsTranslatingIdx] = useState<number | null>(null);
  const [newsTranslateAllBusy, setNewsTranslateAllBusy] = useState(false);
  const [newsTranslateError, setNewsTranslateError] = useState<string | null>(null);
  const [failedNewsImgs, setFailedNewsImgs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (activeTab !== 'news') return;
    setNewsLoading(true);
    setNewsTranslations({});
    setNewsTranslateError(null);
    fetch(`/api/news/feed?topic=${encodeURIComponent(newsTopic)}`)
      .then((r) => r.json())
      .then((d: { articles?: NewsArticleItem[]; fetchedAt?: string }) => {
        setNewsArticles(d.articles ?? []);
        if (d.fetchedAt) setNewsFetchedAt(d.fetchedAt);
      })
      .catch(() => setNewsArticles([]))
      .finally(() => setNewsLoading(false));
  }, [activeTab, newsTopic, newsNonce]);

  const translateNewsCard = async (idx: number, art: NewsArticleItem): Promise<boolean> => {
    setNewsTranslatingIdx(idx);
    setNewsTranslateError(null);
    try {
      const payloadText = art.summary ? `${art.title}\n---\n${art.summary}` : art.title;
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: payloadText,
          targetLanguage: newsTranslateLang,
          tone: 'Journalistic Headline',
        }),
      });
      const d = (await res.json()) as { translatedText?: string; error?: string };
      if (!res.ok || !d.translatedText) {
        setNewsTranslateError(d.error || 'Could not translate news item.');
        return false;
      }
      const parts = d.translatedText.split(/\n?---\n?/);
      setNewsTranslations((prev) => ({
        ...prev,
        [idx]: {
          title: (parts[0] || d.translatedText || art.title).trim(),
          summary: (parts[1] || '').trim(),
          lang: newsTranslateLang,
        },
      }));
      return true;
    } catch (err) {
      setNewsTranslateError(err instanceof Error ? err.message : 'Translation request failed.');
      return false;
    } finally {
      setNewsTranslatingIdx(null);
    }
  };

  const translateAllNews = async () => {
    if (newsTranslateAllBusy || newsArticles.length === 0) return;
    setNewsTranslateAllBusy(true);
    setNewsTranslateError(null);
    try {
      const limit = Math.min(newsArticles.length, 8);
      for (let i = 0; i < limit; i++) {
        const ok = await translateNewsCard(i, newsArticles[i]);
        if (!ok) break;
      }
    } finally {
      setNewsTranslateAllBusy(false);
    }
  };

  // 4. File Converter & ZIP Compressor
  const [zipFiles, setZipFiles] = useState<File[]>([]);
  const [zipStatus, setZipStatus] = useState('');

  // 5. QR Studio
  const [qrText, setQrText] = useState('https://melord.app');
  const [qrColor, setQrColor] = useState('#0F172A');
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (activeTab !== 'qr' || !qrText.trim()) return;
    QRCode.toDataURL(qrText.trim(), {
      width: 220,
      margin: 2,
      color: { dark: qrColor, light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [activeTab, qrText, qrColor]);

  // 6. Translator Pro
  const [transSourceLang, setTransSourceLang] = useState('Auto-Detect');
  const [transTargetLang, setTransTargetLang] = useState('Russian');
  const [transTone, setTransTone] = useState('Natural & Clear');
  const [transSrc, setTransSrc] = useState('Precision engineering meets creative curiosity.');
  const [transOutput, setTransOutput] = useState<{
    translatedText: string;
    detectedLanguage: string;
    romanizationOrPronunciation: string;
    nuanceNotes: string[];
  } | null>(null);
  const [transError, setTransError] = useState<string | null>(null);
  const [transBusy, setTransBusy] = useState(false);

  // 7. Critical Claim Checker (/api/ai/fact-check)
  const [factClaim, setFactClaim] = useState('Lightning never strikes the same skyscraper twice.');
  const [factBusy, setFactBusy] = useState(false);
  const [factError, setFactError] = useState<string | null>(null);
  const [factData, setFactData] = useState<FactCheckResult | null>(null);

  const chartSvgRef = useRef<SVGSVGElement | null>(null);

  const unitConverted = (() => {
    const v = Number(calcUnitVal) || 0;
    if (calcUnitKind === 'km-mi') return `${v} km = ${(v * 0.621371).toFixed(4)} mi`;
    if (calcUnitKind === 'c-f') return `${v} °C = ${((v * 9) / 5 + 32).toFixed(2)} °F`;
    if (calcUnitKind === 'kg-lb') return `${v} kg = ${(v * 2.20462).toFixed(4)} lb`;
    if (calcUnitKind === 'm-ft') return `${v} m = ${(v * 3.28084).toFixed(3)} ft`;
    return `${v} MB = ${(v / 1024).toFixed(4)} GB`;
  })();

  const speakTranslatedText = async (text: string) => {
    if (!text.trim()) return;
    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.slice(0, 350), voice: 'Kore' }),
      });
      const d = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (res.ok && d.audioBase64) {
        await new Audio(`data:${d.mimeType || 'audio/wav'};base64,${d.audioBase64}`).play();
        return;
      }
    } catch {
      // fall back to Web Speech API
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.slice(0, 350));
      window.speechSynthesis.speak(utter);
    }
  };

  const runTranslate = async () => {
    if (!transSrc.trim() || transBusy) return;
    setTransBusy(true);
    setTransError(null);
    try {
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: transSrc,
          sourceLang: transSourceLang === 'Auto-Detect' ? undefined : transSourceLang,
          targetLanguage: transTargetLang,
          tone: transTone,
        }),
      });
      const d = (await res.json()) as {
        translatedText?: string;
        detectedLanguage?: string;
        romanizationOrPronunciation?: string;
        nuanceNotes?: string[];
        error?: string;
      };
      if (!res.ok || !d.translatedText) {
        throw new Error(d.error || 'Could not translate text.');
      }
      setTransOutput({
        translatedText: d.translatedText,
        detectedLanguage: d.detectedLanguage || transSourceLang,
        romanizationOrPronunciation: d.romanizationOrPronunciation || '',
        nuanceNotes: Array.isArray(d.nuanceNotes) ? d.nuanceNotes : [],
      });
    } catch (err) {
      setTransError(err instanceof Error ? err.message : 'Translation request failed.');
    } finally {
      setTransBusy(false);
    }
  };

  const runFactCheck = async () => {
    if (!factClaim.trim() || factBusy) return;
    setFactBusy(true);
    setFactError(null);
    try {
      const res = await fetch('/api/ai/fact-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claim: factClaim.trim() }),
      });
      const d = (await res.json()) as Partial<FactCheckResult> & { error?: string };
      if (!res.ok || !d.verdict) {
        throw new Error(d.error || 'Claim analysis unavailable.');
      }
      setFactData({
        verdict: d.verdict,
        confidencePercent: d.confidencePercent ?? 70,
        correctedClaim: d.correctedClaim || '',
        spellingOrWritingIssues: Array.isArray(d.spellingOrWritingIssues) ? d.spellingOrWritingIssues : [],
        explanation: d.explanation || '',
        evidencePoints: Array.isArray(d.evidencePoints) ? d.evidencePoints : [],
        verificationSources: Array.isArray(d.verificationSources) ? d.verificationSources : [],
      });
    } catch (err) {
      setFactError(err instanceof Error ? err.message : 'Claim verification failed.');
    } finally {
      setFactBusy(false);
    }
  };

  const btnCls = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
      active
        ? isDark
          ? 'bg-orange-500 text-black border-orange-400'
          : 'bg-rose-600 text-white border-rose-600'
        : isDark
          ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300 hover:border-neutral-700'
          : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
    }`;

  const opBtnCls = (opSymbol: string) => {
    const active = trailingOp === opSymbol;
    return `h-14 rounded-full text-2xl cursor-pointer transition active:scale-95 ${
      active
        ? 'bg-white text-[#FF9F0A] ring-2 ring-[#FF9F0A]'
        : 'bg-[#FF9F0A] text-white hover:brightness-110'
    }`;
  };

  const currentChannel = NEWS_CHANNELS.find((c) => c.id === newsTopic) || NEWS_CHANNELS[0];

  const fxStats = (() => {
    if (fxHistory.length < 2) return null;
    const vals = fxHistory.map((h) => h.rate);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const first = vals[0];
    const last = vals[vals.length - 1];
    const pct = first > 0 ? ((last - first) / first) * 100 : 0;
    return { min, max, first, last, pct };
  })();

  return (
    <div className="space-y-5">
      {showAllTabSwitcher && (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setActiveTab('calculator')} className={btnCls(activeTab === 'calculator')}>
            <Calculator className="w-3.5 h-3.5" /> Calculator &amp; Units
          </button>
          <button type="button" onClick={() => setActiveTab('currency')} className={btnCls(activeTab === 'currency')}>
            <ArrowRightLeft className="w-3.5 h-3.5" /> Live Currency
          </button>
          <button type="button" onClick={() => setActiveTab('news')} className={btnCls(activeTab === 'news')}>
            <Newspaper className="w-3.5 h-3.5" /> Live News
          </button>
          <button type="button" onClick={() => setActiveTab('translator')} className={btnCls(activeTab === 'translator')}>
            <Languages className="w-3.5 h-3.5" /> Translator Pro
          </button>
          <button type="button" onClick={() => setActiveTab('fact-checker')} className={btnCls(activeTab === 'fact-checker')}>
            <ShieldCheck className="w-3.5 h-3.5" /> Claim Checker
          </button>
          <button type="button" onClick={() => setActiveTab('files')} className={btnCls(activeTab === 'files')}>
            <Download className="w-3.5 h-3.5" /> ZIP Packager
          </button>
          <button type="button" onClick={() => setActiveTab('qr')} className={btnCls(activeTab === 'qr')}>
            <QrCode className="w-3.5 h-3.5" /> QR Studio
          </button>
        </div>
      )}

      {/* 1. APPLE-INSPIRED CALCULATOR & SCIENTIFIC UNIT LAB */}
      {activeTab === 'calculator' && (
        <div className="grid gap-6 lg:grid-cols-[360px_1fr] items-start">
          <div className="rounded-[28px] bg-[#1C1C1E] text-white p-5 border border-neutral-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <button
                type="button"
                onClick={() => setCalcSciMode((s) => !s)}
                className="px-2.5 py-1 rounded-full bg-neutral-800 text-neutral-200 hover:bg-neutral-700 cursor-pointer font-medium"
              >
                {calcSciMode ? 'Standard Keys' : 'Scientific Keys'}
              </button>
              <button
                type="button"
                onClick={() => setCalcExpr((p) => (p.length > 1 ? p.slice(0, -1) : '0'))}
                className="text-neutral-300 hover:text-white cursor-pointer"
              >
                ⌫ Delete
              </button>
            </div>

            <div className="px-2 pt-2 pb-1 text-right space-y-1">
              <input
                type="text"
                aria-label="Calculator Expression"
                value={calcExpr}
                onChange={(e) => setCalcExpr(e.target.value || '0')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    evaluateAppleCalc();
                  }
                }}
                className="w-full bg-transparent text-right text-sm font-mono text-neutral-400 outline-none"
              />
              <div className="text-4xl font-light tracking-tight tabular-nums truncate">
                {parsedEval.ok && parsedEval.value !== undefined ? formatMathNumber(parsedEval.value) : '—'}
              </div>
            </div>

            {calcSciMode && (
              <div className="grid grid-cols-4 gap-2 text-xs font-medium">
                {[
                  { label: 'sin', tok: 'sin(' },
                  { label: 'cos', tok: 'cos(' },
                  { label: 'tan', tok: 'tan(' },
                  { label: '√', tok: 'sqrt(' },
                  { label: 'ln', tok: 'ln(' },
                  { label: 'log', tok: 'log(' },
                  { label: 'π', tok: 'pi' },
                  { label: 'x²', tok: '^2' },
                  { label: '(', tok: '(' },
                  { label: ')', tok: ')' },
                  { label: '^', tok: '^' },
                  { label: '!', tok: '!' },
                ].map((k) => (
                  <button
                    key={k.label}
                    type="button"
                    onClick={() => appendCalcToken(k.tok)}
                    className="h-9 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] text-neutral-100 cursor-pointer transition-transform active:scale-95"
                  >
                    {k.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-4 gap-2.5 text-lg font-medium">
              <button
                type="button"
                onClick={() => setCalcExpr('0')}
                className="h-14 rounded-full bg-[#A5A5A7] text-black hover:brightness-110 cursor-pointer active:scale-95"
              >
                {calcExpr === '0' ? 'AC' : 'C'}
              </button>
              <button
                type="button"
                onClick={() => applyPercentOrNegate('negate')}
                className="h-14 rounded-full bg-[#A5A5A7] text-black hover:brightness-110 cursor-pointer active:scale-95"
              >
                ±
              </button>
              <button
                type="button"
                onClick={() => applyPercentOrNegate('percent')}
                className="h-14 rounded-full bg-[#A5A5A7] text-black hover:brightness-110 cursor-pointer active:scale-95"
              >
                %
              </button>
              <button type="button" onClick={() => appendCalcToken('÷')} className={opBtnCls('÷')}>
                ÷
              </button>

              {['7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => appendCalcToken(d)}
                  className="h-14 rounded-full bg-[#333336] text-white hover:bg-[#48484A] cursor-pointer tabular-nums active:scale-95"
                >
                  {d}
                </button>
              ))}
              <button type="button" onClick={() => appendCalcToken('×')} className={opBtnCls('×')}>
                ×
              </button>

              {['4', '5', '6'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => appendCalcToken(d)}
                  className="h-14 rounded-full bg-[#333336] text-white hover:bg-[#48484A] cursor-pointer tabular-nums active:scale-95"
                >
                  {d}
                </button>
              ))}
              <button type="button" onClick={() => appendCalcToken('−')} className={opBtnCls('−')}>
                −
              </button>

              {['1', '2', '3'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => appendCalcToken(d)}
                  className="h-14 rounded-full bg-[#333336] text-white hover:bg-[#48484A] cursor-pointer tabular-nums active:scale-95"
                >
                  {d}
                </button>
              ))}
              <button type="button" onClick={() => appendCalcToken('+')} className={opBtnCls('+')}>
                +
              </button>

              <button
                type="button"
                onClick={() => appendCalcToken('0')}
                className="col-span-2 h-14 px-6 text-left rounded-full bg-[#333336] text-white hover:bg-[#48484A] cursor-pointer tabular-nums active:scale-95"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => appendCalcToken('.')}
                className="h-14 rounded-full bg-[#333336] text-white hover:bg-[#48484A] cursor-pointer active:scale-95"
              >
                .
              </button>
              <button
                type="button"
                onClick={evaluateAppleCalc}
                className="h-14 rounded-full bg-[#FF9F0A] text-white text-2xl hover:brightness-110 cursor-pointer active:scale-95"
              >
                =
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div className={`rounded-2xl border p-5 space-y-3 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
              <div className="text-xs font-semibold">Precision Unit Converter</div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="number"
                  aria-label="Unit value"
                  value={calcUnitVal}
                  onChange={(e) => setCalcUnitVal(e.target.value)}
                  className={`flex-1 min-w-[120px] px-3 py-2 text-sm font-mono tabular-nums rounded-lg border ${
                    isDark ? 'bg-[#07070A] border-neutral-800 text-white' : 'bg-stone-50 border-stone-300'
                  }`}
                />
                <select
                  aria-label="Unit pair"
                  value={calcUnitKind}
                  onChange={(e) => setCalcUnitKind(e.target.value as typeof calcUnitKind)}
                  className={`px-3 py-2 text-xs rounded-lg border ${
                    isDark ? 'bg-[#07070A] border-neutral-800 text-white' : 'bg-stone-50 border-stone-300'
                  }`}
                >
                  <option value="km-mi">Kilometers → Miles</option>
                  <option value="m-ft">Meters → Feet</option>
                  <option value="c-f">Celsius → Fahrenheit</option>
                  <option value="kg-lb">Kilograms → Pounds</option>
                  <option value="mb-gb">Megabytes → Gigabytes</option>
                </select>
              </div>
              <div className={`p-3.5 rounded-xl font-mono tabular-nums text-base font-bold ${isDark ? 'bg-[#07070A] text-amber-300' : 'bg-stone-100 text-stone-900'}`}>
                {unitConverted}
              </div>
            </div>

            <div className={`rounded-2xl border p-5 space-y-2 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
              <div className="text-xs font-semibold">Calculation Tape</div>
              {calcHistory.length === 0 ? (
                <p className="text-xs opacity-65">Press = or Enter to log equations and tap any entry to reload it.</p>
              ) : (
                <div className="space-y-1.5">
                  {calcHistory.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCalcExpr(item.expr)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-mono tabular-nums cursor-pointer ${
                        isDark ? 'bg-[#07070A] hover:bg-neutral-900 text-neutral-200' : 'bg-stone-50 hover:bg-stone-100 text-stone-800'
                      }`}
                    >
                      <span className="truncate opacity-75">{item.expr}</span>
                      <span className="font-bold text-amber-400">= {item.ans}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. LIVE CURRENCY & FX DESK WITH INTERACTIVE HISTORICAL CHART (ALL PAIRS INCL. UZS / RUB / KZT) */}
      {activeTab === 'currency' && (
        <div className={`rounded-2xl border p-5 space-y-5 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
          <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto_1fr] items-end">
            <div>
              <label className="block text-xs font-medium mb-1">Amount</label>
              <input
                type="number"
                value={fxAmount}
                onChange={(e) => setFxAmount(e.target.value)}
                className={`w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border ${
                  isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">From</label>
              <select
                value={fxBase}
                onChange={(e) => setFxBase(e.target.value)}
                className={`w-full px-3 py-2 text-sm rounded-lg border ${
                  isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-300'
                }`}
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                const prevBase = fxBase;
                setFxBase(fxTarget);
                setFxTarget(prevBase);
              }}
              aria-label="Swap currencies"
              className={`px-3 py-2 rounded-lg border cursor-pointer ${
                isDark ? 'bg-[#07070A] border-neutral-800 hover:border-orange-400' : 'bg-stone-50 border-stone-300 hover:border-rose-500'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4" />
            </button>
            <div>
              <label className="block text-xs font-medium mb-1">To</label>
              <select
                value={fxTarget}
                onChange={(e) => setFxTarget(e.target.value)}
                className={`w-full px-3 py-2 text-sm rounded-lg border ${
                  isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-300'
                }`}
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="opacity-70">Popular Pairs:</span>
              {[
                ['USD', 'UZS'],
                ['USD', 'RUB'],
                ['USD', 'KZT'],
                ['EUR', 'UZS'],
                ['RUB', 'UZS'],
                ['USD', 'TRY'],
              ].map(([from, to]) => (
                <button
                  key={`${from}-${to}`}
                  type="button"
                  onClick={() => {
                    setFxBase(from);
                    setFxTarget(to);
                  }}
                  className={`px-2.5 py-1 rounded-md border font-mono cursor-pointer ${
                    fxBase === from && fxTarget === to
                      ? 'border-orange-400 bg-orange-500/15 text-orange-300 font-bold'
                      : isDark
                        ? 'border-neutral-800 bg-[#07070A] text-neutral-300'
                        : 'border-stone-200 bg-stone-50 text-stone-700'
                  }`}
                >
                  {from}/{to}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 font-mono text-[11px] opacity-80">
              <Clock className="w-3.5 h-3.5 text-orange-400" />
              <span>Sync in {Math.floor(fxRefreshSec / 60)}:{String(fxRefreshSec % 60).padStart(2, '0')}</span>
              <button
                type="button"
                onClick={() => setFxNonce((n) => n + 1)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-neutral-700 hover:border-orange-400 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${fxLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
            <div className="text-2xl sm:text-3xl font-mono font-bold tabular-nums">
              {fxAmount || '0'} {fxBase} ={' '}
              {((Number(fxAmount) || 0) * (fxRates[fxTarget] ?? 1)).toLocaleString(undefined, { maximumFractionDigits: 2 })}{' '}
              {fxTarget}
            </div>
            <div className="text-xs opacity-70 mt-1 font-mono tabular-nums">
              1 {fxBase} = {(fxRates[fxTarget] ?? 1).toLocaleString(undefined, { maximumFractionDigits: 4 })} {fxTarget} ·{' '}
              {fxProvider} {fxDate ? `(${fxDate})` : ''} {fxLoading ? '· Updating...' : ''}
            </div>
          </div>

          {/* Interactive SVG Market Chart (Works for UZS, RUB, KZT & Global Pairs) */}
          <div className={`rounded-xl border p-4 space-y-3 ${isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold">
                  {fxBase}/{fxTarget} Historical Rate Chart
                </span>
                {fxStats && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
                      fxStats.pct >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {fxStats.pct >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {fxStats.pct >= 0 ? '+' : ''}
                    {fxStats.pct.toFixed(2)}%
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {(['1D', '5D', '1M', '1Y'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setFxRange(r)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold cursor-pointer ${
                      fxRange === r
                        ? 'bg-orange-500 text-black'
                        : isDark
                          ? 'bg-[#0C0C10] text-neutral-400 hover:text-white border border-neutral-800'
                          : 'bg-white text-stone-600 border border-stone-200'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {fxHistory.length >= 2 && fxStats ? (
              (() => {
                const padX = 12;
                const padY = 14;
                const plotW = 600 - padX * 2;
                const plotH = 170 - padY * 2;
                const span = fxStats.max - fxStats.min || Math.max(0.0001, fxStats.max * 0.002);
                const coords = fxHistory.map((pt, i) => ({
                  x: padX + (i / Math.max(1, fxHistory.length - 1)) * plotW,
                  y: padY + plotH - ((pt.rate - fxStats.min) / span) * plotH,
                  ...pt,
                }));
                const linePts = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
                const areaPts = `${coords[0].x.toFixed(1)},${padY + plotH} ${linePts} ${coords[coords.length - 1].x.toFixed(1)},${padY + plotH}`;

                let hoverPos: { x: number; y: number; rate: number; date: string } | null = null;
                if (fxHoverT !== null) {
                  const floatIdx = fxHoverT * (fxHistory.length - 1);
                  const i0 = Math.min(fxHistory.length - 1, Math.max(0, Math.floor(floatIdx)));
                  const i1 = Math.min(fxHistory.length - 1, i0 + 1);
                  const frac = floatIdx - i0;
                  const rate = fxHistory[i0].rate + (fxHistory[i1].rate - fxHistory[i0].rate) * frac;
                  const nearestIdx = Math.round(floatIdx);
                  hoverPos = {
                    x: padX + fxHoverT * plotW,
                    y: padY + plotH - ((rate - fxStats.min) / span) * plotH,
                    rate,
                    date: fxHistory[nearestIdx].date,
                  };
                }

                return (
                  <div className="space-y-2">
                    <div className="relative">
                      <svg
                        ref={chartSvgRef}
                        viewBox="0 0 600 170"
                        onPointerMove={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const svgX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 600;
                          const clampedX = Math.max(padX, Math.min(padX + plotW, svgX));
                          setFxHoverT((clampedX - padX) / plotW);
                        }}
                        onPointerLeave={() => setFxHoverT(null)}
                        className="w-full h-44 overflow-visible cursor-crosshair select-none touch-none"
                      >
                        <defs>
                          <linearGradient id="melordFxGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#F97316" stopOpacity="0.42" />
                            <stop offset="100%" stopColor="#F97316" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        <line x1={padX} y1={padY} x2={padX + plotW} y2={padY} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="4 4" />
                        <line x1={padX} y1={padY + plotH / 2} x2={padX + plotW} y2={padY + plotH / 2} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="4 4" />
                        <line x1={padX} y1={padY + plotH} x2={padX + plotW} y2={padY + plotH} stroke="currentColor" strokeOpacity="0.14" />
                        <polygon points={areaPts} fill="url(#melordFxGrad)" />
                        <polyline fill="none" stroke="#F97316" strokeWidth="2.8" strokeLinejoin="round" points={linePts} />
                        {hoverPos && (
                          <>
                            <line x1={hoverPos.x} y1={padY} x2={hoverPos.x} y2={padY + plotH} stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="3 3" />
                            <circle cx={hoverPos.x} cy={hoverPos.y} r="5.5" fill="#F97316" stroke="#FFFFFF" strokeWidth="2" />
                          </>
                        )}
                      </svg>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono opacity-80">
                      <span>
                        Low: <strong>{fxStats.min.toLocaleString(undefined, { maximumFractionDigits: 4 })}</strong> · High:{' '}
                        <strong>{fxStats.max.toLocaleString(undefined, { maximumFractionDigits: 4 })}</strong>
                      </span>
                      <span>
                        {hoverPos
                          ? `${hoverPos.date}: ${hoverPos.rate.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${fxTarget}`
                          : `Showing ${fxHistory.length} points (${fxHistory[0].date} → ${fxHistory[fxHistory.length - 1].date})`}
                      </span>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="text-xs opacity-65 py-6 text-center">
                {fxLoading ? `Loading ${fxRange} historical candles for ${fxBase}/${fxTarget}...` : 'Select two distinct currencies to inspect historical trends.'}
              </div>
            )}
          </div>

          {/* Regional & Global Rate Table Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {['UZS', 'RUB', 'KZT', 'EUR', 'GBP', 'TRY'].map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setFxTarget(code)}
                className={`text-left p-3 rounded-xl border cursor-pointer ${
                  fxTarget === code
                    ? isDark
                      ? 'border-orange-400 bg-orange-500/10'
                      : 'border-rose-500 bg-rose-50'
                    : isDark
                      ? 'border-neutral-800 bg-[#07070A]'
                      : 'border-stone-200 bg-stone-50'
                }`}
              >
                <div className="text-[11px] opacity-70 font-semibold">
                  {fxBase} → {code}
                </div>
                <div className="text-sm font-mono font-bold tabular-nums mt-0.5">
                  {(fxRates[code] ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3. TELEGRAM-STYLE LIVE NEWS CHANNEL READER (EN / RU / UZ + PHOTOS + AI TRANSLATE) */}
      {activeTab === 'news' && (
        <div className="rounded-2xl overflow-hidden border border-[#243242] bg-[#0E1621] text-slate-100 shadow-xl grid md:grid-cols-[240px_1fr] min-h-[500px]">
          <aside className="bg-[#17212B] border-r border-[#243242] p-3 space-y-2">
            <div className="px-2 py-1.5 flex items-center justify-between text-xs font-semibold text-sky-300">
              <span className="inline-flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5" />
                Telegram Channels
              </span>
              <button
                type="button"
                onClick={() => setNewsNonce((n) => n + 1)}
                aria-label="Refresh news channels"
                className="p-1 rounded hover:bg-white/10 text-slate-300 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${newsLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="space-y-1">
              {NEWS_CHANNELS.map((ch) => {
                const active = newsTopic === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setNewsTopic(ch.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2.5 cursor-pointer transition-colors ${
                      active ? 'bg-[#2B5278] text-white' : 'hover:bg-[#202B36] text-slate-300'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-[11px] font-bold text-sky-300 shrink-0">
                      {ch.tag.toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{ch.title}</div>
                      <div className="text-[10px] text-slate-400 truncate">{ch.handle}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="flex flex-col max-h-[580px]">
            <div className="px-4 py-3 bg-[#17212B] border-b border-[#243242] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold">{currentChannel.title}</div>
                <div className="text-[11px] text-sky-300/80">
                  {currentChannel.handle} · {newsArticles.length} newest dispatches
                  {newsFetchedAt ? ` · Updated ${new Date(newsFetchedAt).toLocaleTimeString()}` : ''}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Article translate language"
                  value={newsTranslateLang}
                  onChange={(e) => setNewsTranslateLang(e.target.value as 'Russian' | 'Uzbek' | 'English')}
                  className="px-2 py-1 text-[11px] rounded-lg bg-[#0E1621] border border-[#2B5278] text-slate-200"
                >
                  <option value="Russian">Translate → RU</option>
                  <option value="Uzbek">Translate → UZ</option>
                  <option value="English">Translate → EN</option>
                </select>
                <button
                  type="button"
                  disabled={newsTranslateAllBusy || newsArticles.length === 0}
                  onClick={translateAllNews}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg bg-orange-500 hover:bg-orange-400 text-black font-semibold cursor-pointer disabled:opacity-50"
                >
                  <Languages className="w-3 h-3" />
                  {newsTranslateAllBusy ? 'Translating...' : `Translate All → ${newsTranslateLang}`}
                </button>
                <button
                  type="button"
                  onClick={() => setNewsNonce((n) => n + 1)}
                  className="px-2.5 py-1 text-xs rounded-lg bg-[#2B5278] hover:bg-sky-700 text-white cursor-pointer"
                >
                  Sync Feed
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#0E1621]">
              {newsTranslateError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
                  {newsTranslateError}
                </div>
              )}
              {newsLoading ? (
                <div className="text-xs text-slate-400 py-8 text-center">Pulling newest live dispatches...</div>
              ) : newsArticles.length === 0 ? (
                <div className="text-xs text-slate-400 py-8 text-center">
                  No recent stories returned for this channel right now. Click Sync Feed to retry.
                </div>
              ) : (
                newsArticles.map((art, idx) => {
                  const translated = newsTranslations[idx];
                  const showImg = Boolean(art.imageUrl && !failedNewsImgs[art.imageUrl]);
                  return (
                    <article
                      key={idx}
                      className="max-w-2xl rounded-2xl rounded-tl-sm bg-[#182533] border border-[#243447] overflow-hidden"
                    >
                      {showImg && (
                        <img
                          src={art.imageUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={() => setFailedNewsImgs((prev) => ({ ...prev, [art.imageUrl!]: true }))}
                          className="w-full max-h-52 object-cover border-b border-[#243447]"
                        />
                      )}
                      <div className="px-4 py-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-sky-300 font-semibold">
                          <span>{art.source}</span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {art.pubDate
                              ? new Date(art.pubDate).toLocaleString(undefined, {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : ''}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-white leading-snug">
                          {translated ? translated.title : art.title}
                        </h3>
                        {(translated?.summary || art.summary) && (
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {translated?.summary || art.summary}
                          </p>
                        )}
                        <div className="pt-1.5 flex items-center justify-between gap-3">
                          <button
                            type="button"
                            disabled={newsTranslatingIdx === idx}
                            onClick={() => translateNewsCard(idx, art)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:underline cursor-pointer disabled:opacity-50"
                          >
                            <Languages className="w-3 h-3" />
                            {newsTranslatingIdx === idx
                              ? `Translating...`
                              : translated
                                ? `Translated (${translated.lang})`
                                : `Translate to ${newsTranslateLang}`}
                          </button>
                          <a
                            href={art.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:underline"
                          >
                            Read Full Source <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. AI TRANSLATOR PRO */}
      {activeTab === 'translator' && (
        <div className={`rounded-2xl border p-5 space-y-4 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Source language"
              value={transSourceLang}
              onChange={(e) => setTransSourceLang(e.target.value)}
              className={`px-3 py-2 text-xs rounded-lg border ${
                isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-300'
              }`}
            >
              <option value="Auto-Detect">Auto-Detect Source</option>
              {TRANSLATOR_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  From: {l}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                if (transSourceLang !== 'Auto-Detect') {
                  const prev = transSourceLang;
                  setTransSourceLang(transTargetLang);
                  setTransTargetLang(prev);
                }
                if (transOutput?.translatedText) {
                  setTransSrc(transOutput.translatedText);
                  setTransOutput(null);
                }
              }}
              aria-label="Swap languages"
              className={`p-2 rounded-lg border cursor-pointer ${
                isDark ? 'bg-[#07070A] border-neutral-800 hover:border-orange-400' : 'bg-stone-50 border-stone-300'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
            </button>

            <select
              aria-label="Target language"
              value={transTargetLang}
              onChange={(e) => setTransTargetLang(e.target.value)}
              className={`px-3 py-2 text-xs rounded-lg border ${
                isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-300'
              }`}
            >
              {TRANSLATOR_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  To: {l}
                </option>
              ))}
            </select>

            <select
              aria-label="Translation tone"
              value={transTone}
              onChange={(e) => setTransTone(e.target.value)}
              className={`px-3 py-2 text-xs rounded-lg border ${
                isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-300'
              }`}
            >
              {['Natural & Clear', 'Formal / Diplomatic', 'Casual Everyday', 'Academic / IELTS', 'Technical'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={transBusy || !transSrc.trim()}
              onClick={runTranslate}
              className={btnCls(true)}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {transBusy ? 'Translating...' : 'Translate'}
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <textarea
                rows={6}
                aria-label="Text to translate"
                value={transSrc}
                onChange={(e) => setTransSrc(e.target.value)}
                placeholder="Type or paste any sentence or paragraph..."
                className={`w-full p-3.5 text-sm rounded-xl border outline-none ${
                  isDark ? 'bg-[#07070A] border-neutral-800 text-white focus:border-orange-400' : 'bg-stone-50 border-stone-300 focus:border-rose-500'
                }`}
              />
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {[
                  'Where are you going today?',
                  'Good morning, can we schedule a meeting?',
                  'Knowledge is the lamp that lights every horizon.',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setTransSrc(sample)}
                    className={`px-2 py-1 rounded border cursor-pointer ${
                      isDark ? 'border-neutral-800 text-neutral-400 hover:text-orange-300' : 'border-stone-200 text-stone-600'
                    }`}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>

            <div className={`p-4 rounded-xl border space-y-3 min-h-[168px] ${isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
              {transError ? (
                <div className="text-xs text-red-400">{transError}</div>
              ) : transOutput ? (
                <>
                  <div className="flex items-center justify-between gap-2 text-[11px] opacity-75">
                    <span>
                      Detected: {transOutput.detectedLanguage} → {transTargetLang}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakTranslatedText(transOutput.translatedText)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-orange-500/40 text-orange-300 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" /> Listen
                    </button>
                  </div>
                  <div className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{transOutput.translatedText}</div>
                  {transOutput.romanizationOrPronunciation && (
                    <div className="text-xs opacity-75 font-mono">Pronunciation: {transOutput.romanizationOrPronunciation}</div>
                  )}
                  {transOutput.nuanceNotes.length > 0 && (
                    <ul className="text-[11px] opacity-80 space-y-1 pt-2 border-t border-neutral-800/40">
                      {transOutput.nuanceNotes.map((n, idx) => (
                        <li key={idx}>• {n}</li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <div className="text-xs opacity-60">Translated text, pronunciation guide, and grammar notes will appear here.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. CRITICAL CLAIM & SPELLING FACT-CHECKER */}
      {activeTab === 'fact-checker' && (
        <div className={`rounded-2xl border p-5 space-y-4 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
          <div className="space-y-2">
            <label className="block text-xs font-semibold">Statement, Fact, Headline, or Draft Claim to Verify</label>
            <textarea
              rows={3}
              value={factClaim}
              onChange={(e) => setFactClaim(e.target.value)}
              placeholder="Paste any claim, statistic, viral myth, or draft sentence..."
              className={`w-full p-3.5 text-sm rounded-xl border outline-none ${
                isDark ? 'bg-[#07070A] border-neutral-800 text-white focus:border-orange-400' : 'bg-stone-50 border-stone-300 focus:border-rose-500'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {[
                'Lightning never strikes the same skyscraper twice.',
                'Humans only use 10 percent of their brains.',
                'The Great Wall of China is easily visible with the naked eye from the Moon.',
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setFactClaim(sample)}
                  className={`px-2.5 py-1 rounded border cursor-pointer ${
                    isDark ? 'border-neutral-800 text-neutral-400 hover:border-orange-400' : 'border-stone-200 text-stone-600'
                  }`}
                >
                  {sample}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={factBusy || !factClaim.trim()}
                onClick={runFactCheck}
                className={btnCls(true)}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {factBusy ? 'Verifying...' : 'Analyze Claim'}
              </button>
              {onSaveCreation && factData && (
                <button
                  type="button"
                  onClick={() => onSaveCreation(`Fact Check: ${factData.verdict}`, factData.explanation)}
                  className={btnCls(false)}
                >
                  Save Report
                </button>
              )}
            </div>
          </div>

          {factError && <div className="text-xs text-red-400">{factError}</div>}

          {factData && (
            <div className={`rounded-xl border p-5 space-y-4 ${isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-sm font-bold">
                  {/false|myth|incorrect/i.test(factData.verdict) ? (
                    <XCircle className="w-5 h-5 text-rose-500" />
                  ) : /true|accurate/i.test(factData.verdict) ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                  )}
                  <span>Verdict: {factData.verdict}</span>
                </div>
                <div className="font-mono text-xs tabular-nums">
                  Confidence: <strong>{factData.confidencePercent}%</strong>
                </div>
              </div>

              {factData.spellingOrWritingIssues.length > 0 && (
                <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-xs space-y-1">
                  <div className="font-semibold text-amber-300">Spelling / Writing Issues Detected:</div>
                  <ul className="space-y-0.5">
                    {factData.spellingOrWritingIssues.map((iss, i) => (
                      <li key={i}>• {iss}</li>
                    ))}
                  </ul>
                </div>
              )}

              {factData.correctedClaim && (
                <div className="text-xs">
                  <span className="font-semibold opacity-75">Accurate / Corrected Formulation: </span>
                  <span className="font-medium">{factData.correctedClaim}</span>
                </div>
              )}

              <p className="text-sm leading-relaxed">{factData.explanation}</p>

              <div className="grid gap-3 md:grid-cols-2 text-xs">
                <div className="space-y-1">
                  <div className="font-semibold opacity-80">Evidence &amp; Context</div>
                  <ul className="space-y-1 opacity-90">
                    {factData.evidencePoints.map((pt, i) => (
                      <li key={i}>• {pt}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold opacity-80">Recommended Verification Paths</div>
                  <ul className="space-y-1 opacity-90">
                    {factData.verificationSources.map((src, i) => (
                      <li key={i} className="inline-flex items-start gap-1">
                        <HelpCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-orange-400" />
                        <span>{src}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. ZIP ARCHIVE PACKAGER */}
      {activeTab === 'files' && (
        <div className={`rounded-2xl border p-5 space-y-3 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
          <div className="text-xs font-semibold">Browser-Side Multi-File ZIP Compressor</div>
          <input type="file" multiple onChange={(e) => setZipFiles(Array.from(e.target.files ?? []))} className="block text-xs" />
          {zipFiles.length > 0 && <div className="text-xs opacity-80">Selected {zipFiles.length} file(s).</div>}
          <button
            type="button"
            disabled={zipFiles.length === 0}
            onClick={async () => {
              const zip = new JSZip();
              for (const f of zipFiles) {
                zip.file(f.name, await f.arrayBuffer());
              }
              const blob = await zip.generateAsync({ type: 'blob' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'archive.zip';
              a.click();
              URL.revokeObjectURL(url);
              setZipStatus(`Packaged ${zipFiles.length} file(s) into archive.zip (${Math.round(blob.size / 1024)} KB).`);
            }}
            className={btnCls(true)}
          >
            <Download className="w-3.5 h-3.5" /> Compress &amp; Download .ZIP
          </button>
          {zipStatus && <p className="text-xs text-emerald-400">{zipStatus}</p>}
        </div>
      )}

      {/* 7. QR STUDIO */}
      {activeTab === 'qr' && (
        <div className={`rounded-2xl border p-5 flex flex-wrap items-center gap-6 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
          {qrDataUrl && <img src={qrDataUrl} alt="Generated QR Code" className="w-44 h-44 rounded-xl bg-white p-2 border" />}
          <div className="flex-1 min-w-[220px] space-y-3">
            <input
              type="text"
              value={qrText}
              onChange={(e) => setQrText(e.target.value)}
              placeholder="URL, Wi-Fi, or text..."
              className={`w-full px-3 py-2 text-xs rounded-lg border ${
                isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-300'
              }`}
            />
            <div className="flex items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-2">
                QR Color: <input type="color" value={qrColor} onChange={(e) => setQrColor(e.target.value)} />
              </label>
              {qrDataUrl && (
                <a href={qrDataUrl} download="qr-code.png" className={btnCls(true)}>
                  <Download className="w-3.5 h-3.5" /> Download PNG
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
