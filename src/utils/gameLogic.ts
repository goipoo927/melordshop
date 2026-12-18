// Pure deterministic game logic helpers tested via node:test

export type Direction2048 = 'up' | 'down' | 'left' | 'right';

export function slideRowLeft(row: number[]): { row: number[]; gained: number } {
  const compact = row.filter((n) => n !== 0);
  const merged: number[] = [];
  let gained = 0;
  for (let i = 0; i < compact.length; i++) {
    if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
      const val = compact[i] * 2;
      merged.push(val);
      gained += val;
      i++;
    } else {
      merged.push(compact[i]);
    }
  }
  while (merged.length < row.length) merged.push(0);
  return { row: merged, gained };
}

export function moveBoard2048(
  board: number[][],
  dir: Direction2048
): { board: number[][]; gained: number; moved: boolean } {
  const size = board.length;
  let totalGained = 0;
  let moved = false;

  const clone = board.map((r) => [...r]);

  const applyLeft = (grid: number[][]) => {
    for (let r = 0; r < size; r++) {
      const { row, gained } = slideRowLeft(grid[r]);
      if (row.some((v, c) => v !== grid[r][c])) moved = true;
      grid[r] = row;
      totalGained += gained;
    }
  };

  const rotateCW = (grid: number[][]) =>
    grid[0].map((_, c) => grid.map((_, r) => grid[size - 1 - r][c]));

  let work = clone;
  if (dir === 'right') {
    work = work.map((r) => [...r].reverse());
    applyLeft(work);
    work = work.map((r) => [...r].reverse());
  } else if (dir === 'up') {
    work = rotateCW(rotateCW(rotateCW(work)));
    applyLeft(work);
    work = rotateCW(work);
  } else if (dir === 'down') {
    work = rotateCW(work);
    applyLeft(work);
    work = rotateCW(rotateCW(rotateCW(work)));
  } else {
    applyLeft(work);
  }

  return { board: work, gained: totalGained, moved };
}

export type WordleFeedback = 'correct' | 'present' | 'absent';

export function evaluateWordleGuess(guess: string, target: string): WordleFeedback[] {
  const g = guess.toUpperCase().split('');
  const t = target.toUpperCase().split('');
  const result: WordleFeedback[] = new Array(t.length).fill('absent');
  const remaining: Record<string, number> = {};

  for (let i = 0; i < t.length; i++) {
    if (g[i] === t[i]) {
      result[i] = 'correct';
    } else {
      remaining[t[i]] = (remaining[t[i]] ?? 0) + 1;
    }
  }
  for (let i = 0; i < t.length; i++) {
    if (result[i] === 'correct') continue;
    const ch = g[i];
    if ((remaining[ch] ?? 0) > 0) {
      result[i] = 'present';
      remaining[ch] -= 1;
    }
  }
  return result;
}

export interface MineCell {
  isMine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

export function createMineBoard(rows: number, cols: number, mineCount: number, safeIdx = -1): MineCell[] {
  const total = rows * cols;
  const cells: MineCell[] = Array.from({ length: total }, () => ({
    isMine: false,
    revealed: false,
    flagged: false,
    adjacent: 0,
  }));

  const pool = Array.from({ length: total }, (_, i) => i).filter((i) => i !== safeIdx);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  for (let m = 0; m < Math.min(mineCount, pool.length); m++) {
    cells[pool[m]].isMine = true;
  }

  for (let idx = 0; idx < total; idx++) {
    if (cells[idx].isMine) continue;
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    let count = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && cells[nr * cols + nc].isMine) {
          count++;
        }
      }
    }
    cells[idx].adjacent = count;
  }
  return cells;
}

export function revealMineCell(board: MineCell[], rows: number, cols: number, startIdx: number): MineCell[] {
  const next = board.map((c) => ({ ...c }));
  if (next[startIdx].revealed || next[startIdx].flagged) return next;

  const queue = [startIdx];
  while (queue.length > 0) {
    const idx = queue.shift()!;
    if (next[idx].revealed) continue;
    next[idx].revealed = true;
    if (!next[idx].isMine && next[idx].adjacent === 0) {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            const nIdx = nr * cols + nc;
            if (!next[nIdx].revealed && !next[nIdx].flagged) queue.push(nIdx);
          }
        }
      }
    }
  }
  return next;
}

const TTT_LINES: Array<[number, number, number]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function getTicTacToeWinLine(board: Array<'X' | 'O' | null>): [number, number, number] | null {
  for (const line of TTT_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return line;
  }
  return null;
}

export function checkTicTacToeWinner(board: Array<'X' | 'O' | null>): 'X' | 'O' | 'draw' | null {
  const line = getTicTacToeWinLine(board);
  if (line) return board[line[0]];
  return board.every(Boolean) ? 'draw' : null;
}

export function pickMinimaxMove(board: Array<'X' | 'O' | null>, aiMark: 'X' | 'O' = 'O'): number {
  const humanMark = aiMark === 'O' ? 'X' : 'O';
  const minimax = (b: Array<'X' | 'O' | null>, isMax: boolean): number => {
    const win = checkTicTacToeWinner(b);
    if (win === aiMark) return 10;
    if (win === humanMark) return -10;
    if (win === 'draw') return 0;

    let best = isMax ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) {
      if (!b[i]) {
        b[i] = isMax ? aiMark : humanMark;
        const score = minimax(b, !isMax);
        b[i] = null;
        best = isMax ? Math.max(best, score) : Math.min(best, score);
      }
    }
    return best;
  };

  let bestScore = -Infinity;
  let bestMove = -1;
  for (let i = 0; i < 9; i++) {
    if (!board[i]) {
      board[i] = aiMark;
      const score = minimax(board, false);
      board[i] = null;
      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
  }
  return bestMove;
}

export function pickCasualTicTacToeMove(board: Array<'X' | 'O' | null>, aiMark: 'X' | 'O' = 'O'): number {
  const empties = board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
  if (empties.length === 0) return -1;
  if (Math.random() < 0.45) {
    return empties[Math.floor(Math.random() * empties.length)];
  }
  return pickMinimaxMove([...board], aiMark);
}

export function stepGameOfLife(grid: Uint8Array, width: number, height: number): Uint8Array {
  const next = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = (x + dx + width) % width;
          const ny = (y + dy + height) % height;
          neighbors += grid[ny * width + nx];
        }
      }
      const idx = y * width + x;
      const alive = grid[idx] === 1;
      next[idx] = alive ? (neighbors === 2 || neighbors === 3 ? 1 : 0) : neighbors === 3 ? 1 : 0;
    }
  }
  return next;
}

// ============================================================================
// CHESS ENGINE (8x8, Full Rules: Legal Check Filtering, Castling, En Passant, Promotion)
// ============================================================================

export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ChessPiece {
  color: ChessColor;
  type: ChessPieceType;
}

export interface ChessMove {
  from: number;
  to: number;
  promotion?: ChessPieceType;
  isCastling?: 'K' | 'Q';
  isEnPassant?: boolean;
  captured?: ChessPiece;
}

export interface ChessState {
  board: Array<ChessPiece | null>;
  turn: ChessColor;
  castling: { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean };
  enPassantTarget: number | null;
  status: 'playing' | 'check' | 'checkmate' | 'stalemate';
  winner: ChessColor | null;
  capturedByWhite: ChessPiece[];
  capturedByBlack: ChessPiece[];
  lastMove: { from: number; to: number } | null;
  history: string[];
}

const PIECE_VALUES: Record<ChessPieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

export function createChessState(): ChessState {
  const board: Array<ChessPiece | null> = new Array(64).fill(null);
  const backRank: ChessPieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  for (let c = 0; c < 8; c++) {
    board[c] = { color: 'b', type: backRank[c] };
    board[8 + c] = { color: 'b', type: 'p' };
    board[48 + c] = { color: 'w', type: 'p' };
    board[56 + c] = { color: 'w', type: backRank[c] };
  }
  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassantTarget: null,
    status: 'playing',
    winner: null,
    capturedByWhite: [],
    capturedByBlack: [],
    lastMove: null,
    history: [],
  };
}

export function squareName(idx: number): string {
  const file = 'abcdefgh'[idx % 8];
  const rank = 8 - Math.floor(idx / 8);
  return `${file}${rank}`;
}

export function isSquareAttacked(board: Array<ChessPiece | null>, sq: number, byColor: ChessColor): boolean {
  const r = Math.floor(sq / 8);
  const c = sq % 8;

  // Pawn attacks (from perspective of squares that can attack `sq`)
  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = r + pawnDir;
    const pc = c + dc;
    if (pr >= 0 && pr < 8 && pc >= 0 && pc < 8) {
      const p = board[pr * 8 + pc];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King adjacency
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr * 8 + nc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Orthogonal rays (rook/queen)
  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of ortho) {
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // Diagonal rays (bishop/queen)
  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diag) {
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

export function findKingSquare(board: Array<ChessPiece | null>, color: ChessColor): number {
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p && p.color === color && p.type === 'k') return i;
  }
  return -1;
}

export function isKingInCheck(board: Array<ChessPiece | null>, color: ChessColor): boolean {
  const kSq = findKingSquare(board, color);
  if (kSq < 0) return false;
  return isSquareAttacked(board, kSq, color === 'w' ? 'b' : 'w');
}

function generatePseudoMovesForSquare(state: ChessState, from: number): ChessMove[] {
  const piece = state.board[from];
  if (!piece) return [];
  const moves: ChessMove[] = [];
  const r = Math.floor(from / 8);
  const c = from % 8;
  const enemy: ChessColor = piece.color === 'w' ? 'b' : 'w';

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRank = piece.color === 'w' ? 6 : 1;
    const promoRank = piece.color === 'w' ? 0 : 7;
    const oneStep = (r + dir) * 8 + c;
    if (r + dir >= 0 && r + dir < 8 && !state.board[oneStep]) {
      if (r + dir === promoRank) {
        for (const promo of ['q', 'r', 'b', 'n'] as ChessPieceType[]) {
          moves.push({ from, to: oneStep, promotion: promo });
        }
      } else {
        moves.push({ from, to: oneStep });
        const twoStep = (r + dir * 2) * 8 + c;
        if (r === startRank && !state.board[twoStep]) {
          moves.push({ from, to: twoStep });
        }
      }
    }
    for (const dc of [-1, 1]) {
      const nc = c + dc;
      const nr = r + dir;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const targetSq = nr * 8 + nc;
        const target = state.board[targetSq];
        if (target && target.color === enemy) {
          if (nr === promoRank) {
            for (const promo of ['q', 'r', 'b', 'n'] as ChessPieceType[]) {
              moves.push({ from, to: targetSq, promotion: promo, captured: target });
            }
          } else {
            moves.push({ from, to: targetSq, captured: target });
          }
        } else if (state.enPassantTarget === targetSq) {
          const capSq = r * 8 + nc;
          const capPawn = state.board[capSq];
          if (capPawn && capPawn.color === enemy && capPawn.type === 'p') {
            moves.push({ from, to: targetSq, isEnPassant: true, captured: capPawn });
          }
        }
      }
    }
    return moves;
  }

  if (piece.type === 'n') {
    const offsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (const [dr, dc] of offsets) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const to = nr * 8 + nc;
        const t = state.board[to];
        if (!t || t.color === enemy) moves.push({ from, to, captured: t ?? undefined });
      }
    }
    return moves;
  }

  if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc;
          const t = state.board[to];
          if (!t || t.color === enemy) moves.push({ from, to, captured: t ?? undefined });
        }
      }
    }
    // Castling
    if (!isSquareAttacked(state.board, from, enemy)) {
      if (piece.color === 'w' && from === 60) {
        if (
          state.castling.wK &&
          !state.board[61] &&
          !state.board[62] &&
          state.board[63]?.type === 'r' &&
          state.board[63]?.color === 'w' &&
          !isSquareAttacked(state.board, 61, 'b') &&
          !isSquareAttacked(state.board, 62, 'b')
        ) {
          moves.push({ from: 60, to: 62, isCastling: 'K' });
        }
        if (
          state.castling.wQ &&
          !state.board[59] &&
          !state.board[58] &&
          !state.board[57] &&
          state.board[56]?.type === 'r' &&
          state.board[56]?.color === 'w' &&
          !isSquareAttacked(state.board, 59, 'b') &&
          !isSquareAttacked(state.board, 58, 'b')
        ) {
          moves.push({ from: 60, to: 58, isCastling: 'Q' });
        }
      } else if (piece.color === 'b' && from === 4) {
        if (
          state.castling.bK &&
          !state.board[5] &&
          !state.board[6] &&
          state.board[7]?.type === 'r' &&
          state.board[7]?.color === 'b' &&
          !isSquareAttacked(state.board, 5, 'w') &&
          !isSquareAttacked(state.board, 6, 'w')
        ) {
          moves.push({ from: 4, to: 6, isCastling: 'K' });
        }
        if (
          state.castling.bQ &&
          !state.board[3] &&
          !state.board[2] &&
          !state.board[1] &&
          state.board[0]?.type === 'r' &&
          state.board[0]?.color === 'b' &&
          !isSquareAttacked(state.board, 3, 'w') &&
          !isSquareAttacked(state.board, 2, 'w')
        ) {
          moves.push({ from: 4, to: 2, isCastling: 'Q' });
        }
      }
    }
    return moves;
  }

  const dirs: Array<[number, number]> = [];
  if (piece.type === 'b' || piece.type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  if (piece.type === 'r' || piece.type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);

  for (const [dr, dc] of dirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const to = nr * 8 + nc;
      const t = state.board[to];
      if (!t) {
        moves.push({ from, to });
      } else {
        if (t.color === enemy) moves.push({ from, to, captured: t });
        break;
      }
      nr += dr;
      nc += dc;
    }
  }
  return moves;
}

function applyRawBoardMove(board: Array<ChessPiece | null>, move: ChessMove): Array<ChessPiece | null> {
  const next = board.slice();
  const piece = next[move.from];
  if (!piece) return next;
  next[move.from] = null;
  if (move.isEnPassant) {
    const capSq = Math.floor(move.from / 8) * 8 + (move.to % 8);
    next[capSq] = null;
  }
  if (move.isCastling === 'K') {
    const rowStart = Math.floor(move.from / 8) * 8;
    next[rowStart + 5] = next[rowStart + 7];
    next[rowStart + 7] = null;
  } else if (move.isCastling === 'Q') {
    const rowStart = Math.floor(move.from / 8) * 8;
    next[rowStart + 3] = next[rowStart];
    next[rowStart] = null;
  }
  next[move.to] = move.promotion ? { color: piece.color, type: move.promotion } : piece;
  return next;
}

export function getLegalChessMoves(state: ChessState, onlySquare?: number): ChessMove[] {
  const moves: ChessMove[] = [];
  const start = onlySquare !== undefined ? onlySquare : 0;
  const end = onlySquare !== undefined ? onlySquare : 63;

  for (let sq = start; sq <= end; sq++) {
    const p = state.board[sq];
    if (!p || p.color !== state.turn) continue;
    const pseudo = generatePseudoMovesForSquare(state, sq);
    for (const m of pseudo) {
      const nextBoard = applyRawBoardMove(state.board, m);
      if (!isKingInCheck(nextBoard, state.turn)) {
        moves.push(m);
      }
    }
  }
  return moves;
}

export function applyChessMove(state: ChessState, move: ChessMove): ChessState {
  const movingPiece = state.board[move.from];
  if (!movingPiece) return state;

  const nextBoard = applyRawBoardMove(state.board, move);
  const nextTurn: ChessColor = state.turn === 'w' ? 'b' : 'w';

  const nextCastling = { ...state.castling };
  if (movingPiece.type === 'k') {
    if (movingPiece.color === 'w') {
      nextCastling.wK = false;
      nextCastling.wQ = false;
    } else {
      nextCastling.bK = false;
      nextCastling.bQ = false;
    }
  }
  if (move.from === 63 || move.to === 63) nextCastling.wK = false;
  if (move.from === 56 || move.to === 56) nextCastling.wQ = false;
  if (move.from === 7 || move.to === 7) nextCastling.bK = false;
  if (move.from === 0 || move.to === 0) nextCastling.bQ = false;

  let nextEp: number | null = null;
  if (movingPiece.type === 'p' && Math.abs(move.to - move.from) === 16) {
    nextEp = (move.from + move.to) / 2;
  }

  const capturedByWhite = [...state.capturedByWhite];
  const capturedByBlack = [...state.capturedByBlack];
  if (move.captured) {
    if (state.turn === 'w') capturedByWhite.push(move.captured);
    else capturedByBlack.push(move.captured);
  }

  const notation = move.isCastling
    ? move.isCastling === 'K'
      ? 'O-O'
      : 'O-O-O'
    : `${movingPiece.type === 'p' ? '' : movingPiece.type.toUpperCase()}${squareName(move.from)}${
        move.captured ? '×' : '-'
      }${squareName(move.to)}${move.promotion ? `=${move.promotion.toUpperCase()}` : ''}`;

  const draft: ChessState = {
    board: nextBoard,
    turn: nextTurn,
    castling: nextCastling,
    enPassantTarget: nextEp,
    status: 'playing',
    winner: null,
    capturedByWhite,
    capturedByBlack,
    lastMove: { from: move.from, to: move.to },
    history: [...state.history, notation],
  };

  const oppMoves = getLegalChessMoves(draft);
  const oppInCheck = isKingInCheck(nextBoard, nextTurn);
  if (oppMoves.length === 0) {
    draft.status = oppInCheck ? 'checkmate' : 'stalemate';
    draft.winner = oppInCheck ? state.turn : null;
  } else if (oppInCheck) {
    draft.status = 'check';
  }

  return draft;
}

export interface ChessBotPreset {
  elo: number;
  name: string;
  title: string;
  styleNote: string;
}

export const CHESS_BOT_PRESETS: ChessBotPreset[] = [
  { elo: 250, name: 'Martin', title: 'Beginner Coach', styleNote: 'Relaxed & forgiving' },
  { elo: 500, name: 'Elena', title: 'Casual Club', styleNote: 'Spots obvious captures' },
  { elo: 800, name: 'Nadia', title: 'Tactical Novice', styleNote: 'Watches basic forks' },
  { elo: 1200, name: 'Mateo', title: 'Intermediate', styleNote: 'Solid 2-ply tactics' },
  { elo: 1600, name: 'Soren', title: 'Club Master', styleNote: 'Center & endgame focus' },
  { elo: 2000, name: 'Viktor', title: 'Candidate Master', styleNote: 'Sharp counterplay' },
  { elo: 2400, name: 'Aria GM', title: 'Grandmaster', styleNote: 'High precision' },
  { elo: 2800, name: 'Super GM', title: 'Super Grandmaster', styleNote: 'Deep tactical calculation' },
  { elo: 3000, name: 'Magnus Style', title: 'World Champion AI', styleNote: 'Positional squeeze & endgame' },
  { elo: 3200, name: 'Hikaru Style', title: 'Speed Legend AI', styleNote: 'Relentless sharp tactics' },
  { elo: 3500, name: 'Stockfish Max', title: 'Engine Maximum', styleNote: 'Zero-jitter optimal search' },
];

function evaluateChessBoard(board: Array<ChessPiece | null>, perspective: ChessColor, positionalWeight = 1): number {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const r = Math.floor(i / 8);
    const c = i % 8;
    const centerDist = Math.abs(3.5 - r) + Math.abs(3.5 - c);
    let posBonus = 0;
    if (p.type === 'p') {
      const advance = p.color === 'w' ? 6 - r : r - 1;
      posBonus = advance * 6 + (3.5 - Math.abs(3.5 - c)) * 5;
      if (advance >= 4) posBonus += 14;
    } else if (p.type === 'n' || p.type === 'b') {
      posBonus = (7 - centerDist) * 6.5;
    } else if (p.type === 'q' || p.type === 'r') {
      posBonus = (7 - centerDist) * 2.8;
    } else if (p.type === 'k') {
      const backRank = p.color === 'w' ? 7 : 0;
      const flank = c <= 2 || c >= 6 ? 16 : -10;
      posBonus = Math.abs(r - backRank) === 0 ? flank : -14;
    }
    const val = PIECE_VALUES[p.type] + posBonus * positionalWeight;
    score += p.color === perspective ? val : -val;
  }
  return score;
}

function scoreChessCandidates(
  state: ChessState,
  positionalWeight = 1,
  replyWindow = 14,
  useDeepThirdPly = false
): Array<{ move: ChessMove; score: number }> {
  const legal = getLegalChessMoves(state);
  const aiColor = state.turn;
  const scored: Array<{ move: ChessMove; score: number }> = [];

  for (const m of legal) {
    if (m.promotion && m.promotion !== 'q') continue;
    const afterAi = applyChessMove(state, m);
    if (afterAi.status === 'checkmate') {
      scored.push({ move: m, score: 100000 });
      continue;
    }

    const replies = getLegalChessMoves(afterAi);
    let worstReply = Infinity;
    if (replies.length === 0) {
      worstReply = afterAi.status === 'stalemate' ? 0 : 99999;
    } else {
      const orderedReplies = replies
        .filter((rm) => !rm.promotion || rm.promotion === 'q')
        .sort(
          (a, b) =>
            (b.captured ? PIECE_VALUES[b.captured.type] : 0) -
            (a.captured ? PIECE_VALUES[a.captured.type] : 0)
        )
        .slice(0, replyWindow);
      for (const rm of orderedReplies) {
        const afterReply = applyChessMove(afterAi, rm);
        let evalScore: number;
        if (afterReply.status === 'checkmate') {
          evalScore = -90000;
        } else if (afterReply.status === 'stalemate') {
          evalScore = 0;
        } else if (useDeepThirdPly) {
          // Extra tactical lookahead for 2800–3500 ELO tiers (captures & checks)
          const counters = getLegalChessMoves(afterReply)
            .filter((cm) => cm.captured || cm.promotion === 'q')
            .sort(
              (a, b) =>
                (b.captured ? PIECE_VALUES[b.captured.type] : 0) -
                (a.captured ? PIECE_VALUES[a.captured.type] : 0)
            )
            .slice(0, 6);
          evalScore = evaluateChessBoard(afterReply.board, aiColor, positionalWeight);
          for (const cm of counters) {
            const afterCounter = applyChessMove(afterReply, cm);
            const cScore =
              afterCounter.status === 'checkmate'
                ? 90000
                : evaluateChessBoard(afterCounter.board, aiColor, positionalWeight);
            if (cScore > evalScore) evalScore = cScore;
          }
          evalScore += (afterAi.status === 'check' ? 30 : 0) + (m.isCastling ? 36 : 0);
        } else {
          evalScore =
            evaluateChessBoard(afterReply.board, aiColor, positionalWeight) +
            (afterAi.status === 'check' ? 28 : 0) +
            (m.isCastling ? 32 : 0);
        }
        if (evalScore < worstReply) worstReply = evalScore;
      }
    }
    scored.push({ move: m, score: worstReply });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

export function pickAiChessMoveWithElo(
  state: ChessState,
  rawElo = 1400,
  rng: () => number = Math.random
): ChessMove | null {
  const legal = getLegalChessMoves(state);
  if (legal.length === 0) return null;

  const elo = Math.max(250, Math.min(3500, Math.round(rawElo)));
  const positionalWeight =
    elo >= 3200 ? 1.4 : elo >= 2800 ? 1.3 : elo >= 1400 ? 1.15 : elo >= 800 ? 0.75 : 0.35;
  const replyWindow = elo >= 3200 ? 28 : elo >= 2800 ? 22 : elo >= 2000 ? 18 : 14;
  const useDeepThirdPly = elo >= 2800;
  const scored = scoreChessCandidates(state, positionalWeight, replyWindow, useDeepThirdPly);
  if (scored.length === 0) return legal[0];

  // Immediate checkmate handling scaled by rating
  if (scored[0].score >= 90000 && (elo >= 700 || rng() < (elo - 150) / 600)) {
    return scored[0].move;
  }

  // Zero-jitter optimal selection at 3200–3500 ELO
  if (elo >= 3200) {
    return scored[0].move;
  }

  if (elo >= 2800) {
    const topScore = scored[0].score;
    const gmPool = scored.filter((s) => s.score >= topScore - 1.5);
    return gmPool[Math.floor(rng() * gmPool.length)]?.move ?? scored[0].move;
  }

  if (elo >= 2000) {
    const topScore = scored[0].score;
    const elitePool = scored.filter((s) => s.score >= topScore - 4);
    return elitePool[Math.floor(rng() * elitePool.length)]?.move ?? scored[0].move;
  }

  if (elo >= 1200) {
    const tolerance = Math.round(((2000 - elo) / 800) * 65) + 8;
    const topScore = scored[0].score;
    const pool = scored.filter((s) => s.score >= topScore - tolerance).slice(0, 4);
    return pool[Math.floor(rng() * pool.length)]?.move ?? scored[0].move;
  }

  if (elo >= 500) {
    // Novice/Casual: frequently picks from top 5 moves, occasional blunder window
    const topK = Math.min(scored.length, elo >= 800 ? 4 : 7);
    const pool = scored.slice(0, topK);
    const biasedIdx = Math.min(pool.length - 1, Math.floor(Math.pow(rng(), 1.6) * pool.length));
    return pool[biasedIdx]?.move ?? scored[0].move;
  }

  // Beginner (250-499): forgiving coach play
  if (rng() < 0.45) {
    return legal[Math.floor(rng() * legal.length)];
  }
  const beginnerPool = scored.slice(0, Math.min(scored.length, Math.max(3, Math.ceil(scored.length * 0.55))));
  return beginnerPool[Math.floor(rng() * beginnerPool.length)]?.move ?? legal[0];
}

export function evaluateChessPosition(state: ChessState): {
  evalPawns: number;
  bestMove: ChessMove | null;
  coachComment: string;
} {
  if (state.status === 'checkmate') {
    const whiteWon = state.winner === 'w';
    return {
      evalPawns: whiteWon ? 99 : -99,
      bestMove: null,
      coachComment: whiteWon ? 'Checkmate — White wins!' : 'Checkmate — Black wins!',
    };
  }
  if (state.status === 'stalemate') {
    return { evalPawns: 0, bestMove: null, coachComment: 'Stalemate — Draw position.' };
  }

  const scored = scoreChessCandidates(state, 1.25, 20, true);
  const best = scored[0]?.move ?? null;
  const rawCp = evaluateChessBoard(state.board, 'w', 1.0);
  const evalPawns = Math.round((rawCp / 100) * 10) / 10;
  const moveLabel = best ? `${squareName(best.from)}→${squareName(best.to)}` : '—';
  const sideNote =
    Math.abs(evalPawns) < 0.35
      ? 'Equal balance'
      : evalPawns > 0
        ? `White +${evalPawns.toFixed(1)}`
        : `Black +${Math.abs(evalPawns).toFixed(1)}`;
  return {
    evalPawns,
    bestMove: best,
    coachComment: `${sideNote} · Suggested move: ${moveLabel}`,
  };
}

export function pickAiChessMove(state: ChessState): ChessMove | null {
  return pickAiChessMoveWithElo(state, 1500);
}

// ============================================================================
// RUSSIAN CHECKERS / SHASHKI ENGINE (8x8, Mandatory Captures / Sufka, Backward Capture, Flying Kings / Damka, Multi-Jump Through Promotion)
// ============================================================================

export type CheckersColor = 'r' | 'b'; // 'r' = White (bottom -> up), 'b' = Black (top -> down)
export type CheckersPiece = { color: CheckersColor; king: boolean } | null;

export interface CheckersMove {
  from: number;
  to: number;
  capturedSq?: number;
}

export interface CheckersState {
  board: CheckersPiece[];
  turn: CheckersColor;
  forcedFrom: number | null; // active multi-jump piece index
  winner: CheckersColor | null;
  lastMove: { from: number; to: number } | null;
}

const ALL_DIAG_DIRS: Array<[number, number]> = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

export function createCheckersState(): CheckersState {
  const board: CheckersPiece[] = new Array(64).fill(null);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) board[r * 8 + c] = { color: 'b', king: false };
        else if (r > 4) board[r * 8 + c] = { color: 'r', king: false };
      }
    }
  }
  return {
    board,
    turn: 'r',
    forcedFrom: null,
    winner: null,
    lastMove: null,
  };
}

function getStepDirs(p: NonNullable<CheckersPiece>): Array<[number, number]> {
  if (p.king) return ALL_DIAG_DIRS;
  return p.color === 'r' ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
}

function getCapturesFromSquare(board: CheckersPiece[], sq: number): CheckersMove[] {
  const p = board[sq];
  if (!p) return [];
  const r = Math.floor(sq / 8);
  const c = sq % 8;
  const moves: CheckersMove[] = [];

  if (p.king) {
    // Flying king (damka): scan each diagonal any distance, capture a single enemy piece,
    // and land on ANY empty square beyond it until blocked.
    for (const [dr, dc] of ALL_DIAG_DIRS) {
      let nr = r + dr;
      let nc = c + dc;
      let enemySq: number | null = null;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const curSq = nr * 8 + nc;
        const occupant = board[curSq];
        if (enemySq === null) {
          if (!occupant) {
            nr += dr;
            nc += dc;
            continue;
          }
          if (occupant.color === p.color) break;
          enemySq = curSq;
        } else {
          if (occupant) break;
          moves.push({ from: sq, to: curSq, capturedSq: enemySq });
        }
        nr += dr;
        nc += dc;
      }
    }
    return moves;
  }

  // Regular shashka piece: may capture BOTH forward AND backward along all 4 diagonals
  for (const [dr, dc] of ALL_DIAG_DIRS) {
    const mr = r + dr;
    const mc = c + dc;
    const jr = r + dr * 2;
    const jc = c + dc * 2;
    if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8) {
      const midSq = mr * 8 + mc;
      const destSq = jr * 8 + jc;
      const mid = board[midSq];
      if (mid && mid.color !== p.color && !board[destSq]) {
        moves.push({ from: sq, to: destSq, capturedSq: midSq });
      }
    }
  }
  return moves;
}

export function getLegalCheckersMoves(state: CheckersState): CheckersMove[] {
  if (state.winner) return [];
  if (state.forcedFrom !== null) {
    return getCapturesFromSquare(state.board, state.forcedFrom);
  }

  const captures: CheckersMove[] = [];
  const steps: CheckersMove[] = [];

  for (let sq = 0; sq < 64; sq++) {
    const p = state.board[sq];
    if (!p || p.color !== state.turn) continue;
    captures.push(...getCapturesFromSquare(state.board, sq));

    const r = Math.floor(sq / 8);
    const c = sq % 8;
    if (p.king) {
      // Flying king (damka) slides any empty distance diagonally
      for (const [dr, dc] of ALL_DIAG_DIRS) {
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc;
          if (state.board[to]) break;
          steps.push({ from: sq, to });
          nr += dr;
          nc += dc;
        }
      }
    } else {
      for (const [dr, dc] of getStepDirs(p)) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc;
          if (!state.board[to]) steps.push({ from: sq, to });
        }
      }
    }
  }

  // Mandatory capture (sufka): if any capture exists, player must capture
  return captures.length > 0 ? captures : steps;
}

export function applyCheckersMove(state: CheckersState, move: CheckersMove): CheckersState {
  const nextBoard = state.board.slice();
  const piece = nextBoard[move.from];
  if (!piece) return state;

  nextBoard[move.from] = null;
  if (move.capturedSq !== undefined) {
    nextBoard[move.capturedSq] = null;
  }

  const destRow = Math.floor(move.to / 8);
  const crowned =
    piece.king || (piece.color === 'r' && destRow === 0) || (piece.color === 'b' && destRow === 7);
  nextBoard[move.to] = { color: piece.color, king: crowned };

  // Russian Checkers (shashki): multi-jump continues immediately even if promoted mid-sequence!
  if (move.capturedSq !== undefined) {
    const furtherJumps = getCapturesFromSquare(nextBoard, move.to);
    if (furtherJumps.length > 0) {
      return {
        board: nextBoard,
        turn: state.turn,
        forcedFrom: move.to,
        winner: null,
        lastMove: { from: move.from, to: move.to },
      };
    }
  }

  const nextTurn: CheckersColor = state.turn === 'r' ? 'b' : 'r';
  const nextDraft: CheckersState = {
    board: nextBoard,
    turn: nextTurn,
    forcedFrom: null,
    winner: null,
    lastMove: { from: move.from, to: move.to },
  };
  const oppMoves = getLegalCheckersMoves(nextDraft);
  if (oppMoves.length === 0) {
    nextDraft.winner = state.turn;
  }
  return nextDraft;
}

export function pickAiCheckersMove(state: CheckersState): CheckersMove | null {
  const legal = getLegalCheckersMoves(state);
  if (legal.length === 0) return null;
  const aiColor = state.turn;

  let bestScore = -Infinity;
  let best: CheckersMove[] = [];

  for (const m of legal) {
    const next = applyCheckersMove(state, m);
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const p = next.board[i];
      if (!p) continue;
      const val = p.king ? 26 : 10;
      const row = Math.floor(i / 8);
      const advance = p.king ? 0 : p.color === 'b' ? row * 0.35 : (7 - row) * 0.35;
      score += p.color === aiColor ? val + advance : -(val + advance);
    }
    if (next.winner === aiColor) score += 1000;
    if (m.capturedSq !== undefined) score += 7;
    if (next.forcedFrom === m.to) score += 10;

    if (score > bestScore) {
      bestScore = score;
      best = [m];
    } else if (score === bestScore) {
      best.push(m);
    }
  }
  return best[Math.floor(Math.random() * best.length)] ?? legal[0];
}

// ============================================================================
// UNO CARD GAME ENGINE (2–4 Players / Bots: Actions, Reverse, Wilds, +2, +4)
// ============================================================================

export type UnoColor = 'red' | 'blue' | 'green' | 'yellow';
export type UnoValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export interface UnoCard {
  id: string;
  color: UnoColor | 'wild';
  value: UnoValue;
}

export interface UnoState {
  deck: UnoCard[];
  discard: UnoCard[];
  hands: UnoCard[][];
  playerCount: 2 | 3 | 4;
  direction: 1 | -1;
  currentPlayer: number;
  activeColor: UnoColor;
  winner: number | null;
  statusMessage: string;
  unoCalled: boolean[];
}

const UNO_COLORS: UnoColor[] = ['red', 'blue', 'green', 'yellow'];

export function createUnoDeck(rng: () => number = Math.random): UnoCard[] {
  const cards: UnoCard[] = [];
  let seq = 1;
  for (const color of UNO_COLORS) {
    cards.push({ id: `u-${seq++}`, color, value: '0' });
    const doubled: UnoValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2'];
    for (const value of doubled) {
      cards.push({ id: `u-${seq++}`, color, value });
      cards.push({ id: `u-${seq++}`, color, value });
    }
  }
  for (let i = 0; i < 4; i++) {
    cards.push({ id: `u-${seq++}`, color: 'wild', value: 'wild' });
    cards.push({ id: `u-${seq++}`, color: 'wild', value: 'wild4' });
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function createUnoState(rng: () => number = Math.random, playerCount: 2 | 3 | 4 = 2): UnoState {
  const deck = createUnoDeck(rng);
  const hands: UnoCard[][] = Array.from({ length: playerCount }, () => deck.splice(0, 7));
  let firstIdx = deck.findIndex((c) => c.color !== 'wild' && !['skip', 'reverse', 'draw2'].includes(c.value));
  if (firstIdx < 0) firstIdx = 0;
  const [starter] = deck.splice(firstIdx, 1);
  const activeColor: UnoColor = starter.color === 'wild' ? 'red' : starter.color;
  return {
    deck,
    discard: [starter],
    hands,
    playerCount,
    direction: 1,
    currentPlayer: 0,
    activeColor,
    winner: null,
    statusMessage: `${playerCount}-Player UNO started! Active color is ${activeColor.toUpperCase()}.`,
    unoCalled: Array.from({ length: playerCount }, () => false),
  };
}

function stepUnoPlayer(current: number, direction: 1 | -1, playerCount: number, steps = 1): number {
  return ((current + direction * steps) % playerCount + playerCount) % playerCount;
}

export function canPlayUnoCard(card: UnoCard, topCard: UnoCard, activeColor: UnoColor): boolean {
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  return card.value === topCard.value;
}

function drawFromDeckWithReshuffle(
  deck: UnoCard[],
  discard: UnoCard[],
  count: number
): { drawn: UnoCard[]; deck: UnoCard[]; discard: UnoCard[] } {
  const workDeck = [...deck];
  let workDiscard = [...discard];
  const drawn: UnoCard[] = [];

  for (let i = 0; i < count; i++) {
    if (workDeck.length === 0 && workDiscard.length > 1) {
      const top = workDiscard[workDiscard.length - 1];
      const rest = workDiscard.slice(0, -1);
      workDeck.push(...rest);
      workDiscard = [top];
    }
    const nextCard = workDeck.shift();
    if (nextCard) drawn.push(nextCard);
  }
  return { drawn, deck: workDeck, discard: workDiscard };
}

export function playUnoCard(
  state: UnoState,
  playerIndex: number,
  cardId: string,
  chosenColor?: UnoColor
): UnoState {
  if (state.winner !== null || state.currentPlayer !== playerIndex) return state;
  const count = state.playerCount ?? state.hands.length;
  const dir: 1 | -1 = state.direction ?? 1;
  const hand = state.hands[playerIndex];
  if (!hand) return state;
  const cardIdx = hand.findIndex((c) => c.id === cardId);
  if (cardIdx < 0) return state;

  const card = hand[cardIdx];
  const topCard = state.discard[state.discard.length - 1];
  if (!canPlayUnoCard(card, topCard, state.activeColor)) return state;

  const nextHands = state.hands.map((h) => [...h]);
  nextHands[playerIndex].splice(cardIdx, 1);

  let nextDeck = [...state.deck];
  let nextDiscard = [...state.discard, card];
  const nextActiveColor: UnoColor = card.color === 'wild' ? chosenColor || 'red' : card.color;

  if (nextHands[playerIndex].length === 0) {
    return {
      deck: nextDeck,
      discard: nextDiscard,
      hands: nextHands,
      playerCount: count as 2 | 3 | 4,
      direction: dir,
      currentPlayer: playerIndex,
      activeColor: nextActiveColor,
      winner: playerIndex,
      statusMessage: `Player ${playerIndex + 1} wins the UNO match!`,
      unoCalled: state.unoCalled,
    };
  }

  let nextDirection: 1 | -1 = dir;
  let nextPlayer = stepUnoPlayer(playerIndex, nextDirection, count, 1);
  let statusMessage = `Player ${playerIndex + 1} played ${card.color === 'wild' ? nextActiveColor.toUpperCase() : card.color.toUpperCase()} ${card.value.toUpperCase()}.`;

  if (card.value === 'reverse') {
    if (count === 2) {
      nextPlayer = playerIndex;
      statusMessage = `Reverse! Player ${playerIndex + 1} plays again.`;
    } else {
      nextDirection = (dir * -1) as 1 | -1;
      nextPlayer = stepUnoPlayer(playerIndex, nextDirection, count, 1);
      statusMessage = `Reverse! Order flipped (${nextDirection === 1 ? 'Clockwise' : 'Counter-Clockwise'}).`;
    }
  } else if (card.value === 'skip') {
    const skipped = stepUnoPlayer(playerIndex, nextDirection, count, 1);
    nextPlayer = stepUnoPlayer(playerIndex, nextDirection, count, 2);
    statusMessage = `Skip! Player ${skipped + 1} loses a turn.`;
  } else if (card.value === 'draw2') {
    const victim = stepUnoPlayer(playerIndex, nextDirection, count, 1);
    const res = drawFromDeckWithReshuffle(nextDeck, nextDiscard, 2);
    nextDeck = res.deck;
    nextDiscard = res.discard;
    nextHands[victim].push(...res.drawn);
    nextPlayer = stepUnoPlayer(playerIndex, nextDirection, count, 2);
    statusMessage = `Draw +2! Player ${victim + 1} draws 2 cards and is skipped.`;
  } else if (card.value === 'wild4') {
    const victim = stepUnoPlayer(playerIndex, nextDirection, count, 1);
    const res = drawFromDeckWithReshuffle(nextDeck, nextDiscard, 4);
    nextDeck = res.deck;
    nextDiscard = res.discard;
    nextHands[victim].push(...res.drawn);
    nextPlayer = stepUnoPlayer(playerIndex, nextDirection, count, 2);
    statusMessage = `Wild +4! Active color ${nextActiveColor.toUpperCase()}; Player ${victim + 1} draws 4 cards.`;
  }

  const nextUnoCalled = [...state.unoCalled];
  if (nextHands[playerIndex].length > 1) nextUnoCalled[playerIndex] = false;

  return {
    deck: nextDeck,
    discard: nextDiscard,
    hands: nextHands,
    playerCount: count as 2 | 3 | 4,
    direction: nextDirection,
    currentPlayer: nextPlayer,
    activeColor: nextActiveColor,
    winner: null,
    statusMessage,
    unoCalled: nextUnoCalled,
  };
}

export function drawUnoCard(state: UnoState, playerIndex: number): UnoState {
  if (state.winner !== null || state.currentPlayer !== playerIndex) return state;
  const count = state.playerCount ?? state.hands.length;
  const dir: 1 | -1 = state.direction ?? 1;
  const res = drawFromDeckWithReshuffle(state.deck, state.discard, 1);
  const nextHands = state.hands.map((h) => [...h]);
  nextHands[playerIndex].push(...res.drawn);
  const nextPlayer = stepUnoPlayer(playerIndex, dir, count, 1);
  const nextUno = state.unoCalled.map((v, idx) => (idx === playerIndex ? false : v));

  return {
    deck: res.deck,
    discard: res.discard,
    hands: nextHands,
    playerCount: count as 2 | 3 | 4,
    direction: dir,
    currentPlayer: nextPlayer,
    activeColor: state.activeColor,
    winner: null,
    statusMessage: `Player ${playerIndex + 1} drew 1 card.`,
    unoCalled: nextUno,
  };
}

export function pickAiUnoMove(
  state: UnoState
): { action: 'play'; cardId: string; chosenColor: UnoColor } | { action: 'draw' } {
  const aiHand = state.hands[state.currentPlayer] ?? state.hands[1] ?? [];
  const topCard = state.discard[state.discard.length - 1];
  const playable = aiHand.filter((c) => canPlayUnoCard(c, topCard, state.activeColor));
  if (playable.length === 0) return { action: 'draw' };

  const colorCounts: Record<UnoColor, number> = { red: 0, blue: 0, green: 0, yellow: 0 };
  for (const c of aiHand) {
    if (c.color !== 'wild') colorCounts[c.color]++;
  }
  const bestColor = (Object.entries(colorCounts).sort((a, b) => b[1] - a[1])[0]?.[0] as UnoColor) || 'red';

  const scoreCard = (c: UnoCard): number => {
    if (c.value === 'draw2') return 50;
    if (c.value === 'skip' || c.value === 'reverse') return 42;
    if (c.color !== 'wild') return 30;
    if (c.value === 'wild') return 18;
    return 10;
  };
  playable.sort((a, b) => scoreCard(b) - scoreCard(a));
  return {
    action: 'play',
    cardId: playable[0].id,
    chosenColor: bestColor,
  };
}

