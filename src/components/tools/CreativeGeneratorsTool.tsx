import React, { useState } from 'react';
import { Sparkles, Copy, Check, BookmarkPlus, Shuffle } from 'lucide-react';
import type { ToolId, VariantId } from '../../utils/toolsCatalog';
import { svgToDataUrl } from '../../utils/sanitizeSvg';

interface CreativeGeneratorsToolProps {
  toolId: string;
  variant: VariantId;
  onSaveCreation: (title: string, summary: string) => void;
}

export const CreativeGeneratorsTool: React.FC<CreativeGeneratorsToolProps> = ({
  toolId,
  variant,
  onSaveCreation,
}) => {
  const isDark = variant === 'midnight';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  // Tool-specific inputs
  const [fortuneMood, setFortuneMood] = useState('Mysterious');
  const [fortuneTopic, setFortuneTopic] = useState('');
  const [lyricTopic, setLyricTopic] = useState('Midnight train through neon rain');
  const [lyricGenre, setLyricGenre] = useState('Indie Synth-Pop');
  const [animalA, setAnimalA] = useState('Octopus');
  const [animalB, setAnimalB] = useState('Chameleon');
  const [animalBiome, setAnimalBiome] = useState('Bioluminescent Reef');
  const [crazyPrompt, setCrazyPrompt] = useState('Penguins running a 1980s Wall Street trading floor');
  const [crazyGenre, setCrazyGenre] = useState('Action Comedy');
  const [destination, setDestination] = useState('Kyoto, Japan');
  const [travelDays, setTravelDays] = useState('3');
  const [travelVibe, setTravelVibe] = useState('Hidden ramen shops and quiet shrines');
  const [codeIdea, setCodeIdea] = useState('A tactile retro Pomodoro kitchen timer with start and reset buttons');
  const [codeTab, setCodeTab] = useState<'preview' | 'source'>('preview');
  const [jokeStyle, setJokeStyle] = useState('Dry Deadpan');
  const [jokeTarget, setJokeTarget] = useState('Smart refrigerators');

  const runGenerator = async (overridePayload?: Record<string, string>) => {
    setLoading(true);
    setError(null);
    setSaved(false);
    setCopied(false);

    const payloadByTool: Record<string, Record<string, string>> = {
      'fortune-cookie': { mood: fortuneMood, topic: fortuneTopic },
      'lyrics-generator': { topic: lyricTopic, genre: lyricGenre },
      'impossible-animals': { animalA, animalB, biome: animalBiome },
      'crazy-concepts': { prompt: crazyPrompt, genre: crazyGenre },
      'travel-guide': { destination, days: travelDays, vibe: travelVibe },
      'code-sketcher': { idea: codeIdea },
      'joke-machine': { style: jokeStyle, target: jokeTarget },
    };

    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId,
          payload: overridePayload ?? payloadByTool[toolId],
        }),
      });
      const data = (await res.json()) as Record<string, unknown> & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Generation failed.');
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = `w-full px-3.5 py-2.5 text-sm rounded-lg border outline-none transition-colors ${
    isDark
      ? 'bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400'
      : 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-rose-500'
  }`;

  const primaryBtnClass = `inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
    isDark
      ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
      : 'bg-rose-600 text-white hover:bg-rose-700'
  }`;

  const copyText = (txt: string) => {
    navigator.clipboard?.writeText(txt).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Controls per tool */}
      {toolId === 'fortune-cookie' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {['Mysterious', 'Brutally Honest', 'Chaotic Optimist', 'Cosmic'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFortuneMood(m)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                    fortuneMood === m
                      ? isDark
                        ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                        : 'bg-rose-50 border-rose-600 text-rose-700'
                      : isDark
                        ? 'bg-slate-900 border-slate-800 text-slate-300'
                        : 'bg-white border-stone-200 text-stone-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => runGenerator()}
              disabled={loading}
              className={primaryBtnClass}
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Cracking Cookie...' : 'Crack Fortune Cookie'}
            </button>
          </div>
          <input
            type="text"
            value={fortuneTopic}
            onChange={(e) => setFortuneTopic(e.target.value)}
            placeholder="Optional theme (e.g., new career, creative leap, travel)..."
            aria-label="Optional fortune theme"
            className={inputClass}
          />
        </div>
      )}

      {toolId === 'lyrics-generator' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runGenerator();
          }}
          className="grid gap-3 md:grid-cols-[1fr_220px_auto] items-end"
        >
          <div className="space-y-1.5">
            <label htmlFor="lyric-topic" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Song Topic or Premise
            </label>
            <input
              id="lyric-topic"
              type="text"
              value={lyricTopic}
              onChange={(e) => setLyricTopic(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="lyric-genre" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Genre / Style
            </label>
            <input
              id="lyric-genre"
              type="text"
              value={lyricGenre}
              onChange={(e) => setLyricGenre(e.target.value)}
              className={inputClass}
            />
          </div>
          <button type="submit" disabled={loading || !lyricTopic.trim()} className={primaryBtnClass}>
            <Sparkles className="w-4 h-4" />
            {loading ? 'Writing...' : 'Write Lyrics'}
          </button>
        </form>
      )}

      {toolId === 'impossible-animals' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runGenerator();
          }}
          className="grid gap-3 md:grid-cols-[1fr_1fr_180px_auto_auto] items-end"
        >
          <div className="space-y-1.5">
            <label htmlFor="animal-a" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              First Creature
            </label>
            <input id="animal-a" type="text" value={animalA} onChange={(e) => setAnimalA(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="animal-b" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Second Creature
            </label>
            <input id="animal-b" type="text" value={animalB} onChange={(e) => setAnimalB(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="animal-biome" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Biome
            </label>
            <input id="animal-biome" type="text" value={animalBiome} onChange={(e) => setAnimalBiome(e.target.value)} className={inputClass} />
          </div>
          <button
            type="button"
            onClick={() => {
              const pairs = [
                ['Red Panda', 'Barn Owl'],
                ['Capybara', 'Mantis Shrimp'],
                ['Narwhal', 'Honey Badger'],
                ['Flamingo', 'Armadillo'],
              ];
              const pick = pairs[Math.floor(Math.random() * pairs.length)];
              setAnimalA(pick[0]);
              setAnimalB(pick[1]);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-lg border cursor-pointer ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" />
            Random Pair
          </button>
          <button type="submit" disabled={loading || !animalA.trim() || !animalB.trim()} className={primaryBtnClass}>
            <Sparkles className="w-4 h-4" />
            {loading ? 'Fusing...' : 'Fuse Specimen'}
          </button>
        </form>
      )}

      {toolId === 'crazy-concepts' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runGenerator();
          }}
          className="grid gap-3 md:grid-cols-[1fr_180px_auto] items-end"
        >
          <div className="space-y-1.5">
            <label htmlFor="crazy-prompt" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Absurd Concept Prompt
            </label>
            <input
              id="crazy-prompt"
              type="text"
              value={crazyPrompt}
              onChange={(e) => setCrazyPrompt(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="crazy-genre" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Genre
            </label>
            <select id="crazy-genre" value={crazyGenre} onChange={(e) => setCrazyGenre(e.target.value)} className={inputClass}>
              {['Action Comedy', 'Sci-Fi Noir', 'Mockumentary', 'Retro Musical'].map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={loading || !crazyPrompt.trim()} className={primaryBtnClass}>
            <Sparkles className="w-4 h-4" />
            {loading ? 'Designing Poster...' : 'Pitch Concept'}
          </button>
        </form>
      )}

      {toolId === 'travel-guide' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runGenerator();
          }}
          className="grid gap-3 md:grid-cols-[1fr_100px_1fr_auto] items-end"
        >
          <div className="space-y-1.5">
            <label htmlFor="travel-dest" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Destination
            </label>
            <input id="travel-dest" type="text" value={destination} onChange={(e) => setDestination(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="travel-days" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Days
            </label>
            <select
              id="travel-days"
              value={travelDays}
              onChange={(e) => setTravelDays(e.target.value)}
              className={inputClass}
            >
              {['1', '2', '3', '4', '5'].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="travel-vibe" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Focus / Vibe
            </label>
            <input id="travel-vibe" type="text" value={travelVibe} onChange={(e) => setTravelVibe(e.target.value)} className={inputClass} />
          </div>
          <button type="submit" disabled={loading || !destination.trim()} className={primaryBtnClass}>
            <Sparkles className="w-4 h-4" />
            {loading ? 'Planning...' : 'Build Guide'}
          </button>
        </form>
      )}

      {toolId === 'code-sketcher' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runGenerator();
          }}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[240px] space-y-1.5">
            <label htmlFor="code-idea" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Describe a Mini-Widget or Layout
            </label>
            <input id="code-idea" type="text" value={codeIdea} onChange={(e) => setCodeIdea(e.target.value)} className={inputClass} />
          </div>
          <button type="submit" disabled={loading || !codeIdea.trim()} className={primaryBtnClass}>
            <Sparkles className="w-4 h-4" />
            {loading ? 'Sketching...' : 'Generate Widget'}
          </button>
        </form>
      )}

      {toolId === 'joke-machine' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runGenerator();
          }}
          className="grid gap-3 md:grid-cols-[200px_1fr_auto] items-end"
        >
          <div className="space-y-1.5">
            <label htmlFor="joke-style" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Comedy Style
            </label>
            <select id="joke-style" value={jokeStyle} onChange={(e) => setJokeStyle(e.target.value)} className={inputClass}>
              {['Dry Deadpan', 'Tech Satire', 'Classic Dad Joke', 'Friendly Roast'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="joke-target" className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              Topic or Target
            </label>
            <input id="joke-target" type="text" value={jokeTarget} onChange={(e) => setJokeTarget(e.target.value)} className={inputClass} />
          </div>
          <button type="submit" disabled={loading} className={primaryBtnClass}>
            <Sparkles className="w-4 h-4" />
            {loading ? 'Writing Bit...' : 'Tell a Joke'}
          </button>
        </form>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-400">
          {error}
        </div>
      )}

      {/* Results area */}
      {!result && !loading && (
        <div
          className={`rounded-xl border p-8 text-center text-sm ${
            isDark ? 'bg-[#0B0D12] border-slate-800 text-slate-400' : 'bg-stone-50 border-stone-200 text-stone-500'
          }`}
        >
          Adjust your inputs above and hit the generate button to see the live AI output.
        </div>
      )}

      {result && toolId === 'fortune-cookie' && (
        <div
          className={`rounded-xl border p-6 space-y-4 ${
            isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <p className={`text-xl font-display font-semibold leading-snug ${isDark ? 'text-white' : 'text-stone-900'}`}>
            “{String(result.fortune ?? '')}”
          </p>
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <div>
              <span className={isDark ? 'text-slate-400' : 'text-stone-500'}>Lucky Numbers: </span>
              <span className={`font-mono tabular-nums font-medium ${isDark ? 'text-cyan-300' : 'text-rose-700'}`}>
                {Array.isArray(result.luckyNumbers) ? result.luckyNumbers.join(' · ') : ''}
              </span>
            </div>
            <div>
              <span className={isDark ? 'text-slate-400' : 'text-stone-500'}>Word: </span>
              <span className={isDark ? 'text-slate-200' : 'text-stone-800'}>{String(result.wordOfDay ?? '')}</span>
            </div>
          </div>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
            Daily Omen: {String(result.omen ?? '')}
          </p>
          <button
            type="button"
            onClick={() => {
              onSaveCreation('Fortune Cookie', String(result.fortune ?? ''));
              setSaved(true);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
            }`}
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            {saved ? 'Saved to Collection' : 'Save Fortune'}
          </button>
        </div>
      )}

      {result && toolId === 'lyrics-generator' && (
        <div
          className={`rounded-xl border p-6 space-y-5 ${
            isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className={`text-xl font-display font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                {String(result.title ?? 'Untitled Track')}
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                {String(result.genre ?? '')} · {String(result.bpmHint ?? '')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const sections = (result.sections as Array<{ label: string; lines: string[] }>) ?? [];
                  const full = sections.map((s) => `[${s.label}]\n${s.lines.join('\n')}`).join('\n\n');
                  copyText(full);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                  isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveCreation(String(result.title ?? 'Song Lyrics'), `${String(result.genre ?? '')}`);
                  setSaved(true);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                  isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
                }`}
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                {saved ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {((result.sections as Array<{ label: string; lines: string[] }>) ?? []).map((sec, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className={`text-xs font-mono font-semibold ${isDark ? 'text-cyan-300' : 'text-rose-700'}`}>
                  {sec.label}
                </div>
                <div className={`text-sm leading-relaxed space-y-0.5 ${isDark ? 'text-slate-200' : 'text-stone-800'}`}>
                  {sec.lines.map((line, li) => (
                    <div key={li}>{line}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {result && toolId === 'impossible-animals' && (
        <div
          className={`rounded-xl border p-6 grid gap-6 md:grid-cols-[320px_1fr] items-start ${
            isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <div className={`rounded-xl overflow-hidden border ${isDark ? 'border-slate-800 bg-slate-950' : 'border-stone-200 bg-white'}`}>
            <img
              src={svgToDataUrl(String(result.svgIllustration ?? ''))}
              alt={String(result.commonName ?? 'Impossible Animal')}
              referrerPolicy="no-referrer"
              className="w-full aspect-[320/220] object-contain"
            />
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className={`text-xl font-display font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                  {String(result.commonName ?? '')}
                </h3>
                <p className={`text-xs italic ${isDark ? 'text-cyan-300' : 'text-rose-700'}`}>
                  {String(result.latinName ?? '')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSaveCreation(String(result.commonName ?? 'Hybrid Creature'), String(result.fieldNotes ?? ''));
                  setSaved(true);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                  isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
                }`}
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                {saved ? 'Saved' : 'Save Specimen'}
              </button>
            </div>
            <div className={`grid gap-2 text-xs ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              <div><strong>Habitat:</strong> {String(result.habitat ?? '')}</div>
              <div><strong>Diet:</strong> {String(result.diet ?? '')}</div>
              <div><strong>Signature Trait:</strong> {String(result.specialAbility ?? '')}</div>
            </div>
            <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              {String(result.fieldNotes ?? '')}
            </p>
          </div>
        </div>
      )}

      {result && toolId === 'crazy-concepts' && (
        <div
          className={`rounded-xl border p-6 grid gap-6 md:grid-cols-[300px_1fr] items-start ${
            isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <div className={`rounded-xl overflow-hidden border ${isDark ? 'border-slate-800 bg-slate-950' : 'border-stone-200 bg-white'}`}>
            <img
              src={svgToDataUrl(String(result.posterSvg ?? ''))}
              alt={String(result.title ?? 'Poster Concept')}
              referrerPolicy="no-referrer"
              className="w-full aspect-[3/2] object-contain"
            />
          </div>
          <div className="space-y-3">
            <h3 className={`text-xl font-display font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
              {String(result.title ?? '')}
            </h3>
            <p className={`text-xs font-medium ${isDark ? 'text-cyan-300' : 'text-rose-700'}`}>
              “{String(result.tagline ?? '')}”
            </p>
            <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              {String(result.visualScene ?? '')}
            </p>
            <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Starring: {Array.isArray(result.starring) ? result.starring.join(' · ') : ''}
            </div>
            <button
              type="button"
              onClick={() => {
                onSaveCreation(String(result.title ?? 'Movie Pitch'), String(result.tagline ?? ''));
                setSaved(true);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
              }`}
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              {saved ? 'Saved' : 'Save Pitch'}
            </button>
          </div>
        </div>
      )}

      {result && toolId === 'travel-guide' && (
        <div
          className={`rounded-xl border p-6 space-y-5 ${
            isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className={`text-xl font-display font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                {String(result.destination ?? destination)}
              </h3>
              <p className={`text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                {String(result.overview ?? '')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onSaveCreation(`Trip: ${String(result.destination ?? destination)}`, String(result.overview ?? ''));
                setSaved(true);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
              }`}
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              {saved ? 'Saved' : 'Save Guide'}
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {(
              (result.days as Array<{
                dayNumber: number;
                theme: string;
                morning: string;
                afternoon: string;
                evening: string;
                eatHere: string;
              }>) ?? []
            ).map((day) => (
              <div
                key={day.dayNumber}
                className={`rounded-xl border p-4 space-y-2 text-xs ${
                  isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-stone-200 text-stone-700'
                }`}
              >
                <div className={`font-semibold text-sm ${isDark ? 'text-cyan-300' : 'text-rose-700'}`}>
                  Day {day.dayNumber} · {day.theme}
                </div>
                <div><strong>Morning:</strong> {day.morning}</div>
                <div><strong>Afternoon:</strong> {day.afternoon}</div>
                <div><strong>Evening:</strong> {day.evening}</div>
                <div><strong>Eat:</strong> {day.eatHere}</div>
              </div>
            ))}
          </div>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            Packing Tip: {String(result.packingTip ?? '')}
          </p>
        </div>
      )}

      {result && toolId === 'code-sketcher' && (
        <div
          className={`rounded-xl border p-5 space-y-4 ${
            isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                {String(result.title ?? 'Generated Widget')}
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                {String(result.summary ?? '')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className={`inline-flex rounded-lg border p-0.5 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200'}`}>
                {(['preview', 'source'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCodeTab(t)}
                    className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                      codeTab === t
                        ? isDark
                          ? 'bg-slate-800 text-white'
                          : 'bg-stone-900 text-white'
                        : isDark
                          ? 'text-slate-400'
                          : 'text-stone-600'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => copyText(String(result.htmlDocument ?? ''))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                  isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy HTML'}
              </button>
            </div>
          </div>

          {codeTab === 'preview' ? (
            <iframe
              title="Widget Live Preview"
              sandbox="allow-scripts"
              srcDoc={String(result.htmlDocument ?? '')}
              className="w-full h-[320px] rounded-lg border border-slate-700/40 bg-white"
            />
          ) : (
            <pre
              className={`p-4 rounded-lg text-xs font-mono overflow-x-auto max-h-[320px] ${
                isDark ? 'bg-slate-950 text-slate-200' : 'bg-stone-900 text-stone-100'
              }`}
            >
              {String(result.htmlDocument ?? '')}
            </pre>
          )}
        </div>
      )}

      {result && toolId === 'joke-machine' && (
        <div
          className={`rounded-xl border p-6 space-y-3 ${
            isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <p className={`text-base font-medium ${isDark ? 'text-slate-200' : 'text-stone-800'}`}>
            {String(result.setup ?? '')}
          </p>
          <p className={`text-lg font-display font-semibold ${isDark ? 'text-cyan-300' : 'text-rose-700'}`}>
            {String(result.punchline ?? '')}
          </p>
          <p className={`text-xs pt-2 border-t ${isDark ? 'border-slate-800 text-slate-400' : 'border-stone-200 text-stone-600'}`}>
            Bonus: {String(result.encore ?? '')}
          </p>
          <button
            type="button"
            onClick={() => {
              onSaveCreation(`Joke: ${jokeTarget}`, `${String(result.setup ?? '')} — ${String(result.punchline ?? '')}`);
              setSaved(true);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
            }`}
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            {saved ? 'Saved' : 'Save Bit'}
          </button>
        </div>
      )}
    </div>
  );
};
