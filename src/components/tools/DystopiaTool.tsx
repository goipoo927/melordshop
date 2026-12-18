import React, { useState } from 'react';
import { Compass, RotateCcw, BookmarkPlus, ArrowRight } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface DystopiaToolProps {
  variant: VariantId;
  onSaveCreation: (title: string, summary: string) => void;
}

interface DystopiaStep {
  district: string;
  narrative: string;
  choices: string[];
  itemFound?: string;
  creditsDelta: number;
  signalDelta: number;
  energyDelta: number;
}

export const DystopiaTool: React.FC<DystopiaToolProps> = ({ variant, onSaveCreation }) => {
  const [district, setDistrict] = useState<string>('Sector 04 — Rain Transit Plaza');
  const [difficulty, setDifficulty] = useState<'Standard' | 'Hardcore'>('Standard');
  const [inventory, setInventory] = useState<string[]>(['Encrypted Transit Pass']);
  const [log, setLog] = useState<string[]>([]);
  const [choices, setChoices] = useState<string[]>([]);
  const [stats, setStats] = useState({ credits: 50, signal: 70, energy: 85 });
  const [customAction, setCustomAction] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const isDark = variant === 'midnight';

  const clampStat = (n: number) => Math.max(0, Math.min(100, n));

  const runTurn = async (choice?: string) => {
    if (loading) return;
    setLoading(true);
    setError(null);
    setSaved(false);

    try {
      const res = await fetch('/api/ai/dystopia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: log,
          choice,
          difficulty,
          stats,
        }),
      });
      const data = (await res.json()) as DystopiaStep & { error?: string };
      if (!res.ok || !data.narrative) {
        throw new Error(data.error || 'Could not advance simulation.');
      }
      setDistrict(data.district || district);
      if (data.itemFound && data.itemFound.trim() && data.itemFound.toLowerCase() !== 'none') {
        setInventory((inv) => (inv.includes(data.itemFound!) ? inv : [...inv, data.itemFound!]));
      }
      setLog((prev) =>
        choice ? [...prev, `Action: ${choice}`, data.narrative] : [data.narrative]
      );
      setChoices(data.choices ?? []);
      setStats((prev) => ({
        credits: Math.max(0, prev.credits + (data.creditsDelta ?? 0)),
        signal: clampStat(prev.signal + (data.signalDelta ?? 0)),
        energy: clampStat(prev.energy + (data.energyDelta ?? 0)),
      }));
      setCustomAction('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${
          isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
        }`}
      >
        <div>
          <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            Year 2030 · Active Location · {difficulty} Mode
          </div>
          <div className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
            {district}
          </div>
          <div className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            Gear: {inventory.join(' · ')}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
          <select
            aria-label="Survival difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as 'Standard' | 'Hardcore')}
            className={`px-2 py-1 rounded border text-xs ${isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200'}`}
          >
            <option value="Standard">Standard</option>
            <option value="Hardcore">Hardcore</option>
          </select>
          <div>
            <span className={isDark ? 'text-slate-400' : 'text-stone-500'}>Credits </span>
            <span className={isDark ? 'text-cyan-300 font-semibold' : 'text-rose-700 font-semibold'}>
              {stats.credits}
            </span>
          </div>
          <div>
            <span className={isDark ? 'text-slate-400' : 'text-stone-500'}>Signal </span>
            <span className={isDark ? 'text-slate-100 font-semibold' : 'text-stone-900 font-semibold'}>
              {stats.signal}%
            </span>
          </div>
          <div>
            <span className={isDark ? 'text-slate-400' : 'text-stone-500'}>Energy </span>
            <span className={isDark ? 'text-slate-100 font-semibold' : 'text-stone-900 font-semibold'}>
              {stats.energy}%
            </span>
          </div>
        </div>
      </div>

      {log.length === 0 ? (
        <div
          className={`rounded-xl border p-8 text-center space-y-4 ${
            isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <p className={`text-sm max-w-lg mx-auto leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
            Step into 2030: automated skyways hum overhead, synthetic food kiosks blink in the rain, and every decision shifts your Credits, Signal, and Energy.
          </p>
          <button
            type="button"
            onClick={() => runTurn()}
            disabled={loading}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
              isDark
                ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                : 'bg-rose-600 text-white hover:bg-rose-700'
            }`}
          >
            <Compass className="w-4 h-4" />
            {loading ? 'Entering 2030...' : 'Enter 2030 Metropolis'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div
            className={`rounded-xl border p-4 max-h-[340px] overflow-y-auto space-y-3 ${
              isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'
            }`}
          >
            {log.map((entry, idx) => {
              const isAction = entry.startsWith('Action: ');
              return (
                <p
                  key={idx}
                  className={`text-sm leading-relaxed ${
                    isAction
                      ? isDark
                        ? 'text-cyan-300 font-mono text-xs pt-2 border-t border-slate-800/80'
                        : 'text-rose-700 font-mono text-xs pt-2 border-t border-stone-200'
                      : isDark
                        ? 'text-slate-200'
                        : 'text-stone-800'
                  }`}
                >
                  {entry}
                </p>
              );
            })}
            {loading && (
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                Simulating consequences...
              </p>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            {choices.map((c, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading}
                onClick={() => runTurn(c)}
                className={`text-left p-3 rounded-lg border text-xs font-medium transition-colors flex items-start justify-between gap-2 cursor-pointer disabled:opacity-50 ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-cyan-400'
                    : 'bg-white border-stone-200 text-stone-800 hover:border-rose-500'
                }`}
              >
                <span>{c}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-60" />
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (customAction.trim()) runTurn(customAction.trim());
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={customAction}
              onChange={(e) => setCustomAction(e.target.value)}
              placeholder="Or type your own action..."
              aria-label="Custom 2030 action"
              className={`flex-1 min-w-[200px] px-3.5 py-2 text-sm rounded-lg border outline-none ${
                isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400'
                  : 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-rose-500'
              }`}
            />
            <button
              type="submit"
              disabled={loading || !customAction.trim()}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                isDark
                  ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                  : 'bg-rose-600 text-white hover:bg-rose-700'
              }`}
            >
              Act
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveCreation(`Dystopia 2030: ${district}`, log[log.length - 1] ?? '');
                setSaved(true);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                  : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-50'
              }`}
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              {saved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => {
                setLog([]);
                setChoices([]);
                setStats({ credits: 50, signal: 70, energy: 85 });
                setDistrict('Sector 04 — Rain Transit Plaza');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  : 'bg-white border-stone-200 text-stone-600 hover:text-stone-900'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Run
            </button>
          </form>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-400">
          {error}
        </div>
      )}
    </div>
  );
};
