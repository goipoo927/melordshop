import React, { useEffect, useRef, useState } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface AudioStudioToolProps {
  preset?: string;
  variant: VariantId;
}

const SCALE_NOTES = [523.25, 440.0, 392.0, 329.63, 261.63]; // C5, A4, G4, E4, C4
const NOTE_NAMES = ['C5', 'A4', 'G4', 'E4', 'C4'];

export const AudioStudioTool: React.FC<AudioStudioToolProps> = ({
  preset = 'sequencer',
  variant,
}) => {
  const isDark = variant === 'midnight';
  const ctxRef = useRef<AudioContext | null>(null);

  const ensureCtx = () => {
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  };

  // 1. Sequencer state
  const [grid, setGrid] = useState<boolean[][]>(() =>
    Array.from({ length: 5 }, (_, r) =>
      Array.from({ length: 16 }, (__, c) => (r === 4 && c % 4 === 0) || (r === 2 && c % 4 === 2))
    )
  );
  const [seqPlaying, setSeqPlaying] = useState(false);
  const [seqStep, setSeqStep] = useState(0);
  const [bpm, setBpm] = useState(115);
  const [waveform, setWaveform] = useState<OscillatorType>('triangle');

  useEffect(() => {
    if (preset !== 'sequencer' || !seqPlaying) return;
    const ms = (60 / bpm / 4) * 1000;
    const id = window.setInterval(() => {
      setSeqStep((s) => {
        const next = (s + 1) % 16;
        const ctx = ensureCtx();
        grid.forEach((row, rIdx) => {
          if (row[next]) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = waveform;
            osc.frequency.value = SCALE_NOTES[rIdx];
            gain.gain.value = 0.08;
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
            osc.stop(ctx.currentTime + 0.14);
          }
        });
        return next;
      });
    }, ms);
    return () => clearInterval(id);
  }, [preset, seqPlaying, bpm, waveform, grid]);

  // 2. Binaural Beats state
  const [binPlaying, setBinPlaying] = useState(false);
  const [carrierHz, setCarrierHz] = useState(210);
  const [beatHz, setBeatHz] = useState(10);
  const binNodesRef = useRef<{ left: OscillatorNode; right: OscillatorNode } | null>(null);

  useEffect(() => {
    if (preset !== 'binaural') return;
    if (!binPlaying) {
      try {
        binNodesRef.current?.left.stop();
        binNodesRef.current?.right.stop();
      } catch {
        // ignore
      }
      binNodesRef.current = null;
      return;
    }
    const ctx = ensureCtx();
    const left = ctx.createOscillator();
    const right = ctx.createOscillator();
    const merger = ctx.createChannelMerger(2);
    const gain = ctx.createGain();
    left.frequency.value = carrierHz;
    right.frequency.value = carrierHz + beatHz;
    gain.gain.value = 0.06;
    left.connect(merger, 0, 0);
    right.connect(merger, 0, 1);
    merger.connect(gain);
    gain.connect(ctx.destination);
    left.start();
    right.start();
    binNodesRef.current = { left, right };
    return () => {
      try {
        left.stop();
        right.stop();
      } catch {
        // ignore
      }
    };
  }, [preset, binPlaying, carrierHz, beatHz]);

  // 3. Metronome state
  const [metPlaying, setMetPlaying] = useState(false);
  const [metBeat, setMetBeat] = useState(0);
  const tapTimesRef = useRef<number[]>([]);

  useEffect(() => {
    if (preset !== 'metronome' || !metPlaying) return;
    const ms = (60 / bpm) * 1000;
    const id = window.setInterval(() => {
      setMetBeat((b) => {
        const next = (b + 1) % 4;
        const ctx = ensureCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = next === 0 ? 880 : 540;
        gain.gain.value = 0.1;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.06);
        osc.stop(ctx.currentTime + 0.06);
        return next;
      });
    }, ms);
    return () => clearInterval(id);
  }, [preset, metPlaying, bpm]);

  const btnCls = `inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
    isDark ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-cyan-400' : 'bg-white border-stone-200 text-stone-800 hover:border-rose-400'
  }`;

  if (preset === 'binaural') {
    return (
      <div className={`rounded-xl border p-6 space-y-5 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
        <div className="grid gap-4 sm:grid-cols-2 text-xs">
          <label className="space-y-1">
            <div className="flex justify-between">
              <span>Carrier Tone</span>
              <span className="font-mono">{carrierHz} Hz</span>
            </div>
            <input type="range" min={100} max={440} value={carrierHz} onChange={(e) => setCarrierHz(Number(e.target.value))} className="w-full accent-cyan-400" />
          </label>
          <label className="space-y-1">
            <div className="flex justify-between">
              <span>Beat Offset (Alpha/Theta/Beta)</span>
              <span className="font-mono">{beatHz} Hz</span>
            </div>
            <input type="range" min={2} max={30} value={beatHz} onChange={(e) => setBeatHz(Number(e.target.value))} className="w-full accent-cyan-400" />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setBinPlaying((p) => !p)} className={btnCls}>
            {binPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {binPlaying ? 'Stop Tone' : 'Start Stereo Tone'}
          </button>
          {[
            ['Theta 6Hz', 180, 6],
            ['Alpha 10Hz', 210, 10],
            ['Beta 18Hz', 240, 18],
          ].map(([label, c, b]) => (
            <button
              key={String(label)}
              type="button"
              onClick={() => {
                setCarrierHz(Number(c));
                setBeatHz(Number(b));
              }}
              className={btnCls}
            >
              {String(label)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (preset === 'metronome') {
    return (
      <div className={`rounded-xl border p-6 space-y-5 text-center ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
        <div className="text-4xl font-mono font-bold">{bpm} BPM</div>
        <div className="flex justify-center gap-3">
          {[0, 1, 2, 3].map((b) => (
            <div
              key={b}
              className={`w-5 h-5 rounded-full border ${
                metPlaying && metBeat === b
                  ? b === 0
                    ? 'bg-rose-500 border-rose-400'
                    : 'bg-cyan-400 border-cyan-300'
                  : 'bg-slate-800 border-slate-700'
              }`}
            />
          ))}
        </div>
        <input
          type="range"
          min={40}
          max={220}
          value={bpm}
          onChange={(e) => setBpm(Number(e.target.value))}
          className="w-full max-w-sm accent-cyan-400"
        />
        <div className="flex justify-center gap-2">
          <button type="button" onClick={() => setMetPlaying((p) => !p)} className={btnCls}>
            {metPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {metPlaying ? 'Stop' : 'Start Click'}
          </button>
          <button
            type="button"
            onClick={() => {
              const now = performance.now();
              tapTimesRef.current.push(now);
              if (tapTimesRef.current.length > 5) tapTimesRef.current.shift();
              if (tapTimesRef.current.length >= 2) {
                const diffs: number[] = [];
                for (let i = 1; i < tapTimesRef.current.length; i++) {
                  diffs.push(tapTimesRef.current[i] - tapTimesRef.current[i - 1]);
                }
                const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
                setBpm(Math.min(220, Math.max(40, Math.round(60000 / avg))));
              }
            }}
            className={btnCls}
          >
            <Volume2 className="w-3.5 h-3.5" />
            Tap Tempo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSeqPlaying((p) => !p)} className={btnCls}>
            {seqPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {seqPlaying ? 'Stop Loop' : 'Play 16-Step Loop'}
          </button>
          <select
            value={waveform}
            onChange={(e) => setWaveform(e.target.value as OscillatorType)}
            className={`px-2.5 py-2 text-xs rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200'}`}
          >
            <option value="triangle">Triangle</option>
            <option value="sine">Sine</option>
            <option value="square">Chiptune Square</option>
            <option value="sawtooth">Synth Saw</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-xs">
          <span className="font-mono">{bpm} BPM</span>
          <input type="range" min={70} max={180} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-28 accent-cyan-400" />
        </label>
      </div>

      <div className="space-y-1.5 overflow-x-auto">
        {grid.map((row, rIdx) => (
          <div key={rIdx} className="flex items-center gap-1 min-w-[560px]">
            <span className="w-8 text-xs font-mono opacity-75">{NOTE_NAMES[rIdx]}</span>
            {row.map((active, cIdx) => (
              <button
                key={cIdx}
                type="button"
                onClick={() =>
                  setGrid((prev) =>
                    prev.map((r, ri) => (ri === rIdx ? r.map((v, ci) => (ci === cIdx ? !v : v)) : r))
                  )
                }
                aria-label={`${NOTE_NAMES[rIdx]} step ${cIdx + 1}`}
                className={`flex-1 h-8 rounded border cursor-pointer transition-colors ${
                  active
                    ? isDark
                      ? 'bg-cyan-500 border-cyan-300'
                      : 'bg-rose-600 border-rose-500'
                    : seqPlaying && seqStep === cIdx
                      ? isDark
                        ? 'bg-slate-800 border-cyan-500/60'
                        : 'bg-stone-200 border-rose-400'
                      : isDark
                        ? 'bg-slate-900 border-slate-800'
                        : 'bg-white border-stone-200'
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
