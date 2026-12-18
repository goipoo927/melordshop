import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

function hasValidKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

// Shared module-scope Gemini clients (never instantiate per request handler)
export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Audio transcription (gemini-3.5-transcribe) and TTS (gemini-3.8-flash-lite-tts) require v1beta
export const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

export function getGeminiClient(): GoogleGenAI | null {
  return hasValidKey() ? ai : null;
}

export function getAudioGeminiClient(): GoogleGenAI | null {
  return hasValidKey() ? audioAi : null;
}

export function parseJsonResponse<T>(raw: string | undefined, fallbackError: string): T {
  if (!raw || !raw.trim()) {
    throw new Error(fallbackError);
  }
  const stripped = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(stripped) as T;
  } catch {
    const firstObj = stripped.indexOf('{');
    const lastObj = stripped.lastIndexOf('}');
    if (firstObj !== -1 && lastObj > firstObj) {
      try {
        return JSON.parse(stripped.slice(firstObj, lastObj + 1)) as T;
      } catch {
        // try array below
      }
    }
    const firstArr = stripped.indexOf('[');
    const lastArr = stripped.lastIndexOf(']');
    if (firstArr !== -1 && lastArr > firstArr) {
      return JSON.parse(stripped.slice(firstArr, lastArr + 1)) as T;
    }
    throw new Error(fallbackError);
  }
}

export function sanitizeSvgMarkup(rawSvg: string): string {
  if (!rawSvg || typeof rawSvg !== 'string') return '';
  const stripped = rawSvg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
  const match = stripped.match(/<svg[\s\S]*<\/svg>/i);
  return match ? match[0] : '';
}

export function buildProceduralPosterSvg(opts: {
  title: string;
  prompt: string;
  stylePreset: string;
  width: number;
  height: number;
  seed?: number;
}): string {
  const { width, height, stylePreset, title, prompt, seed = 0 } = opts;
  let hash = 2166136261 + seed * 131;
  for (let i = 0; i < prompt.length; i++) {
    hash ^= prompt.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const palettes: Record<string, [string, string, string, string]> = {
    'Editorial Poster': ['#181020', '#E11D48', '#F59E0B', '#F8FAFC'],
    'Isometric Tech': ['#07131E', '#06B6D4', '#3B82F6', '#E0F2FE'],
    'Retro Arcade': ['#090418', '#EC4899', '#22D3EE', '#FDE047'],
    'Botanical Print': ['#0D1B15', '#10B981', '#D97706', '#ECFDF5'],
    'Monochrome Blueprint': ['#0A192F', '#38BDF8', '#94A3B8', '#F1F5F9'],
  };
  const [bg, p1, p2, ink] = palettes[stylePreset] || ['#090A0E', '#22D3EE', '#F43F5E', '#F8FAFC'];
  const cx = Math.round(width * (0.42 + ((Math.abs(hash) % 16) / 100)));
  const cy = Math.round(height * 0.46);
  const rMain = Math.round(Math.min(width, height) * 0.24);
  const esc = (s: string) =>
    s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch));

  const shapes: string[] = [];
  for (let i = 0; i < 6; i++) {
    const x = Math.round(((Math.abs(hash >> (i * 3)) % 80) + 10) * (width / 100));
    const y = Math.round(((Math.abs(hash >> (i * 5)) % 70) + 12) * (height / 100));
    const r = 16 + ((Math.abs(hash + i * 73) % 52));
    shapes.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 === 0 ? p1 : p2}" opacity="0.16" />`);
  }

  const cleanTitle = esc((title || prompt).slice(0, 38));
  const cleanSub = esc(stylePreset.toUpperCase());

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg}" />
      <stop offset="100%" stop-color="#05060A" />
    </linearGradient>
    <radialGradient id="orbGrad" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="${p1}" stop-opacity="0.92" />
      <stop offset="65%" stop-color="${p2}" stop-opacity="0.45" />
      <stop offset="100%" stop-color="${bg}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bgGrad)" />
  <rect x="20" y="20" width="${width - 40}" height="${height - 40}" rx="18" fill="none" stroke="${p1}" stroke-opacity="0.28" stroke-width="2" />
  ${shapes.join('\n  ')}
  <circle cx="${cx}" cy="${cy}" r="${Math.round(rMain * 1.45)}" fill="url(#orbGrad)" />
  <circle cx="${cx}" cy="${cy}" r="${rMain}" fill="none" stroke="${ink}" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="8 6" />
  <polygon points="${cx},${cy - rMain} ${cx + rMain},${cy + Math.round(rMain * 0.72)} ${cx - rMain},${cy + Math.round(rMain * 0.72)}" fill="${p1}" fill-opacity="0.24" stroke="${ink}" stroke-opacity="0.65" stroke-width="2" />
  <line x1="48" y1="${height - 86}" x2="${width - 48}" y2="${height - 86}" stroke="${ink}" stroke-opacity="0.25" stroke-width="1.5" />
  <text x="48" y="${height - 98}" fill="${p1}" font-family="monospace" font-size="14" letter-spacing="3">${cleanSub}</text>
  <text x="48" y="${height - 54}" fill="${ink}" font-family="sans-serif" font-size="24" font-weight="700">${cleanTitle}</text>
</svg>`;
}

export function isBlockedPrivateHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host) || /^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\./.test(host)) {
    return true;
  }
  if (/^(fc|fd|fe80)/i.test(host.replace(/^\[|\]$/g, ''))) {
    return true;
  }
  return false;
}

const PRIMARY_FAST_MODEL = 'gemini-3.5-flash-lite';

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          const err = new Error('AI request timed out. Please try again.');
          (err as Error & { status?: number }).status = 504;
          reject(err);
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function runTextInteraction(opts: {
  input: string | Array<Record<string, unknown>>;
  systemInstruction?: string;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
  timeoutMs?: number;
}): Promise<string> {
  if (!hasValidKey()) {
    const err = new Error('GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.');
    (err as Error & { status?: number }).status = 503;
    throw err;
  }

  const timeoutMs = opts.timeoutMs ?? 20000;
  const level = opts.thinkingLevel ?? 'minimal';
  const interaction = await withTimeout(
    ai.interactions.create({
      model: PRIMARY_FAST_MODEL,
      input: opts.input as string,
      ...(opts.systemInstruction ? { system_instruction: opts.systemInstruction } : {}),
      generation_config: { thinking_level: level },
      store: false,
    }),
    timeoutMs
  );
  return interaction.output_text?.trim() ?? '';
}

export async function runStructuredInteraction<T>(opts: {
  input: string | Array<Record<string, unknown>>;
  systemInstruction?: string;
  schema?: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
  timeoutMs?: number;
}): Promise<T> {
  if (!hasValidKey()) {
    const err = new Error('GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.');
    (err as Error & { status?: number }).status = 503;
    throw err;
  }

  const timeoutMs = opts.timeoutMs ?? 22000;
  const level = opts.thinkingLevel ?? 'minimal';
  const runOnce = async () =>
    withTimeout(
      ai.interactions.create({
        model: PRIMARY_FAST_MODEL,
        input: opts.input as string,
        ...(opts.systemInstruction ? { system_instruction: opts.systemInstruction } : {}),
        generation_config: { thinking_level: level },
        store: false,
        ...(opts.schema
          ? {
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: opts.schema,
              },
            }
          : {}),
      }),
      timeoutMs
    );

  const interaction = await runOnce();

  if (opts.schema) {
    return parseJsonResponse<T>(interaction.output_text, 'Model returned empty JSON output.');
  }
  return (interaction.output_text?.trim() ?? '') as T;
}
