import React, { useState } from 'react';
import { Send, BookmarkPlus, RotateCcw } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface ChatSimulatorToolProps {
  mode: 'celebrity' | 'date' | 'debate' | 'tutor';
  variant: VariantId;
  onSaveCreation: (title: string, summary: string) => void;
}

const CELEBRITY_PRESETS = [
  'Nikola Tesla',
  'Cleopatra',
  'William Shakespeare',
  '1998 Dial-Up Tech Support Rep',
];

const DATE_PRESETS = [
  'First Date at a Haunted Waffle House',
  'Debating Whether Cereal Is Actually Soup',
  'Job Interview Conducted by a Skeptical Housecat',
  'Trying to Convince a Medieval Guard You Are From 2026',
];

const DEBATE_PRESETS = [
  'Should AI Art Win Major Museum Prizes?',
  'Is Remote Work Permanently Better Than Offices?',
  'Should Humanity Colonize Mars Before Fixing Earth?',
  'Are Video Games Today Better Than the 1990s Classics?',
];

const TUTOR_PRESETS = [
  'Quantum Computing Intuitively',
  'How Music Harmony & Chords Work',
  'Financial Compounding & Markets',
  'Stoic Philosophy for Modern Stress',
];

export const ChatSimulatorTool: React.FC<ChatSimulatorToolProps> = ({
  mode,
  variant,
  onSaveCreation,
}) => {
  const presets =
    mode === 'celebrity'
      ? CELEBRITY_PRESETS
      : mode === 'date'
        ? DATE_PRESETS
        : mode === 'debate'
          ? DEBATE_PRESETS
          : TUTOR_PRESETS;
  const [persona, setPersona] = useState<string>(presets[0]);
  const [customPersona, setCustomPersona] = useState<string>('');
  const [tone, setTone] = useState<string>('Witty & Vivid');
  const [length, setLength] = useState<'short' | 'balanced' | 'detailed'>('balanced');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState<boolean>(false);

  const isDark = variant === 'midnight';
  const activePersona = customPersona.trim() || persona;

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;

    const nextHistory = [...messages, { role: 'user' as const, text: content }];
    setMessages(nextHistory);
    if (!textToSend) setInput('');
    setLoading(true);
    setError(null);
    setSavedFlag(false);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          persona: activePersona,
          mode,
          tone,
          length,
          history: messages,
          message: content,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Could not reach AI character.');
      }
      setMessages([...nextHistory, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = (nextPreset: string) => {
    setPersona(nextPreset);
    setCustomPersona('');
    setMessages([]);
    setError(null);
  };

  const starterOpener =
    mode === 'celebrity'
      ? 'What do you think is the weirdest invention of 2026?'
      : mode === 'debate'
        ? 'Give me your strongest opening argument against my position.'
        : mode === 'tutor'
          ? 'Explain the core concept from scratch using an everyday analogy.'
          : 'So... I brought my own laminated debate notes to the table. Ready?';

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label
            className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}
          >
            {mode === 'celebrity'
              ? 'Choose a Character'
              : mode === 'debate'
                ? 'Choose a Debate Topic'
                : mode === 'tutor'
                  ? 'Choose a Subject'
                  : 'Choose a Scenario'}
          </label>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => {
              const selected = !customPersona.trim() && persona === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    selected
                      ? isDark
                        ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                        : 'bg-rose-50 border-rose-600 text-rose-700'
                      : isDark
                        ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="custom-persona-input"
            className={`block text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}
          >
            {mode === 'celebrity' ? 'Or Enter Any Custom Figure' : 'Or Enter Custom Topic / Scenario'}
          </label>
          <input
            id="custom-persona-input"
            type="text"
            value={customPersona}
            onChange={(e) => {
              setCustomPersona(e.target.value);
              setMessages([]);
            }}
            placeholder={
              mode === 'celebrity'
                ? 'e.g., Socrates, Ada Lovelace, a Friendly Pigeon...'
                : 'Enter a custom debate, topic, or roleplay scenario...'
            }
            className={`w-full px-3.5 py-2 text-sm rounded-lg border outline-none transition-colors ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400'
                : 'bg-white border-stone-200 text-stone-900 placeholder:text-stone-400 focus:border-rose-500'
            }`}
          />
          <div className="flex flex-wrap gap-2 pt-1">
            <select
              aria-label="Response tone"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className={`px-2.5 py-1 text-xs rounded-md border ${isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200'}`}
            >
              <option value="Witty & Vivid">Tone: Witty &amp; Vivid</option>
              <option value="Serious & Analytical">Tone: Analytical</option>
              <option value="Playful & Dramatic">Tone: Dramatic</option>
            </select>
            <select
              aria-label="Response length"
              value={length}
              onChange={(e) => setLength(e.target.value as 'short' | 'balanced' | 'detailed')}
              className={`px-2.5 py-1 text-xs rounded-md border ${isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200'}`}
            >
              <option value="short">Short</option>
              <option value="balanced">Balanced</option>
              <option value="detailed">Detailed</option>
            </select>
          </div>
        </div>
      </div>

      <div
        className={`rounded-xl border p-4 min-h-[300px] max-h-[420px] overflow-y-auto space-y-3 ${
          isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
        }`}
      >
        {messages.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-stone-800'}`}>
              Active Session: {activePersona}
            </p>
            <p className={`text-xs max-w-md mx-auto ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
              Type anything below or launch with a quick icebreaker.
            </p>
            <button
              type="button"
              onClick={() => sendMessage(starterOpener)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                isDark
                  ? 'bg-slate-900 border-slate-700 text-cyan-300 hover:border-cyan-400'
                  : 'bg-white border-stone-300 text-rose-700 hover:border-rose-400'
              }`}
            >
              Try Icebreaker: “{starterOpener}”
            </button>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? isDark
                      ? 'bg-cyan-500/20 text-cyan-50 border border-cyan-500/30'
                      : 'bg-stone-900 text-white'
                    : isDark
                      ? 'bg-slate-900 text-slate-100 border border-slate-800'
                      : 'bg-white text-stone-800 border border-stone-200'
                }`}
              >
                <div
                  className={`text-[11px] font-medium mb-1 ${
                    msg.role === 'user'
                      ? isDark
                        ? 'text-cyan-300'
                        : 'text-stone-300'
                      : isDark
                        ? 'text-slate-400'
                        : 'text-stone-500'
                  }`}
                >
                  {msg.role === 'user' ? 'You' : activePersona}
                </div>
                {msg.text}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className={`text-xs px-2 py-1 ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            {activePersona} is thinking...
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-400"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex flex-wrap items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Message ${activePersona}...`}
          aria-label="Chat message"
          className={`flex-1 min-w-[200px] px-4 py-2.5 text-sm rounded-lg border outline-none transition-colors ${
            isDark
              ? 'bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400'
              : 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-rose-500'
          }`}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
            isDark
              ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
              : 'bg-rose-600 text-white hover:bg-rose-700'
          }`}
        >
          <Send className="w-4 h-4" />
          Send
        </button>
        {messages.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => {
                const lastReply = [...messages].reverse().find((m) => m.role === 'assistant');
                onSaveCreation(
                  `Chat with ${activePersona}`,
                  lastReply ? lastReply.text : `${messages.length} turns`
                );
                setSavedFlag(true);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                  : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-50'
              }`}
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              {savedFlag ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  : 'bg-white border-stone-200 text-stone-600 hover:text-stone-900'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </>
        )}
      </form>
    </div>
  );
};
