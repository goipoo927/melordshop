import type { Express, Request, Response } from 'express';
import {
  getAudioGeminiClient,
  isBlockedPrivateHost,
  runStructuredInteraction,
} from './aiProvider.ts';
import { searchYouTubeWithApi } from './youtube.ts';

type ErrorHandler = (res: Response, source: string, err: unknown) => void;

const cacheMap = new Map<string, { expiresAt: number; data: unknown }>();
function getCached<T>(key: string): T | null {
  const hit = cacheMap.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.data as T;
  return null;
}
function setCached(key: string, data: unknown, ttlMs = 5 * 60 * 1000) {
  if (cacheMap.size > 150) {
    const first = cacheMap.keys().next().value;
    if (first) cacheMap.delete(first);
  }
  cacheMap.set(key, { expiresAt: Date.now() + ttlMs, data });
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripHtml(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

function extractXmlTag(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? decodeHtmlEntities(m[1]).trim() : '';
}

import { sanitizeSvgMarkup } from './aiProvider.ts';

const RSS_FEEDS: Record<string, Array<{ source: string; url: string; lang?: string }>> = {
  world: [
    { source: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml', lang: 'en' },
    { source: 'NPR World', url: 'https://feeds.npr.org/1004/rss.xml', lang: 'en' },
    { source: 'Google News World', url: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en', lang: 'en' },
  ],
  tech: [
    { source: 'BBC Technology', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', lang: 'en' },
    { source: 'The Verge', url: 'https://www.theverge.com/rss/index.xml', lang: 'en' },
    { source: 'Google News Tech', url: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-US&gl=US&ceid=US:en', lang: 'en' },
  ],
  science: [
    { source: 'BBC Science', url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', lang: 'en' },
    { source: 'NASA Breaking', url: 'https://www.nasa.gov/rss/dyn/breaking_news.rss', lang: 'en' },
    { source: 'Google News Science', url: 'https://news.google.com/rss/headlines/section/topic/SCIENCE?hl=en-US&gl=US&ceid=US:en', lang: 'en' },
  ],
  business: [
    { source: 'BBC Business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml', lang: 'en' },
    { source: 'Google News Business', url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en', lang: 'en' },
  ],
  centralasia: [
    { source: 'Kun.uz English', url: 'https://kun.uz/en/news/rss', lang: 'en' },
    { source: 'Uzbekistan & Central Asia Wire', url: 'https://news.google.com/rss/search?q=Uzbekistan+OR+Tashkent+OR+Samarkand&hl=en-US&gl=US&ceid=US:en', lang: 'en' },
  ],
  ru: [
    { source: 'BBC Russian', url: 'https://feeds.bbci.co.uk/russian/rss.xml', lang: 'ru' },
    { source: 'Habr Tech (RU)', url: 'https://habr.com/ru/rss/articles/?fl=ru', lang: 'ru' },
    { source: 'Kun.uz (RU)', url: 'https://kun.uz/ru/news/rss', lang: 'ru' },
    { source: 'Google News (RU)', url: 'https://news.google.com/rss?hl=ru&gl=RU&ceid=RU:ru', lang: 'ru' },
  ],
  uz: [
    { source: 'Kun.uz', url: 'https://kun.uz/news/rss', lang: 'uz' },
    { source: 'Daryo.uz', url: 'https://daryo.uz/feed/', lang: 'uz' },
    { source: 'Google News (UZ)', url: 'https://news.google.com/rss/search?q=O%27zbekiston+OR+Toshkent&hl=uz&gl=UZ&ceid=UZ:uz', lang: 'uz' },
  ],
};

function extractXmlImageUrl(block: string): string {
  const mediaMatch =
    block.match(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/i) ||
    block.match(/<enclosure[^>]+url=["']([^"']+\.(?:jpg|jpeg|png|webp|avif)[^"']*)["']/i) ||
    block.match(/<enclosure[^>]+type=["']image\/[^"']+["'][^>]+url=["']([^"']+)["']/i);
  if (mediaMatch?.[1] && /^https?:\/\//i.test(mediaMatch[1])) {
    return decodeHtmlEntities(mediaMatch[1]);
  }
  const descRaw = decodeHtmlEntities(
    extractXmlTag(block, 'content:encoded') || extractXmlTag(block, 'description') || extractXmlTag(block, 'summary')
  );
  const imgMatch = descRaw.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
  if (imgMatch?.[1] && !imgMatch[1].includes('googleusercontent.com/favicon')) {
    return imgMatch[1];
  }
  return '';
}

function parseTimestampMs(raw: string): number {
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : 0;
}

// USD-indexed reference fallback table so currencies like UZS, RUB, KZT never fail even offline
const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  UZS: 12850,
  RUB: 92.5,
  KZT: 495,
  TRY: 34.8,
  AED: 3.6725,
  JPY: 153.2,
  CNY: 7.24,
  KRW: 1395,
  CHF: 0.88,
  CAD: 1.4,
  AUD: 1.54,
  INR: 84.4,
  SAR: 3.75,
  UAH: 41.3,
  TJS: 10.65,
  KGS: 86.2,
  AZN: 1.7,
  GEL: 2.74,
};

const PAYWALLED_DOMAINS = [
  'scribd.com',
  'www.scribd.com',
  'chegg.com',
  'www.chegg.com',
  'coursehero.com',
  'www.coursehero.com',
  'jstor.org',
  'www.jstor.org',
  'nytimes.com',
  'wsj.com',
];

export function registerExtendedRoutes(
  app: Express,
  handleAiError: ErrorHandler,
  checkHeavyAiQuota?: (req: Request, res: Response) => Promise<boolean>
): void {
  // 1. Gemini 3.8 Flash-Lite TTS (v1beta audioAi -> RIFF WAV base64)
  app.post('/api/ai/tts', async (req: Request, res: Response) => {
    try {
      if (checkHeavyAiQuota && !(await checkHeavyAiQuota(req, res))) return;
      const audioClient = getAudioGeminiClient();
      if (!audioClient) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
        });
      }
      const { text, voice, style, language } = req.body as {
        text?: string;
        voice?: string;
        style?: string;
        language?: string;
      };
      if (!text || !text.trim()) {
        return res.status(400).json({ error: 'Please enter text to synthesize into speech.' });
      }
      const allowedVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
      const chosenVoice = allowedVoices.includes(voice || '') ? voice! : 'Kore';
      const clipped = text.trim().slice(0, 1400);

      const interaction = await audioClient.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: clipped,
            ...(style?.trim()
              ? {
                  annotations: [
                    {
                      type: 'speech_metadata',
                      style: style.trim(),
                    },
                  ],
                }
              : {}),
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: language?.trim() || 'en-US',
              voice: chosenVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        return res.status(502).json({ error: 'Audio synthesis returned empty output.' });
      }
      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        voice: chosenVoice,
      });
    } catch (err) {
      handleAiError(res, 'api/ai/tts', err);
    }
  });

  // 2. Gemini 3.5 Transcribe (v1beta audioAi -> audio to text)
  app.post('/api/ai/transcribe', async (req: Request, res: Response) => {
    try {
      if (checkHeavyAiQuota && !(await checkHeavyAiQuota(req, res))) return;
      const audioClient = getAudioGeminiClient();
      if (!audioClient) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
        });
      }
      const { audioBase64, mimeType, prompt } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        prompt?: string;
      };
      if (!audioBase64 || !mimeType) {
        return res.status(400).json({ error: 'Please record or upload an audio clip first.' });
      }
      const cleanBase64 = audioBase64.replace(/^data:[^;]+;base64,/, '');
      const interaction = await audioClient.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: cleanBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: prompt?.trim() || 'Transcribe this audio accurately with punctuation and speaker clarity.',
          },
        ],
        store: false,
      });
      res.json({ text: interaction.output_text?.trim() || '' });
    } catch (err) {
      handleAiError(res, 'api/ai/transcribe', err);
    }
  });

  // 3. AI Academy Pro (IELTS Reading/Listening/Writing, CEFR, SAT, DTM, Math, Languages, Grant Prep)
  app.post('/api/ai/academy', async (req: Request, res: Response) => {
    try {
      if (checkHeavyAiQuota && !(await checkHeavyAiQuota(req, res))) return;
      const body = req.body as {
        track?: string;
        task?: string;
        topic?: string;
        userAnswer?: string;
        level?: string;
        mode?: string;
        prompt?: string;
        contextText?: string;
      };

      const resolvedTopic = (body.topic || body.prompt || '').trim();
      const resolvedAnswer = (body.userAnswer || body.contextText || '').trim();
      const resolvedMode = (body.mode || '').toLowerCase();
      const resolvedTrack =
        body.track ||
        (resolvedMode.includes('lang')
          ? 'languages'
          : resolvedMode.includes('math')
            ? 'math'
            : resolvedMode.includes('grant')
              ? 'grant'
              : 'ielts');
      const resolvedTask = body.task || body.mode || 'teach-and-evaluate';
      const resolvedLevel = body.level || 'Advanced';

      if (!resolvedTopic && !resolvedAnswer) {
        return res.status(400).json({ error: 'Please provide a question, problem, or essay text.' });
      }

      const data = await runStructuredInteraction<{
        title: string;
        scoreLabel: string;
        summary: string;
        passageText: string;
        listeningScript: string;
        steps: string[];
        feedbackPoints: string[];
        improvedSample: string;
        quizQuestions: Array<{
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
        }>;
      }>({
        timeoutMs: 36000,
        systemInstruction:
          'You are an international exam designer and elite academic mentor for IELTS (Reading, Listening, Writing), CEFR (A1-C2), SAT, Uzbekistan DTM State Test Center exams, Olympiad Math, Languages, and Presidential Grant Admissions. Always output accurate MCQs with valid 0..3 correctIndex and complete, authentic passages or transcripts when requested.',
        input: `Track: ${resolvedTrack}
Task: ${resolvedTask}
Level/Target: ${resolvedLevel}
Topic/Prompt: "${resolvedTopic || 'Academic Practice'}"
Student Submission/Problem: "${resolvedAnswer || 'None provided — generate a full authentic practice module and 4 quizQuestions.'}"

Instructions:
- If task includes "reading": write a rich 240-320 word academic reading passage in passageText, keep listeningScript empty "", put a diagnostic focus in summary, include 3-4 reading strategies in steps, and generate 4 realistic comprehension MCQs in quizQuestions.
- If task includes "listening": write a natural spoken dialogue/lecture transcript (160-220 words, clear spoken sentences ready for TTS voice playback) in listeningScript, keep passageText empty "", put audio context in summary, and generate 4 comprehension MCQs in quizQuestions.
- If track is "ielts" writing: evaluate Task Achievement, Coherence, Lexical Resource, Grammatical Range with a Band 0.0-9.0 score in scoreLabel, detailed criteria feedback in feedbackPoints, and a Band 8.5+ rewrite in improvedSample.
- If track is "cefr": align difficulty strictly to ${resolvedLevel || 'B2'} CEFR descriptors, output percentage/level readiness in scoreLabel, grammar/lexis breakdown in steps, and 4 CEFR MCQs.
- If track is "sat" or "dtm": generate authentic exam-level questions (SAT Evidence-Based Reading/Math or Uzbekistan DTM English/Math/History/Logic) with score prediction in scoreLabel, step-by-step solutions in steps, and 4 MCQs.
- For "math": solve step-by-step in steps, put final exact answer in scoreLabel, and include 3 verification problems in quizQuestions.
- For "languages": teach vocabulary, grammar, pronunciation tips in steps, dialogue in improvedSample, and 3 quizQuestions.
- For "grant": admissions critique, Presidential school logic steps, and scholarship strategy.`,
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            scoreLabel: { type: 'string' },
            summary: { type: 'string' },
            passageText: { type: 'string' },
            listeningScript: { type: 'string' },
            steps: { type: 'array', items: { type: 'string' } },
            feedbackPoints: { type: 'array', items: { type: 'string' } },
            improvedSample: { type: 'string' },
            quizQuestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: [
            'title',
            'scoreLabel',
            'summary',
            'passageText',
            'listeningScript',
            'steps',
            'feedbackPoints',
            'improvedSample',
            'quizQuestions',
          ],
        },
      });
      res.json(data);
    } catch (err) {
      handleAiError(res, 'api/ai/academy', err);
    }
  });

  // 4. AI Translator & Context Adapter
  app.post('/api/ai/translate', async (req: Request, res: Response) => {
    try {
      if (checkHeavyAiQuota && !(await checkHeavyAiQuota(req, res))) return;
      const { text, sourceLang, targetLang, targetLanguage, tone } = req.body as {
        text?: string;
        sourceLang?: string;
        targetLang?: string;
        targetLanguage?: string;
        tone?: string;
      };
      const resolvedTarget = (targetLang || targetLanguage || '').trim();
      if (!text?.trim() || !resolvedTarget) {
        return res.status(400).json({ error: 'Please enter text and choose a target language.' });
      }
      const data = await runStructuredInteraction<{
        detectedLanguage: string;
        translatedText: string;
        romanizationOrPronunciation: string;
        nuanceNotes: string[];
      }>({
        timeoutMs: 35000,
        input: `Translate from ${sourceLang || 'auto-detect'} into ${resolvedTarget} using a ${tone || 'Natural & Clear'} tone. Preserve meaning even if the input has minor spelling typos (fix typos naturally in translation and mention any typo in nuanceNotes).\nText:\n"${text.trim()}"`,
        schema: {
          type: 'object',
          properties: {
            detectedLanguage: { type: 'string' },
            translatedText: { type: 'string' },
            romanizationOrPronunciation: { type: 'string' },
            nuanceNotes: { type: 'array', items: { type: 'string' } },
          },
          required: ['detectedLanguage', 'translatedText', 'romanizationOrPronunciation', 'nuanceNotes'],
        },
      });
      res.json(data);
    } catch (err) {
      handleAiError(res, 'api/ai/translate', err);
    }
  });

  // 4b. Document Proofreader & Auto-Fixer (Word Studio AI Toggle)
  app.post('/api/ai/proofread', async (req: Request, res: Response) => {
    try {
      if (checkHeavyAiQuota && !(await checkHeavyAiQuota(req, res))) return;
      const { text, mode } = req.body as { text?: string; mode?: string };
      if (!text?.trim()) {
        return res.status(400).json({ error: 'Please type text in the document before running Proofread.' });
      }
      const data = await runStructuredInteraction<{
        correctedText: string;
        summary: string;
        issues: Array<{ original: string; suggestion: string; reason: string; type: string }>;
      }>({
        timeoutMs: 32000,
        systemInstruction:
          'You are an exacting copy-editor and proofreader. Detect every spelling error, grammar mistake, broken phrasing, or punctuation slip accurately. Keep meaning intact while producing clean polished text.',
        input: `Proofread mode: ${mode || 'spelling-and-grammar'}.\nText:\n"${text.trim().slice(0, 4500)}"`,
        schema: {
          type: 'object',
          properties: {
            correctedText: { type: 'string' },
            summary: { type: 'string' },
            issues: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  suggestion: { type: 'string' },
                  reason: { type: 'string' },
                  type: { type: 'string' },
                },
                required: ['original', 'suggestion', 'reason', 'type'],
              },
            },
          },
          required: ['correctedText', 'summary', 'issues'],
        },
      });
      res.json(data);
    } catch (err) {
      handleAiError(res, 'api/ai/proofread', err);
    }
  });

  // 4c. Critical Claim & Misconception Fact-Checker
  app.post('/api/ai/fact-check', async (req: Request, res: Response) => {
    try {
      if (checkHeavyAiQuota && !(await checkHeavyAiQuota(req, res))) return;
      const { claim } = req.body as { claim?: string };
      if (!claim?.trim()) {
        return res.status(400).json({ error: 'Please enter a statement or claim to verify.' });
      }
      const data = await runStructuredInteraction<{
        verdict: string;
        confidencePercent: number;
        correctedClaim: string;
        spellingOrWritingIssues: string[];
        explanation: string;
        evidencePoints: string[];
        verificationSources: string[];
      }>({
        timeoutMs: 35000,
        systemInstruction:
          'You are a rigorous investigative fact-checker and copy editor. First inspect the user statement for spelling mistakes, truncated words, or factual errors; never claim everything is fine when words are misspelled or facts are false.',
        input: `Evaluate this statement carefully:\n"${claim.trim().slice(0, 2000)}"\nCheck both factual accuracy against scientific/historical consensus AND spelling/grammar completeness (e.g. truncated words like "twi").`,
        schema: {
          type: 'object',
          properties: {
            verdict: { type: 'string' },
            confidencePercent: { type: 'integer' },
            correctedClaim: { type: 'string' },
            spellingOrWritingIssues: { type: 'array', items: { type: 'string' } },
            explanation: { type: 'string' },
            evidencePoints: { type: 'array', items: { type: 'string' } },
            verificationSources: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'verdict',
            'confidencePercent',
            'correctedClaim',
            'spellingOrWritingIssues',
            'explanation',
            'evidencePoints',
            'verificationSources',
          ],
        },
      });
      res.json(data);
    } catch (err) {
      handleAiError(res, 'api/ai/fact-check', err);
    }
  });

  // 5. Live Currency Exchange Rates (CBU.uz + open.er-api + Frankfurter + Historical Charts for ALL pairs incl. UZS/RUB)
  app.get('/api/finance/rates', async (req: Request, res: Response) => {
    try {
      const base = String(req.query.base || 'USD').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) || 'USD';
      const target = String(req.query.target || 'UZS').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) || 'UZS';
      const rangeRaw = String(req.query.range || '1M').toUpperCase();
      const range = (['1D', '5D', '1M', '1Y'].includes(rangeRaw) ? rangeRaw : '1M') as '1D' | '5D' | '1M' | '1Y';
      const cacheKey = `fx3:${base}:${target}:${range}`;
      const cached = getCached(cacheKey);
      if (cached) return res.json(cached);

      let rates: Record<string, number> = {};
      let rateDate = new Date().toISOString().slice(0, 10);
      let providerLabel = 'Global Spot + CBU';

      try {
        const erRes = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`, {
          signal: AbortSignal.timeout(7500),
          headers: { 'User-Agent': 'MelordFinance/2.0' },
        });
        if (erRes.ok) {
          const erJson = (await erRes.json()) as {
            time_last_update_utc?: string;
            rates?: Record<string, number>;
          };
          if (erJson.rates && Object.keys(erJson.rates).length > 20) {
            rates = erJson.rates;
            if (erJson.time_last_update_utc) {
              const parsedDate = new Date(erJson.time_last_update_utc);
              if (!Number.isNaN(parsedDate.getTime())) {
                rateDate = parsedDate.toISOString().slice(0, 10);
              }
            }
          }
        }
      } catch {
        // fall through
      }

      // Overlay official CBU Uzbekistan Central Bank rates when available for UZS accuracy
      try {
        const cbuRes = await fetch('https://cbu.uz/ru/arkhiv-kursov-valyut/json/', {
          signal: AbortSignal.timeout(4500),
          headers: { 'User-Agent': 'MelordFinance/2.0' },
        });
        if (cbuRes.ok) {
          const cbuRows = (await cbuRes.json()) as Array<{ Ccy?: string; Rate?: string; Nominal?: string; Date?: string }>;
          const uzsPerCode: Record<string, number> = { UZS: 1 };
          for (const row of cbuRows) {
            const code = String(row.Ccy || '').toUpperCase();
            const val = Number(row.Rate);
            const nom = Math.max(1, Number(row.Nominal) || 1);
            if (code && Number.isFinite(val) && val > 0) {
              uzsPerCode[code] = val / nom;
            }
          }
          if (uzsPerCode[base] && (base === 'UZS' || target === 'UZS')) {
            for (const [c, uzsVal] of Object.entries(uzsPerCode)) {
              rates[c] = uzsPerCode[base] / uzsVal;
            }
            if (base === 'USD' && uzsPerCode.USD) {
              rates.UZS = uzsPerCode.USD;
            }
            providerLabel = 'CBU.uz Official + Spot';
          }
        }
      } catch {
        // CBU optional
      }

      if (Object.keys(rates).length === 0) {
        try {
          const frRes = await fetch(`https://api.frankfurter.app/latest?from=${encodeURIComponent(base)}`, {
            signal: AbortSignal.timeout(6500),
          });
          if (frRes.ok) {
            const latest = (await frRes.json()) as { date: string; rates: Record<string, number> };
            rates = { [base]: 1, ...latest.rates };
            rateDate = latest.date;
            providerLabel = 'ECB Reference';
          }
        } catch {
          // fall through
        }
      }

      if (Object.keys(rates).length === 0) {
        const baseUsd = FALLBACK_USD_RATES[base] || 1;
        rates = Object.fromEntries(
          Object.entries(FALLBACK_USD_RATES).map(([code, usdRate]) => [code, usdRate / baseUsd])
        );
        providerLabel = 'Reference Cross-Rates';
      }

      const fmt = (d: Date) => d.toISOString().slice(0, 10);
      const end = new Date();
      const daysBack = range === '1D' ? 3 : range === '5D' ? 6 : range === '1Y' ? 360 : 30;
      const start = new Date(end.getTime() - daysBack * 24 * 3600 * 1000);
      let history: Array<{ date: string; rate: number }> = [];

      if (base !== target) {
        // 1. Try Frankfurter range first (fast 1-call for ECB-tracked pairs)
        try {
          const histRes = await fetch(
            `https://api.frankfurter.app/${fmt(start)}..${fmt(end)}?from=${encodeURIComponent(base)}&to=${encodeURIComponent(target)}`,
            { signal: AbortSignal.timeout(5500) }
          );
          if (histRes.ok) {
            const histJson = (await histRes.json()) as { rates?: Record<string, Record<string, number>> };
            history = Object.entries(histJson.rates || {})
              .map(([date, obj]) => ({ date, rate: Number(obj[target] ?? 0) }))
              .filter((pt) => pt.rate > 0)
              .sort((a, b) => a.date.localeCompare(b.date));
          }
        } catch {
          // non-ECB pair (e.g. UZS, RUB, KZT) falls through cleanly
        }

        // 2. For ANY pair missing from Frankfurter (UZS, RUB, KZT, TJS, KGS, etc.), sample real dated snapshots via fawazahmed0 currency-api + CBU.uz
        if (history.length < 4) {
          const sampleCount = range === '1D' ? 4 : range === '5D' ? 6 : range === '1M' ? 12 : 14;
          const dateStrings: string[] = [];
          for (let i = sampleCount - 1; i >= 0; i--) {
            const d = new Date(end.getTime() - Math.round((i * daysBack) / Math.max(1, sampleCount - 1)) * 24 * 3600 * 1000);
            const iso = fmt(d);
            if (!dateStrings.includes(iso)) dateStrings.push(iso);
          }

          const baseLower = base.toLowerCase();
          const targetLower = target.toLowerCase();
          const points = await Promise.all(
            dateStrings.map(async (dStr) => {
              // Prefer official CBU daily archive if UZS is involved
              if (base === 'UZS' || target === 'UZS') {
                try {
                  const cbuHist = await fetch(`https://cbu.uz/ru/arkhiv-kursov-valyut/json/all/${dStr}/`, {
                    signal: AbortSignal.timeout(3500),
                  });
                  if (cbuHist.ok) {
                    const rows = (await cbuHist.json()) as Array<{ Ccy?: string; Rate?: string; Nominal?: string }>;
                    const lookup: Record<string, number> = { UZS: 1 };
                    for (const r of rows) {
                      const c = String(r.Ccy || '').toUpperCase();
                      const v = Number(r.Rate);
                      const nom = Math.max(1, Number(r.Nominal) || 1);
                      if (c && Number.isFinite(v) && v > 0) lookup[c] = v / nom;
                    }
                    if (lookup[base] && lookup[target]) {
                      return { date: dStr, rate: lookup[base] / lookup[target] };
                    }
                  }
                } catch {
                  // fall back to CDN snapshot
                }
              }

              try {
                const cdnUrl = `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${dStr}/v1/currencies/${baseLower}.json`;
                const r = await fetch(cdnUrl, { signal: AbortSignal.timeout(3500) });
                if (r.ok) {
                  const j = (await r.json()) as Record<string, Record<string, number>>;
                  const val = Number(j[baseLower]?.[targetLower] ?? 0);
                  if (Number.isFinite(val) && val > 0) return { date: dStr, rate: val };
                }
              } catch {
                // ignore missed day
              }
              return null;
            })
          );

          history = points
            .filter((p): p is { date: string; rate: number } => Boolean(p && p.rate > 0))
            .sort((a, b) => a.date.localeCompare(b.date));
        }

        // Ensure latest today spot rate anchors final point if needed
        const spot = Number(rates[target] ?? 0);
        if (spot > 0 && history.length > 0 && history[history.length - 1].date !== rateDate) {
          history.push({ date: rateDate, rate: spot });
        }
      }

      const payload = {
        base,
        date: rateDate,
        provider: providerLabel,
        rates: { [base]: 1, ...rates },
        target,
        range,
        history,
        refreshedAt: new Date().toISOString(),
      };
      setCached(cacheKey, payload, 5 * 60 * 1000);
      res.json(payload);
    } catch (err) {
      handleAiError(res, 'api/finance/rates', err);
    }
  });

  // 6. Live News Aggregator (EN / RU / UZ channels, images, chronological newest-first sort)
  app.get('/api/news/feed', async (req: Request, res: Response) => {
    try {
      const topic = String(req.query.topic || 'tech').toLowerCase();
      const langFilter = String(req.query.lang || '').toLowerCase();
      const effectiveTopic = langFilter === 'ru' ? 'ru' : langFilter === 'uz' ? 'uz' : topic;
      const feeds = RSS_FEEDS[effectiveTopic] || RSS_FEEDS.world;
      const cacheKey = `news3:${effectiveTopic}`;
      const cached = getCached(cacheKey);
      if (cached) return res.json(cached);

      const articles: Array<{
        title: string;
        link: string;
        pubDate: string;
        timestampMs: number;
        source: string;
        summary: string;
        imageUrl?: string;
        lang?: string;
      }> = [];

      const feedPromises = feeds.map(async (feed) => {
        try {
          const r = await fetch(feed.url, {
            signal: AbortSignal.timeout(7500),
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MelordNewsReader/2.0)' },
          });
          if (!r.ok) return;
          const xml = await r.text();
          const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) || xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
          for (const block of items.slice(0, 12)) {
            const title = stripHtml(extractXmlTag(block, 'title'));
            let link = extractXmlTag(block, 'link');
            if (!link) {
              const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
              link = hrefMatch ? hrefMatch[1] : '';
            }
            const pubDate = extractXmlTag(block, 'pubDate') || extractXmlTag(block, 'updated') || extractXmlTag(block, 'published');
            const summary = stripHtml(
              extractXmlTag(block, 'description') || extractXmlTag(block, 'summary') || extractXmlTag(block, 'content:encoded')
            ).slice(0, 280);
            const imageUrl = extractXmlImageUrl(block);
            if (title && link) {
              articles.push({
                title,
                link,
                pubDate: pubDate || new Date().toISOString(),
                timestampMs: parseTimestampMs(pubDate) || Date.now(),
                source: feed.source,
                summary,
                ...(imageUrl ? { imageUrl } : {}),
                lang: feed.lang || 'en',
              });
            }
          }
        } catch {
          // continue if single feed fails
        }
      });

      if (effectiveTopic === 'tech') {
        feedPromises.push(
          (async () => {
            try {
              const hn = await fetch('https://hn.algolia.com/api/v1/search_by_date?tags=front_page&hitsPerPage=10', {
                signal: AbortSignal.timeout(6500),
              });
              if (!hn.ok) return;
              const j = (await hn.json()) as {
                hits?: Array<{ title?: string; url?: string; objectID?: string; created_at?: string; points?: number }>;
              };
              for (const h of j.hits || []) {
                if (h.title) {
                  const ts = h.created_at || new Date().toISOString();
                  articles.push({
                    title: h.title,
                    link: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
                    pubDate: ts,
                    timestampMs: parseTimestampMs(ts) || Date.now(),
                    source: 'Hacker News Live',
                    summary: `${h.points ?? 0} points · Trending discussion in software, AI, and engineering.`,
                    lang: 'en',
                  });
                }
              }
            } catch {
              // ignore
            }
          })()
        );
      }

      await Promise.all(feedPromises);

      // Sort strictly newest-first chronologically
      articles.sort((a, b) => b.timestampMs - a.timestampMs);

      const seen = new Set<string>();
      const uniqueArticles = articles.filter((a) => {
        const key = a.title.toLowerCase().slice(0, 52);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      const payload = {
        topic: effectiveTopic,
        articles: uniqueArticles.slice(0, 30).map(({ timestampMs: _ts, ...rest }) => rest),
        fetchedAt: new Date().toISOString(),
      };
      if (uniqueArticles.length > 0) setCached(cacheKey, payload, 3 * 60 * 1000);
      res.json(payload);
    } catch (err) {
      handleAiError(res, 'api/news/feed', err);
    }
  });

  // 7. Global Book & Research Library (Gutendex + OpenLibrary + Wikipedia + arXiv)
  app.get('/api/library/search', async (req: Request, res: Response) => {
    try {
      const q = String(req.query.q || 'physics').trim();
      const rawSource = String(req.query.source || 'all').toLowerCase();
      const source = rawSource === 'gutendex' ? 'gutenberg' : rawSource;
      if (!q) return res.status(400).json({ error: 'Search query is required.' });

      const cacheKey = `lib2:${source}:${q.toLowerCase()}`;
      const cached = getCached(cacheKey);
      if (cached) return res.json(cached);

      type LibraryItem = {
        id: string;
        source: 'gutenberg' | 'openlibrary' | 'wikipedia' | 'arxiv';
        title: string;
        authors: string;
        year: string;
        summary: string;
        readUrl?: string;
        readableInApp: boolean;
        externalUrl: string;
        coverUrl?: string;
      };
      const items: LibraryItem[] = [];

      const tasks: Array<Promise<void>> = [];

      if (source === 'all' || source === 'books' || source === 'gutenberg') {
        tasks.push(
          (async () => {
            try {
              const r = await fetch(`https://gutendex.com/books/?search=${encodeURIComponent(q)}`, {
                signal: AbortSignal.timeout(9000),
              });
              if (!r.ok) return;
              const j = (await r.json()) as {
                results?: Array<{
                  id: number;
                  title: string;
                  authors?: Array<{ name: string }>;
                  subjects?: string[];
                  formats?: Record<string, string>;
                }>;
              };
              for (const b of (j.results || []).slice(0, 10)) {
                const txtUrl =
                  b.formats?.['text/plain; charset=utf-8'] ||
                  b.formats?.['text/plain; charset=us-ascii'] ||
                  b.formats?.['text/plain'];
                const htmlUrl = b.formats?.['text/html'] || b.formats?.['text/html; charset=utf-8'];
                items.push({
                  id: `pg:${b.id}`,
                  source: 'gutenberg',
                  title: b.title,
                  authors: (b.authors || []).map((a) => a.name).join(', ') || 'Public Domain',
                  year: 'Open Text',
                  summary: (b.subjects || []).slice(0, 3).join(' · ') || 'Full open-domain book available for reading.',
                  readUrl: txtUrl || htmlUrl,
                  readableInApp: Boolean(txtUrl || htmlUrl),
                  externalUrl: `https://www.gutenberg.org/ebooks/${b.id}`,
                  coverUrl: b.formats?.['image/jpeg'],
                });
              }
            } catch {
              // ignore upstream error
            }
          })()
        );
      }

      if (source === 'all' || source === 'books' || source === 'openlibrary') {
        tasks.push(
          (async () => {
            try {
              const r = await fetch(
                `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=8&fields=key,title,author_name,first_publish_year,cover_i,ia`,
                { signal: AbortSignal.timeout(8000) }
              );
              if (!r.ok) return;
              const j = (await r.json()) as {
                docs?: Array<{
                  key: string;
                  title: string;
                  author_name?: string[];
                  first_publish_year?: number;
                  cover_i?: number;
                  ia?: string[];
                }>;
              };
              for (const d of j.docs || []) {
                const author = (d.author_name || []).join(', ') || 'Author';
                items.push({
                  id: `ol:${d.key}`,
                  source: 'openlibrary',
                  title: d.title,
                  authors: author,
                  year: d.first_publish_year ? String(d.first_publish_year) : '',
                  summary: `Open Library edition (${d.first_publish_year || 'Classic'}) — click to load Wikipedia/Archive/AI companion text right in the reader.`,
                  readUrl: d.key,
                  readableInApp: true,
                  externalUrl: `https://openlibrary.org${d.key}`,
                  coverUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : undefined,
                });
              }
            } catch {
              // ignore
            }
          })()
        );
      }

      if (source === 'all' || source === 'papers' || source === 'arxiv') {
        tasks.push(
          (async () => {
            try {
              const r = await fetch(
                `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(q)}&start=0&max_results=8`,
                { signal: AbortSignal.timeout(9000), headers: { 'User-Agent': 'BoredHumansLibrary/2.0' } }
              );
              if (!r.ok) return;
              const xml = await r.text();
              const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) || [];
              for (const e of entries) {
                const rawId = extractXmlTag(e, 'id');
                const title = stripHtml(extractXmlTag(e, 'title'));
                const summary = stripHtml(extractXmlTag(e, 'summary'));
                const published = extractXmlTag(e, 'published').slice(0, 4);
                const authorMatches = Array.from(e.matchAll(/<name>([\s\S]*?)<\/name>/gi)).map((m) =>
                  decodeHtmlEntities(m[1]).trim()
                );
                items.push({
                  id: `arxiv:${rawId}`,
                  source: 'arxiv',
                  title,
                  authors: authorMatches.slice(0, 3).join(', ') || 'arXiv Authors',
                  year: published,
                  summary: summary.slice(0, 260),
                  readUrl: rawId,
                  readableInApp: true,
                  externalUrl: rawId,
                });
              }
            } catch {
              // ignore
            }
          })()
        );
      }

      if (source === 'all' || source === 'wiki' || source === 'wikipedia') {
        tasks.push(
          (async () => {
            try {
              const r = await fetch(
                `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=8&format=json`,
                { signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'BoredHumansLibrary/2.0' } }
              );
              if (!r.ok) return;
              const j = (await r.json()) as {
                query?: { search?: Array<{ pageid: number; title: string; snippet: string }> };
              };
              for (const w of j.query?.search || []) {
                items.push({
                  id: `wiki:${w.pageid}`,
                  source: 'wikipedia',
                  title: w.title,
                  authors: 'Wikipedia Encyclopedia',
                  year: 'Live',
                  summary: stripHtml(w.snippet),
                  readUrl: w.title,
                  readableInApp: true,
                  externalUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(w.title.replace(/\s+/g, '_'))}`,
                });
              }
            } catch {
              // ignore
            }
          })()
        );
      }

      await Promise.all(tasks);
      const payload = { query: q, items };
      if (items.length > 0) setCached(cacheKey, payload, 5 * 60 * 1000);
      res.json(payload);
    } catch (err) {
      handleAiError(res, 'api/library/search', err);
    }
  });

  app.post('/api/library/read', async (req: Request, res: Response) => {
    try {
      const { source, readUrl, url, title, summary } = req.body as {
        source?: string;
        readUrl?: string;
        url?: string;
        title?: string;
        summary?: string;
      };
      const targetUrl = readUrl || url || '';

      if (source === 'wikipedia' && targetUrl) {
        const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=${encodeURIComponent(targetUrl)}&format=json`;
        const r = await fetch(apiUrl, { signal: AbortSignal.timeout(9000), headers: { 'User-Agent': 'BoredHumansLibrary/2.0' } });
        if (!r.ok) return res.status(r.status).json({ error: 'Failed to load Wikipedia article.' });
        const j = (await r.json()) as { query?: { pages?: Record<string, { title?: string; extract?: string }> } };
        const page = Object.values(j.query?.pages || {})[0];
        return res.json({
          title: page?.title || title || targetUrl,
          content: (page?.extract || '').slice(0, 80000),
          sourceLabel: 'Wikipedia Full Extract',
        });
      }

      if (source === 'arxiv' && targetUrl) {
        const arxivId = targetUrl.split('/abs/').pop() || targetUrl;
        const r = await fetch(`https://export.arxiv.org/api/query?id_list=${encodeURIComponent(arxivId)}`, {
          signal: AbortSignal.timeout(9000),
        });
        const xml = await r.text();
        const entry = (xml.match(/<entry>[\s\S]*?<\/entry>/i) || [''])[0];
        const fullAbstract = stripHtml(extractXmlTag(entry, 'summary')) || summary || '';
        const pdfUrl = targetUrl.replace('/abs/', '/pdf/');
        return res.json({
          title: stripHtml(extractXmlTag(entry, 'title')) || title || arxivId,
          content: `${fullAbstract}\n\n---\nOpen-Access PDF: ${pdfUrl}`,
          sourceLabel: 'arXiv Research Abstract & Citation',
        });
      }

      if ((source === 'gutenberg' || source === 'gutendex' || /^https?:\/\//i.test(targetUrl)) && targetUrl) {
        const parsed = new URL(targetUrl);
        if (isBlockedPrivateHost(parsed.hostname)) {
          return res.status(400).json({ error: 'Blocked URL.' });
        }
        const candidates = [targetUrl];
        const ebookMatch = targetUrl.match(/(?:epub|ebooks|files)\/(\d+)/);
        if (ebookMatch) {
          const gid = ebookMatch[1];
          candidates.push(
            `https://www.gutenberg.org/cache/epub/${gid}/pg${gid}.txt`,
            `https://www.gutenberg.org/cache/epub/${gid}/pg${gid}-images.html`
          );
        }
        for (const candidate of [...new Set(candidates)]) {
          try {
            const r = await fetch(candidate, {
              signal: AbortSignal.timeout(10000),
              headers: { 'User-Agent': 'BoredHumansLibrary/2.0' },
            });
            if (r.ok) {
              const raw = await r.text();
              const clean = raw.includes('<html') || raw.includes('<HTML') ? stripHtml(raw) : raw;
              return res.json({
                title: title || 'Public Domain Book',
                content: clean.slice(0, 95000),
                sourceLabel: 'Project Gutenberg Open Text (First 95K chars)',
              });
            }
          } catch {
            // try next mirror
          }
        }
        // Fallback to Wikipedia literary reference so reader never fails with 404
        if (title) {
          try {
            const ws = await fetch(
              `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(title)}&srlimit=1&format=json`,
              { signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'BoredHumansLibrary/2.0' } }
            );
            if (ws.ok) {
              const wj = (await ws.json()) as { query?: { search?: Array<{ title: string }> } };
              const wikiTitle = wj.query?.search?.[0]?.title;
              if (wikiTitle) {
                const ex = await fetch(
                  `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=${encodeURIComponent(wikiTitle)}&format=json`,
                  { signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'BoredHumansLibrary/2.0' } }
                );
                if (ex.ok) {
                  const ej = (await ex.json()) as { query?: { pages?: Record<string, { extract?: string }> } };
                  const page = Object.values(ej.query?.pages || {})[0];
                  if (page?.extract) {
                    return res.json({
                      title,
                      content: page.extract.slice(0, 45000),
                      sourceLabel: 'Encyclopedia Reference Mirror',
                    });
                  }
                }
              }
            }
          } catch {
            // fall through
          }
        }
        return res.json({
          title: title || 'Public Domain Book',
          content: summary || 'Full source mirror temporarily unavailable; open the external link or ask the AI Companion below.',
          sourceLabel: 'Catalog Summary',
        });
      }

      // Open Library enrichment: resolve Open Library work description + Wikipedia literary article
      if (source === 'openlibrary' && title) {
        let descriptionText = '';
        if (targetUrl.startsWith('/works/')) {
          try {
            const olRes = await fetch(`https://openlibrary.org${targetUrl}.json`, { signal: AbortSignal.timeout(6000) });
            if (olRes.ok) {
              const olJson = (await olRes.json()) as { description?: string | { value?: string } };
              descriptionText =
                typeof olJson.description === 'string'
                  ? olJson.description
                  : olJson.description?.value || '';
            }
          } catch {
            // ignore
          }
        }
        let wikiText = '';
        try {
          const ws = await fetch(
            `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(title)}&srlimit=1&format=json`,
            { signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'BoredHumansLibrary/2.0' } }
          );
          if (ws.ok) {
            const wj = (await ws.json()) as { query?: { search?: Array<{ title: string }> } };
            const wikiTitle = wj.query?.search?.[0]?.title;
            if (wikiTitle) {
              const ex = await fetch(
                `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=${encodeURIComponent(wikiTitle)}&format=json`,
                { signal: AbortSignal.timeout(7000), headers: { 'User-Agent': 'BoredHumansLibrary/2.0' } }
              );
              if (ex.ok) {
                const ej = (await ex.json()) as { query?: { pages?: Record<string, { extract?: string }> } };
                const page = Object.values(ej.query?.pages || {})[0];
                wikiText = page?.extract || '';
              }
            }
          }
        } catch {
          // ignore
        }
        const combined = [
          descriptionText ? `Book Overview:\n${descriptionText}` : '',
          wikiText ? `\nComprehensive Reference & Chapter Guide:\n${wikiText.slice(0, 45000)}` : '',
        ]
          .filter(Boolean)
          .join('\n\n');
        return res.json({
          title,
          content: combined || summary || `Open Library Edition: ${title}. Use AI Reader Assistant below for key themes and chapter study.`,
          sourceLabel: 'Open Library + Literary Reference',
        });
      }

      return res.json({
        title: title || 'Catalog Entry',
        content: summary || 'Select any word below to translate or open the AI Companion.',
        sourceLabel: 'Library Reader',
      });
    } catch (err) {
      handleAiError(res, 'api/library/read', err);
    }
  });

  app.post('/api/library/inspect-url', async (req: Request, res: Response) => {
    try {
      const { url } = req.body as { url?: string };
      if (!url?.trim()) return res.status(400).json({ error: 'Please paste a URL to inspect.' });
      let parsed: URL;
      try {
        parsed = new URL(url.trim());
      } catch {
        return res.status(400).json({ error: 'Invalid URL format.' });
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return res.status(400).json({ error: 'Only HTTP/HTTPS URLs are supported.' });
      }
      if (isBlockedPrivateHost(parsed.hostname)) {
        return res.status(400).json({ error: 'Private or local network URLs are blocked.' });
      }

      const host = parsed.hostname.toLowerCase();
      if (PAYWALLED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
        return res.json({
          accessStatus: 'paywalled',
          hostname: host,
          title: `DRM / Paywall Notice (${host})`,
          content: `Documents hosted behind subscription paywalls or DRM (such as ${host}) cannot be unlocked or bypassed.\n\nInstead, try searching the document's exact title in the Library search bar above to find free legal copies on Project Gutenberg, Open Library, Wikipedia, or arXiv — or upload your own downloaded PDF/TXT/MD file directly into this reader.`,
        });
      }

      const r = await fetch(parsed.toString(), {
        signal: AbortSignal.timeout(10000),
        headers: { 'User-Agent': 'BoredHumansReader/2.0' },
      });
      if (!r.ok) {
        return res.json({
          accessStatus: 'blocked',
          hostname: host,
          title: `HTTP ${r.status} from ${host}`,
          content: `The remote host returned HTTP ${r.status} and did not serve open readable text.`,
        });
      }
      const ctype = (r.headers.get('content-type') || '').toLowerCase();
      if (!ctype.includes('text/') && !ctype.includes('xml') && !ctype.includes('json')) {
        return res.json({
          accessStatus: 'binary',
          hostname: host,
          title: `Binary File (${ctype || 'unknown'})`,
          content: `This URL points to a binary file (${ctype}). Save it locally and open it with the "Upload File (.txt / .md / .pdf)" button.`,
        });
      }
      const bodyText = await r.text();
      const titleMatch = bodyText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const clean = ctype.includes('html') ? stripHtml(bodyText) : bodyText;
      res.json({
        accessStatus: 'open',
        hostname: host,
        title: titleMatch ? stripHtml(titleMatch[1]) : parsed.hostname,
        content: clean.slice(0, 75000),
      });
    } catch (err) {
      handleAiError(res, 'api/library/inspect-url', err);
    }
  });

  // 8. World Map & Horizon Explorer (Nominatim + Wikipedia Geosearch & Landmark Photos)
  app.get('/api/geo/explore', async (req: Request, res: Response) => {
    try {
      const q = String(req.query.q || '').trim();
      const latParam = req.query.lat !== undefined ? Number(req.query.lat) : null;
      const lngParam = req.query.lng !== undefined ? Number(req.query.lng) : null;

      let lat = latParam;
      let lng = lngParam;
      let placeName = 'Selected Coordinates';
      let country = '';

      if (q) {
        const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=jsonv2&limit=5&addressdetails=1`;
        const nomRes = await fetch(nomUrl, {
          signal: AbortSignal.timeout(9000),
          headers: { 'User-Agent': 'BoredHumansWorldExplorer/2.0 (contact@boredhumans.local)' },
        });
        if (nomRes.ok) {
          const places = (await nomRes.json()) as Array<{
            lat: string;
            lon: string;
            display_name: string;
            address?: { country?: string; city?: string; town?: string };
          }>;
          if (places.length > 0) {
            lat = Number(places[0].lat);
            lng = Number(places[0].lon);
            placeName = places[0].display_name;
            country = places[0].address?.country || '';
          }
        }
      } else if (lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng)) {
        try {
          const revUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=jsonv2`;
          const revRes = await fetch(revUrl, {
            signal: AbortSignal.timeout(7000),
            headers: { 'User-Agent': 'BoredHumansWorldExplorer/2.0 (contact@boredhumans.local)' },
          });
          if (revRes.ok) {
            const rev = (await revRes.json()) as {
              display_name?: string;
              address?: { country?: string };
            };
            if (rev.display_name) placeName = rev.display_name;
            country = rev.address?.country || '';
          }
        } catch {
          // non-fatal reverse geocode
        }
      }

      if (lat === null || lng === null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        return res.status(404).json({ error: 'Could not locate those coordinates or place name.' });
      }

      // Fetch nearby geotagged Wikipedia landmarks + thumbnails + summaries
      const landmarks: Array<{
        pageid: number;
        title: string;
        lat: number;
        lng: number;
        distMeters: number;
        thumbnailUrl?: string;
        extract: string;
        wikiUrl: string;
      }> = [];

      try {
        const gsUrl = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}|${lng}&gsradius=8000&gslimit=8&format=json`;
        const gsRes = await fetch(gsUrl, {
          signal: AbortSignal.timeout(8000),
          headers: { 'User-Agent': 'BoredHumansWorldExplorer/2.0' },
        });
        if (gsRes.ok) {
          const gsJson = (await gsRes.json()) as {
            query?: {
              geosearch?: Array<{ pageid: number; title: string; lat: number; lon: number; dist: number }>;
            };
          };
          const geoItems = gsJson.query?.geosearch || [];
          if (geoItems.length > 0) {
            const ids = geoItems.map((g) => g.pageid).join('|');
            const detailUrl = `https://en.wikipedia.org/w/api.php?action=query&pageids=${ids}&prop=pageimages|extracts&pithumbsize=720&exintro=1&explaintext=1&exsentences=3&format=json`;
            const detailRes = await fetch(detailUrl, {
              signal: AbortSignal.timeout(8000),
              headers: { 'User-Agent': 'BoredHumansWorldExplorer/2.0' },
            });
            const detailJson = detailRes.ok
              ? ((await detailRes.json()) as {
                  query?: {
                    pages?: Record<
                      string,
                      { title?: string; extract?: string; thumbnail?: { source?: string } }
                    >;
                  };
                })
              : {};
            const pages = detailJson.query?.pages || {};
            for (const g of geoItems) {
              const p = pages[String(g.pageid)];
              landmarks.push({
                pageid: g.pageid,
                title: g.title,
                lat: g.lat,
                lng: g.lon,
                distMeters: Math.round(g.dist),
                thumbnailUrl: p?.thumbnail?.source,
                extract: p?.extract || '',
                wikiUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(g.title.replace(/\s+/g, '_'))}`,
              });
            }
          }
        }
      } catch {
        // non-fatal landmark fetch
      }

      res.json({
        lat,
        lng,
        placeName,
        country,
        landmarks,
      });
    } catch (err) {
      handleAiError(res, 'api/geo/explore', err);
    }
  });

  app.post('/api/geo/guide', async (req: Request, res: Response) => {
    try {
      if (checkHeavyAiQuota && !(await checkHeavyAiQuota(req, res))) return;
      const { placeName, lat, lng, landmarks } = req.body as {
        placeName?: string;
        lat?: number;
        lng?: number;
        landmarks?: string[];
      };
      const data = await runStructuredInteraction<{
        regionTitle: string;
        culturalSummary: string;
        walkingHighlights: string[];
        localTip: string;
      }>({
        timeoutMs: 30000,
        input: `Write an engaging, factual 1-minute traveler field guide for: ${placeName || 'Pinned Location'} (${lat?.toFixed(4)}, ${lng?.toFixed(4)}).
Nearby landmarks spotted: ${(landmarks || []).slice(0, 6).join(', ') || 'Local terrain & streets'}.`,
        schema: {
          type: 'object',
          properties: {
            regionTitle: { type: 'string' },
            culturalSummary: { type: 'string' },
            walkingHighlights: { type: 'array', items: { type: 'string' } },
            localTip: { type: 'string' },
          },
          required: ['regionTitle', 'culturalSummary', 'walkingHighlights', 'localTip'],
        },
      });
      res.json(data);
    } catch (err) {
      handleAiError(res, 'api/geo/guide', err);
    }
  });

  // 8b. IP Geo Fallback (pass real client public IP only; never resolve the cloud server's own datacenter IP)
  app.get('/api/geo/locate', async (req: Request, res: Response) => {
    try {
      const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      const rawIp = fwd || String(req.socket?.remoteAddress || '').replace(/^::ffff:/, '').trim();
      const isPrivateOrLocal =
        !rawIp ||
        /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|localhost|fc|fd|fe80)/i.test(rawIp);

      if (!isPrivateOrLocal && /^[0-9a-f.:]+$/i.test(rawIp)) {
        const r = await fetch(`https://ipwho.is/${encodeURIComponent(rawIp)}`, {
          signal: AbortSignal.timeout(4000),
        });
        if (r.ok) {
          const j = (await r.json()) as {
            success?: boolean;
            latitude?: number;
            longitude?: number;
            city?: string;
            country?: string;
          };
          if (j.success && typeof j.latitude === 'number' && typeof j.longitude === 'number') {
            return res.json({
              lat: j.latitude,
              lng: j.longitude,
              placeName: [j.city, j.country].filter(Boolean).join(', ') || 'Approximate IP Location',
              source: 'ip',
            });
          }
        }
      }
    } catch {
      // fall back to Tashkent below
    }
    return res.json({
      lat: 41.2995,
      lng: 69.2401,
      placeName: 'Tashkent, Uzbekistan (Default)',
      source: 'fallback',
    });
  });

  // 8c. Real OSRM A -> B Road / Walking / Cycling Routing
  app.get('/api/geo/route', async (req: Request, res: Response) => {
    try {
      const fromParam = String(req.query.from || '').trim();
      const toParam = String(req.query.to || '').trim();
      const modeRaw = String(req.query.mode || 'driving').toLowerCase();
      const profile = modeRaw === 'foot' || modeRaw === 'walking' ? 'foot' : modeRaw === 'bike' || modeRaw === 'cycling' ? 'bike' : 'driving';
      if (!fromParam || !toParam) {
        return res.status(400).json({ error: 'Both origin and destination are required.' });
      }

      const resolvePoint = async (input: string): Promise<{ lat: number; lng: number; label: string } | null> => {
        const coordMatch = input.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
        if (coordMatch) {
          return { lat: Number(coordMatch[1]), lng: Number(coordMatch[2]), label: input };
        }
        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(input)}&format=jsonv2&limit=1`,
          { signal: AbortSignal.timeout(7000), headers: { 'User-Agent': 'MelordWorldExplorer/2.0' } }
        );
        if (!nomRes.ok) return null;
        const rows = (await nomRes.json()) as Array<{ lat: string; lon: string; display_name: string }>;
        if (!rows.length) return null;
        return { lat: Number(rows[0].lat), lng: Number(rows[0].lon), label: rows[0].display_name };
      };

      const [origin, dest] = await Promise.all([resolvePoint(fromParam), resolvePoint(toParam)]);
      if (!origin || !dest) {
        return res.status(404).json({ error: 'Could not geocode origin or destination.' });
      }

      const osrmUrl = `https://router.project-osrm.org/route/v1/${profile}/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson&steps=true`;
      const osrmRes = await fetch(osrmUrl, { signal: AbortSignal.timeout(8500) });
      if (!osrmRes.ok) {
        return res.status(502).json({ error: 'Routing service unavailable.' });
      }
      const osrmJson = (await osrmRes.json()) as {
        code?: string;
        routes?: Array<{
          distance: number;
          duration: number;
          geometry?: { coordinates?: Array<[number, number]> };
          legs?: Array<{
            steps?: Array<{
              name?: string;
              distance?: number;
              maneuver?: { type?: string; modifier?: string };
            }>;
          }>;
        }>;
      };

      const route = osrmJson.routes?.[0];
      if (!route || !route.geometry?.coordinates?.length) {
        return res.status(404).json({ error: 'No navigable route found between those points.' });
      }

      const coordinates = route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
      const steps = (route.legs?.[0]?.steps || [])
        .slice(0, 14)
        .map((s) => {
          const action = [s.maneuver?.type, s.maneuver?.modifier].filter(Boolean).join(' ');
          const road = s.name || 'road';
          const dist = Math.round(s.distance || 0);
          return `${action ? `${action} onto ` : 'Continue on '}${road}${dist > 0 ? ` (${dist} m)` : ''}`;
        });

      res.json({
        origin,
        destination: dest,
        profile,
        distanceKm: Number((route.distance / 1000).toFixed(2)),
        durationMin: Math.max(1, Math.round(route.duration / 60)),
        coordinates,
        steps,
      });
    } catch (err) {
      handleAiError(res, 'api/geo/route', err);
    }
  });

  // 8d. Yandex-style Quick POI Search Around Map View
  app.get('/api/geo/pois', async (req: Request, res: Response) => {
    try {
      const category = String(req.query.category || 'cafe').trim();
      const lat = Number(req.query.lat || 41.3111);
      const lng = Number(req.query.lng || 69.2797);
      const viewbox = `${(lng - 0.12).toFixed(4)},${(lat + 0.08).toFixed(4)},${(lng + 0.12).toFixed(4)},${(lat - 0.08).toFixed(4)}`;
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(category)}&format=jsonv2&bounded=1&viewbox=${encodeURIComponent(viewbox)}&limit=10`;
      const r = await fetch(url, {
        signal: AbortSignal.timeout(7000),
        headers: { 'User-Agent': 'MelordWorldExplorer/2.0' },
      });
      if (!r.ok) return res.json({ pois: [] });
      const rows = (await r.json()) as Array<{ lat: string; lon: string; display_name: string; name?: string }>;
      return res.json({
        pois: rows.map((row) => ({
          title: row.name || row.display_name.split(',')[0],
          subtitle: row.display_name,
          lat: Number(row.lat),
          lng: Number(row.lon),
        })),
      });
    } catch {
      return res.json({ pois: [] });
    }
  });

  // 9. Public API Tester Proxy (SSRF-safe HTTP client for Developer Tools)
  app.post('/api/proxy/http', async (req: Request, res: Response) => {
    try {
      const { method, url, headers, body } = req.body as {
        method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
        url?: string;
        headers?: Record<string, string>;
        body?: string;
      };
      if (!url?.trim()) return res.status(400).json({ error: 'Target URL is required.' });
      let parsed: URL;
      try {
        parsed = new URL(url.trim());
      } catch {
        return res.status(400).json({ error: 'Invalid URL format.' });
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return res.status(400).json({ error: 'Only HTTP/HTTPS URLs are supported.' });
      }
      if (isBlockedPrivateHost(parsed.hostname)) {
        return res.status(400).json({ error: 'Private or local network URLs are blocked for security.' });
      }
      const allowedMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
      const httpMethod = allowedMethods.includes((method || 'GET').toUpperCase())
        ? (method || 'GET').toUpperCase()
        : 'GET';

      const started = Date.now();
      const upstream = await fetch(parsed.toString(), {
        method: httpMethod,
        headers: {
          'User-Agent': 'MelordApiTester/2.0',
          ...(headers || {}),
        },
        ...(httpMethod !== 'GET' && body ? { body } : {}),
        signal: AbortSignal.timeout(12000),
      });
      const elapsedMs = Date.now() - started;
      const text = await upstream.text();
      const respHeaders: Record<string, string> = {};
      upstream.headers.forEach((v, k) => {
        respHeaders[k] = v;
      });
      res.json({
        status: upstream.status,
        statusText: upstream.statusText,
        elapsedMs,
        headers: respHeaders,
        body: text.slice(0, 60000),
      });
    } catch (err) {
      handleAiError(res, 'api/proxy/http', err);
    }
  });

  // 10. Smart Product & Multi-Store Price Finder (RU/UZ translit + AI typo-fix + realistic pricing + strict hardware image filter)
  app.post('/api/shopping/search', async (req: Request, res: Response) => {
    try {
      const { query, currency } = req.body as { query?: string; currency?: string };
      const rawQ = (query || '').trim().slice(0, 120);
      if (!rawQ) return res.status(400).json({ error: 'Please enter a product name to search.' });

      const cur = (['USD', 'UZS', 'EUR', 'RUB', 'KZT'].includes((currency || '').toUpperCase())
        ? (currency || 'USD').toUpperCase()
        : 'USD') as 'USD' | 'UZS' | 'EUR' | 'RUB' | 'KZT';
      const cacheKey = `shop4:${cur}:${rawQ.toLowerCase()}`;
      const cached = getCached(cacheKey);
      if (cached) return res.json(cached);

      // Step A: Canonical alias, Cyrillic/Uzbek translit & typo detection BEFORE AI & fallback pricing
      const normalizedLower = rawQ.toLowerCase().replace(/\s+/g, ' ').trim();
      interface ProductPreset {
        canonical: string;
        brand: string;
        category: string;
        minUsd: number;
        maxUsd: number;
        wikiTerms: string[];
        forbidImageTokens: string[];
        summary: string;
        specs: string[];
      }

      const PRODUCT_PRESETS: Array<{ test: RegExp; preset: ProductPreset }> = [
        {
          test: /\b(cborka|sborka|сборка|pc\s*build|gaming\s*pc|igrovoy\s*pk|компьютер\s*игровой|пк\s*сборка)\b/i,
          preset: {
            canonical: 'Custom Gaming PC Build (Desktop System)',
            brand: 'Custom PC Build',
            category: 'Gaming Desktop PC',
            minUsd: 780,
            maxUsd: 1490,
            wikiTerms: ['Gaming computer desktop PC case RGB', 'Desktop personal computer tower hardware'],
            forbidImageTokens: ['person', 'portrait', 'ceo', 'man', 'woman', 'logo'],
            summary:
              'Complete custom gaming desktop PC build featuring mid-to-high tier GPU, NVMe SSD, 16–32 GB DDR5 RAM, and airflow chassis. Exact cost scales with graphics card (RTX 4060 / 4070) and CPU selection.',
            specs: [
              'Mid-Tier Build ($750–$950): Ryzen 5 / Core i5 + RTX 4060 + 16GB RAM + 1TB NVMe',
              'Performance Build ($1,150–$1,490): Ryzen 7 + RTX 4070 + 32GB DDR5 + 1TB Gen4 SSD',
              'Includes 650W–750W 80+ Bronze/Gold PSU & tempered-glass tower',
              'Compare full builds and individual parts on OLX.uz, Uzum, Avito & Amazon',
            ],
          },
        },
        {
          test: /\b(ps\s*5|ps5|playstation\s*5|плейстейшн\s*5|sony\s*ps5)\b/i,
          preset: {
            canonical: 'Sony PlayStation 5 (PS5)',
            brand: 'Sony',
            category: 'Gaming Console',
            minUsd: 449,
            maxUsd: 549,
            wikiTerms: ['PlayStation 5 Sony console DualSense'],
            forbidImageTokens: ['ps4', 'ps3', 'ps2', 'ps1', 'playstation_4', 'playstation_3', 'playstation_2', 'psp', 'vita', 'circle', 'dot'],
            summary:
              'Sony PlayStation 5 current-generation 4K gaming console powered by a custom AMD RDNA 2 GPU, ultra-high-speed NVMe SSD, and DualSense haptic controller.',
            specs: [
              '8-Core AMD Zen 2 CPU + 10.28 TFLOPS RDNA 2 Graphics (up to 4K 120Hz)',
              '825GB / 1TB Custom NVMe SSD with near-instant load times',
              'DualSense wireless controller with adaptive triggers & haptic feedback',
              'Available in Digital Edition (~$449) and Disc / Slim Edition (~$499–$549)',
            ],
          },
        },
        {
          test: /\b(ps\s*4|ps4|playstation\s*4|плейстейшн\s*4)\b/i,
          preset: {
            canonical: 'Sony PlayStation 4 (PS4)',
            brand: 'Sony',
            category: 'Gaming Console',
            minUsd: 190,
            maxUsd: 295,
            wikiTerms: ['PlayStation 4 console Sony'],
            forbidImageTokens: ['ps5', 'ps3', 'ps2', 'logo'],
            summary:
              'Sony PlayStation 4 home console with DualShock 4 wireless controller and massive library of exclusive titles.',
            specs: ['AMD Jaguar 8-Core CPU', '500GB / 1TB Storage', 'DualShock 4 Controller', '1080p HDR Gaming'],
          },
        },
        {
          test: /\b(switch\s*2|nintedo\s*swich\s*2|nintendo\s*switch\s*2)\b/i,
          preset: {
            canonical: 'Nintendo Switch 2',
            brand: 'Nintendo',
            category: 'Hybrid Gaming Console',
            minUsd: 399,
            maxUsd: 469,
            wikiTerms: ['Nintendo Switch 2 console'],
            forbidImageTokens: ['portrait', 'ceo', 'logo'],
            summary:
              'Nintendo Switch 2 next-generation hybrid handheld & docked gaming console with magnetic Joy-Con controllers and upgraded 1080p/4K display pipeline.',
            specs: ['Larger 8-inch HDR handheld screen', 'Magnetic Joy-Con controllers', '4K docked output', 'Backwards compatibility with Switch games'],
          },
        },
        {
          test: /\b(rtx\s*5090|5090)\b/i,
          preset: {
            canonical: 'NVIDIA GeForce RTX 5090 32GB GPU',
            brand: 'NVIDIA',
            category: 'Graphics Card (GPU)',
            minUsd: 1999,
            maxUsd: 2799,
            wikiTerms: ['GeForce RTX 50 series graphics card', 'GeForce RTX 4090 graphics card'],
            forbidImageTokens: ['portrait', 'ceo', 'huang', 'logo', '4060', '3060'],
            summary:
              'Flagship Blackwell architecture 32GB GDDR7 graphics card designed for 4K/8K path-traced gaming, cinema rendering, and local LLM inference. Beware counterfeit listings priced far below $1,999.',
            specs: [
              '32GB GDDR7 Memory (512-bit bus, ~1.79 TB/s bandwidth)',
              'DLSS 4 Multi-Frame Generation + 5th-Gen Tensor Cores',
              'PCIe 5.0 x16 · 575W TDP (1000W+ Recommended PSU)',
              'Verified MSRP starts at $1,999; custom AIB models range $2,199–$2,799',
            ],
          },
        },
        {
          test: /\b(rtx\s*5080|5080)\b/i,
          preset: {
            canonical: 'NVIDIA GeForce RTX 5080 16GB GPU',
            brand: 'NVIDIA',
            category: 'Graphics Card (GPU)',
            minUsd: 999,
            maxUsd: 1399,
            wikiTerms: ['GeForce RTX 50 series graphics card', 'GeForce RTX graphics card'],
            forbidImageTokens: ['portrait', 'ceo', 'huang', 'logo'],
            summary:
              'High-end Blackwell 16GB GDDR7 GPU built for 4K ultra refresh gaming, creator encoding, and AI workloads.',
            specs: [
              '16GB GDDR7 Memory (256-bit bus)',
              'DLSS 4 Multi-Frame Generation',
              'PCIe 5.0 x16 · 360W TDP (850W Recommended PSU)',
              'Retail MSRP starts at $999; custom partner cards $1,099–$1,399',
            ],
          },
        },
        {
          test: /\b(rtx\s*5070\s*ti|5070\s*ti)\b/i,
          preset: {
            canonical: 'NVIDIA GeForce RTX 5070 Ti 16GB GPU',
            brand: 'NVIDIA',
            category: 'Graphics Card (GPU)',
            minUsd: 749,
            maxUsd: 999,
            wikiTerms: ['GeForce RTX 50 series graphics card', 'GeForce RTX graphics card'],
            forbidImageTokens: ['portrait', 'ceo', 'huang', 'logo'],
            summary:
              'Upper-midrange Blackwell 16GB GDDR7 graphics card delivering high-FPS 1440p and smooth 4K gaming performance.',
            specs: [
              '16GB GDDR7 Memory (256-bit)',
              'DLSS 4 + Hardware Ray Tracing',
              'PCIe 5.0 x16 · 750W Recommended PSU',
              'Typical market range $749–$999',
            ],
          },
        },
        {
          test: /\b(rtx\s*5070|5070)\b/i,
          preset: {
            canonical: 'NVIDIA GeForce RTX 5070 12GB GPU',
            brand: 'NVIDIA',
            category: 'Graphics Card (GPU)',
            minUsd: 549,
            maxUsd: 749,
            wikiTerms: ['GeForce RTX graphics card'],
            forbidImageTokens: ['portrait', 'ceo', 'huang', 'logo'],
            summary:
              'Mainstream Blackwell 12GB GDDR7 GPU tuned for high-refresh 1440p gaming and creative acceleration.',
            specs: [
              '12GB GDDR7 Memory (192-bit)',
              'DLSS 4 Multi-Frame Generation',
              '650W Recommended PSU',
              'Typical market range $549–$749',
            ],
          },
        },
        {
          test: /\b(rtx\s*5060|5060)\b/i,
          preset: {
            canonical: 'NVIDIA GeForce RTX 5060 8GB GPU',
            brand: 'NVIDIA',
            category: 'Graphics Card (GPU)',
            minUsd: 299,
            maxUsd: 429,
            wikiTerms: ['GeForce RTX graphics card'],
            forbidImageTokens: ['portrait', 'ceo', 'huang', 'logo'],
            summary:
              'Value Blackwell desktop graphics card engineered for efficient 1080p/1440p esports and modern titles.',
            specs: [
              '8GB GDDR7 Memory',
              'DLSS 4 & AV1 Dual Encoding',
              '550W Recommended PSU',
              'Typical market range $299–$429',
            ],
          },
        },
        {
          test: /\b(rtx\s*4090|4090)\b/i,
          preset: {
            canonical: 'NVIDIA GeForce RTX 4090 24GB GPU',
            brand: 'NVIDIA',
            category: 'Graphics Card (GPU)',
            minUsd: 1599,
            maxUsd: 2199,
            wikiTerms: ['GeForce RTX 4090 graphics card'],
            forbidImageTokens: ['portrait', 'ceo', 'huang', 'logo'],
            summary: 'Flagship Ada Lovelace 24GB GDDR6X graphics card engineered for 4K ultra gaming, 3D rendering, and local AI workloads.',
            specs: ['24GB GDDR6X Memory (384-bit)', 'DLSS 3 Frame Generation', 'PCIe 4.0 x16', '850W Recommended PSU'],
          },
        },
        {
          test: /\b(rtx\s*4070|rtx\s*4080|rtx\s*4060)\b/i,
          preset: {
            canonical: `NVIDIA GeForce ${rawQ.toUpperCase()}`,
            brand: 'NVIDIA',
            category: 'Graphics Card (GPU)',
            minUsd: normalizedLower.includes('4080') ? 980 : normalizedLower.includes('4070') ? 549 : 299,
            maxUsd: normalizedLower.includes('4080') ? 1249 : normalizedLower.includes('4070') ? 699 : 379,
            wikiTerms: ['GeForce RTX 40 series graphics card'],
            forbidImageTokens: ['portrait', 'ceo', 'huang', 'logo'],
            summary: 'Modern NVIDIA GeForce RTX 40-series GPU delivering hardware ray tracing, DLSS 3 frame generation, and high-efficiency 1440p/4K performance.',
            specs: ['Ada Lovelace Architecture', 'DLSS 3 + Ray Tracing Cores', 'AV1 Dual Encoder', 'PCIe 4.0 Desktop GPU'],
          },
        },
      ];

      const matchedPreset = PRODUCT_PRESETS.find((p) => p.test.test(normalizedLower))?.preset || null;

      const TYPO_MAP: Record<string, string> = {
        nintedo: 'Nintendo',
        nintend: 'Nintendo',
        swich: 'Switch',
        switc: 'Switch',
        iphne: 'iPhone',
        ipone: 'iPhone',
        samsug: 'Samsung',
        samung: 'Samsung',
        playstaton: 'PlayStation',
        plasyation: 'PlayStation',
        macbok: 'MacBook',
        lenvo: 'Lenovo',
        xiomi: 'Xiaomi',
        xaomi: 'Xiaomi',
        airpods: 'AirPods',
        adiddas: 'Adidas',
        adidias: 'Adidas',
        cborka: 'Custom Build',
        sborka: 'Custom Build',
        noutbuk: 'Laptop Notebook',
        ноутбук: 'Laptop Notebook',
        айфон: 'iPhone',
        видюха: 'Graphics Card GPU',
      };
      const deterministicCorrected = matchedPreset
        ? matchedPreset.canonical
        : rawQ
            .split(/\s+/)
            .map((w) => TYPO_MAP[w.toLowerCase()] || w)
            .join(' ');

      let aiData: {
        correctedQuery: string;
        title: string;
        brand: string;
        category: string;
        estimatedUsdLow: number;
        estimatedUsdHigh: number;
        summary: string;
        specs: string[];
      } | null = null;

      if (!matchedPreset) {
        try {
          aiData = await runStructuredInteraction<{
            correctedQuery: string;
            title: string;
            brand: string;
            category: string;
            estimatedUsdLow: number;
            estimatedUsdHigh: number;
            summary: string;
            specs: string[];
          }>({
            timeoutMs: 11000,
            input: `Analyze this consumer product search (may be English, Russian, Uzbek, or transliterated slang): "${rawQ}".
1) Fix typos and translate slang cleanly into canonical English product keywords in correctedQuery (never return a completely different model number: e.g. keep PS5 as PlayStation 5, never PS4).
2) Give canonical product title, brand, category, realistic typical retail/market USD price range (estimatedUsdLow and estimatedUsdHigh accurate for real hardware/electronics — PC builds >= 700, laptops >= 450, flagship phones >= 600, current consoles >= 400), a concise 2-sentence buyer overview, and 4 key specs.`,
            schema: {
              type: 'object',
              properties: {
                correctedQuery: { type: 'string' },
                title: { type: 'string' },
                brand: { type: 'string' },
                category: { type: 'string' },
                estimatedUsdLow: { type: 'number' },
                estimatedUsdHigh: { type: 'number' },
                summary: { type: 'string' },
                specs: { type: 'array', items: { type: 'string' } },
              },
              required: ['correctedQuery', 'title', 'brand', 'category', 'estimatedUsdLow', 'estimatedUsdHigh', 'summary', 'specs'],
            },
          });
        } catch {
          // fallback below
        }
      }

      const effectiveQuery = matchedPreset
        ? matchedPreset.canonical
        : (aiData?.correctedQuery || deterministicCorrected || rawQ).trim();
      const wasCorrected = effectiveQuery.toLowerCase() !== rawQ.toLowerCase();

      // Step B: Live FX rate
      let fxRate = FALLBACK_USD_RATES[cur] || 1;
      try {
        const er = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(4000) });
        if (er.ok) {
          const erJson = (await er.json()) as { rates?: Record<string, number> };
          if (erJson.rates?.[cur]) fxRate = erJson.rates[cur];
        }
      } catch {
        // keep fallback FX
      }

      const formatMoney = (usd: number) => {
        const val = usd * fxRate;
        if (cur === 'UZS') return `${Math.round(val).toLocaleString('en-US')} so'm`;
        if (cur === 'RUB') return `${Math.round(val).toLocaleString('en-US')} ₽`;
        if (cur === 'KZT') return `${Math.round(val).toLocaleString('en-US')} ₸`;
        if (cur === 'EUR') return `€${val.toFixed(2)}`;
        return `$${Math.round(val).toLocaleString('en-US')}`;
      };

      // Step C: Strictly filtered real product images (NEVER portraits/people/logos/wrong-model/dots)
      const images: string[] = [];
      const seenImgKeys = new Set<string>();
      const forbidTokens = matchedPreset?.forbidImageTokens || [];
      const BAD_IMAGE_PATTERN =
        /\b(logo|icon|flag_|diagram|portrait|headshot|ceo|founder|person|actor|politician|singer|badge|emblem|dot|circle|sphere|symbol|map|coat_of_arms|signature|avatar|banner|silhouette|vector|chart|screenshot_of)\b/i;

      const pushUniqueImage = (url?: string, contextLabel = '') => {
        if (!url || !/^https?:\/\//i.test(url)) return;
        const lower = url.toLowerCase();
        const combined = `${lower} ${contextLabel.toLowerCase()}`;
        if (lower.includes('.svg') || lower.endsWith('.gif')) return;
        if (BAD_IMAGE_PATTERN.test(combined)) return;
        for (const tok of forbidTokens) {
          if (combined.includes(tok)) return;
        }
        // Prevent PS5 query showing PS4 images even if matched outside preset
        if (/\b(ps\s*5|playstation\s*5)\b/i.test(effectiveQuery) && /(ps4|playstation_4|playstation%204)/i.test(combined)) {
          return;
        }
        const fileName = lower.split('/').pop()?.replace(/^\d+px-/, '').split('?')[0] || lower;
        if (seenImgKeys.has(fileName) || seenImgKeys.has(url)) return;
        seenImgKeys.add(fileName);
        seenImgKeys.add(url);
        images.push(url);
      };

      const imageQueries = matchedPreset ? matchedPreset.wikiTerms : [effectiveQuery];
      for (const imgQ of imageQueries) {
        if (images.length >= 5) break;
        try {
          const [wikiRes, commonsRes] = await Promise.all([
            fetch(
              `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(imgQ)}&gsrlimit=6&prop=pageimages&pithumbsize=960&format=json`,
              { signal: AbortSignal.timeout(4500), headers: { 'User-Agent': 'MelordShopFinder/2.0' } }
            ),
            fetch(
              `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(imgQ)}&gsrlimit=8&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=960&format=json`,
              { signal: AbortSignal.timeout(4500), headers: { 'User-Agent': 'MelordShopFinder/2.0' } }
            ),
          ]);
          if (wikiRes.ok) {
            const wj = (await wikiRes.json()) as {
              query?: { pages?: Record<string, { title?: string; thumbnail?: { source?: string; width?: number; height?: number } }> };
            };
            for (const page of Object.values(wj.query?.pages || {})) {
              const w = page.thumbnail?.width ?? 400;
              const h = page.thumbnail?.height ?? 300;
              if (w >= 240 && h >= 160) {
                pushUniqueImage(page.thumbnail?.source, page.title || '');
              }
            }
          }
          if (commonsRes.ok) {
            const cj = (await commonsRes.json()) as {
              query?: {
                pages?: Record<
                  string,
                  {
                    title?: string;
                    imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string; width?: number; height?: number }>;
                  }
                >;
              };
            };
            for (const page of Object.values(cj.query?.pages || {})) {
              const info = page.imageinfo?.[0];
              if (
                info &&
                (!info.mime || info.mime.startsWith('image/')) &&
                (info.width ?? 400) >= 240 &&
                (info.height ?? 160) >= 160
              ) {
                pushUniqueImage(info.thumburl || info.url, page.title || '');
              }
            }
          }
        } catch {
          // non-fatal thumbnail lookup
        }
      }

      // Step D: One safe-filtered YouTube unboxing/review video
      let reviewVideo: {
        videoId: string;
        title: string;
        channelTitle: string;
        thumbnailUrl: string;
        watchUrl: string;
        embedUrl: string;
      } | null = null;
      try {
        const yt = await searchYouTubeWithApi({
          naturalRequest: `${effectiveQuery} review unboxing`,
          searchMode: 'exact',
          maxResults: 6,
          safeSearch: 'strict',
        });
        const unsafePattern = /\b(nsfw|18\+|xxx|porn|hentai|onlyfans|lingerie|erotic|sexy|nude)\b/i;
        const clean = yt.videos.find((v) => !unsafePattern.test(`${v.title} ${v.channelTitle} ${v.description}`));
        if (clean) {
          reviewVideo = {
            videoId: clean.videoId,
            title: clean.title,
            channelTitle: clean.channelTitle,
            thumbnailUrl: clean.thumbnailUrl,
            watchUrl: clean.watchUrl,
            embedUrl: clean.embedUrl,
          };
        }
      } catch {
        // non-fatal video lookup
      }

      const encodedQ = encodeURIComponent(effectiveQuery);
      const stores = [
        { store: 'OLX.uz Classifieds', mult: 0.88, condition: 'Local · New & Used', shipping: 'City Meetup / Courier', url: `https://www.olx.uz/list/q-${encodedQ.replace(/%20/g, '-')}/` },
        { store: 'Uzum Market', mult: 1.04, condition: 'Local Official & Sellers', shipping: '1-day pickup / delivery', url: `https://uzum.uz/ru/search?query=${encodedQ}` },
        { store: 'Avito Market', mult: 0.9, condition: 'Local Classifieds', shipping: 'Avito Delivery / Pickup', url: `https://www.avito.ru/all?q=${encodedQ}` },
        { store: 'Kaspi.kz Shop', mult: 1.02, condition: 'Certified Sellers', shipping: 'Installments & Courier', url: `https://kaspi.kz/shop/search/?text=${encodedQ}` },
        { store: 'Amazon Global', mult: 1.0, condition: 'New · Retail', shipping: 'Express 2–5 days', url: `https://www.amazon.com/s?k=${encodedQ}` },
        { store: 'Ozon / Wildberries', mult: 0.99, condition: 'Regional Marketplace', shipping: '2–4 days pickup point', url: `https://www.ozon.ru/search/?text=${encodedQ}` },
        { store: 'Google Shopping', mult: 0.97, condition: 'Multiple Retailers', shipping: 'Compare live listings', url: `https://www.google.com/search?tbm=shop&q=${encodedQ}` },
        { store: 'eBay Verified', mult: 0.92, condition: 'New / Open Box', shipping: 'Buyer Protection', url: `https://www.ebay.com/sch/i.html?_nkw=${encodedQ}` },
        { store: 'AliExpress Direct', mult: 0.94, condition: 'Factory Direct', shipping: 'Standard tracked 7–14d', url: `https://www.aliexpress.com/wholesale?SearchText=${encodedQ}` },
      ];

      // Realistic category-aware price floors (prevents bogus $114 PC builds or $200 RTX 5090s)
      let fallbackLow = 49;
      let fallbackHigh = 119;
      if (matchedPreset) {
        fallbackLow = matchedPreset.minUsd;
        fallbackHigh = matchedPreset.maxUsd;
      } else if (/\b(rtx\s*5090|rtx\s*4090|mac\s*studio|threadripper)\b/i.test(effectiveQuery)) {
        fallbackLow = 1699;
        fallbackHigh = 2599;
      } else if (/\b(iphone\s*1[567]\s*pro|macbook\s*pro|rtx\s*5080|rtx\s*4080|gaming\s*pc|custom\s*build)\b/i.test(effectiveQuery)) {
        fallbackLow = 950;
        fallbackHigh = 1690;
      } else if (/\b(iphone|galaxy\s*s\d+|macbook|laptop|notebook|rtx|gpu|pc|desktop|computer|monitor)\b/i.test(effectiveQuery)) {
        fallbackLow = 520;
        fallbackHigh = 1190;
      } else if (/\b(tv|tablet|ipad|camera|watch|console|xbox|nintendo|ps5|playstation)\b/i.test(effectiveQuery)) {
        fallbackLow = 299;
        fallbackHigh = 650;
      }

      const rawLow = Number(aiData?.estimatedUsdLow);
      const rawHigh = Number(aiData?.estimatedUsdHigh);
      const lowUsd = matchedPreset
        ? matchedPreset.minUsd
        : Number.isFinite(rawLow) && rawLow >= fallbackLow * 0.72
          ? rawLow
          : fallbackLow;
      const highUsd = matchedPreset
        ? matchedPreset.maxUsd
        : Number.isFinite(rawHigh) && rawHigh > lowUsd && rawHigh >= fallbackHigh * 0.7
          ? rawHigh
          : Math.max(fallbackHigh, Math.round(lowUsd * 1.4));
      const midUsd = (lowUsd + highUsd) / 2;

      const payload = {
        query: rawQ,
        correctedQuery: wasCorrected ? effectiveQuery : '',
        title: matchedPreset?.canonical || aiData?.title || effectiveQuery,
        brand: matchedPreset?.brand || aiData?.brand || effectiveQuery.split(' ')[0] || 'Catalog',
        category: matchedPreset?.category || aiData?.category || 'Hardware & Consumer Tech',
        priceRange: `${formatMoney(lowUsd)} – ${formatMoney(highUsd)}`,
        currency: cur,
        summary:
          matchedPreset?.summary ||
          aiData?.summary ||
          `Multi-store market comparison for ${effectiveQuery}. Compare global retailers and local marketplaces like OLX.uz, Uzum, Avito, and Kaspi below.`,
        specs:
          matchedPreset?.specs ||
          (aiData?.specs && aiData.specs.length > 0
            ? aiData.specs.slice(0, 5)
            : [
                'Multi-marketplace price benchmark converted live',
                'Includes OLX.uz, Uzum, Avito, Kaspi, Amazon & Google Shopping',
                'Supports USD, UZS, EUR, RUB, and KZT comparisons',
              ]),
        images: images.slice(0, 6),
        video: reviewVideo,
        offers: stores.map((s) => ({
          store: s.store,
          price: `~${formatMoney(midUsd * s.mult)}`,
          currency: cur,
          condition: s.condition,
          shipping: s.shipping,
          url: s.url,
        })),
      };

      setCached(cacheKey, payload, 5 * 60 * 1000);
      res.json(payload);
    } catch (err) {
      handleAiError(res, 'api/shopping/search', err);
    }
  });
}
