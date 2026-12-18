import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, Pause, Play, Trophy, Sparkles, HelpCircle } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';
import {
  moveBoard2048,
  evaluateWordleGuess,
  createMineBoard,
  revealMineCell,
  type Direction2048,
  type MineCell,
} from '../../utils/gameLogic';
import { HIGH_SCORES_KEY } from '../../utils/creationsStore';
import { CheckersArena, ChessStudioArena, TicTacToeArena, UnoArena } from './BoardGamesRenderer';

export interface GameResultPayload {
  gameId: string;
  score: number;
  lowerIsBetter: boolean;
  difficulty?: string;
  unlockedAchievement?: string;
}

interface GamesHubToolProps {
  preset?: string;
  variant: VariantId;
  cloudBestScore?: number;
  onSaveCreation: (title: string, summary: string) => void;
  onGameResult?: (result: GameResultPayload) => void;
}

const GAME_INSTRUCTIONS: Record<string, string> = {
  '2048': 'Use Arrow keys or directional buttons to slide tiles. Matching tiles merge and double in value.',
  minesweeper: 'Left-click cells to reveal numbers showing nearby mines; right-click to flag suspected mines.',
  wordle: 'Guess the hidden 5-letter word within 6 tries. Green = right spot, Amber = wrong spot.',
  memory: 'Flip two cards per turn to uncover matching geometric symbols in as few moves as possible.',
  reaction: 'Click Start, wait until the panel turns bright green, then click as fast as possible.',
  anagram: 'Unscramble the reversed word using the hint and press Check to extend your streak.',
  sudoku: 'Fill every empty cell with digits 1–6 so each row, column, and 2×3 block has unique digits.',
  tictactoe: 'Switch between Unbeatable Minimax AI, Casual AI, or 2 Players pass-and-play on the same device.',
  chess: 'Play full-rules 8×8 Chess against the tactical AI or 2 Players locally. Includes castling, en passant, and pawn promotion.',
  checkers: 'Play 8×8 Draughts with mandatory captures, multi-jump chains, and crowned Kings vs AI or 2 Players locally.',
  uno: 'Match cards by color or number, unleash +2 / Skip / Reverse / Wild +4, and hit Call UNO before emptying your hand.',
  snake: 'Use Arrow keys or buttons to guide the snake to red orbs without hitting walls or your tail.',
  simon: 'Watch and listen to the glowing sequence, then click the pads in the exact same order.',
  'binary-hunter': 'Toggle the 6 binary bit switches (32, 16, 8, 4, 2, 1) to sum to the target decimal.',
  trivia: 'Pick any topic and difficulty, then generate a fresh 5-question Gemini AI round.',
};

const WORDLE_WORDS = [
  'CRANE', 'SPARK', 'PRISM', 'ORBIT', 'SOLAR', 'DELTA', 'FLAME', 'SYNTH', 'VAULT', 'PIXEL',
  'ATLAS', 'BLAZE', 'CHIME', 'DRIFT', 'EMBER', 'FROST', 'GLIDE', 'HAVEN', 'INDEX', 'JOUST',
  'KNACK', 'LUCID', 'MIRTH', 'NOBLE', 'OASIS', 'PULSE', 'QUEST', 'RIDGE', 'STONE', 'TRACE',
  'ULTRA', 'VIGOR', 'WHIRL', 'XENON', 'YIELD', 'ZEBRA', 'AMBER', 'BISON', 'CREST', 'DUNE',
  'EPOCH', 'FLORA', 'GRACE', 'HARBOR', 'IVORY', 'JOKER', 'KARMA', 'LEMUR', 'MANGO', 'NEXUS',
  'OPTIC', 'PEARL', 'QUART', 'RAVEN', 'SCALE', 'TEMPO', 'UNIFY', 'VORTEX', 'WALTZ', 'CHESS',
  'BOARD', 'BRAIN', 'LOGIC', 'FRAME', 'GRAPH', 'LIGHT', 'SOUND', 'PLANT', 'OCEAN', 'RIVER',
  'CLOUD', 'STORM', 'SPARK', 'TIGER', 'EAGLE', 'SHARK', 'CORAL', 'PEARL', 'GLOBE', 'EARTH',
  'SPACE', 'COMET', 'SOLVE', 'CRAFT', 'WRITE', 'THINK', 'LEARN', 'STUDY',
].filter((w) => w.length === 5);

const QWERTY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];
const ANAGRAM_WORDS = [
  { word: 'SYNTHESIZER', hint: 'Electronic musical keyboard' },
  { word: 'LABYRINTH', hint: 'Intricate winding maze' },
  { word: 'ASTEROID', hint: 'Rocky body orbiting the Sun' },
  { word: 'ALGORITHM', hint: 'Step-by-step problem solving rule' },
  { word: 'GRAVITY', hint: 'Force keeping planets in orbit' },
];
const MEMORY_SYMBOLS = ['◈', '▲', '●', '★', '✦', '❖', '⬡', '⬢'];
const SUDOKU_PUZZLES = [
  {
    puzzle: [
      1, 0, 3, 0, 5, 6,
      0, 5, 0, 1, 2, 3,
      2, 1, 0, 5, 6, 4,
      5, 6, 4, 2, 0, 1,
      3, 2, 1, 6, 4, 0,
      6, 4, 5, 0, 1, 2,
    ],
    solution: [
      1, 4, 3, 2, 5, 6,
      4, 5, 6, 1, 2, 3,
      2, 1, 3, 5, 6, 4,
      5, 6, 4, 2, 3, 1,
      3, 2, 1, 6, 4, 5,
      6, 4, 5, 3, 1, 2,
    ],
  },
];

function useGameSound() {
  const [muted, setMuted] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);

  const playTone = (freq: number, duration = 0.08, type: OscillatorType = 'sine') => {
    if (muted || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!ctxRef.current) ctxRef.current = new AudioCtx();
      const ctx = ctxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.stop(ctx.currentTime + duration);
    } catch {
      // ignore audio autoplay block
    }
  };

  return { muted, setMuted, playTone };
}

function readHighScore(gameKey: string): number {
  try {
    const raw = localStorage.getItem(HIGH_SCORES_KEY);
    if (!raw) return 0;
    const map = JSON.parse(raw) as Record<string, number>;
    return Number(map[gameKey] ?? 0);
  } catch {
    return 0;
  }
}

function writeHighScore(gameKey: string, val: number, lowerIsBetter = false): number {
  try {
    const raw = localStorage.getItem(HIGH_SCORES_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    const prev = map[gameKey];
    const best = prev === undefined ? val : lowerIsBetter ? Math.min(prev, val) : Math.max(prev, val);
    map[gameKey] = best;
    localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(map));
    return best;
  } catch {
    return val;
  }
}

const SnakeCanvasRenderer: React.FC<{
  snake: Array<[number, number]>;
  snakeFood: [number, number];
  snakeDead: boolean;
  onMoveDir: (d: [number, number]) => void;
}> = ({ snake, snakeFood, snakeDead, onMoveDir }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const size = 300;
    const cell = size / 15;
    ctx.fillStyle = '#070B14';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 15; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cell);
      ctx.lineTo(size, i * cell);
      ctx.stroke();
    }

    // Glowing food orb
    const fx = (snakeFood[0] + 0.5) * cell;
    const fy = (snakeFood[1] + 0.5) * cell;
    const grad = ctx.createRadialGradient(fx, fy, 1, fx, fy, cell * 0.65);
    grad.addColorStop(0, '#fda4af');
    grad.addColorStop(0.5, '#f43f5e');
    grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(fx, fy, cell * 0.65, 0, Math.PI * 2);
    ctx.fill();

    // Snake segments
    snake.forEach(([sx, sy], idx) => {
      const isHead = idx === 0;
      ctx.fillStyle = snakeDead ? '#ef4444' : isHead ? '#67e8f9' : '#06b6d4';
      const pad = isHead ? 1 : 2;
      ctx.fillRect(sx * cell + pad, sy * cell + pad, cell - pad * 2, cell - pad * 2);
    });
  }, [snake, snakeFood, snakeDead]);

  return (
    <canvas
      ref={canvasRef}
      width={300}
      height={300}
      onPointerDown={(e) => {
        swipeStartRef.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const start = swipeStartRef.current;
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.hypot(dx, dy) > 18) {
          if (Math.abs(dx) > Math.abs(dy)) onMoveDir(dx > 0 ? [1, 0] : [-1, 0]);
          else onMoveDir(dy > 0 ? [0, 1] : [0, -1]);
        }
        swipeStartRef.current = null;
      }}
      className="w-[300px] h-[300px] mx-auto block rounded-xl border border-slate-800 shadow-xl touch-none"
    />
  );
};

export const GamesHubTool: React.FC<GamesHubToolProps> = ({
  preset = '2048',
  variant,
  cloudBestScore,
  onSaveCreation,
  onGameResult,
}) => {
  const isDark = variant === 'midnight';
  const { muted, setMuted, playTone } = useGameSound();
  const [showInstructions, setShowInstructions] = useState(false);
  const [recentBadge, setRecentBadge] = useState<string | null>(null);
  const [bestScore, setBestScore] = useState<number>(() => {
    const local = readHighScore(preset);
    if (typeof cloudBestScore === 'number' && cloudBestScore > 0) {
      return local > 0 ? Math.max(local, cloudBestScore) : cloudBestScore;
    }
    return local;
  });

  useEffect(() => {
    const local = readHighScore(preset);
    if (typeof cloudBestScore === 'number' && cloudBestScore > 0) {
      setBestScore(local > 0 ? Math.max(local, cloudBestScore) : cloudBestScore);
    } else {
      setBestScore(local);
    }
    setRecentBadge(null);
  }, [preset, cloudBestScore]);

  const recordScore = (
    val: number,
    lowerIsBetter = false,
    difficulty?: string,
    unlockedAchievement?: string
  ) => {
    const nextLocal = writeHighScore(preset, val, lowerIsBetter);
    const mergedBest =
      typeof cloudBestScore === 'number' && cloudBestScore > 0
        ? lowerIsBetter
          ? Math.min(nextLocal, cloudBestScore)
          : Math.max(nextLocal, cloudBestScore)
        : nextLocal;
    setBestScore(mergedBest);
    if (unlockedAchievement) {
      setRecentBadge(unlockedAchievement);
    }
    onGameResult?.({
      gameId: preset,
      score: val,
      lowerIsBetter,
      difficulty,
      unlockedAchievement,
    });
  };

  const instructionsText =
    GAME_INSTRUCTIONS[preset] ??
    'Interact with the board controls to play and set a high score.';

  // Shared UI header
  const SoundAndBestBar = ({ extra }: { extra?: React.ReactNode }) => (
    <div className="space-y-2">
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-mono">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            Best: <strong>{bestScore}</strong>
          </span>
          {extra}
          {recentBadge && (
            <span className="text-emerald-400 font-medium">Unlocked: {recentBadge}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-expanded={showInstructions}
            onClick={() => setShowInstructions((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg border cursor-pointer ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Rules
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg border cursor-pointer ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            {muted ? 'Muted' : 'SFX On'}
          </button>
        </div>
      </div>
      {showInstructions && (
        <div className={`rounded-xl border px-3.5 py-2.5 text-xs ${isDark ? 'bg-slate-900/70 border-slate-800 text-slate-300' : 'bg-stone-100 border-stone-200 text-stone-700'}`}>
          {instructionsText}
        </div>
      )}
    </div>
  );

  // 1. 2048
  const [board2048, setBoard2048] = useState<number[][]>(() => spawnTile2048(spawnTile2048(Array.from({ length: 4 }, () => [0, 0, 0, 0]))));
  const [score2048, setScore2048] = useState(0);
  const [history2048, setHistory2048] = useState<Array<{ board: number[][]; score: number }>>([]);

  function spawnTile2048(b: number[][]): number[][] {
    const empties: Array<[number, number]> = [];
    b.forEach((row, r) => row.forEach((v, c) => v === 0 && empties.push([r, c])));
    if (empties.length === 0) return b;
    const [r, c] = empties[Math.floor(Math.random() * empties.length)];
    const next = b.map((row) => [...row]);
    next[r][c] = Math.random() < 0.9 ? 2 : 4;
    return next;
  }

  const step2048 = (dir: Direction2048) => {
    const res = moveBoard2048(board2048, dir);
    if (!res.moved) return;
    setHistory2048((h) => [...h.slice(-14), { board: board2048.map((r) => [...r]), score: score2048 }]);
    const spawned = spawnTile2048(res.board);
    const nextScore = score2048 + res.gained;
    setBoard2048(spawned);
    setScore2048(nextScore);
    if (res.gained > 0) playTone(440 + Math.min(400, res.gained));
    else playTone(220, 0.04);
    const maxTile = Math.max(...spawned.flat());
    recordScore(nextScore, false, undefined, maxTile >= 256 ? '256 Tile Master' : undefined);
  };

  useEffect(() => {
    if (preset !== '2048') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); step2048('left'); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step2048('right'); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); step2048('up'); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); step2048('down'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // 2. Minesweeper
  const [mineDiff, setMineDiff] = useState<'easy' | 'medium' | 'hard'>('easy');
  const mineRows = mineDiff === 'easy' ? 7 : mineDiff === 'medium' ? 9 : 11;
  const mineCols = mineDiff === 'easy' ? 7 : mineDiff === 'medium' ? 9 : 11;
  const mineTotal = mineDiff === 'easy' ? 8 : mineDiff === 'medium' ? 15 : 22;
  const [mineBoard, setMineBoard] = useState<MineCell[]>(() => createMineBoard(7, 7, 8));
  const [mineStatus, setMineStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [mineSeconds, setMineSeconds] = useState(0);

  useEffect(() => {
    if (preset !== 'minesweeper' || mineStatus !== 'playing') return;
    const id = window.setInterval(() => setMineSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [preset, mineStatus]);

  const resetMines = (d: 'easy' | 'medium' | 'hard' = mineDiff) => {
    const sz = d === 'easy' ? 7 : d === 'medium' ? 9 : 11;
    const cnt = d === 'easy' ? 8 : d === 'medium' ? 15 : 22;
    setMineDiff(d);
    setMineBoard(createMineBoard(sz, sz, cnt));
    setMineStatus('playing');
    setMineSeconds(0);
  };

  // 3. Wordle
  const [wordTarget, setWordTarget] = useState(() => WORDLE_WORDS[Math.floor(Math.random() * WORDLE_WORDS.length)]);
  const [wordGuesses, setWordGuesses] = useState<string[]>([]);
  const [wordInput, setWordInput] = useState('');

  // 4. Memory Flip
  const [memoryCards, setMemoryCards] = useState<Array<{ sym: string; matched: boolean }>>(() =>
    [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS]
      .sort(() => Math.random() - 0.5)
      .map((sym) => ({ sym, matched: false }))
  );
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [memoryMoves, setMemoryMoves] = useState(0);

  // 5. Reaction Timer
  const [reactPhase, setReactPhase] = useState<'idle' | 'waiting' | 'go' | 'result'>('idle');
  const [reactMs, setReactMs] = useState<number | null>(null);
  const reactStartRef = useRef<number>(0);
  const reactTimerRef = useRef<number | null>(null);

  // 6. Anagram
  const [anagramIdx, setAnagramIdx] = useState(0);
  const [anagramGuess, setAnagramGuess] = useState('');
  const [anagramStreak, setAnagramStreak] = useState(0);
  const [anagramFeedback, setAnagramFeedback] = useState<string | null>(null);

  // 7. Sudoku 6x6
  const [sudokuGrid, setSudokuGrid] = useState<number[]>(() => [...SUDOKU_PUZZLES[0].puzzle]);
  const [sudokuMsg, setSudokuMsg] = useState<string | null>(null);

  // 9. Snake
  const [snake, setSnake] = useState<Array<[number, number]>>([[7, 7], [6, 7], [5, 7]]);
  const [snakeDir, setSnakeDir] = useState<[number, number]>([1, 0]);
  const [snakeFood, setSnakeFood] = useState<[number, number]>([11, 7]);
  const [snakePaused, setSnakePaused] = useState(true);
  const [snakeDead, setSnakeDead] = useState(false);
  const [snakeScore, setSnakeScore] = useState(0);

  useEffect(() => {
    if (preset !== 'snake' || snakePaused || snakeDead) return;
    const id = window.setInterval(() => {
      setSnake((prev) => {
        const head = prev[0];
        const nx = head[0] + snakeDir[0];
        const ny = head[1] + snakeDir[1];
        if (nx < 0 || nx >= 15 || ny < 0 || ny >= 15 || prev.some(([sx, sy]) => sx === nx && sy === ny)) {
          setSnakeDead(true);
          playTone(140, 0.2, 'sawtooth');
          return prev;
        }
        const ate = nx === snakeFood[0] && ny === snakeFood[1];
        const nextSnake: Array<[number, number]> = [[nx, ny], ...(ate ? prev : prev.slice(0, -1))];
        if (ate) {
          const ns = snakeScore + 10;
          setSnakeScore(ns);
          recordScore(ns);
          playTone(580, 0.08);
          setSnakeFood([Math.floor(Math.random() * 15), Math.floor(Math.random() * 15)]);
        }
        return nextSnake;
      });
    }, 150);
    return () => clearInterval(id);
  });

  useEffect(() => {
    if (preset !== 'snake') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' && snakeDir[1] !== 1) { e.preventDefault(); setSnakeDir([0, -1]); }
      else if (e.key === 'ArrowDown' && snakeDir[1] !== -1) { e.preventDefault(); setSnakeDir([0, 1]); }
      else if (e.key === 'ArrowLeft' && snakeDir[0] !== 1) { e.preventDefault(); setSnakeDir([-1, 0]); }
      else if (e.key === 'ArrowRight' && snakeDir[0] !== -1) { e.preventDefault(); setSnakeDir([1, 0]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preset, snakeDir]);

  // 10. Simon Synth
  const [simonSeq, setSimonSeq] = useState<number[]>([]);
  const [simonStep, setSimonStep] = useState(0);
  const [simonLit, setSimonLit] = useState<number | null>(null);
  const [simonMsg, setSimonMsg] = useState('Press Start Round to watch the sequence.');
  const simonFreqs = [261.6, 329.6, 392.0, 523.2];

  const playSimonSequence = (seq: number[]) => {
    seq.forEach((pad, idx) => {
      setTimeout(() => {
        setSimonLit(pad);
        playTone(simonFreqs[pad], 0.22);
        setTimeout(() => setSimonLit(null), 260);
      }, idx * 450);
    });
  };

  // 11. Binary Signal Hunter
  const [binTarget, setBinTarget] = useState(() => Math.floor(Math.random() * 63) + 1);
  const [binBits, setBinBits] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [binScore, setBinScore] = useState(0);
  const binValue = binBits.reduce((acc, b, idx) => acc + b * (1 << (5 - idx)), 0);

  // 12. AI Trivia Showdown (1P–4P Party Mode)
  const [triviaTopic, setTriviaTopic] = useState('Science, Space & Pop Culture');
  const [triviaDiff, setTriviaDiff] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [triviaPlayers, setTriviaPlayers] = useState<1 | 2 | 3 | 4>(2);
  const [triviaScores, setTriviaScores] = useState<number[]>([0, 0, 0, 0]);
  const [triviaQuestions, setTriviaQuestions] = useState<Array<{ question: string; options: string[]; correctIndex: number; explanation: string }>>([]);
  const [triviaIdx, setTriviaIdx] = useState(0);
  const [triviaScore, setTriviaScore] = useState(0);
  const [triviaPicked, setTriviaPicked] = useState<number | null>(null);
  const [triviaLoading, setTriviaLoading] = useState(false);
  const [triviaError, setTriviaError] = useState<string | null>(null);

  const loadTrivia = async () => {
    setTriviaLoading(true);
    setTriviaError(null);
    setTriviaIdx(0);
    setTriviaScore(0);
    setTriviaScores([0, 0, 0, 0]);
    setTriviaPicked(null);
    try {
      const res = await fetch('/api/ai/trivia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: triviaTopic, difficulty: triviaDiff }),
      });
      const data = (await res.json()) as { questions?: typeof triviaQuestions; error?: string };
      if (!res.ok || !data.questions?.length) throw new Error(data.error || 'Could not generate trivia.');
      setTriviaQuestions(data.questions);
    } catch (err) {
      setTriviaError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setTriviaLoading(false);
    }
  };

  const btnCls = `px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
    isDark ? 'bg-slate-900 border-slate-800 text-slate-200 hover:border-cyan-400' : 'bg-white border-stone-200 text-stone-800 hover:border-rose-400'
  }`;

  if (preset === '2048') {
    return (
      <div className="space-y-4">
        <SoundAndBestBar extra={<span className="font-mono">Score: <strong>{score2048}</strong></span>} />
        <div className="grid grid-cols-4 gap-2.5 max-w-xs mx-auto p-3.5 rounded-2xl bg-[#0D1322] border border-slate-700/80 shadow-xl">
          {board2048.flat().map((v, i) => (
            <div
              key={i}
              className={`aspect-square rounded-xl flex items-center justify-center font-mono text-lg font-bold transition-transform ${
                v === 0
                  ? 'bg-slate-800/50 text-transparent'
                  : v >= 512
                    ? 'bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 shadow-md'
                    : v >= 128
                      ? 'bg-gradient-to-br from-cyan-400 to-indigo-400 text-slate-950 shadow-sm'
                      : v >= 32
                        ? 'bg-gradient-to-br from-amber-400 to-rose-500 text-slate-950'
                        : v >= 8
                          ? 'bg-amber-500/85 text-slate-950'
                          : 'bg-slate-700 text-white'
              }`}
            >
              {v || '.'}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {(['up', 'left', 'down', 'right'] as Direction2048[]).map((d) => (
            <button key={d} type="button" onClick={() => step2048(d)} className={`${btnCls} capitalize`}>
              {d}
            </button>
          ))}
          <button
            type="button"
            disabled={history2048.length === 0}
            onClick={() => {
              const prev = history2048[history2048.length - 1];
              if (!prev) return;
              setHistory2048((h) => h.slice(0, -1));
              setBoard2048(prev.board);
              setScore2048(prev.score);
            }}
            className={`${btnCls} disabled:opacity-40`}
          >
            Undo
          </button>
          <button
            type="button"
            onClick={() => {
              setBoard2048(spawnTile2048(spawnTile2048(Array.from({ length: 4 }, () => [0, 0, 0, 0]))));
              setScore2048(0);
              setHistory2048([]);
            }}
            className={btnCls}
          >
            <RotateCcw className="w-3.5 h-3.5 inline mr-1" />
            Restart
          </button>
        </div>
      </div>
    );
  }

  if (preset === 'minesweeper') {
    return (
      <div className="space-y-4">
        <SoundAndBestBar
          extra={
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800/40">⏱ {mineSeconds}s</span>
              {(['easy', 'medium', 'hard'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => resetMines(d)}
                  className={`${btnCls} capitalize ${mineDiff === d ? (isDark ? 'border-cyan-400 text-cyan-300' : 'border-rose-500 text-rose-700') : ''}`}
                >
                  {d}
                </button>
              ))}
              <button type="button" onClick={() => resetMines()} className={btnCls}>
                New Board
              </button>
            </div>
          }
        />
        <div
          className="grid gap-1 max-w-md mx-auto"
          style={{ gridTemplateColumns: `repeat(${mineCols}, minmax(0, 1fr))` }}
        >
          {mineBoard.map((cell, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (mineStatus !== 'playing') return;
                if (cell.isMine) {
                  setMineBoard(mineBoard.map((c) => ({ ...c, revealed: c.isMine ? true : c.revealed })));
                  setMineStatus('lost');
                  playTone(130, 0.25, 'sawtooth');
                } else {
                  const next = revealMineCell(mineBoard, mineRows, mineCols, idx);
                  setMineBoard(next);
                  playTone(460, 0.05);
                  const unrevealedSafe = next.filter((c) => !c.isMine && !c.revealed).length;
                  if (unrevealedSafe === 0) {
                    setMineStatus('won');
                    recordScore(mineTotal, false, mineDiff, mineDiff === 'hard' ? 'Bomb Squad Legend' : mineDiff === 'medium' ? 'Sweep Veteran' : 'Clean Sweep');
                  }
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                if (mineStatus !== 'playing' || cell.revealed) return;
                setMineBoard(mineBoard.map((c, i) => (i === idx ? { ...c, flagged: !c.flagged } : c)));
              }}
              className={`aspect-square rounded border text-xs font-mono font-bold cursor-pointer ${
                cell.revealed
                  ? cell.isMine
                    ? 'bg-red-600 text-white border-red-500'
                    : isDark
                      ? 'bg-slate-800 border-slate-700 text-cyan-300'
                      : 'bg-stone-200 border-stone-300 text-stone-900'
                  : isDark
                    ? 'bg-slate-900 border-slate-700 hover:bg-slate-800'
                    : 'bg-white border-stone-300 hover:bg-stone-100'
              }`}
            >
              {cell.revealed ? (cell.isMine ? '*' : cell.adjacent || '') : cell.flagged ? '⚑' : ''}
            </button>
          ))}
        </div>
        <p className="text-center text-xs opacity-80">
          {mineStatus === 'won'
            ? `Board cleared in ${mineSeconds}s!`
            : mineStatus === 'lost'
              ? 'Boom! Hit a mine. Click New Board to try again.'
              : 'Left-click to reveal, right-click to flag.'}
        </p>
      </div>
    );
  }

  if (preset === 'wordle') {
    const won = wordGuesses.includes(wordTarget);
    const lost = wordGuesses.length >= 6 && !won;
    const keyStates: Record<string, 'correct' | 'present' | 'absent'> = {};
    for (const g of wordGuesses) {
      const fb = evaluateWordleGuess(g, wordTarget);
      g.split('').forEach((ch, idx) => {
        const prev = keyStates[ch];
        if (fb[idx] === 'correct') keyStates[ch] = 'correct';
        else if (fb[idx] === 'present' && prev !== 'correct') keyStates[ch] = 'present';
        else if (!prev) keyStates[ch] = 'absent';
      });
    }
    const submitWordGuess = () => {
      const clean = wordInput.trim().toUpperCase();
      if (clean.length !== 5 || won || lost) return;
      const next = [...wordGuesses, clean];
      setWordGuesses(next);
      setWordInput('');
      if (clean === wordTarget) {
        playTone(620, 0.15);
        recordScore(7 - next.length, false, undefined, next.length <= 3 ? 'Word Sharpshooter' : 'Word Solver');
      }
    };
    return (
      <div className="space-y-4">
        <SoundAndBestBar extra={<span>Attempts: {wordGuesses.length}/6 · Bank: {WORDLE_WORDS.length} words</span>} />
        <div className="space-y-1.5 max-w-xs mx-auto">
          {Array.from({ length: 6 }, (_, row) => {
            const guess = wordGuesses[row] ?? (row === wordGuesses.length ? wordInput : '');
            const isSubmitted = row < wordGuesses.length;
            const fb = isSubmitted && guess ? evaluateWordleGuess(guess, wordTarget) : [];
            return (
              <div key={row} className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: 5 }, (_, col) => (
                  <div
                    key={col}
                    className={`aspect-square rounded-lg border flex items-center justify-center font-mono font-bold text-base ${
                      fb[col] === 'correct'
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : fb[col] === 'present'
                          ? 'bg-amber-500 border-amber-400 text-slate-950'
                          : fb[col] === 'absent'
                            ? 'bg-slate-700 border-slate-600 text-slate-300'
                            : isDark
                              ? 'bg-slate-900 border-slate-800'
                              : 'bg-white border-stone-300'
                    }`}
                  >
                    {guess[col] ?? ''}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        {!won && !lost ? (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitWordGuess();
              }}
              className="flex justify-center gap-2"
            >
              <input
                type="text"
                maxLength={5}
                value={wordInput}
                onChange={(e) => setWordInput(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())}
                placeholder="5-letter word..."
                className={`px-3 py-2 text-sm font-mono uppercase rounded-lg border ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'
                }`}
              />
              <button type="submit" disabled={wordInput.trim().length !== 5} className={btnCls}>
                Guess
              </button>
            </form>
            <div className="space-y-1.5 max-w-md mx-auto">
              {QWERTY_ROWS.map((rowKeys, rIdx) => (
                <div key={rIdx} className="flex justify-center gap-1">
                  {rowKeys.map((k) => {
                    const st = keyStates[k];
                    const cls =
                      st === 'correct'
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : st === 'present'
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : st === 'absent'
                            ? 'bg-slate-800 text-slate-500 border-slate-700'
                            : isDark
                              ? 'bg-slate-900 text-slate-200 border-slate-700 hover:border-cyan-400'
                              : 'bg-white text-stone-800 border-stone-300 hover:border-rose-400';
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          if (k === 'ENTER') submitWordGuess();
                          else if (k === 'BACK') setWordInput((w) => w.slice(0, -1));
                          else if (wordInput.length < 5) setWordInput((w) => w + k);
                        }}
                        className={`px-2 sm:px-2.5 py-2 text-[11px] font-mono font-bold rounded border cursor-pointer ${cls}`}
                      >
                        {k === 'BACK' ? '⌫' : k}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center space-y-2 text-xs">
            <p className="font-semibold">
              {won ? `Solved in ${wordGuesses.length} guesses!` : `Answer was ${wordTarget}`}
            </p>
            <button
              type="button"
              onClick={() => {
                setWordTarget(WORDLE_WORDS[Math.floor(Math.random() * WORDLE_WORDS.length)]);
                setWordGuesses([]);
                setWordInput('');
              }}
              className={btnCls}
            >
              Play New Word
            </button>
          </div>
        )}
      </div>
    );
  }

  if (preset === 'memory') {
    const allMatched = memoryCards.every((c) => c.matched);
    return (
      <div className="space-y-4">
        <SoundAndBestBar extra={<span className="font-mono">Moves: {memoryMoves}</span>} />
        <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto">
          {memoryCards.map((card, i) => {
            const open = card.matched || flippedIndices.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  if (open || flippedIndices.length >= 2) return;
                  playTone(360, 0.05);
                  const next = [...flippedIndices, i];
                  setFlippedIndices(next);
                  if (next.length === 2) {
                    const moves = memoryMoves + 1;
                    setMemoryMoves(moves);
                    const [a, b] = next;
                    if (memoryCards[a].sym === memoryCards[b].sym) {
                      playTone(540, 0.12);
                      const updated = memoryCards.map((c, idx) => (idx === a || idx === b ? { ...c, matched: true } : c));
                      setMemoryCards(updated);
                      setFlippedIndices([]);
                      if (updated.every((c) => c.matched)) recordScore(moves, true);
                    } else {
                      setTimeout(() => setFlippedIndices([]), 650);
                    }
                  }
                }}
                className={`aspect-square rounded-xl border text-2xl flex items-center justify-center cursor-pointer transition-colors ${
                  card.matched
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : open
                      ? isDark
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
                        : 'bg-rose-50 border-rose-500 text-rose-700'
                      : isDark
                        ? 'bg-slate-900 border-slate-800 text-slate-600'
                        : 'bg-white border-stone-300 text-stone-400'
                }`}
              >
                {open ? card.sym : '?'}
              </button>
            );
          })}
        </div>
        <div className="text-center">
          {allMatched && <p className="text-xs font-semibold mb-2">Matched all pairs in {memoryMoves} moves!</p>}
          <button
            type="button"
            onClick={() => {
              setMemoryCards([...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].sort(() => Math.random() - 0.5).map((sym) => ({ sym, matched: false })));
              setFlippedIndices([]);
              setMemoryMoves(0);
            }}
            className={btnCls}
          >
            Shuffle Deck
          </button>
        </div>
      </div>
    );
  }

  if (preset === 'reaction') {
    return (
      <div className="space-y-4">
        <SoundAndBestBar extra={<span>Lower ms is better</span>} />
        <button
          type="button"
          onClick={() => {
            if (reactPhase === 'idle' || reactPhase === 'result') {
              setReactPhase('waiting');
              setReactMs(null);
              reactTimerRef.current = window.setTimeout(() => {
                reactStartRef.current = performance.now();
                setReactPhase('go');
                playTone(720, 0.08);
              }, 1200 + Math.random() * 2000);
            } else if (reactPhase === 'waiting') {
              if (reactTimerRef.current) clearTimeout(reactTimerRef.current);
              setReactPhase('idle');
              setReactMs(-1);
            } else if (reactPhase === 'go') {
              const elapsed = Math.round(performance.now() - reactStartRef.current);
              setReactMs(elapsed);
              setReactPhase('result');
              recordScore(elapsed, true, undefined, elapsed <= 250 ? 'Lightning Reflexes' : undefined);
              playTone(540, 0.1);
            }
          }}
          className={`w-full h-56 rounded-2xl border text-lg font-display font-bold cursor-pointer transition-colors ${
            reactPhase === 'go'
              ? 'bg-emerald-500 border-emerald-400 text-slate-950'
              : reactPhase === 'waiting'
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : isDark
                  ? 'bg-[#0B0D12] border-slate-800 text-white'
                  : 'bg-stone-100 border-stone-300 text-stone-900'
          }`}
        >
          {reactPhase === 'idle'
            ? reactMs === -1
              ? 'Too soon! Click to retry.'
              : 'Click to Start Reflex Test'
            : reactPhase === 'waiting'
              ? 'Wait for green...'
              : reactPhase === 'go'
                ? 'CLICK NOW!'
                : `${reactMs} ms — Click to go again`}
        </button>
      </div>
    );
  }

  if (preset === 'anagram') {
    const current = ANAGRAM_WORDS[anagramIdx % ANAGRAM_WORDS.length];
    const scrambled = current.word.split('').reverse().join('');
    return (
      <div className="space-y-4">
        <SoundAndBestBar extra={<span className="font-mono">Streak: {anagramStreak}</span>} />
        <div className={`rounded-xl border p-6 text-center space-y-3 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
          <div className="text-2xl font-mono font-bold tracking-[0.25em]">{scrambled}</div>
          <p className="text-xs opacity-75">Hint: {current.hint}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (anagramGuess.trim().toUpperCase() === current.word) {
                const ns = anagramStreak + 1;
                setAnagramStreak(ns);
                recordScore(ns);
                setAnagramFeedback('Correct! Moving to next word.');
                setAnagramGuess('');
                setAnagramIdx((i) => i + 1);
                playTone(600, 0.1);
              } else {
                setAnagramFeedback('Not quite — try rearranging again.');
                playTone(200, 0.1);
              }
            }}
            className="flex justify-center gap-2 pt-2"
          >
            <input
              type="text"
              value={anagramGuess}
              onChange={(e) => setAnagramGuess(e.target.value.toUpperCase())}
              placeholder="Unscrambled word..."
              className={`px-3 py-2 text-sm font-mono uppercase rounded-lg border ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'
              }`}
            />
            <button type="submit" className={btnCls}>Check</button>
          </form>
          {anagramFeedback && <p className="text-xs">{anagramFeedback}</p>}
        </div>
      </div>
    );
  }

  if (preset === 'sudoku') {
    const fixed = SUDOKU_PUZZLES[0].puzzle;
    return (
      <div className="space-y-4">
        <SoundAndBestBar />
        <div className="grid grid-cols-6 gap-1 max-w-xs mx-auto">
          {sudokuGrid.map((val, i) => {
            const isFixed = fixed[i] !== 0;
            return (
              <input
                key={i}
                type="text"
                maxLength={1}
                readOnly={isFixed}
                value={val === 0 ? '' : String(val)}
                onChange={(e) => {
                  const n = Number(e.target.value.replace(/[^1-6]/g, '')) || 0;
                  setSudokuGrid((prev) => prev.map((x, idx) => (idx === i ? n : x)));
                }}
                className={`aspect-square text-center font-mono text-sm font-bold rounded border ${
                  isFixed
                    ? isDark
                      ? 'bg-slate-800 border-slate-700 text-cyan-300'
                      : 'bg-stone-200 border-stone-300 text-stone-900'
                    : isDark
                      ? 'bg-slate-950 border-slate-800 text-white'
                      : 'bg-white border-stone-300 text-rose-700'
                }`}
              />
            );
          })}
        </div>
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              const solved = sudokuGrid.every((v, idx) => v === SUDOKU_PUZZLES[0].solution[idx]);
              setSudokuMsg(solved ? 'Sudoku 6×6 solved cleanly!' : 'Some cells do not match yet.');
              if (solved) recordScore(1);
            }}
            className={btnCls}
          >
            Validate Board
          </button>
          <button
            type="button"
            onClick={() => {
              setSudokuGrid([...SUDOKU_PUZZLES[0].puzzle]);
              setSudokuMsg(null);
            }}
            className={btnCls}
          >
            Reset
          </button>
        </div>
        {sudokuMsg && <p className="text-center text-xs">{sudokuMsg}</p>}
      </div>
    );
  }

  if (preset === 'tictactoe') {
    return (
      <TicTacToeArena
        variant={variant}
        playTone={playTone}
        recordScore={recordScore}
        SoundAndBestBar={SoundAndBestBar}
      />
    );
  }

  if (preset === 'chess') {
    return (
      <ChessStudioArena
        variant={variant}
        playTone={playTone}
        recordScore={recordScore}
        SoundAndBestBar={SoundAndBestBar}
      />
    );
  }

  if (preset === 'checkers') {
    return (
      <CheckersArena
        variant={variant}
        playTone={playTone}
        recordScore={recordScore}
        SoundAndBestBar={SoundAndBestBar}
      />
    );
  }

  if (preset === 'uno') {
    return (
      <UnoArena
        variant={variant}
        playTone={playTone}
        recordScore={recordScore}
        SoundAndBestBar={SoundAndBestBar}
      />
    );
  }

  if (preset === 'snake') {
    return (
      <div className="space-y-4">
        <SoundAndBestBar extra={<span className="font-mono">Score: <strong>{snakeScore}</strong></span>} />
        <SnakeCanvasRenderer
          snake={snake}
          snakeFood={snakeFood}
          snakeDead={snakeDead}
          onMoveDir={(d) => setSnakeDir(d)}
        />
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setSnakePaused((p) => !p)} className={btnCls}>
            {snakePaused ? <Play className="w-3.5 h-3.5 inline mr-1" /> : <Pause className="w-3.5 h-3.5 inline mr-1" />}
            {snakePaused ? 'Start' : 'Pause'}
          </button>
          <button type="button" onClick={() => snakeDir[1] !== 1 && setSnakeDir([0, -1])} className={btnCls}>Up</button>
          <button type="button" onClick={() => snakeDir[0] !== 1 && setSnakeDir([-1, 0])} className={btnCls}>Left</button>
          <button type="button" onClick={() => snakeDir[1] !== -1 && setSnakeDir([0, 1])} className={btnCls}>Down</button>
          <button type="button" onClick={() => snakeDir[0] !== -1 && setSnakeDir([1, 0])} className={btnCls}>Right</button>
          <button
            type="button"
            onClick={() => {
              setSnake([[7, 7], [6, 7], [5, 7]]);
              setSnakeDir([1, 0]);
              setSnakeDead(false);
              setSnakeScore(0);
              setSnakePaused(false);
            }}
            className={btnCls}
          >
            Reset
          </button>
        </div>
        {snakeDead && <p className="text-center text-xs text-red-400">Collision! Press Reset to play again.</p>}
      </div>
    );
  }

  if (preset === 'simon') {
    const padColors = ['bg-emerald-500', 'bg-rose-500', 'bg-amber-400', 'bg-cyan-500'];
    return (
      <div className="space-y-4">
        <SoundAndBestBar extra={<span className="font-mono">Round: {simonSeq.length}</span>} />
        <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
          {[0, 1, 2, 3].map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (simonSeq.length === 0) return;
                playTone(simonFreqs[idx], 0.16);
                setSimonLit(idx);
                setTimeout(() => setSimonLit(null), 180);
                if (simonSeq[simonStep] === idx) {
                  if (simonStep + 1 === simonSeq.length) {
                    recordScore(simonSeq.length, false, undefined, simonSeq.length >= 5 ? 'Synth Virtuoso' : undefined);
                    const next = [...simonSeq, Math.floor(Math.random() * 4)];
                    setSimonSeq(next);
                    setSimonStep(0);
                    setSimonMsg(`Nice! Watch round ${next.length}...`);
                    setTimeout(() => playSimonSequence(next), 450);
                  } else {
                    setSimonStep((s) => s + 1);
                  }
                } else {
                  setSimonMsg(`Missed at round ${simonSeq.length}! Click Start Round to restart.`);
                  setSimonSeq([]);
                  setSimonStep(0);
                  playTone(140, 0.25, 'sawtooth');
                }
              }}
              className={`h-24 rounded-2xl border transition-all cursor-pointer ${padColors[idx]} ${
                simonLit === idx ? 'opacity-100 scale-95 ring-4 ring-white' : 'opacity-70 hover:opacity-90'
              }`}
              aria-label={`Synth Pad ${idx + 1}`}
            />
          ))}
        </div>
        <div className="text-center space-y-2 text-xs">
          <p>{simonMsg}</p>
          <button
            type="button"
            onClick={() => {
              const first = [Math.floor(Math.random() * 4)];
              setSimonSeq(first);
              setSimonStep(0);
              setSimonMsg('Repeat the pattern!');
              playSimonSequence(first);
            }}
            className={btnCls}
          >
            Start Round
          </button>
        </div>
      </div>
    );
  }

  if (preset === 'binary-hunter') {
    const matched = binValue === binTarget;
    return (
      <div className="space-y-4">
        <SoundAndBestBar extra={<span className="font-mono">Cleared: {binScore}</span>} />
        <div className={`rounded-xl border p-6 text-center space-y-4 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
          <div className="text-xs opacity-75">Flip the 6-bit switches to match target decimal:</div>
          <div className="text-4xl font-mono font-bold">{binTarget}</div>
          <div className="flex justify-center gap-2">
            {binBits.map((b, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  const next = binBits.map((x, idx) => (idx === i ? (x ? 0 : 1) : x));
                  setBinBits(next);
                  playTone(b ? 280 : 480, 0.06);
                }}
                className={`w-12 h-14 rounded-lg border font-mono text-base font-bold cursor-pointer ${
                  b ? 'bg-cyan-500 text-slate-950 border-cyan-400' : isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-stone-300'
                }`}
              >
                <div>{b}</div>
                <div className="text-[10px] opacity-70">{1 << (5 - i)}</div>
              </button>
            ))}
          </div>
          <div className="text-xs font-mono">Current Value: {binValue}</div>
          {matched && (
            <button
              type="button"
              onClick={() => {
                const ns = binScore + 1;
                setBinScore(ns);
                recordScore(ns);
                setBinTarget(Math.floor(Math.random() * 63) + 1);
                setBinBits([0, 0, 0, 0, 0, 0]);
                playTone(640, 0.12);
              }}
              className={btnCls}
            >
              Exact Match! Next Number
            </button>
          )}
        </div>
      </div>
    );
  }

  // Default: AI Trivia Showdown ('trivia')
  const curQ = triviaQuestions[triviaIdx];
  const activeTriviaSeat = triviaIdx % triviaPlayers;
  return (
    <div className="space-y-4">
      <SoundAndBestBar
        extra={
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span>Party:</span>
            {Array.from({ length: triviaPlayers }).map((_, idx) => (
              <span
                key={idx}
                className={`px-2 py-0.5 rounded ${
                  idx === activeTriviaSeat ? 'bg-cyan-500/25 text-cyan-300 font-bold' : 'opacity-75'
                }`}
              >
                P{idx + 1}: {triviaScores[idx]}
              </span>
            ))}
          </div>
        }
      />
      <div className="flex flex-wrap items-end gap-2">
        <input
          type="text"
          value={triviaTopic}
          onChange={(e) => setTriviaTopic(e.target.value)}
          placeholder="Trivia topic..."
          className={`flex-1 min-w-[200px] px-3 py-2 text-sm rounded-lg border ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'
          }`}
        />
        <select
          value={triviaPlayers}
          onChange={(e) => setTriviaPlayers(Number(e.target.value) as 1 | 2 | 3 | 4)}
          className={`px-3 py-2 text-sm rounded-lg border ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'
          }`}
        >
          <option value={1}>1 Player</option>
          <option value={2}>2 Players (Local)</option>
          <option value={3}>3 Players (Party)</option>
          <option value={4}>4 Players (Party)</option>
        </select>
        <select
          value={triviaDiff}
          onChange={(e) => setTriviaDiff(e.target.value as 'Easy' | 'Medium' | 'Hard')}
          className={`px-3 py-2 text-sm rounded-lg border ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-300'
          }`}
        >
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>
        <button type="button" disabled={triviaLoading} onClick={loadTrivia} className={btnCls}>
          <Sparkles className="w-3.5 h-3.5 inline mr-1" />
          {triviaLoading ? 'Generating...' : 'New 5-Question Round'}
        </button>
      </div>

      {triviaError && (
        <div role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          {triviaError}
        </div>
      )}

      {curQ ? (
        <div className={`rounded-xl border p-5 space-y-4 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
          <div className="flex items-center justify-between text-xs">
            <span className="opacity-70">
              Question {triviaIdx + 1} of {triviaQuestions.length}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg bg-cyan-500/20 text-cyan-300 font-bold">
              Player {activeTriviaSeat + 1}&apos;s Turn
            </span>
          </div>
          <h3 className="text-base font-semibold">{curQ.question}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {curQ.options.map((opt, idx) => {
              const picked = triviaPicked === idx;
              const correct = idx === curQ.correctIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={triviaPicked !== null}
                  onClick={() => {
                    setTriviaPicked(idx);
                    if (correct) {
                      const ns = triviaScore + 1;
                      setTriviaScore(ns);
                      setTriviaScores((prev) => prev.map((s, si) => (si === activeTriviaSeat ? s + 1 : s)));
                      recordScore(ns);
                      playTone(580, 0.12);
                    } else {
                      playTone(180, 0.15);
                    }
                  }}
                  className={`text-left p-3 rounded-lg border text-xs cursor-pointer ${
                    triviaPicked !== null
                      ? correct
                        ? 'bg-emerald-500/20 border-emerald-400'
                        : picked
                          ? 'bg-red-500/20 border-red-400'
                          : isDark
                            ? 'bg-slate-900 border-slate-800 opacity-60'
                            : 'bg-white border-stone-200 opacity-60'
                      : isDark
                        ? 'bg-slate-900 border-slate-800 hover:border-cyan-400'
                        : 'bg-white border-stone-200 hover:border-rose-400'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {triviaPicked !== null && (
            <div className="space-y-2 text-xs">
              <p className="opacity-85">{curQ.explanation}</p>
              {triviaIdx + 1 < triviaQuestions.length ? (
                <button
                  type="button"
                  onClick={() => {
                    setTriviaIdx((i) => i + 1);
                    setTriviaPicked(null);
                  }}
                  className={btnCls}
                >
                  Next Question
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">
                    Final: {Array.from({ length: triviaPlayers }).map((_, idx) => `P${idx + 1}: ${triviaScores[idx]}`).join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSaveCreation(`Trivia (${triviaTopic})`, `Scored ${triviaScore}/${triviaQuestions.length} on ${triviaDiff}`)}
                    className={btnCls}
                  >
                    Save Score
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className={`rounded-xl border p-6 text-center text-xs ${isDark ? 'bg-[#0B0D12] border-slate-800 text-slate-400' : 'bg-stone-50 border-stone-200 text-stone-600'}`}>
          Pick a topic, select 1–4 players, and click “New 5-Question Round” to challenge Gemini AI.
        </div>
      )}
    </div>
  );
};
