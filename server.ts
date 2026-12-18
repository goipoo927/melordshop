import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildProceduralPosterSvg,
  getGeminiClient,
  isBlockedPrivateHost,
  parseJsonResponse,
  runStructuredInteraction,
  runTextInteraction,
  sanitizeSvgMarkup,
} from './server/aiProvider.ts';
import { registerExtendedRoutes } from './server/externalApis.ts';
import {
  claimInitialAdminPasscode,
  isAdminSetupRequired,
  isEnvPasscodeConfigured,
  isRequestAdminAuthorized,
  issueAdminToken,
  requireAdmin,
  resolveRequestUser,
  verifyAdminPasscode,
} from './server/auth.ts';
import {
  addAnnouncement,
  consumeHeavyAiQuota,
  deleteToolOverride,
  getAccountQuotaStatus,
  getAdminDashboardSnapshot,
  getAdminTiersSnapshot,
  getPublicPlatformConfig,
  mintTelegramStarsVoucher,
  recordAnalyticsEvent,
  recordErrorLog,
  redeemTelegramStarsVoucher,
  removeAnnouncement,
  restoreDeletedTool,
  setUserTierByAdmin,
  toggleAnnouncement,
  updatePlatformSettings,
  upsertToolOverride,
} from './server/store.ts';
import { searchYouTubeWithApi } from './server/youtube.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function handleAiError(res: Response, source: string, err: unknown) {
  const message = err instanceof Error ? err.message : 'Unexpected AI service error';
  const status =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;
  recordErrorLog(source, message);
  console.error(`[${source}]`, status, message);
  res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(getGeminiClient()),
      hasYoutubeKey: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
    });
  });

  // Public platform configuration, announcements, and real popular tool counts
  app.get('/api/platform/config', (_req: Request, res: Response) => {
    res.json(getPublicPlatformConfig());
  });

  app.post('/api/analytics/event', (req: Request, res: Response) => {
    const { type, toolId, query, message } = req.body as {
      type?: 'tool_open' | 'search' | 'error';
      toolId?: string;
      query?: string;
      message?: string;
    };
    if (type !== 'tool_open' && type !== 'search' && type !== 'error') {
      return res.status(400).json({ error: 'Invalid event type.' });
    }
    recordAnalyticsEvent({ type, toolId, query, message });
    res.json({ ok: true });
  });

  async function checkHeavyAiQuota(req: Request, res: Response): Promise<boolean> {
    const actor = await resolveRequestUser(req);
    const { allowed, status } = consumeHeavyAiQuota(actor.email, actor.clientIp);
    res.setHeader('X-Melord-Tier', status.tier);
    if (!allowed) {
      res.status(429).json({
        error: `Daily AI limit reached (${status.usedToday}/${status.dailyLimit} on Free plan). Activate Premium via Telegram Stars in Account for 100/day, or wait until tomorrow.`,
        quotaExceeded: true,
        quota: status,
      });
      return false;
    }
    return true;
  }

  // Account Tier, Daily Quota & Telegram Stars Redemption
  app.get('/api/account/status', async (req: Request, res: Response) => {
    const actor = await resolveRequestUser(req);
    const quota = getAccountQuotaStatus(actor.email, actor.clientIp);
    res.json({
      authenticated: actor.authenticated,
      email: actor.email || null,
      emailVerified: actor.emailVerified,
      ...quota,
    });
  });

  app.post('/api/account/redeem-code', async (req: Request, res: Response) => {
    const actor = await resolveRequestUser(req);
    if (!actor.authenticated || !actor.email) {
      return res.status(401).json({ error: 'Please sign in to your account before redeeming a Telegram Stars code.' });
    }
    const { code } = req.body as { code?: string };
    if (!code || !code.trim()) {
      return res.status(400).json({ error: 'Please enter a valid Telegram Stars activation code.' });
    }
    const result = redeemTelegramStarsVoucher(code, actor.email);
    if (!result.ok) {
      return res.status(400).json({ error: result.error });
    }
    const quota = getAccountQuotaStatus(actor.email, actor.clientIp);
    res.json({ ok: true, record: result.record, ...quota });
  });

  // Multi-turn stateless chat for Celebrity Chat, Virtual Date & Roleplay Characters
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    try {
      if (!(await checkHeavyAiQuota(req, res))) return;
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
        });
      }

      const { persona, mode, tone, length, history, message } = req.body as {
        persona?: string;
        mode?: 'celebrity' | 'date' | 'debate' | 'tutor';
        tone?: string;
        length?: string;
        history?: Array<{ role: 'user' | 'assistant'; text: string }>;
        message?: string;
      };

      if (!message || !message.trim()) {
        return res.status(400).json({ error: 'Please enter a message before sending.' });
      }
      if (!persona || !persona.trim()) {
        return res.status(400).json({ error: 'Please select or enter a character persona.' });
      }

      const lengthGuide =
        length === 'detailed'
          ? 'Give a rich 4-6 sentence response.'
          : length === 'short'
            ? 'Keep your reply ultra-punchy (1-2 sentences).'
            : 'Keep replies engaging and concise (2-4 sentences).';
      const toneGuide = tone?.trim() ? `Adopt a ${tone.trim()} tone.` : '';

      const systemInstruction =
        mode === 'date'
          ? `You are roleplaying in an entertaining scenario: "${persona}". Stay strictly in character, react naturally to the user, and keep the banter lively. ${toneGuide} ${lengthGuide}`
          : mode === 'debate'
            ? `You are an articulate debater arguing the opposing or challenging angle on: "${persona}". Use sharp logic and witty counterpoints. ${toneGuide} ${lengthGuide}`
            : mode === 'tutor'
              ? `You are a patient Socratic tutor teaching "${persona}". Guide the learner with clear intuition and a quick follow-up question. ${toneGuide} ${lengthGuide}`
              : `You are ${persona}. Respond in character with their distinctive voice, references, wit, and perspective. ${toneGuide} ${lengthGuide}`;

      const transcript = (history ?? [])
        .slice(-12)
        .map((turn) => `${turn.role === 'user' ? 'Human' : persona}: ${turn.text}`)
        .join('\n');

      const prompt = transcript
        ? `Previous conversation:\n${transcript}\n\nHuman: ${message.trim()}\n${persona}:`
        : `Human: ${message.trim()}\n${persona}:`;

      const reply = await runTextInteraction({
        input: prompt,
        systemInstruction,
        timeoutMs: 35000,
      });

      if (!reply) {
        return res.status(502).json({ error: 'No response returned from the model.' });
      }

      res.json({ reply });
    } catch (err) {
      handleAiError(res, 'api/ai/chat', err);
    }
  });

  // Existing structured generators (Fortune Cookie, Lyrics, Impossible Animals, Crazy Concepts, Travel, Code Sketcher, Joke Machine)
  app.post('/api/ai/generate', async (req: Request, res: Response) => {
    try {
      if (!(await checkHeavyAiQuota(req, res))) return;
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
        });
      }

      const { toolId, payload } = req.body as {
        toolId?: string;
        payload?: Record<string, string>;
      };

      if (!toolId) {
        return res.status(400).json({ error: 'Missing toolId.' });
      }

      if (toolId === 'fortune-cookie') {
        const mood = payload?.mood?.trim() || 'Mysterious';
        const topic = payload?.topic?.trim();
        const data = await runStructuredInteraction({
          input: `Generate a fresh, clever fortune cookie message with a "${mood}" tone${topic ? ` touching on "${topic}"` : ''}. Avoid clichés.`,
          schema: {
            type: 'object',
            properties: {
              fortune: { type: 'string' },
              luckyNumbers: { type: 'array', items: { type: 'integer' } },
              omen: { type: 'string' },
              wordOfDay: { type: 'string' },
            },
            required: ['fortune', 'luckyNumbers', 'omen', 'wordOfDay'],
          },
        });
        return res.json(data);
      }

      if (toolId === 'lyrics-generator') {
        const topic = payload?.topic?.trim();
        const genre = payload?.genre?.trim() || 'Indie Synth-Pop';
        const artistVibe = payload?.artistVibe?.trim() || 'vivid and rhythmic';
        if (!topic) return res.status(400).json({ error: 'Please enter a song topic.' });
        const data = await runStructuredInteraction({
          input: `Write original song lyrics about "${topic}" in the style of ${genre} (${artistVibe}). Include Verse 1, Chorus, Verse 2, and Bridge.`,
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              genre: { type: 'string' },
              bpmHint: { type: 'string' },
              sections: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    lines: { type: 'array', items: { type: 'string' } },
                  },
                  required: ['label', 'lines'],
                },
              },
            },
            required: ['title', 'genre', 'bpmHint', 'sections'],
          },
        });
        return res.json(data);
      }

      if (toolId === 'impossible-animals') {
        const animalA = payload?.animalA?.trim();
        const animalB = payload?.animalB?.trim();
        const biome = payload?.biome?.trim() || 'any wild ecosystem';
        if (!animalA || !animalB) {
          return res.status(400).json({ error: 'Please enter both creatures to fuse.' });
        }
        const data = await runStructuredInteraction<{
          commonName: string;
          latinName: string;
          habitat: string;
          diet: string;
          specialAbility: string;
          fieldNotes: string;
          svgIllustration: string;
        }>({
          input: `Invent an impossible hybrid animal fusing "${animalA}" and "${animalB}" adapted to ${biome}. Write a witty natural-history field guide entry and design a clean compact geometric SVG illustration (<= 25 shapes, viewBox="0 0 320 220", colorful palette, no scripts).`,
          schema: {
            type: 'object',
            properties: {
              commonName: { type: 'string' },
              latinName: { type: 'string' },
              habitat: { type: 'string' },
              diet: { type: 'string' },
              specialAbility: { type: 'string' },
              fieldNotes: { type: 'string' },
              svgIllustration: { type: 'string' },
            },
            required: ['commonName', 'latinName', 'habitat', 'diet', 'specialAbility', 'fieldNotes', 'svgIllustration'],
          },
        });
        const cleanSvg = sanitizeSvgMarkup(data.svgIllustration);
        return res.json({
          ...data,
          svgIllustration:
            cleanSvg ||
            buildProceduralPosterSvg({
              title: data.commonName || `${animalA} × ${animalB}`,
              prompt: `${animalA} ${animalB}`,
              stylePreset: 'Botanical Print',
              width: 320,
              height: 220,
            }),
        });
      }

      if (toolId === 'crazy-concepts') {
        const prompt = payload?.prompt?.trim() || 'penguins running a 1980s Wall Street trading floor';
        const genre = payload?.genre?.trim() || 'Action Comedy';
        const data = await runStructuredInteraction<{
          title: string;
          tagline: string;
          visualScene: string;
          starring: string[];
          posterSvg: string;
        }>({
          input: `Create a bizarre, hilarious ${genre} concept poster & pitch based on: "${prompt}". Include title, tagline, visual scene description, cast, and a bold stylized compact SVG poster graphic (<= 25 shapes, viewBox="0 0 300 200", pure SVG geometry/shapes/text, no scripts).`,
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              tagline: { type: 'string' },
              visualScene: { type: 'string' },
              starring: { type: 'array', items: { type: 'string' } },
              posterSvg: { type: 'string' },
            },
            required: ['title', 'tagline', 'visualScene', 'starring', 'posterSvg'],
          },
        });
        const cleanSvg = sanitizeSvgMarkup(data.posterSvg);
        return res.json({
          ...data,
          posterSvg:
            cleanSvg ||
            buildProceduralPosterSvg({
              title: data.title || prompt,
              prompt,
              stylePreset: 'Retro Arcade',
              width: 300,
              height: 200,
            }),
        });
      }

      if (toolId === 'travel-guide') {
        const destination = payload?.destination?.trim();
        const days = Math.min(Math.max(Number(payload?.days || 3), 1), 5);
        const vibe = payload?.vibe?.trim() || 'local food and hidden gems';
        if (!destination) return res.status(400).json({ error: 'Please enter a destination.' });
        const data = await runStructuredInteraction({
          input: `Build a practical ${days}-day travel itinerary for ${destination} focused on "${vibe}". Include real neighborhoods and morning, afternoon, evening, and food picks.`,
          schema: {
            type: 'object',
            properties: {
              destination: { type: 'string' },
              overview: { type: 'string' },
              packingTip: { type: 'string' },
              days: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    dayNumber: { type: 'integer' },
                    theme: { type: 'string' },
                    morning: { type: 'string' },
                    afternoon: { type: 'string' },
                    evening: { type: 'string' },
                    eatHere: { type: 'string' },
                  },
                  required: ['dayNumber', 'theme', 'morning', 'afternoon', 'evening', 'eatHere'],
                },
              },
            },
            required: ['destination', 'overview', 'packingTip', 'days'],
          },
        });
        return res.json(data);
      }

      if (toolId === 'code-sketcher') {
        const idea = payload?.idea?.trim();
        if (!idea) return res.status(400).json({ error: 'Please describe the widget or snippet.' });
        const data = await runStructuredInteraction({
          input: `Generate a clean, self-contained HTML + CSS + inline vanilla JS mini-widget for: "${idea}". Keep all CSS in <style> and avoid external network calls.`,
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              htmlDocument: { type: 'string' },
            },
            required: ['title', 'summary', 'htmlDocument'],
          },
        });
        return res.json(data);
      }

      if (toolId === 'joke-machine') {
        const style = payload?.style?.trim() || 'Dry Deadpan';
        const target = payload?.target?.trim() || 'everyday technology';
        const data = await runStructuredInteraction({
          input: `Deliver an original ${style} comedy bit or friendly roast about "${target}". Keep it sharp and clever.`,
          schema: {
            type: 'object',
            properties: {
              setup: { type: 'string' },
              punchline: { type: 'string' },
              encore: { type: 'string' },
            },
            required: ['setup', 'punchline', 'encore'],
          },
        });
        return res.json(data);
      }

      return res.status(400).json({ error: `Unknown toolId: ${toolId}` });
    } catch (err) {
      handleAiError(res, 'api/ai/generate', err);
    }
  });

  // Parametric AI runner for the 60+ specialized writing, video, audio, education, productivity, fun, and random tools
  app.post('/api/ai/tool', async (req: Request, res: Response) => {
    try {
      if (!(await checkHeavyAiQuota(req, res))) return;
      const { toolTitle, category, promptGuidance, userInput, optionsSummary } = req.body as {
        toolTitle?: string;
        category?: string;
        promptGuidance?: string;
        userInput?: string;
        optionsSummary?: string;
      };
      if (!userInput || !userInput.trim()) {
        return res.status(400).json({ error: 'Please provide an input or topic before running this tool.' });
      }
      const data = await runStructuredInteraction<{
        headline: string;
        summary: string;
        sections: Array<{ title: string; items: string[] }>;
        actionTip: string;
      }>({
        input: `Tool: ${toolTitle ?? 'AI Utility'} (${category ?? 'General'})
Guidance: ${promptGuidance ?? 'Deliver crisp, genuinely useful, structured output.'}
Settings: ${optionsSummary ?? 'Standard'}
User Input: "${userInput.trim()}"`,
        systemInstruction:
          'You power a specialized interactive creative/productivity tool. Return structured, concrete, high-utility sections without fluff or placeholders.',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            summary: { type: 'string' },
            sections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  items: { type: 'array', items: { type: 'string' } },
                },
                required: ['title', 'items'],
              },
            },
            actionTip: { type: 'string' },
          },
          required: ['headline', 'summary', 'sections', 'actionTip'],
        },
      });
      res.json(data);
    } catch (err) {
      handleAiError(res, 'api/ai/tool', err);
    }
  });

  // Murder Mystery case generator & suspect interrogation
  app.post('/api/ai/mystery', async (req: Request, res: Response) => {
    try {
      if (!(await checkHeavyAiQuota(req, res))) return;
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
        });
      }

      const { action, setting, difficulty, caseData, suspectName, question } = req.body as {
        action?: 'new' | 'interrogate';
        setting?: string;
        difficulty?: string;
        caseData?: {
          title: string;
          scene: string;
          victim: string;
          culprit: string;
          solution: string;
          suspects: Array<{ name: string; role: string; alibi: string }>;
        };
        suspectName?: string;
        question?: string;
      };

      if (action === 'interrogate') {
        if (!caseData || !suspectName || !question?.trim()) {
          return res.status(400).json({ error: 'Please select a suspect and ask a question.' });
        }
        const answer = await runTextInteraction({
          input: `Case: "${caseData.title}" (${caseData.scene}). Victim: ${caseData.victim}. Real culprit: ${caseData.culprit}. Solution: ${caseData.solution}.
You are suspect "${suspectName}". Answer: "${question.trim()}" in 2-3 noir sentences. Drop a subtle tell if guilty or defend your alibi if innocent.`,
          timeoutMs: 30000,
        });
        return res.json({ answer: answer || 'The suspect remains silent.' });
      }

      const theme = setting?.trim() || '1920s Transatlantic Luxury Train';
      const diff = difficulty?.trim() || 'Standard';
      const caseResult = await runStructuredInteraction({
        input: `Create a solvable ${diff}-difficulty noir murder mystery set in "${theme}". Include 3 suspects, clear physical clues, and one culprit whose alibi contradicts an evidence clue.`,
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            victim: { type: 'string' },
            scene: { type: 'string' },
            clues: { type: 'array', items: { type: 'string' } },
            suspects: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  role: { type: 'string' },
                  motive: { type: 'string' },
                  alibi: { type: 'string' },
                },
                required: ['name', 'role', 'motive', 'alibi'],
              },
            },
            culprit: { type: 'string' },
            solution: { type: 'string' },
          },
          required: ['title', 'victim', 'scene', 'clues', 'suspects', 'culprit', 'solution'],
        },
      });
      return res.json(caseResult);
    } catch (err) {
      handleAiError(res, 'api/ai/mystery', err);
    }
  });

  // Dystopia 2030 interactive story step
  app.post('/api/ai/dystopia', async (req: Request, res: Response) => {
    try {
      if (!(await checkHeavyAiQuota(req, res))) return;
      const { history, choice, stats, difficulty } = req.body as {
        history?: string[];
        choice?: string;
        difficulty?: string;
        stats?: { credits: number; signal: number; energy: number };
      };

      const diffNote = difficulty === 'Hardcore' ? 'High-stakes survival penalties.' : 'Balanced risk and reward.';
      const prompt = choice
        ? `Continue this 2030 dystopian survival adventure (${diffNote}).
Recent log: ${(history ?? []).slice(-4).join(' | ')}
Stats: Credits=${stats?.credits ?? 50}, Signal=${stats?.signal ?? 70}, Energy=${stats?.energy ?? 80}.
Action: "${choice}".
Write 3-4 vivid sentences, update district, give 3 tactical choices, optional item found, and stat deltas (-25 to +20).`
        : `Start a brand-new 2030 dystopian survival adventure (${diffNote}) in a rain-slicked metropolis with flying transit and relay hackers. Give an evocative 3-4 sentence opener, district name, starting item, and 3 opening choices.`;

      const dystopiaData = await runStructuredInteraction({
        input: prompt,
        schema: {
          type: 'object',
          properties: {
            district: { type: 'string' },
            narrative: { type: 'string' },
            choices: { type: 'array', items: { type: 'string' } },
            itemFound: { type: 'string' },
            creditsDelta: { type: 'integer' },
            signalDelta: { type: 'integer' },
            energyDelta: { type: 'integer' },
          },
          required: ['district', 'narrative', 'choices', 'itemFound', 'creditsDelta', 'signalDelta', 'energyDelta'],
        },
      });
      return res.json(dystopiaData);
    } catch (err) {
      handleAiError(res, 'api/ai/dystopia', err);
    }
  });

  // AI Trivia Showdown generator
  app.post('/api/ai/trivia', async (req: Request, res: Response) => {
    try {
      if (!(await checkHeavyAiQuota(req, res))) return;
      const topic = (req.body as { topic?: string }).topic?.trim() || 'Science, Space & Pop Culture';
      const difficulty = (req.body as { difficulty?: string }).difficulty?.trim() || 'Medium';
      const data = await runStructuredInteraction<{
        questions: Array<{
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
        }>;
      }>({
        input: `Create 5 engaging ${difficulty}-difficulty multiple-choice trivia questions on "${topic}". Each question must have exactly 4 distinct options and a valid correctIndex (0-3).`,
        schema: {
          type: 'object',
          properties: {
            questions: {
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
          required: ['questions'],
        },
      });
      res.json(data);
    } catch (err) {
      handleAiError(res, 'api/ai/trivia', err);
    }
  });

  // Picture Studio Multimodal Image Analysis & Style Suggestions
  app.post('/api/ai/picture-analyze', async (req: Request, res: Response) => {
    try {
      if (!(await checkHeavyAiQuota(req, res))) return;
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
        });
      }
      const { imageBase64, mimeType, task } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        task?: string;
      };
      if (!imageBase64 || !mimeType) {
        return res.status(400).json({ error: 'Please upload an image first.' });
      }
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
      const analysis = await runStructuredInteraction({
        timeoutMs: 35000,
        input: [
          { type: 'image', mime_type: mimeType, data: cleanBase64 },
          {
            type: 'text',
            text: `Analyze this image for a creative Picture Studio editor (${task || 'general critique & caption'}). Return concise JSON with caption, dominantMood, suggestedFilterPreset (one of: crisp, warm, noir, vivid, matte), and 3 concrete editing tips.`,
          },
        ],
        schema: {
          type: 'object',
          properties: {
            caption: { type: 'string' },
            dominantMood: { type: 'string' },
            suggestedFilterPreset: { type: 'string' },
            tips: { type: 'array', items: { type: 'string' } },
          },
          required: ['caption', 'dominantMood', 'suggestedFilterPreset', 'tips'],
        },
      });
      res.json(analysis);
    } catch (err) {
      handleAiError(res, 'api/ai/picture-analyze', err);
    }
  });

  // Picture Studio AI Vector Artwork & Poster Generator (fast gemini-3.5-flash-lite + safe SVG fallback)
  app.post('/api/ai/image-generate', async (req: Request, res: Response) => {
    try {
      const { prompt, stylePreset, aspectRatio, variationSeed, mode } = req.body as {
        prompt?: string;
        stylePreset?: string;
        aspectRatio?: '1:1' | '16:9' | '4:3' | '3:4';
        variationSeed?: number;
        mode?: 'vector' | 'raster' | 'generative';
      };

      if (mode === 'raster') {
        return res.status(402).json({
          error:
            'Photorealistic raster image models require a paid Gemini API key in Settings > Secrets. Switch to AI Vector Artwork or Procedural Poster mode to generate compositions immediately.',
          requiresPaidKey: true,
        });
      }

      if (!prompt || !prompt.trim()) {
        return res.status(400).json({ error: 'Please enter a creative prompt to generate artwork.' });
      }

      const ratio = aspectRatio && ['1:1', '16:9', '4:3', '3:4'].includes(aspectRatio) ? aspectRatio : '1:1';
      const dimensions =
        ratio === '16:9'
          ? { width: 960, height: 540 }
          : ratio === '4:3'
            ? { width: 800, height: 600 }
            : ratio === '3:4'
              ? { width: 600, height: 800 }
              : { width: 720, height: 720 };

      const style = stylePreset?.trim() || 'Editorial Poster';

      if (mode === 'generative') {
        const svgMarkup = buildProceduralPosterSvg({
          title: prompt.trim().slice(0, 42),
          prompt: prompt.trim(),
          stylePreset: style,
          width: dimensions.width,
          height: dimensions.height,
          seed: variationSeed ?? 0,
        });
        return res.json({
          title: prompt.trim().slice(0, 42),
          palette: ['#050507', '#F97316', '#FB923C', '#F8FAFC'],
          styleNotes: `Instant procedural ${style} canvas composition.`,
          aspectRatio: ratio,
          width: dimensions.width,
          height: dimensions.height,
          svgMarkup,
          mode: 'procedural-poster',
        });
      }

      if (!(await checkHeavyAiQuota(req, res))) return;
      const seedNote = variationSeed ? `Variation #${variationSeed}: distinct framing and palette.` : '';

      const generated = await runStructuredInteraction<{
        title: string;
        palette: string[];
        styleNotes: string;
        svgMarkup: string;
      }>({
        timeoutMs: 35000,
        input: `Design a crisp, layered self-contained SVG illustration/poster (18 to 32 clean vector elements max) for: "${prompt.trim()}".
Style: ${style}. ${seedNote}
Exact root tag attributes: xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dimensions.width} ${dimensions.height}".
Include 1-2 gradients, bold silhouettes, atmospheric shapes, and optional clean title typography. NO scripts, NO external image URLs, NO foreignObject.`,
        systemInstruction:
          'You are a vector illustrator. Return compact, valid, visually striking SVG markup with concise coordinates.',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            palette: { type: 'array', items: { type: 'string' } },
            styleNotes: { type: 'string' },
            svgMarkup: { type: 'string' },
          },
          required: ['title', 'palette', 'styleNotes', 'svgMarkup'],
        },
      });

      const cleanSvg =
        sanitizeSvgMarkup(generated.svgMarkup) ||
        buildProceduralPosterSvg({
          title: generated.title || prompt.trim(),
          prompt: prompt.trim(),
          stylePreset: style,
          width: dimensions.width,
          height: dimensions.height,
          seed: variationSeed ?? 1,
        });

      res.json({
        title: generated.title || 'AI Vector Composition',
        palette: (generated.palette ?? []).slice(0, 6),
        styleNotes: generated.styleNotes || `${style} vector artwork`,
        aspectRatio: ratio,
        width: dimensions.width,
        height: dimensions.height,
        svgMarkup: cleanSvg,
        mode: 'ai-vector',
      });
    } catch (err) {
      handleAiError(res, 'api/ai/image-generate', err);
    }
  });

  // Picture Studio AI Remix / Guided Photo Edit
  app.post('/api/ai/image-edit', async (req: Request, res: Response) => {
    try {
      if (!(await checkHeavyAiQuota(req, res))) return;
      const { editType, instruction, prompt, stylePreset, aspectRatio, imageBase64, mimeType } = req.body as {
        editType?: 'vector-remix' | 'photo-grade';
        instruction?: string;
        prompt?: string;
        stylePreset?: string;
        aspectRatio?: '1:1' | '16:9' | '4:3' | '3:4';
        imageBase64?: string;
        mimeType?: string;
      };

      if (!instruction || !instruction.trim()) {
        return res.status(400).json({ error: 'Please describe the edit or remix you want to apply.' });
      }

      if (editType === 'photo-grade' && imageBase64 && mimeType) {
        const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
        const graded = await runStructuredInteraction({
          timeoutMs: 35000,
          input: [
            { type: 'image', mime_type: mimeType, data: cleanBase64 },
            {
              type: 'text',
              text: `Compute exact canvas color-grading & optional subtle title overlay parameters for this uploaded image based on the user's instruction: "${instruction.trim()}".
Bounds: brightness 50..160 (100=neutral), contrast 50..180 (100=neutral), saturate 0..220 (100=neutral), sepia 0..100, grayscale 0..100, hue -180..180. Leave overlayText empty unless user asked for text/caption.`,
            },
          ],
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              editSummary: { type: 'string' },
              brightness: { type: 'integer' },
              contrast: { type: 'integer' },
              saturate: { type: 'integer' },
              sepia: { type: 'integer' },
              grayscale: { type: 'integer' },
              hue: { type: 'integer' },
              overlayText: { type: 'string' },
            },
            required: ['title', 'editSummary', 'brightness', 'contrast', 'saturate', 'sepia', 'grayscale', 'hue', 'overlayText'],
          },
        });
        return res.json({
          editType: 'photo-grade',
          ...(graded as Record<string, unknown>),
        });
      }

      const ratio = aspectRatio && ['1:1', '16:9', '4:3', '3:4'].includes(aspectRatio) ? aspectRatio : '1:1';
      const dimensions =
        ratio === '16:9'
          ? { width: 960, height: 540 }
          : ratio === '4:3'
            ? { width: 800, height: 600 }
            : ratio === '3:4'
              ? { width: 600, height: 800 }
              : { width: 720, height: 720 };

      const remixed = await runStructuredInteraction<{
        title: string;
        palette: string[];
        editSummary: string;
        svgMarkup: string;
      }>({
        timeoutMs: 35000,
        input: `Reimagine and edit an SVG artwork originally depicting "${prompt?.trim() || 'abstract creative scene'}" in "${stylePreset || 'Editorial Poster'}" style.
Apply this transformation: "${instruction.trim()}".
Compact SVG (<= 30 elements) with xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dimensions.width} ${dimensions.height}". No scripts, no external URLs, no event handlers.`,
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            palette: { type: 'array', items: { type: 'string' } },
            editSummary: { type: 'string' },
            svgMarkup: { type: 'string' },
          },
          required: ['title', 'palette', 'editSummary', 'svgMarkup'],
        },
      });

      const cleanSvg =
        sanitizeSvgMarkup(remixed.svgMarkup) ||
        buildProceduralPosterSvg({
          title: remixed.title || instruction.trim(),
          prompt: `${prompt || ''} ${instruction}`,
          stylePreset: stylePreset || 'Editorial Poster',
          width: dimensions.width,
          height: dimensions.height,
          seed: 7,
        });

      return res.json({
        editType: 'vector-remix',
        title: remixed.title,
        palette: (remixed.palette ?? []).slice(0, 6),
        editSummary: remixed.editSummary,
        aspectRatio: ratio,
        width: dimensions.width,
        height: dimensions.height,
        svgMarkup: cleanSvg,
      });
    } catch (err) {
      handleAiError(res, 'api/ai/image-edit', err);
    }
  });

  // Platform-Wide Mini ChatGPT & Multimodal Image Assistant
  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    try {
      if (!(await checkHeavyAiQuota(req, res))) return;
      const { message, catalogSummary, history, imageBase64, mimeType, deep } = req.body as {
        message?: string;
        catalogSummary?: Array<{ id: string; title: string; category: string; description?: string }>;
        history?: Array<{ role: 'user' | 'assistant'; text: string }>;
        imageBase64?: string;
        mimeType?: string;
        deep?: boolean;
      };
      if ((!message || !message.trim()) && !imageBase64) {
        return res.status(400).json({ error: 'Please type a question or attach an image.' });
      }

      const rawUserText = (message ?? '').replace(/^\[Mode:[^\]]+\]\s*/i, '').trim();

      // Instant fast-path for pure arithmetic queries (e.g. "1+1=?", "25 * 4")
      if (!imageBase64 && /^[\d\s+\-*/().^]+=?$/.test(rawUserText) && /\d/.test(rawUserText) && /[+\-*/^]/.test(rawUserText)) {
        const expr = rawUserText.replace(/=+$/, '').replace(/\^/g, '**').trim();
        try {
          if (/^[\d\s+\-*/().]+$/.test(expr) && expr.length <= 64) {
            const val = Function(`"use strict"; return (${expr});`)();
            if (typeof val === 'number' && Number.isFinite(val)) {
              const formatted = Number.isInteger(val) ? String(val) : String(Number(val.toFixed(6)));
              return res.json({
                reply: `**${rawUserText.replace(/=+$/, '').trim()} = ${formatted}**`,
                recommendedToolIds: [],
                workflowSteps: [],
                actionType: 'none',
                targetId: '',
                generatedSvg: '',
              });
            }
          }
        } catch {
          // fall through to model
        }
      }

      // Only send up to 8 keyword-relevant platform tools instead of dumping 140+ tools every turn
      const tokens = rawUserText.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
      const scoredTools = (catalogSummary ?? [])
        .map((t) => {
          const hay = `${t.id} ${t.title} ${t.category}`.toLowerCase();
          const score = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
          return { t, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
        .map((x) => `${x.t.id} | ${x.t.title} [${x.t.category}]`);

      const catalogText = scoredTools.length > 0 ? scoredTools.join('\n') : '(none matched)';

      const transcript = (history ?? [])
        .slice(-6)
        .map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text.slice(0, 400)}`)
        .join('\n');

      const userPromptText = `${message?.trim() || 'Analyze or enhance the attached image.'}`;
      const promptBlock = `Relevant tools (optional): ${catalogText}\n${transcript ? `\nHistory:\n${transcript}\n` : ''}\nUser: ${userPromptText}`;

      const inputPayload: string | Array<Record<string, unknown>> =
        imageBase64 && mimeType
          ? [
              {
                type: 'image',
                mime_type: mimeType,
                data: imageBase64.replace(/^data:[^;]+;base64,/, ''),
              },
              { type: 'text', text: promptBlock },
            ]
          : promptBlock;

      const data = await runStructuredInteraction<{
        reply: string;
        recommendedToolIds: string[];
        workflowSteps: string[];
        actionType: 'none' | 'open_tool' | 'filter_category';
        targetId: string;
        generatedSvg: string;
      }>({
        timeoutMs: 22000,
        thinkingLevel: deep ? 'medium' : 'minimal',
        input: inputPayload,
        systemInstruction:
          'You are the fast, sharp Melord AI Studio assistant. Answer any general knowledge, coding, math, essay, translation, or everyday question clearly and directly in "reply". If an image is attached, inspect it accurately. Only populate "generatedSvg" (compact SVG <= 26 vector shapes, xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300", no scripts) when the user explicitly asks you to draw/design/illustrate; otherwise leave it as "". Only populate recommendedToolIds (0-3 IDs) if the user asks for a studio tool.',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            recommendedToolIds: { type: 'array', items: { type: 'string' } },
            workflowSteps: { type: 'array', items: { type: 'string' } },
            actionType: { type: 'string', enum: ['none', 'open_tool', 'filter_category'] },
            targetId: { type: 'string' },
            generatedSvg: { type: 'string' },
          },
          required: ['reply', 'recommendedToolIds', 'workflowSteps', 'actionType', 'targetId', 'generatedSvg'],
        },
      });

      const cleanSvg = data.generatedSvg ? sanitizeSvgMarkup(data.generatedSvg) : '';
      res.json({
        ...data,
        generatedSvg: cleanSvg,
      });
    } catch (err) {
      handleAiError(res, 'api/ai/assistant', err);
    }
  });

  // YouTube Discovery Endpoint (YouTube Data API v3 + Gemini NL parser + Safe Public Fallback)
  app.post('/api/youtube/search', async (req: Request, res: Response) => {
    try {
      const {
        query,
        searchMode,
        order,
        channelFilter,
        language,
        maxResults,
        minMinutes,
        maxMinutes,
        timeframe,
        pageToken,
      } = req.body as {
        query?: string;
        searchMode?: 'exact' | 'ai';
        order?: 'relevance' | 'date' | 'viewCount' | 'rating';
        channelFilter?: string;
        language?: string;
        maxResults?: number;
        minMinutes?: number | null;
        maxMinutes?: number | null;
        timeframe?: 'any' | 'day' | 'week' | 'month' | 'year';
        pageToken?: string;
      };
      if (!query || !query.trim()) {
        return res.status(400).json({ error: 'Please enter what videos or channels you want to search.' });
      }
      recordAnalyticsEvent({ type: 'search', query: `yt:${query.trim()}` });
      const result = await searchYouTubeWithApi({
        naturalRequest: query.trim(),
        searchMode,
        orderOverride: order,
        channelFilter,
        language,
        maxResults,
        minMinutes,
        maxMinutes,
        timeframe,
        pageToken,
      });
      res.json(result);
    } catch (err) {
      handleAiError(res, 'api/youtube/search', err);
    }
  });

  // Safe Direct Video Proxy Fetch for Offline Vault (.mp4 / .webm / .mov)
  app.post('/api/video/proxy-fetch', async (req: Request, res: Response) => {
    try {
      const { url } = req.body as { url?: string };
      if (!url || !url.trim()) {
        return res.status(400).json({ error: 'Please provide a direct video URL.' });
      }
      let parsed: URL;
      try {
        parsed = new URL(url.trim());
      } catch {
        return res.status(400).json({ error: 'Invalid URL format.' });
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return res.status(400).json({ error: 'Only HTTP/HTTPS video URLs are supported.' });
      }
      if (isBlockedPrivateHost(parsed.hostname)) {
        return res.status(400).json({ error: 'Private or local network URLs are blocked.' });
      }

      const upstream = await fetch(parsed.toString(), {
        signal: AbortSignal.timeout(20000),
        headers: { 'User-Agent': 'BoredHumans-OfflineVault/2.0' },
      });
      if (!upstream.ok) {
        return res.status(upstream.status).json({
          error: `Remote server returned HTTP ${upstream.status}.`,
        });
      }

      const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
      if (!contentType.startsWith('video/') && !contentType.includes('application/octet-stream')) {
        return res.status(422).json({
          error:
            'This URL returns a webpage/stream manifest rather than a direct .mp4/.webm file (YouTube watch pages use encrypted streams and yt-dlp is not installed on this server). Use "Import Video File" for local videos, a direct .mp4/.webm link, or save as an Offline Watch Pack.',
        });
      }

      const maxBytes = 45 * 1024 * 1024;
      const contentLength = Number(upstream.headers.get('content-length') || 0);
      if (contentLength > maxBytes) {
        return res.status(413).json({ error: 'Video exceeds the 45 MB offline proxy cache limit.' });
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.byteLength > maxBytes) {
        return res.status(413).json({ error: 'Video exceeds the 45 MB offline proxy cache limit.' });
      }

      res.setHeader('Content-Type', contentType || 'video/mp4');
      res.setHeader('Content-Length', String(buf.byteLength));
      return res.send(buf);
    } catch (err) {
      handleAiError(res, 'api/video/proxy-fetch', err);
    }
  });

  // Register extended API routes (TTS, Transcribe, Academy, Translator, Live FX, News, Library, Geo Explorer, HTTP Tester)
  registerExtendedRoutes(app, handleAiError, checkHeavyAiQuota);

  // Admin Authentication & Protected Management Routes
  app.get('/api/admin/auth-status', async (req: Request, res: Response) => {
    const authState = await isRequestAdminAuthorized(req);
    res.json({
      setupRequired: isAdminSetupRequired(),
      envManaged: isEnvPasscodeConfigured(),
      authenticated: authState.authenticated,
      via: authState.via,
    });
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    const { passcode } = req.body as { passcode?: string };
    const result = claimInitialAdminPasscode(passcode ?? '');
    if (!result.ok) {
      return res.status(400).json({ error: result.error });
    }
    res.json({ token: issueAdminToken() });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    if (isAdminSetupRequired()) {
      return res.status(400).json({ error: 'Admin passcode has not been set up yet.' });
    }
    const { passcode } = req.body as { passcode?: string };
    if (!passcode || !verifyAdminPasscode(passcode)) {
      return res.status(401).json({ error: 'Invalid admin passcode.' });
    }
    res.json({ token: issueAdminToken() });
  });

  app.get('/api/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
    res.json(getAdminDashboardSnapshot());
  });

  app.put('/api/admin/tools/:id', requireAdmin, (req: Request, res: Response) => {
    const toolId = String(req.params.id || '').trim();
    const body = req.body as Partial<{
      title: string;
      description: string;
      category: string;
      subcategory: string;
      kindLabel: string;
      tags: string[];
      published: boolean;
      featured: boolean;
      isCustom: boolean;
      aiPromptTemplate: string;
      thumbnailUrl: string;
    }>;
    if (!toolId || !body.title?.trim() || !body.description?.trim() || !body.category?.trim()) {
      return res.status(400).json({ error: 'Tool ID, title, category, and description are required.' });
    }
    const saved = upsertToolOverride({
      id: toolId,
      title: body.title.trim(),
      description: body.description.trim(),
      category: body.category.trim(),
      subcategory: body.subcategory?.trim() || '',
      kindLabel: body.kindLabel?.trim() || 'Custom Tool',
      tags: Array.isArray(body.tags) ? body.tags.map((t) => String(t).trim()).filter(Boolean) : [],
      published: body.published !== false,
      featured: Boolean(body.featured),
      isCustom: Boolean(body.isCustom),
      aiPromptTemplate: body.aiPromptTemplate?.trim() || '',
      thumbnailUrl: body.thumbnailUrl?.trim() || '',
      updatedAt: new Date().toISOString(),
    });
    res.json({ tool: saved, config: getPublicPlatformConfig() });
  });

  app.delete('/api/admin/tools/:id', requireAdmin, (req: Request, res: Response) => {
    const toolId = String(req.params.id || '').trim();
    if (!toolId) return res.status(400).json({ error: 'Missing tool ID.' });
    deleteToolOverride(toolId);
    res.json({ ok: true, config: getPublicPlatformConfig() });
  });

  app.post('/api/admin/tools/:id/restore', requireAdmin, (req: Request, res: Response) => {
    const toolId = String(req.params.id || '').trim();
    restoreDeletedTool(toolId);
    res.json({ ok: true, config: getPublicPlatformConfig() });
  });

  app.post('/api/admin/announcements', requireAdmin, (req: Request, res: Response) => {
    const { title, message } = req.body as { title?: string; message?: string };
    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({ error: 'Title and message are required.' });
    }
    const item = addAnnouncement(title, message);
    res.json({ announcement: item, config: getPublicPlatformConfig() });
  });

  app.patch('/api/admin/announcements/:id', requireAdmin, (req: Request, res: Response) => {
    const updated = toggleAnnouncement(String(req.params.id));
    if (!updated) return res.status(404).json({ error: 'Announcement not found.' });
    res.json({ announcement: updated, config: getPublicPlatformConfig() });
  });

  app.delete('/api/admin/announcements/:id', requireAdmin, (req: Request, res: Response) => {
    removeAnnouncement(String(req.params.id));
    res.json({ ok: true, config: getPublicPlatformConfig() });
  });

  app.put('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
    const updated = updatePlatformSettings(req.body);
    res.json({ settings: updated, config: getPublicPlatformConfig() });
  });

  app.get('/api/admin/tiers', requireAdmin, (_req: Request, res: Response) => {
    res.json(getAdminTiersSnapshot());
  });

  app.post('/api/admin/tiers', requireAdmin, (req: Request, res: Response) => {
    const { email, tier } = req.body as { email?: string; tier?: 'free' | 'premium' };
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid user email is required.' });
    }
    const nextTier = tier === 'premium' ? 'premium' : 'free';
    const record = setUserTierByAdmin(email, nextTier);
    res.json({ record, snapshot: getAdminTiersSnapshot() });
  });

  app.post('/api/admin/telegram-codes', requireAdmin, (req: Request, res: Response) => {
    const { note } = req.body as { note?: string };
    const voucher = mintTelegramStarsVoucher('admin', note || 'Telegram Stars Premium');
    res.json({ voucher, snapshot: getAdminTiersSnapshot() });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BoredHumans 2.0 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
