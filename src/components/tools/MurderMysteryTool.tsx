import React, { useState } from 'react';
import { Search, HelpCircle, CheckCircle2, XCircle, BookmarkPlus } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface MurderMysteryToolProps {
  variant: VariantId;
  onSaveCreation: (title: string, summary: string) => void;
}

interface Suspect {
  name: string;
  role: string;
  motive: string;
  alibi: string;
}

interface MysteryCase {
  title: string;
  victim: string;
  scene: string;
  clues: string[];
  suspects: Suspect[];
  culprit: string;
  solution: string;
}

const SETTINGS = [
  '1920s Transatlantic Luxury Train',
  'Orbital Lunar Greenhouse',
  'Rainy Midnight Jazz Club',
  'Snowbound Alpine Manor',
];

export const MurderMysteryTool: React.FC<MurderMysteryToolProps> = ({
  variant,
  onSaveCreation,
}) => {
  const [setting, setSetting] = useState(SETTINGS[0]);
  const [difficulty, setDifficulty] = useState<'Standard' | 'Hard'>('Standard');
  const [solvedCount, setSolvedCount] = useState(0);
  const [mystery, setMystery] = useState<MysteryCase | null>(null);
  const [selectedSuspect, setSelectedSuspect] = useState<string>('');
  const [question, setQuestion] = useState('');
  const [transcript, setTranscript] = useState<Array<{ suspect: string; q: string; a: string }>>([]);
  const [accused, setAccused] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDark = variant === 'midnight';

  const generateCase = async () => {
    setLoading(true);
    setError(null);
    setAccused(null);
    setTranscript([]);
    try {
      const res = await fetch('/api/ai/mystery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'new', setting, difficulty }),
      });
      const data = (await res.json()) as MysteryCase & { error?: string };
      if (!res.ok || !data.title) {
        throw new Error(data.error || 'Failed to generate mystery.');
      }
      setMystery(data);
      setSelectedSuspect(data.suspects[0]?.name ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setLoading(false);
    }
  };

  const interrogate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mystery || !selectedSuspect || !question.trim() || loading) return;
    setLoading(true);
    setError(null);
    const qText = question.trim();
    setQuestion('');
    try {
      const res = await fetch('/api/ai/mystery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'interrogate',
          caseData: mystery,
          suspectName: selectedSuspect,
          question: qText,
        }),
      });
      const data = (await res.json()) as { answer?: string; error?: string };
      if (!res.ok || !data.answer) {
        throw new Error(data.error || 'Interrogation failed.');
      }
      setTranscript((prev) => [...prev, { suspect: selectedSuspect, q: qText, a: data.answer! }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {SETTINGS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSetting(s)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                setting === s
                  ? isDark
                    ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                    : 'bg-rose-50 border-rose-600 text-rose-700'
                  : isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                    : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono opacity-75">Solved: {solvedCount}</span>
          <select
            aria-label="Mystery difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as 'Standard' | 'Hard')}
            className={`px-2.5 py-2 text-xs rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200'}`}
          >
            <option value="Standard">Standard</option>
            <option value="Hard">Hard Detective</option>
          </select>
          <button
            type="button"
            onClick={generateCase}
            disabled={loading}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
              isDark
                ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                : 'bg-rose-600 text-white hover:bg-rose-700'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            {mystery ? 'Generate New Case' : 'Open Mystery Case'}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-400">
          {error}
        </div>
      )}

      {!mystery ? (
        <div
          className={`rounded-xl border p-8 text-center space-y-2 ${
            isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <p className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-stone-800'}`}>
            {loading ? 'Assembling crime scene dossier...' : 'Pick a setting and open a fresh noir case.'}
          </p>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            Every case generates a victim, physical evidence, and three suspects with alibis to crack.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div
            className={`rounded-xl border p-5 space-y-3 ${
              isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                  {mystery.title}
                </h3>
                <p className={`text-xs ${isDark ? 'text-cyan-300' : 'text-rose-700'}`}>
                  Victim: {mystery.victim}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSaveCreation(mystery.title, `${mystery.victim} — ${mystery.scene}`)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                    : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-100'
                }`}
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                Save Case
              </button>
            </div>
            <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              {mystery.scene}
            </p>
            <div className="pt-2 border-t border-slate-800/20">
              <div className={`text-xs font-medium mb-1.5 ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                Scene Evidence
              </div>
              <ul className="space-y-1 text-xs">
                {mystery.clues.map((clue, idx) => (
                  <li key={idx} className={isDark ? 'text-slate-300' : 'text-stone-700'}>
                    • {clue}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {mystery.suspects.map((s) => {
              const isSelected = selectedSuspect === s.name;
              return (
                <div
                  key={s.name}
                  className={`rounded-xl border p-4 space-y-2 transition-colors ${
                    isSelected
                      ? isDark
                        ? 'bg-slate-900 border-cyan-400'
                        : 'bg-white border-rose-500'
                      : isDark
                        ? 'bg-slate-900/60 border-slate-800'
                        : 'bg-white border-stone-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                        {s.name}
                      </div>
                      <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                        {s.role}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSuspect(s.name)}
                      className={`text-xs font-medium px-2.5 py-1 rounded-md cursor-pointer ${
                        isSelected
                          ? isDark
                            ? 'bg-cyan-500 text-slate-950'
                            : 'bg-rose-600 text-white'
                          : isDark
                            ? 'bg-slate-800 text-slate-300'
                            : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      {isSelected ? 'Questioning' : 'Select'}
                    </button>
                  </div>
                  <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
                    <strong>Motive:</strong> {s.motive}
                  </p>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                    <strong>Alibi:</strong> {s.alibi}
                  </p>
                  {!accused && (
                    <button
                      type="button"
                      onClick={() => setAccused(s.name)}
                      className={`w-full mt-2 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        isDark
                          ? 'border-slate-700 text-amber-300 hover:bg-amber-500/10'
                          : 'border-stone-300 text-stone-800 hover:bg-stone-100'
                      }`}
                    >
                      Accuse {s.name}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {accused && (
            <div
              className={`rounded-xl border p-4 space-y-2 ${
                accused === mystery.culprit
                  ? 'border-emerald-500/50 bg-emerald-500/10'
                  : 'border-amber-500/50 bg-amber-500/10'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                {accused === mystery.culprit ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>Case Solved! {mystery.culprit} was indeed the culprit.</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-amber-500" />
                    <span>
                      Not {accused} — the true culprit was {mystery.culprit}.
                    </span>
                  </>
                )}
              </div>
              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-200' : 'text-stone-700'}`}>
                {mystery.solution}
              </p>
            </div>
          )}

          <form onSubmit={interrogate} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`Ask ${selectedSuspect} about their alibi or the clues...`}
              aria-label="Interrogation question"
              className={`flex-1 min-w-[220px] px-3.5 py-2 text-sm rounded-lg border outline-none ${
                isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400'
                  : 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-rose-500'
              }`}
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg cursor-pointer disabled:opacity-50 ${
                isDark
                  ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                  : 'bg-rose-600 text-white hover:bg-rose-700'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Interrogate
            </button>
          </form>

          {transcript.length > 0 && (
            <div className="space-y-2">
              {transcript.map((item, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg border p-3 text-xs space-y-1 ${
                    isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200'
                  }`}
                >
                  <div className={isDark ? 'text-cyan-300 font-medium' : 'text-rose-700 font-medium'}>
                    You to {item.suspect}: “{item.q}”
                  </div>
                  <div className={isDark ? 'text-slate-300' : 'text-stone-700'}>{item.a}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
