import React, { useEffect, useId, useMemo, useState } from 'react';
import { Bot, Crown, Eye, Lightbulb, RotateCcw, Sparkles, Undo2, Users } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';
import {
  CHESS_BOT_PRESETS,
  applyCheckersMove,
  applyChessMove,
  canPlayUnoCard,
  checkTicTacToeWinner,
  createCheckersState,
  createChessState,
  createUnoState,
  drawUnoCard,
  evaluateChessPosition,
  findKingSquare,
  getLegalCheckersMoves,
  getLegalChessMoves,
  getTicTacToeWinLine,
  pickAiCheckersMove,
  pickAiChessMoveWithElo,
  pickAiUnoMove,
  pickCasualTicTacToeMove,
  pickMinimaxMove,
  playUnoCard,
  type CheckersMove,
  type CheckersState,
  type ChessMove,
  type ChessPiece,
  type ChessPieceType,
  type ChessState,
  type UnoCard,
  type UnoColor,
  type UnoState,
} from '../../utils/gameLogic';

interface SharedBoardProps {
  variant: VariantId;
  playTone: (freq: number, duration?: number, type?: OscillatorType) => void;
  recordScore: (val: number, lowerIsBetter?: boolean, difficulty?: string, unlockedAchievement?: string) => void;
  SoundAndBestBar: React.FC<{ extra?: React.ReactNode }>;
}

type ChessPieceStyleId = 'ivory-ebony' | 'walnut-cream' | 'slate-pearl' | 'gold-obsidian' | 'high-contrast';

const CHESS_PIECE_STYLE_KEY = 'melord_chess_piece_style_v1';

const CHESS_PIECE_STYLES: Record<
  ChessPieceStyleId,
  {
    label: string;
    white: [string, string, string];
    whiteRim: [string, string, string];
    whiteStroke: string;
    whiteDetail: string;
    black: [string, string, string];
    blackRim: [string, string, string];
    blackStroke: string;
    blackDetail: string;
  }
> = {
  'ivory-ebony': {
    label: 'Ivory & Ebony',
    white: ['#FFFFFF', '#F5EFE4', '#CAB89E'],
    whiteRim: ['#D6C7B2', '#FFFDF8', '#B8A389'],
    whiteStroke: '#292524',
    whiteDetail: '#B45309',
    black: ['#4A4D55', '#1F2024', '#08080A'],
    blackRim: ['#18181B', '#3F3F46', '#050507'],
    blackStroke: '#020204',
    blackDetail: '#F97316',
  },
  'walnut-cream': {
    label: 'Walnut & Cream',
    white: ['#FFFBEB', '#FDE68A', '#D6B97A'],
    whiteRim: ['#E5CC94', '#FFFDF2', '#C2A05E'],
    whiteStroke: '#451A03',
    whiteDetail: '#92400E',
    black: ['#7C4A2D', '#4A2815', '#231107'],
    blackRim: ['#3B1F0F', '#6B3E24', '#1A0C04'],
    blackStroke: '#140803',
    blackDetail: '#FBBF24',
  },
  'slate-pearl': {
    label: 'Neo Slate & Pearl',
    white: ['#F8FAFC', '#E2E8F0', '#94A3B8'],
    whiteRim: ['#CBD5E1', '#FFFFFF', '#64748B'],
    whiteStroke: '#0F172A',
    whiteDetail: '#334155',
    black: ['#52525B', '#27272A', '#09090B'],
    blackRim: ['#18181B', '#3F3F46', '#050507'],
    blackStroke: '#09090B',
    blackDetail: '#D4D4D8',
  },
  'gold-obsidian': {
    label: 'Gold & Obsidian',
    white: ['#FEF08A', '#F59E0B', '#B45309'],
    whiteRim: ['#FBBF24', '#FEF9C3', '#92400E'],
    whiteStroke: '#451A03',
    whiteDetail: '#78350F',
    black: ['#3F3F46', '#18181B', '#050507'],
    blackRim: ['#09090B', '#27272A', '#000000'],
    blackStroke: '#F59E0B',
    blackDetail: '#FB923C',
  },
  'high-contrast': {
    label: 'High Contrast',
    white: ['#FFFFFF', '#F5F5F4', '#E7E5E4'],
    whiteRim: ['#D6D3D1', '#FFFFFF', '#A8A29E'],
    whiteStroke: '#000000',
    whiteDetail: '#000000',
    black: ['#171717', '#0A0A0A', '#000000'],
    blackRim: ['#262626', '#404040', '#000000'],
    blackStroke: '#FFFFFF',
    blackDetail: '#F97316',
  },
};

const ChessPieceSvg: React.FC<{ piece: ChessPiece; pieceStyle?: ChessPieceStyleId }> = ({
  piece,
  pieceStyle = 'ivory-ebony',
}) => {
  const uid = useId().replace(/:/g, '');
  const palette = CHESS_PIECE_STYLES[pieceStyle] ?? CHESS_PIECE_STYLES['ivory-ebony'];
  const isWhite = piece.color === 'w';
  const gradId = `${uid}-${isWhite ? 'w' : 'b'}`;
  const rimGradId = `${uid}-${isWhite ? 'wr' : 'br'}`;
  const fill = `url(#${gradId})`;
  const rimFill = `url(#${rimGradId})`;
  const stroke = isWhite ? palette.whiteStroke : palette.blackStroke;
  const detail = isWhite ? palette.whiteDetail : palette.blackDetail;
  const highlight = isWhite ? 'rgba(255,255,255,0.78)' : 'rgba(255,255,255,0.22)';
  const stops = isWhite ? palette.white : palette.black;
  const rimStops = isWhite ? palette.whiteRim : palette.blackRim;

  const defs = (
    <defs>
      <linearGradient id={gradId} x1="15%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stopColor={stops[0]} />
        <stop offset="48%" stopColor={stops[1]} />
        <stop offset="100%" stopColor={stops[2]} />
      </linearGradient>
      <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={rimStops[0]} />
        <stop offset="50%" stopColor={rimStops[1]} />
        <stop offset="100%" stopColor={rimStops[2]} />
      </linearGradient>
    </defs>
  );

  switch (piece.type) {
    case 'p':
      return (
        <svg viewBox="0 0 44 44" className="w-[82%] h-[82%] drop-shadow-[0_3px_4px_rgba(0,0,0,0.48)]" aria-hidden="true">
          {defs}
          <circle cx="22" cy="12" r="5.4" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <path d="M19.5 9.2 A3 3 0 0 1 23 8.5" fill="none" stroke={highlight} strokeWidth="1.2" strokeLinecap="round" />
          <ellipse cx="22" cy="18.2" rx="6.4" ry="1.8" fill={rimFill} stroke={stroke} strokeWidth="1.3" />
          <path d="M15 32.5 C16.8 27, 17.5 22, 18.2 19.5 H25.8 C26.5 22, 27.2 27, 29 32.5 Z" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <ellipse cx="22" cy="33.5" rx="10" ry="2.2" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
          <rect x="11" y="34.2" width="22" height="4.2" rx="1.6" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'r':
      return (
        <svg viewBox="0 0 44 44" className="w-[82%] h-[82%] drop-shadow-[0_3px_4px_rgba(0,0,0,0.48)]" aria-hidden="true">
          {defs}
          <path
            d="M12.5 8 H16 V11.5 H19.5 V8 H24.5 V11.5 H28 V8 H31.5 V15.5 L28.5 18.5 V32 H15.5 V18.5 L12.5 15.5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <line x1="15.5" y1="18.5" x2="28.5" y2="18.5" stroke={detail} strokeWidth="1.2" />
          <line x1="15.5" y1="30" x2="28.5" y2="30" stroke={stroke} strokeWidth="1.1" />
          <rect x="10.5" y="32" width="23" height="6.2" rx="1.8" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'n':
      return (
        <svg viewBox="0 0 44 44" className="w-[84%] h-[84%] drop-shadow-[0_3px_4px_rgba(0,0,0,0.48)]" aria-hidden="true">
          {defs}
          <path
            d="M12.5 32.5 C13 26.5, 14 23, 16.5 20.5 C14.5 19.5, 12 20, 10 18 C8.5 16.5, 10 13.5, 13.5 11.2 L16.2 7.5 L18.2 9.5 C23.5 8.5, 29.5 11.5, 31 18.5 C32 23.2, 30 28.5, 29 32.5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M23 11.5 C26.5 13.5, 28.2 18, 27.5 25" fill="none" stroke={detail} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="15.6" cy="13.2" r="1.35" fill={detail} />
          <path d="M11 16.5 Q12.5 15.8 13.4 16.8" fill="none" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
          <rect x="10" y="32.5" width="24" height="5.8" rx="1.8" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'b':
      return (
        <svg viewBox="0 0 44 44" className="w-[82%] h-[82%] drop-shadow-[0_3px_4px_rgba(0,0,0,0.48)]" aria-hidden="true">
          {defs}
          <circle cx="22" cy="7.2" r="2.4" fill={rimFill} stroke={stroke} strokeWidth="1.3" />
          <path
            d="M22 9.8 C27.8 14.5, 28.8 21.5, 25.5 27.5 H18.5 C15.2 21.5, 16.2 14.5, 22 9.8 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
          />
          <path d="M19 16.5 L25 22.5" stroke={detail} strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="22" cy="27.8" rx="6.6" ry="1.8" fill={rimFill} stroke={stroke} strokeWidth="1.3" />
          <path d="M16 32.5 L18 28.8 H26 L28 32.5 Z" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <rect x="10.5" y="32.5" width="23" height="5.8" rx="1.8" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'q':
      return (
        <svg viewBox="0 0 44 44" className="w-[85%] h-[85%] drop-shadow-[0_3px_4px_rgba(0,0,0,0.48)]" aria-hidden="true">
          {defs}
          <path
            d="M8.5 14 L13.5 25 L17.5 12 L22 24.5 L26.5 12 L30.5 25 L35.5 14 L31 32 H13 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {[8.5, 17.5, 26.5, 35.5].map((cx, i) => (
            <circle key={i} cx={cx} cy={i === 1 || i === 2 ? 9.8 : 11.8} r="1.9" fill={detail} stroke={stroke} strokeWidth="1" />
          ))}
          <ellipse cx="22" cy="31.5" rx="9.5" ry="2" fill={rimFill} stroke={stroke} strokeWidth="1.3" />
          <rect x="10" y="32.5" width="24" height="5.8" rx="1.8" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'k':
      return (
        <svg viewBox="0 0 44 44" className="w-[85%] h-[85%] drop-shadow-[0_3px_4px_rgba(0,0,0,0.48)]" aria-hidden="true">
          {defs}
          <path d="M22 4.5 V12.5 M18 8 H26" stroke={detail} strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M13 18.5 C13 13, 31 13, 31 18.5 L27.8 32 H16.2 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <ellipse cx="22" cy="21" rx="8.2" ry="1.8" fill="none" stroke={detail} strokeWidth="1.2" />
          <rect x="10" y="32.2" width="24" height="6" rx="1.8" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
  }
};

export const TicTacToeArena: React.FC<SharedBoardProps> = ({
  variant,
  playTone,
  recordScore,
  SoundAndBestBar,
}) => {
  const isDark = variant === 'midnight';
  const [mode, setMode] = useState<'ai-hard' | 'ai-casual' | 'local-2p'>('ai-hard');
  const [board, setBoard] = useState<Array<'X' | 'O' | null>>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [tally, setTally] = useState({ x: 0, draws: 0, o: 0 });

  const winner = checkTicTacToeWinner(board);
  const winLine = getTicTacToeWinLine(board);

  const resetBoard = (nextMode = mode) => {
    setMode(nextMode);
    setBoard(Array(9).fill(null));
    setTurn('X');
  };

  const finishRound = (result: 'X' | 'O' | 'draw') => {
    if (result === 'X') {
      setTally((t) => ({ ...t, x: t.x + 1 }));
      playTone(620, 0.14);
      recordScore(tally.x + 1, false, mode, mode === 'ai-hard' ? 'Minimax Challenger' : undefined);
    } else if (result === 'O') {
      setTally((t) => ({ ...t, o: t.o + 1 }));
      playTone(220, 0.18, 'triangle');
    } else {
      setTally((t) => ({ ...t, draws: t.draws + 1 }));
      playTone(420, 0.1);
    }
  };

  const handleCellClick = (idx: number) => {
    if (board[idx] || winner) return;
    const afterMove = [...board];
    afterMove[idx] = turn;
    playTone(turn === 'X' ? 460 : 340, 0.06);

    const immediateWin = checkTicTacToeWinner(afterMove);
    if (immediateWin) {
      setBoard(afterMove);
      finishRound(immediateWin);
      return;
    }

    if (mode === 'local-2p') {
      setBoard(afterMove);
      setTurn(turn === 'X' ? 'O' : 'X');
      return;
    }

    // AI Reply
    const aiIdx =
      mode === 'ai-casual'
        ? pickCasualTicTacToeMove([...afterMove], 'O')
        : pickMinimaxMove([...afterMove], 'O');
    if (aiIdx >= 0) {
      afterMove[aiIdx] = 'O';
    }
    setBoard(afterMove);
    const afterAiWin = checkTicTacToeWinner(afterMove);
    if (afterAiWin) finishRound(afterAiWin);
  };

  const modeBtn = (id: typeof mode, label: string, icon: React.ReactNode) => (
    <button
      key={id}
      type="button"
      onClick={() => resetBoard(id)}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
        mode === id
          ? isDark
            ? 'bg-orange-500 text-neutral-950 border-orange-400 shadow-sm'
            : 'bg-rose-600 text-white border-rose-600 shadow-sm'
          : isDark
            ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300 hover:border-orange-500/40'
            : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="space-y-5">
      <SoundAndBestBar
        extra={
          <span className="font-mono text-xs">
            X: <strong>{tally.x}</strong> · Draws: <strong>{tally.draws}</strong> · O: <strong>{tally.o}</strong>
          </span>
        }
      />

      <div className="flex flex-wrap items-center justify-center gap-2">
        {modeBtn('ai-hard', 'vs AI (Unbeatable)', <Bot className="w-3.5 h-3.5" />)}
        {modeBtn('ai-casual', 'vs AI (Casual)', <Bot className="w-3.5 h-3.5" />)}
        {modeBtn('local-2p', '2 Players (Same Device)', <Users className="w-3.5 h-3.5" />)}
      </div>

      <div
        className={`max-w-[300px] mx-auto p-4 rounded-2xl border shadow-xl ${
          isDark
            ? 'bg-gradient-to-br from-[#0E0E13] to-[#060609] border-neutral-800'
            : 'bg-gradient-to-br from-white to-stone-100 border-stone-200'
        }`}
      >
        <div className="flex items-center justify-between text-xs font-medium mb-3 px-1">
          <span className={turn === 'X' && !winner ? 'text-orange-400 font-bold' : 'opacity-60'}>
            Player X {mode === 'local-2p' ? '(P1)' : '(You)'}
          </span>
          <span className={turn === 'O' && !winner ? 'text-rose-400 font-bold' : 'opacity-60'}>
            Player O {mode === 'local-2p' ? '(P2)' : '(AI)'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {board.map((cell, i) => {
            const isWinCell = winLine?.includes(i) ?? false;
            return (
              <button
                key={i}
                type="button"
                aria-label={`Tic-Tac-Toe cell ${i + 1}${cell ? ` ${cell}` : ''}`}
                onClick={() => handleCellClick(i)}
                className={`aspect-square rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                  isWinCell
                    ? cell === 'X'
                      ? 'bg-orange-500/20 border-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.28)] scale-[1.03]'
                      : 'bg-rose-500/20 border-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.25)] scale-[1.03]'
                    : isDark
                      ? 'bg-[#121218] border-neutral-800 hover:border-orange-500/50 hover:bg-[#191922]'
                      : 'bg-white border-stone-200 hover:border-rose-400 shadow-xs'
                }`}
              >
                {cell === 'X' && (
                  <svg viewBox="0 0 40 40" className="w-10 h-10 bh-tile-pop" aria-hidden="true">
                    <path
                      d="M10 10 L30 30 M30 10 L10 30"
                      stroke={isDark ? '#f97316' : '#ea580c'}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                {cell === 'O' && (
                  <svg viewBox="0 0 40 40" className="w-10 h-10 bh-tile-pop" aria-hidden="true">
                    <circle
                      cx="20"
                      cy="20"
                      r="11"
                      fill="none"
                      stroke="#f43f5e"
                      strokeWidth="4.5"
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="text-center space-y-2 text-xs">
        <p className="font-semibold">
          {winner
            ? winner === 'draw'
              ? 'Perfect Draw!'
              : `${winner} wins the round!`
            : mode === 'local-2p'
              ? `Pass & Play · Turn: Player ${turn}`
              : 'Your move as X'}
        </p>
        <button
          type="button"
          onClick={() => resetBoard(mode)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
            isDark ? 'bg-[#0C0C10] border-neutral-700 text-neutral-200 hover:border-orange-400' : 'bg-white border-stone-300 text-stone-800'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          New Match
        </button>
      </div>
    </div>
  );
};

type ChessThemeId = 'classic-green' | 'walnut-wood' | 'tournament-slate' | 'midnight-neon';

const CHESS_BOARD_THEMES: Record<
  ChessThemeId,
  { label: string; lightBg: string; darkBg: string; lastMoveBg: string; border: string; coordLight: string; coordDark: string }
> = {
  'classic-green': {
    label: 'Classic Green',
    lightBg: '#EEEED2',
    darkBg: '#769656',
    lastMoveBg: 'rgba(246, 246, 105, 0.68)',
    border: '#3f522e',
    coordLight: '#769656',
    coordDark: '#EEEED2',
  },
  'walnut-wood': {
    label: 'Walnut Wood',
    lightBg: '#F0D9B5',
    darkBg: '#B58863',
    lastMoveBg: 'rgba(245, 196, 81, 0.62)',
    border: '#6d4c34',
    coordLight: '#B58863',
    coordDark: '#F0D9B5',
  },
  'tournament-slate': {
    label: 'Tournament Slate',
    lightBg: '#E5E7EB',
    darkBg: '#6B7280',
    lastMoveBg: 'rgba(249, 115, 22, 0.42)',
    border: '#374151',
    coordLight: '#4b5563',
    coordDark: '#f3f4f6',
  },
  'midnight-neon': {
    label: 'Obsidian Ember',
    lightBg: '#27232A',
    darkBg: '#121016',
    lastMoveBg: 'rgba(249, 115, 22, 0.34)',
    border: '#27272A',
    coordLight: '#a1a1aa',
    coordDark: '#71717a',
  },
};

const CHESS_THEME_STORAGE_KEY = 'boredhumans_chess_board_theme';

export const ChessStudioArena: React.FC<SharedBoardProps> = ({
  variant,
  playTone,
  recordScore,
  SoundAndBestBar,
}) => {
  const isDark = variant === 'midnight';
  const [mode, setMode] = useState<'ai' | 'local-2p'>('ai');
  const [botElo, setBotElo] = useState<number>(1200);
  const [showCoachHint, setShowCoachHint] = useState<boolean>(true);
  const [boardTheme, setBoardTheme] = useState<ChessThemeId>(() => {
    try {
      const saved = localStorage.getItem(CHESS_THEME_STORAGE_KEY) as ChessThemeId | null;
      if (saved && saved in CHESS_BOARD_THEMES) return saved;
    } catch {
      // ignore
    }
    return isDark ? 'classic-green' : 'walnut-wood';
  });
  const [pieceStyle, setPieceStyle] = useState<ChessPieceStyleId>(() => {
    try {
      const saved = localStorage.getItem(CHESS_PIECE_STYLE_KEY) as ChessPieceStyleId | null;
      if (saved && saved in CHESS_PIECE_STYLES) return saved;
    } catch {
      // ignore
    }
    return 'ivory-ebony';
  });
  const [state, setState] = useState<ChessState>(() => createChessState());
  const [undoStack, setUndoStack] = useState<ChessState[]>([]);
  const [selectedSq, setSelectedSq] = useState<number | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<ChessMove[] | null>(null);

  const activeTheme = CHESS_BOARD_THEMES[boardTheme];

  const handleSelectBoardTheme = (themeId: ChessThemeId) => {
    setBoardTheme(themeId);
    try {
      localStorage.setItem(CHESS_THEME_STORAGE_KEY, themeId);
    } catch {
      // ignore
    }
  };

  const handleSelectPieceStyle = (styleId: ChessPieceStyleId) => {
    setPieceStyle(styleId);
    try {
      localStorage.setItem(CHESS_PIECE_STYLE_KEY, styleId);
    } catch {
      // ignore
    }
  };

  const legalMovesForSelected = useMemo(
    () => (selectedSq !== null ? getLegalChessMoves(state, selectedSq) : []),
    [state, selectedSq]
  );

  const activePreset = useMemo(
    () =>
      CHESS_BOT_PRESETS.reduce((closest, cur) =>
        Math.abs(cur.elo - botElo) < Math.abs(closest.elo - botElo) ? cur : closest
      ),
    [botElo]
  );

  const coachEvaluation = useMemo(
    () => (showCoachHint ? evaluateChessPosition(state) : null),
    [state, showCoachHint]
  );

  const checkKingSq =
    state.status === 'check' || state.status === 'checkmate' ? findKingSquare(state.board, state.turn) : -1;

  // Trigger ELO-calibrated AI move when Black's turn in AI mode
  useEffect(() => {
    if (mode !== 'ai' || state.turn !== 'b' || state.status === 'checkmate' || state.status === 'stalemate') {
      return;
    }
    const timer = window.setTimeout(() => {
      const aiMove = pickAiChessMoveWithElo(state, botElo);
      if (aiMove) {
        const next = applyChessMove(state, aiMove);
        setState(next);
        playTone(aiMove.captured ? 300 : 410, 0.08);
        if (next.status === 'checkmate' && next.winner === 'b') {
          playTone(150, 0.25, 'sawtooth');
        }
      }
    }, 240);
    return () => window.clearTimeout(timer);
  }, [mode, state, botElo, playTone]);

  const executeMove = (move: ChessMove) => {
    setUndoStack((prev) => [...prev.slice(-15), state]);
    const next = applyChessMove(state, move);
    setState(next);
    setSelectedSq(null);
    setPendingPromotion(null);
    playTone(move.captured ? 560 : 440, 0.08);
    if (next.status === 'checkmate' && next.winner === 'w') {
      recordScore(
        next.history.length,
        true,
        `${mode}-${botElo}`,
        botElo >= 2000 ? 'Defeated 2000+ ELO Master' : `Beat ${botElo} ELO Coach`
      );
      playTone(680, 0.22);
    }
  };

  const handleSquareClick = (sq: number) => {
    if (state.status === 'checkmate' || state.status === 'stalemate') return;
    if (mode === 'ai' && state.turn !== 'w') return;

    const matchingMoves = legalMovesForSelected.filter((m) => m.to === sq);
    if (matchingMoves.length > 0) {
      if (matchingMoves.some((m) => m.promotion)) {
        setPendingPromotion(matchingMoves);
      } else {
        executeMove(matchingMoves[0]);
      }
      return;
    }

    const clickedPiece = state.board[sq];
    if (clickedPiece && clickedPiece.color === state.turn) {
      setSelectedSq(sq === selectedSq ? null : sq);
    } else {
      setSelectedSq(null);
    }
  };

  const resetChess = (nextMode = mode) => {
    setMode(nextMode);
    setState(createChessState());
    setUndoStack([]);
    setSelectedSq(null);
    setPendingPromotion(null);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setState(prev);
    setSelectedSq(null);
    setPendingPromotion(null);
  };

  return (
    <div className="space-y-4">
      <SoundAndBestBar
        extra={
          <span className="font-mono text-xs">
            Turn: <strong>{state.turn === 'w' ? 'White' : 'Black'}</strong> · Moves: <strong>{state.history.length}</strong>
            {mode === 'ai' ? ` · Bot: ${activePreset.name} (${botElo})` : ''}
          </span>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => resetChess('ai')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              mode === 'ai'
                ? isDark
                  ? 'bg-orange-500 text-neutral-950 border-orange-400'
                  : 'bg-rose-600 text-white border-rose-600'
                : isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300'
                  : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            vs Bot ({botElo} ELO)
          </button>
          <button
            type="button"
            onClick={() => resetChess('local-2p')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              mode === 'local-2p'
                ? isDark
                  ? 'bg-orange-500 text-neutral-950 border-orange-400'
                  : 'bg-rose-600 text-white border-rose-600'
                : isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300'
                  : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            2 Players (Same Device)
          </button>
          <button
            type="button"
            aria-pressed={showCoachHint}
            onClick={() => setShowCoachHint((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              showCoachHint
                ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                : isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300 hover:border-orange-400'
                  : 'bg-white border-stone-200 text-stone-700 hover:border-orange-500'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            {showCoachHint ? 'Hide Coach Hint' : 'Coach Hint & Eval'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer disabled:opacity-40 ${
              isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-200' : 'bg-white border-stone-200 text-stone-800'
            }`}
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => resetChess(mode)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
              isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-200' : 'bg-white border-stone-200 text-stone-800'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Game
          </button>
        </div>
      </div>

      {/* Chess.com-style Coach / Bot ELO Selector */}
      {mode === 'ai' && (
        <div
          className={`rounded-xl border p-3.5 space-y-3 ${
            isDark ? 'bg-[#09090D] border-neutral-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Coach / Bot ELO</span>
              <span
                className={`px-2 py-0.5 rounded font-mono font-bold ${
                  isDark ? 'bg-orange-500/20 text-orange-300' : 'bg-rose-100 text-rose-700'
                }`}
              >
                {botElo} ELO
              </span>
              <span className="opacity-75">
                {activePreset.name} · {activePreset.title} ({activePreset.styleNote})
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="chess-elo-number" className="text-[11px] opacity-75">
                Custom ELO:
              </label>
              <input
                id="chess-elo-number"
                type="number"
                min={250}
                max={3500}
                step={50}
                value={botElo}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) setBotElo(Math.max(250, Math.min(3500, val)));
                }}
                className={`w-20 px-2 py-1 text-xs font-mono rounded border outline-none ${
                  isDark ? 'bg-[#050507] border-neutral-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Chess Coach ELO Presets">
            {CHESS_BOT_PRESETS.map((preset) => {
              const selected = botElo === preset.elo;
              return (
                <button
                  key={preset.elo}
                  type="button"
                  onClick={() => setBotElo(preset.elo)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                    selected
                      ? isDark
                        ? 'bg-orange-500 text-neutral-950 border-orange-400 font-bold'
                        : 'bg-rose-600 text-white border-rose-600 font-bold'
                      : isDark
                        ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300 hover:border-orange-400'
                        : 'bg-white border-stone-200 text-stone-700 hover:border-rose-400'
                  }`}
                >
                  <span className="font-mono">{preset.elo}</span> · {preset.name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[10px] font-mono opacity-60">250</span>
            <input
              aria-label="Bot ELO Rating Slider"
              type="range"
              min={250}
              max={3500}
              step={50}
              value={botElo}
              onChange={(e) => setBotElo(Number(e.target.value))}
              className="flex-1 accent-orange-500 cursor-pointer"
            />
            <span className="text-[10px] font-mono opacity-60">3500</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold opacity-80">Board Theme:</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Chess Board Color Theme">
              {(Object.keys(CHESS_BOARD_THEMES) as ChessThemeId[]).map((tId) => {
                const theme = CHESS_BOARD_THEMES[tId];
                const active = boardTheme === tId;
                return (
                  <button
                    key={tId}
                    type="button"
                    onClick={() => handleSelectBoardTheme(tId)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                      active
                        ? isDark
                          ? 'border-orange-400 bg-orange-500/15 text-orange-200 font-semibold'
                          : 'border-rose-500 bg-rose-50 text-rose-800 font-semibold'
                        : isDark
                          ? 'border-neutral-800 bg-[#0C0C10] text-neutral-300 hover:border-neutral-700'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    <span className="inline-flex w-3 h-3 rounded-xs overflow-hidden border border-black/20">
                      <span className="w-1.5 h-3" style={{ backgroundColor: theme.lightBg }} />
                      <span className="w-1.5 h-3" style={{ backgroundColor: theme.darkBg }} />
                    </span>
                    {theme.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold opacity-80">Piece Style:</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Chess Piece Color Style">
              {(Object.keys(CHESS_PIECE_STYLES) as ChessPieceStyleId[]).map((sId) => {
                const st = CHESS_PIECE_STYLES[sId];
                const active = pieceStyle === sId;
                return (
                  <button
                    key={sId}
                    type="button"
                    onClick={() => handleSelectPieceStyle(sId)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                      active
                        ? isDark
                          ? 'border-orange-400 bg-orange-500/15 text-orange-200 font-semibold'
                          : 'border-rose-500 bg-rose-50 text-rose-800 font-semibold'
                        : isDark
                          ? 'border-neutral-800 bg-[#0C0C10] text-neutral-300 hover:border-neutral-700'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    <span className="inline-flex w-3 h-3 rounded-full overflow-hidden border border-black/30">
                      <span className="w-1.5 h-3" style={{ backgroundColor: st.white[1] }} />
                      <span className="w-1.5 h-3" style={{ backgroundColor: st.black[1] }} />
                    </span>
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Always-available Board Theme Bar when in 2P local mode */}
      {mode === 'local-2p' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
          {(Object.keys(CHESS_BOARD_THEMES) as ChessThemeId[]).map((tId) => {
            const theme = CHESS_BOARD_THEMES[tId];
            return (
              <button
                key={tId}
                type="button"
                onClick={() => handleSelectBoardTheme(tId)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                  boardTheme === tId
                    ? isDark
                      ? 'border-orange-400 bg-orange-500/15 text-orange-200 font-semibold'
                      : 'border-rose-500 bg-rose-50 text-rose-800 font-semibold'
                    : isDark
                      ? 'border-neutral-800 bg-[#0C0C10] text-neutral-300'
                      : 'border-stone-200 bg-white text-stone-700'
                }`}
              >
                <span className="inline-flex w-3 h-3 rounded-xs overflow-hidden border border-black/20">
                  <span className="w-1.5 h-3" style={{ backgroundColor: theme.lightBg }} />
                  <span className="w-1.5 h-3" style={{ backgroundColor: theme.darkBg }} />
                </span>
                {theme.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Coach Evaluation Readout */}
      {coachEvaluation && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
            isDark
              ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-100'
              : 'bg-emerald-50 border-emerald-300 text-emerald-950'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Lightbulb className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            Coach Insight: {coachEvaluation.coachComment}
          </span>
          <span className="font-mono text-[11px] font-bold">
            Eval: {coachEvaluation.evalPawns >= 0 ? `+${coachEvaluation.evalPawns}` : coachEvaluation.evalPawns}
          </span>
        </div>
      )}

      {/* Status banner */}
      {state.status !== 'playing' && (
        <div
          className={`rounded-xl border px-3.5 py-2 text-xs font-semibold text-center ${
            state.status === 'checkmate'
              ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
              : state.status === 'stalemate'
                ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                : 'bg-rose-500/15 border-rose-400 text-rose-300'
          }`}
        >
          {state.status === 'checkmate'
            ? `Checkmate! ${state.winner === 'w' ? 'White' : 'Black'} wins.`
            : state.status === 'stalemate'
              ? 'Stalemate — Draw!'
              : `${state.turn === 'w' ? 'White' : 'Black'} is in Check!`}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,440px)_1fr] items-start">
        <div className="relative mx-auto w-full max-w-[440px]">
          <div
            className="grid grid-cols-8 rounded-xl overflow-hidden border-2 shadow-2xl"
            style={{ borderColor: activeTheme.border }}
          >
            {state.board.map((piece, sq) => {
              const r = Math.floor(sq / 8);
              const c = sq % 8;
              const isLight = (r + c) % 2 === 0;
              const isSelected = selectedSq === sq;
              const isLast = state.lastMove && (state.lastMove.from === sq || state.lastMove.to === sq);
              const isCoachHintSq =
                coachEvaluation?.bestMove &&
                (coachEvaluation.bestMove.from === sq || coachEvaluation.bestMove.to === sq);
              const targetMoves = legalMovesForSelected.filter((m) => m.to === sq);
              const isTarget = targetMoves.length > 0;
              const isCheckKing = checkKingSq === sq;

              const baseBg = isLight ? activeTheme.lightBg : activeTheme.darkBg;
              const coordColor = isLight ? activeTheme.coordLight : activeTheme.coordDark;

              return (
                <button
                  key={sq}
                  type="button"
                  aria-label={`Chess square ${'abcdefgh'[c]}${8 - r}`}
                  onClick={() => handleSquareClick(sq)}
                  style={{
                    backgroundColor: isCheckKing
                      ? '#e11d48'
                      : isSelected
                        ? '#ea580c'
                        : isLast
                          ? activeTheme.lastMoveBg
                          : baseBg,
                  }}
                  className={`relative aspect-square flex items-center justify-center select-none cursor-pointer transition-all duration-150 ${
                    isCoachHintSq ? 'ring-2 ring-inset ring-orange-400' : ''
                  }`}
                >
                  {c === 0 && (
                    <span
                      className="pointer-events-none absolute top-0.5 left-1 text-[10px] font-mono font-bold"
                      style={{ color: coordColor }}
                    >
                      {8 - r}
                    </span>
                  )}
                  {r === 7 && (
                    <span
                      className="pointer-events-none absolute bottom-0.5 right-1 text-[10px] font-mono font-bold"
                      style={{ color: coordColor }}
                    >
                      {'abcdefgh'[c]}
                    </span>
                  )}
                  {piece && <ChessPieceSvg piece={piece} pieceStyle={pieceStyle} />}
                  {isTarget && !piece && <span className="w-3.5 h-3.5 rounded-full bg-orange-400/80 shadow" />}
                  {isTarget && piece && (
                    <span className="absolute inset-1 rounded-full border-2 border-orange-300 pointer-events-none" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Pawn promotion picker */}
          {pendingPromotion && (
            <div className="absolute inset-0 bg-black/75 rounded-xl flex items-center justify-center p-4 z-10">
              <div className={`rounded-xl border p-4 space-y-3 text-center ${isDark ? 'bg-[#0C0C10] border-neutral-700' : 'bg-white border-stone-200'}`}>
                <div className="text-xs font-semibold">Promote Pawn To:</div>
                <div className="flex items-center gap-2">
                  {(['q', 'r', 'b', 'n'] as ChessPieceType[]).map((ptype) => {
                    const move = pendingPromotion.find((m) => m.promotion === ptype);
                    if (!move) return null;
                    return (
                      <button
                        key={ptype}
                        type="button"
                        onClick={() => executeMove(move)}
                        className="w-12 h-12 rounded-lg border border-orange-500/50 bg-[#050507] flex items-center justify-center cursor-pointer hover:scale-105"
                      >
                        <ChessPieceSvg piece={{ color: state.turn, type: ptype }} pieceStyle={pieceStyle} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Captured & Move History panel */}
        <div className={`rounded-xl border p-4 space-y-3 text-xs ${isDark ? 'bg-[#09090D] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
          <div>
            <div className="font-semibold opacity-70 mb-1">Captured by White</div>
            <div className="flex flex-wrap gap-1 min-h-[24px]">
              {state.capturedByWhite.length === 0 ? (
                <span className="opacity-40">—</span>
              ) : (
                state.capturedByWhite.map((p, i) => (
                  <span key={i} className="w-6 h-6 inline-flex items-center justify-center">
                    <ChessPieceSvg piece={p} pieceStyle={pieceStyle} />
                  </span>
                ))
              )}
            </div>
          </div>

          <div>
            <div className="font-semibold opacity-70 mb-1">Captured by Black</div>
            <div className="flex flex-wrap gap-1 min-h-[24px]">
              {state.capturedByBlack.length === 0 ? (
                <span className="opacity-40">—</span>
              ) : (
                state.capturedByBlack.map((p, i) => (
                  <span key={i} className="w-6 h-6 inline-flex items-center justify-center">
                    <ChessPieceSvg piece={p} pieceStyle={pieceStyle} />
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800/40">
            <div className="font-semibold opacity-70 mb-1.5">Move Log</div>
            <div className="max-h-48 overflow-y-auto font-mono text-[11px] grid grid-cols-2 gap-x-3 gap-y-1">
              {state.history.length === 0 ? (
                <span className="opacity-50 col-span-2">White plays first. Tap any piece to view legal moves.</span>
              ) : (
                state.history.map((m, idx) => (
                  <div key={idx}>
                    {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}
                    {m}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CheckersArena: React.FC<SharedBoardProps> = ({
  variant,
  playTone,
  recordScore,
  SoundAndBestBar,
}) => {
  const isDark = variant === 'midnight';
  const [mode, setMode] = useState<'ai' | 'local-2p'>('ai');
  const [state, setState] = useState<CheckersState>(() => createCheckersState());
  const [undoStack, setUndoStack] = useState<CheckersState[]>([]);
  const [selectedSq, setSelectedSq] = useState<number | null>(state.forcedFrom);

  const legalMoves = useMemo(() => getLegalCheckersMoves(state), [state]);
  const movesFromSelected = useMemo(
    () => (selectedSq !== null ? legalMoves.filter((m) => m.from === selectedSq) : []),
    [legalMoves, selectedSq]
  );

  useEffect(() => {
    if (state.forcedFrom !== null) setSelectedSq(state.forcedFrom);
  }, [state.forcedFrom]);

  useEffect(() => {
    if (mode !== 'ai' || state.turn !== 'b' || state.winner) return;
    const timer = window.setTimeout(() => {
      const aiMove = pickAiCheckersMove(state);
      if (aiMove) {
        const next = applyCheckersMove(state, aiMove);
        setState(next);
        playTone(aiMove.capturedSq !== undefined ? 320 : 410, 0.08);
      }
    }, 240);
    return () => window.clearTimeout(timer);
  }, [mode, state, playTone]);

  const executeMove = (move: CheckersMove) => {
    setUndoStack((prev) => [...prev.slice(-15), state]);
    const next = applyCheckersMove(state, move);
    setState(next);
    setSelectedSq(next.forcedFrom);
    playTone(move.capturedSq !== undefined ? 580 : 420, 0.08);
    if (next.winner === 'r') {
      recordScore(1, false, mode, 'Checkers Champion');
      playTone(680, 0.22);
    }
  };

  const handleSquareClick = (sq: number) => {
    if (state.winner) return;
    if (mode === 'ai' && state.turn !== 'r') return;

    const targetMove = movesFromSelected.find((m) => m.to === sq);
    if (targetMove) {
      executeMove(targetMove);
      return;
    }

    if (state.forcedFrom !== null) return;
    const hasMoves = legalMoves.some((m) => m.from === sq);
    if (hasMoves) {
      setSelectedSq(sq === selectedSq ? null : sq);
    } else {
      setSelectedSq(null);
    }
  };

  const resetCheckers = (nextMode = mode) => {
    setMode(nextMode);
    setState(createCheckersState());
    setUndoStack([]);
    setSelectedSq(null);
  };

  const whiteCount = state.board.filter((p) => p?.color === 'r').length;
  const blackCount = state.board.filter((p) => p?.color === 'b').length;
  const hasForcedCapture = legalMoves.some((m) => m.capturedSq !== undefined);

  return (
    <div className="space-y-4">
      <SoundAndBestBar
        extra={
          <span className="font-mono text-xs">
            White: <strong>{whiteCount}</strong> · Black: <strong>{blackCount}</strong>
            <span className="ml-2 text-[10px] opacity-70">Russian Shashki</span>
          </span>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => resetCheckers('ai')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              mode === 'ai'
                ? isDark
                  ? 'bg-orange-500 text-neutral-950 border-orange-400'
                  : 'bg-rose-600 text-white border-rose-600'
                : isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300'
                  : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            vs AI
          </button>
          <button
            type="button"
            onClick={() => resetCheckers('local-2p')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              mode === 'local-2p'
                ? isDark
                  ? 'bg-orange-500 text-neutral-950 border-orange-400'
                  : 'bg-rose-600 text-white border-rose-600'
                : isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300'
                  : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            2 Players (Same Device)
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={() => {
              const prev = undoStack[undoStack.length - 1];
              if (!prev) return;
              setUndoStack((s) => s.slice(0, -1));
              setState(prev);
              setSelectedSq(prev.forcedFrom);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer disabled:opacity-40 ${
              isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-200' : 'bg-white border-stone-200 text-stone-800'
            }`}
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => resetCheckers(mode)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
              isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-200' : 'bg-white border-stone-200 text-stone-800'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Game
          </button>
        </div>
      </div>

      <div className="text-center text-xs font-semibold flex flex-wrap items-center justify-center gap-2">
        <span>
          {state.winner
            ? `${state.winner === 'r' ? 'White (P1)' : mode === 'ai' ? 'Black AI' : 'Black (P2)'} Wins!`
            : state.forcedFrom !== null
              ? 'Multi-jump sequence! Continue capturing with the highlighted piece.'
              : hasForcedCapture
                ? `${state.turn === 'r' ? 'White' : 'Black'} turn — Mandatory Capture (Sufka)!`
                : `Turn: ${state.turn === 'r' ? 'White (Bottom)' : mode === 'ai' ? 'Black AI (Top)' : 'Black (Top)'}`}
        </span>
        {hasForcedCapture && !state.winner && (
          <span className="px-2 py-0.5 rounded bg-orange-500/20 border border-orange-500/40 text-orange-300 text-[10px] uppercase tracking-wider">
            Forced Capture (Sufka)
          </span>
        )}
      </div>

      <div className="max-w-[420px] mx-auto grid grid-cols-8 rounded-xl overflow-hidden border-2 border-neutral-700 shadow-2xl">
        {state.board.map((piece, sq) => {
          const r = Math.floor(sq / 8);
          const c = sq % 8;
          const isDarkSq = (r + c) % 2 === 1;
          const isSelected = selectedSq === sq;
          const isTarget = movesFromSelected.some((m) => m.to === sq);
          const canSelect = legalMoves.some((m) => m.from === sq);

          return (
            <button
              key={sq}
              type="button"
              aria-label={`Checkers square ${r + 1}-${c + 1}`}
              onClick={() => handleSquareClick(sq)}
              className={`relative aspect-square flex items-center justify-center cursor-pointer ${
                isSelected
                  ? 'bg-orange-500/40'
                  : isDarkSq
                    ? isDark
                      ? 'bg-[#121016]'
                      : 'bg-[#7A5C43]'
                    : isDark
                      ? 'bg-[#27232A]'
                      : 'bg-[#EDE3D3]'
              }`}
            >
              {piece && (
                <div
                  className={`w-[76%] h-[76%] rounded-full border-2 flex items-center justify-center shadow-[0_4px_10px_rgba(0,0,0,0.45)] transition-transform ${
                    piece.color === 'r'
                      ? 'bg-gradient-to-br from-white via-[#F5F1E8] to-[#CFC7B8] border-[#57534E] text-neutral-900'
                      : 'bg-gradient-to-br from-[#3F3F46] via-[#18181B] to-[#050507] border-[#71717A] text-amber-300'
                  } ${canSelect && hasForcedCapture ? 'ring-2 ring-orange-400 scale-105' : canSelect ? 'ring-2 ring-amber-300/60' : ''}`}
                  title={piece.king ? 'Damka (Flying King)' : piece.color === 'r' ? 'White Shashka' : 'Black Shashka'}
                >
                  <div
                    className={`w-[72%] h-[72%] rounded-full border flex items-center justify-center ${
                      piece.color === 'r' ? 'border-stone-400/70' : 'border-neutral-600/80'
                    }`}
                  >
                    {piece.king && <Crown className="w-3.5 h-3.5 text-amber-500" />}
                  </div>
                </div>
              )}
              {isTarget && (
                <span className="w-3.5 h-3.5 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.8)]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// UNO CARD ARENA (vs Bot & 2-Player Pass-and-Play)
// ============================================================================

const UNO_CARD_STYLE: Record<UnoColor | 'wild', { bg: string; ring: string; label: string }> = {
  red: { bg: 'from-red-500 to-rose-700 border-rose-300', ring: '#ef4444', label: 'Red' },
  blue: { bg: 'from-blue-500 to-indigo-700 border-sky-300', ring: '#3b82f6', label: 'Blue' },
  green: { bg: 'from-emerald-500 to-green-700 border-emerald-300', ring: '#10b981', label: 'Green' },
  yellow: { bg: 'from-amber-400 to-yellow-600 border-yellow-200 text-slate-950', ring: '#eab308', label: 'Yellow' },
  wild: { bg: 'from-slate-800 via-purple-900 to-slate-950 border-slate-300', ring: '#a855f7', label: 'Wild' },
};

function formatUnoLabel(v: UnoCard['value']): string {
  if (v === 'skip') return '⊘';
  if (v === 'reverse') return '⇄';
  if (v === 'draw2') return '+2';
  if (v === 'wild') return 'WILD';
  if (v === 'wild4') return '+4';
  return v;
}

export const UnoArena: React.FC<SharedBoardProps> = ({
  variant,
  playTone,
  recordScore,
  SoundAndBestBar,
}) => {
  const isDark = variant === 'midnight';
  const [mode, setMode] = useState<'ai' | 'local'>('ai');
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(4);
  const [state, setState] = useState<UnoState>(() => createUnoState(Math.random, 4));
  const [pendingWildCardId, setPendingWildCardId] = useState<string | null>(null);
  const [privacyShield, setPrivacyShield] = useState(false);

  const topCard = state.discard[state.discard.length - 1];
  const viewingPlayer = mode === 'local' ? state.currentPlayer : 0;
  const activeHand = state.hands[viewingPlayer] ?? state.hands[0];

  useEffect(() => {
    if (mode !== 'ai' || state.currentPlayer === 0 || state.winner !== null) return;
    const timer = window.setTimeout(() => {
      const move = pickAiUnoMove(state);
      if (move.action === 'draw') {
        playTone(300, 0.08);
        setState((prev) => drawUnoCard(prev, prev.currentPlayer));
      } else {
        playTone(480, 0.09);
        setState((prev) => playUnoCard(prev, prev.currentPlayer, move.cardId, move.chosenColor));
      }
    }, 580);
    return () => window.clearTimeout(timer);
  }, [mode, state, playTone]);

  const resetUno = (nextMode = mode, nextCount: 2 | 3 | 4 = playerCount) => {
    setMode(nextMode);
    setPlayerCount(nextCount);
    setState(createUnoState(Math.random, nextCount));
    setPendingWildCardId(null);
    setPrivacyShield(false);
  };

  const handlePlayCard = (card: UnoCard) => {
    if (state.winner !== null || state.currentPlayer !== viewingPlayer) return;
    if (!canPlayUnoCard(card, topCard, state.activeColor)) return;

    if (card.color === 'wild') {
      setPendingWildCardId(card.id);
      return;
    }

    const next = playUnoCard(state, viewingPlayer, card.id);
    setState(next);
    playTone(540, 0.08);
    if (next.winner === 0) {
      recordScore(1, false, `${mode}-${playerCount}p`, `UNO ${playerCount}P Champion`);
      playTone(720, 0.22);
    } else if (mode === 'local' && next.currentPlayer !== viewingPlayer) {
      setPrivacyShield(true);
    }
  };

  const handleChooseWildColor = (col: UnoColor) => {
    if (!pendingWildCardId) return;
    const next = playUnoCard(state, viewingPlayer, pendingWildCardId, col);
    setPendingWildCardId(null);
    setState(next);
    playTone(610, 0.1);
    if (next.winner === 0) {
      recordScore(1, false, `${mode}-${playerCount}p`, `UNO ${playerCount}P Finisher`);
    } else if (mode === 'local' && next.currentPlayer !== viewingPlayer) {
      setPrivacyShield(true);
    }
  };

  const handleDraw = () => {
    if (state.winner !== null || state.currentPlayer !== viewingPlayer) return;
    playTone(320, 0.07);
    const next = drawUnoCard(state, viewingPlayer);
    setState(next);
    if (mode === 'local' && next.currentPlayer !== viewingPlayer) {
      setPrivacyShield(true);
    }
  };

  const activeStyle = UNO_CARD_STYLE[state.activeColor];
  const otherSeats = state.hands
    .map((h, idx) => ({ idx, count: h.length }))
    .filter((s) => s.idx !== viewingPlayer);

  return (
    <div className="space-y-4">
      <SoundAndBestBar
        extra={
          <span className="font-mono text-xs">
            Seats: <strong>{playerCount}P</strong> · Direction: <strong>{state.direction === 1 ? '↻ Clockwise' : '↺ Reverse'}</strong>
          </span>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => resetUno('ai', playerCount)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              mode === 'ai' ? 'bg-amber-500 text-slate-950 border-amber-400' : isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            vs Bots
          </button>
          <button
            type="button"
            onClick={() => resetUno('local', playerCount)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              mode === 'local' ? 'bg-amber-500 text-slate-950 border-amber-400' : isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Pass & Play ({playerCount}P)
          </button>

          <div className="flex items-center gap-1 ml-1">
            {([2, 3, 4] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => resetUno(mode, cnt)}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-lg border cursor-pointer ${
                  playerCount === cnt
                    ? 'bg-orange-500 text-neutral-950 border-orange-400'
                    : isDark
                      ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300'
                      : 'bg-white border-stone-200 text-stone-700'
                }`}
              >
                {cnt}P
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => resetUno(mode, playerCount)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
            isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-300 text-stone-800'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Deal New Hand
        </button>
      </div>

      {/* Casino Felt UNO Tabletop */}
      <div className="rounded-2xl border border-emerald-900/80 bg-gradient-to-br from-[#0F2922] via-[#0B1F1B] to-[#081214] p-4 sm:p-6 text-white space-y-5 shadow-2xl">
        {/* Opponent Seats Around Table */}
        <div className="grid gap-3 sm:grid-cols-3">
          {otherSeats.map((seat) => {
            const isSeatTurn = state.currentPlayer === seat.idx && state.winner === null;
            const seatName = mode === 'ai' ? `Bot ${seat.idx}` : `Player ${seat.idx + 1}`;
            return (
              <div
                key={seat.idx}
                className={`rounded-xl p-2.5 border text-center space-y-1.5 transition ${
                  isSeatTurn ? 'border-amber-400 bg-amber-500/10' : 'border-white/10 bg-black/25'
                }`}
              >
                <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-200/90">
                  {seatName} · {seat.count} Cards
                  {seat.count === 1 && <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-600 text-white font-bold">UNO!</span>}
                </div>
                <div className="flex justify-center -space-x-2">
                  {Array.from({ length: Math.min(seat.count, 7) }).map((_, i) => (
                    <div
                      key={i}
                      className="w-6 h-9 rounded border border-slate-500/80 bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center shadow"
                    >
                      <span className="text-[7px] font-black text-rose-500 -rotate-12">UNO</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Center Pile: Draw Stack + Top Discard + Active Color Ring */}
        <div className="flex flex-wrap items-center justify-center gap-6 py-2">
          <button
            type="button"
            disabled={state.currentPlayer !== viewingPlayer || state.winner !== null || privacyShield}
            onClick={handleDraw}
            className="w-24 h-34 rounded-2xl border-2 border-slate-400/70 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 flex flex-col items-center justify-center gap-1 shadow-xl hover:scale-105 transition-transform cursor-pointer disabled:opacity-50"
          >
            <span className="text-lg font-black text-rose-500 -rotate-12">UNO</span>
            <span className="text-[10px] font-mono text-slate-300">DRAW ({state.deck.length})</span>
          </button>

          <div className="p-2 rounded-3xl border-4 transition-colors shadow-2xl" style={{ borderColor: activeStyle.ring }}>
            <div className={`w-24 h-34 rounded-2xl border-2 bg-gradient-to-br ${UNO_CARD_STYLE[topCard.color].bg} flex flex-col items-center justify-center shadow-inner`}>
              <span className="text-2xl font-black tracking-tight">{formatUnoLabel(topCard.value)}</span>
              <span className="text-[10px] font-mono uppercase mt-1 opacity-90">{activeStyle.label}</span>
            </div>
          </div>
        </div>

        <div className="text-center space-y-2">
          <div className="inline-block px-4 py-1.5 rounded-full bg-black/40 border border-white/10 text-xs font-medium">
            {state.winner !== null
              ? `${state.winner === 0 ? 'Player 1' : mode === 'ai' ? `Bot ${state.winner}` : `Player ${state.winner + 1}`} Wins the Match!`
              : state.statusMessage}
          </div>

          {activeHand.length <= 2 && state.winner === null && (
            <div>
              <button
                type="button"
                onClick={() => {
                  playTone(680, 0.15);
                  setState((prev) => ({
                    ...prev,
                    unoCalled: prev.unoCalled.map((v, idx) => (idx === viewingPlayer ? true : v)),
                    statusMessage: `Player ${viewingPlayer + 1} shouted UNO!`,
                  }));
                }}
                className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black tracking-wider shadow cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                CALL UNO!
              </button>
            </div>
          )}
        </div>

        {pendingWildCardId && (
          <div className="rounded-xl bg-black/75 border border-white/15 p-4 text-center space-y-2.5">
            <div className="text-xs font-bold">Choose Next Active Color</div>
            <div className="flex justify-center gap-2">
              {(['red', 'blue', 'green', 'yellow'] as UnoColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleChooseWildColor(c)}
                  className={`px-4 py-2 rounded-xl bg-gradient-to-br ${UNO_CARD_STYLE[c].bg} border text-xs font-bold uppercase cursor-pointer hover:scale-105`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}

        {privacyShield ? (
          <div className="rounded-xl bg-black/50 border border-white/15 p-6 text-center space-y-3">
            <div className="text-xs font-semibold">Pass device to Player {viewingPlayer + 1}</div>
            <button
              type="button"
              onClick={() => setPrivacyShield(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Reveal Player {viewingPlayer + 1}&apos;s Hand
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-center text-[11px] font-mono text-emerald-200/80">
              {state.currentPlayer === viewingPlayer
                ? `Your Turn (${mode === 'local' ? `Player ${viewingPlayer + 1}` : 'Player 1'}) — Click a highlighted card`
                : `Waiting for ${mode === 'ai' ? `Bot ${state.currentPlayer}` : `Player ${state.currentPlayer + 1}`}...`}
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {activeHand.map((card) => {
                const playable =
                  state.winner === null &&
                  state.currentPlayer === viewingPlayer &&
                  canPlayUnoCard(card, topCard, state.activeColor);
                const cStyle = UNO_CARD_STYLE[card.color];
                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={!playable}
                    onClick={() => handlePlayCard(card)}
                    className={`w-16 h-24 rounded-xl border-2 bg-gradient-to-br ${cStyle.bg} flex flex-col items-center justify-center shadow-lg transition-transform ${
                      playable ? 'cursor-pointer hover:-translate-y-2 ring-2 ring-white/80' : 'opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <span className="text-lg font-black">{formatUnoLabel(card.value)}</span>
                    <span className="text-[9px] font-mono uppercase opacity-90">{cStyle.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

