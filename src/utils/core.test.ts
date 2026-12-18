import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOOLS_CATALOG,
  TOOL_CATEGORIES,
  filterTools,
  pickRandomTool,
  getCategoryCounts,
  mergeCatalogWithOverrides,
  sortTools,
  getRelatedTools,
} from './toolsCatalog';
import {
  ELEMENT,
  SAND_ELEMENTS,
  createSandGrid,
  stampBrush,
  stepSandGrid,
  countParticles,
  buildSandPreset,
  buildStarterShowcase,
} from './fallingSand';
import { formatIsoDuration, formatCompactViews, parseDurationSeconds } from '../../server/youtube';
import {
  moveBoard2048,
  evaluateWordleGuess,
  createMineBoard,
  revealMineCell,
  checkTicTacToeWinner,
  getTicTacToeWinLine,
  pickMinimaxMove,
  stepGameOfLife,
  createChessState,
  getLegalChessMoves,
  applyChessMove,
  pickAiChessMove,
  CHESS_BOT_PRESETS,
  pickAiChessMoveWithElo,
  evaluateChessPosition,
  createCheckersState,
  getLegalCheckersMoves,
  applyCheckersMove,
  createUnoState,
  canPlayUnoCard,
  playUnoCard,
  drawUnoCard,
  pickAiUnoMove,
} from './gameLogic';
import {
  getTranslations,
  translateCategory,
  SUPPORTED_LANGUAGES,
} from './i18n';
import {
  computeAspectResize,
  rgbColorDistance,
  luminanceToAsciiChar,
  formatBytes,
} from './imageProcessor';
import {
  parseSavedCreations,
  addSavedCreation,
  removeSavedCreation,
  toggleFavoriteTool,
  pushRecentItem,
} from './creationsStore';
import {
  hashPasscode,
  verifyPasscodeHash,
  claimInitialAdminPasscode,
  verifyAdminPasscode,
  issueAdminToken,
  verifyAdminToken,
} from '../../server/auth';
import { evaluateMathExpression, formatMathNumber } from './mathParser';
import { createStarterSqlDatabase, executeSqlStatement } from './sqlEngine';
import { evaluateSpreadsheetCell } from '../components/tools/ProWorkspaceToolsSuite';
import {
  buildIeltsReading40,
  buildIeltsListening40,
  buildCefrMock35,
  buildDtmSatMock30,
} from './academyMocks';
import {
  applyCalculatorToken,
  getTrailingBinaryOperator,
} from '../components/tools/UtilitiesProSuite';
import {
  VOXEL_BLOCK_COUNT,
  getVoxelBlockMeta,
} from '../components/tools/VoxelWorldTool';
import {
  TOTAL_HUMAN_BONES,
  HUMAN_BONE_ATLAS,
} from '../components/tools/Medical3DSimulatorTool';

test('toolsCatalog contains >= 100 unique tools across all 15 categories', () => {
  assert.ok(TOOLS_CATALOG.length >= 100, `Expected >= 100 tools, got ${TOOLS_CATALOG.length}`);
  const ids = new Set(TOOLS_CATALOG.map((t) => t.id));
  assert.equal(ids.size, TOOLS_CATALOG.length, 'Tool IDs must be unique');

  const counts = getCategoryCounts(TOOLS_CATALOG);
  assert.equal(counts.All, TOOLS_CATALOG.length);
  for (const cat of TOOL_CATEGORIES) {
    if (cat !== 'All') {
      assert.ok(counts[cat] >= 4, `Category ${cat} should have at least 4 tools`);
    }
  }
});

test('toolsCatalog filtering, sorting, related tools, and admin override merging work', () => {
  const sandMatch = filterTools(TOOLS_CATALOG, 'All', 'electricity');
  assert.ok(sandMatch.some((t) => t.id === 'falling-sand'));

  const picked = pickRandomTool(TOOLS_CATALOG, 'falling-sand', 0);
  assert.notEqual(picked.id, 'falling-sand');

  const sorted = sortTools(TOOLS_CATALOG, 'popular', { 'youtube-finder': 99 });
  assert.equal(sorted[0].id, 'youtube-finder');

  const related = getRelatedTools(TOOLS_CATALOG, TOOLS_CATALOG[0], 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((t) => t.id !== TOOLS_CATALOG[0].id));

  const merged = mergeCatalogWithOverrides(
    TOOLS_CATALOG,
    [
      {
        id: 'custom-test-tool',
        title: 'Custom Test Tool',
        description: 'Created from admin',
        category: 'AI Experiments',
        kindLabel: 'Custom',
        tags: ['custom'],
        published: true,
        featured: false,
        isCustom: true,
      },
    ],
    ['joke-machine']
  );
  assert.ok(merged.some((t) => t.id === 'custom-test-tool'));
  assert.ok(!merged.some((t) => t.id === 'joke-machine'));
});

test('fallingSand supports all materials, oil floating, magnet pulling iron, energy reaction, Liquid N2 freezing, Clone, and starter canvas', () => {
  assert.ok(SAND_ELEMENTS.length >= 57, `Expected >= 57 elements, got ${SAND_ELEMENTS.length}`);
  const w = 24;
  const h = 24;
  const grid = createSandGrid(w, h);

  // Sand falls
  grid[2 * w + 5] = ELEMENT.SAND;
  stepSandGrid(grid, w, h, () => 0.5);
  assert.equal(grid[3 * w + 5], ELEMENT.SAND);

  // Oil floats above water inside a walled column
  const oilGrid = createSandGrid(8, 8);
  oilGrid[3 * 8 + 2] = ELEMENT.WALL;
  oilGrid[3 * 8 + 4] = ELEMENT.WALL;
  oilGrid[4 * 8 + 2] = ELEMENT.WALL;
  oilGrid[4 * 8 + 4] = ELEMENT.WALL;
  oilGrid[3 * 8 + 3] = ELEMENT.WATER;
  oilGrid[4 * 8 + 3] = ELEMENT.OIL;
  oilGrid[5 * 8 + 2] = ELEMENT.WALL;
  oilGrid[5 * 8 + 3] = ELEMENT.WALL;
  oilGrid[5 * 8 + 4] = ELEMENT.WALL;
  stepSandGrid(oilGrid, 8, 8, () => 0.5);
  assert.equal(oilGrid[3 * 8 + 3], ELEMENT.OIL);
  assert.equal(oilGrid[4 * 8 + 3], ELEMENT.WATER);

  // Magnet pulls nearby Iron along a shelf
  const magGrid = createSandGrid(12, 12);
  for (let x = 1; x <= 8; x++) {
    magGrid[6 * 12 + x] = ELEMENT.WALL;
  }
  magGrid[5 * 12 + 2] = ELEMENT.MAGNET;
  magGrid[5 * 12 + 6] = ELEMENT.IRON;
  stepSandGrid(magGrid, 12, 12, () => 0.5);
  assert.equal(magGrid[5 * 12 + 5], ELEMENT.IRON);

  // Pulse Core discharges energy when touching Fire
  const pulseGrid = createSandGrid(12, 12);
  pulseGrid[6 * 12 + 6] = ELEMENT.PULSE_CORE;
  pulseGrid[6 * 12 + 7] = ELEMENT.FIRE;
  stepSandGrid(pulseGrid, 12, 12, () => 0.3);
  assert.notEqual(pulseGrid[6 * 12 + 6], ELEMENT.PULSE_CORE);

  // Liquid Nitrogen cools Lava into Obsidian inside a walled container
  const cryoGrid = createSandGrid(8, 8);
  cryoGrid[4 * 8 + 2] = ELEMENT.WALL;
  cryoGrid[4 * 8 + 5] = ELEMENT.WALL;
  cryoGrid[5 * 8 + 2] = ELEMENT.WALL;
  cryoGrid[5 * 8 + 3] = ELEMENT.WALL;
  cryoGrid[5 * 8 + 4] = ELEMENT.WALL;
  cryoGrid[5 * 8 + 5] = ELEMENT.WALL;
  cryoGrid[4 * 8 + 3] = ELEMENT.LIQUID_NITROGEN;
  cryoGrid[4 * 8 + 4] = ELEMENT.LAVA;
  stepSandGrid(cryoGrid, 8, 8, () => 0.1);
  assert.equal(cryoGrid[4 * 8 + 4], ELEMENT.OBSIDIAN);

  // Clone duplicates adjacent Sand into empty space
  const cloneGrid = createSandGrid(6, 6);
  cloneGrid[2 * 6 + 2] = ELEMENT.CLONE;
  cloneGrid[1 * 6 + 2] = ELEMENT.SAND;
  stepSandGrid(cloneGrid, 6, 6, () => 0.1);
  assert.equal(cloneGrid[3 * 6 + 2], ELEMENT.SAND);

  // Starter showcase & presets populate particles cleanly
  const starter = buildStarterShowcase(60, 40);
  assert.ok(countParticles(starter) > 100);
  const preset = buildSandPreset('fireworks', 60, 40);
  assert.ok(countParticles(preset) > 40);
  stampBrush(preset, 60, 40, 10, 10, 3, ELEMENT.GOLD, () => 0.9, 'square', 'draw');
  assert.equal(preset[10 * 60 + 10], ELEMENT.GOLD);
});

test('gameLogic handles 2048 merges, Wordle scoring, Minesweeper cascade, Minimax, and Game of Life', () => {
  const res = moveBoard2048(
    [
      [2, 2, 4, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    'left'
  );
  assert.deepEqual(res.board[0], [4, 4, 0, 0]);
  assert.equal(res.gained, 4);
  assert.equal(res.moved, true);

  assert.deepEqual(evaluateWordleGuess('CRANE', 'CRATE'), [
    'correct',
    'correct',
    'correct',
    'absent',
    'correct',
  ]);

  const mines = createMineBoard(6, 6, 4, 0);
  assert.equal(mines[0].isMine, false);
  const afterReveal = revealMineCell(mines, 6, 6, 0);
  assert.equal(afterReveal[0].revealed, true);

  const tttBoard: Array<'X' | 'O' | null> = ['X', 'X', null, null, 'O', null, null, null, null];
  const blockIdx = pickMinimaxMove(tttBoard, 'O');
  assert.equal(blockIdx, 2);
  assert.equal(checkTicTacToeWinner(['X', 'X', 'X', null, 'O', 'O', null, null, null]), 'X');

  // Blinker oscillator in Game of Life
  const life = new Uint8Array(25);
  life[2 * 5 + 1] = 1;
  life[2 * 5 + 2] = 1;
  life[2 * 5 + 3] = 1;
  const nextLife = stepGameOfLife(life, 5, 5);
  assert.equal(nextLife[1 * 5 + 2], 1);
  assert.equal(nextLife[2 * 5 + 2], 1);
  assert.equal(nextLife[3 * 5 + 2], 1);
});

test('imageProcessor math & creationsStore helpers work accurately', () => {
  assert.deepEqual(computeAspectResize(1600, 800, 800, null, true), { width: 800, height: 400 });
  assert.equal(rgbColorDistance(0, 0, 0, 255, 255, 255) > 400, true);
  assert.equal(luminanceToAsciiChar(0, 0, 0), '@');
  assert.equal(formatBytes(2048), '2.0 KB');

  const added = addSavedCreation(
    [],
    { toolId: 'fortune-cookie', toolTitle: 'Fortune', title: 'Lucky', summary: '42' },
    'c1',
    '2026-12-15T00:00:00.000Z'
  );
  assert.equal(parseSavedCreations(JSON.stringify(added)).length, 1);
  assert.equal(removeSavedCreation(added, 'c1').length, 0);
  assert.deepEqual(toggleFavoriteTool([], 'falling-sand'), ['falling-sand']);
  assert.deepEqual(pushRecentItem(['a', 'b'], 'b', 5), ['b', 'a']);
});

test('server auth hashes passcodes with scrypt and signs/verifies bearer tokens', () => {
  const hash = hashPasscode('secret-123');
  assert.equal(verifyPasscodeHash('secret-123', hash), true);
  assert.equal(verifyPasscodeHash('wrong-pass', hash), false);

  const claim = claimInitialAdminPasscode('admin-pass-2026');
  assert.equal(claim.ok, true);
  assert.equal(verifyAdminPasscode('admin-pass-2026'), true);
  assert.equal(verifyAdminPasscode('nope'), false);

  const token = issueAdminToken();
  assert.equal(verifyAdminToken(token), true);
  assert.equal(verifyAdminToken(`${token}tampered`), false);
});

test('youtube helpers format ISO 8601 durations, parse seconds, and compact view counts accurately', () => {
  assert.equal(parseDurationSeconds('PT4M13S'), 253);
  assert.equal(parseDurationSeconds('PT1H02M05S'), 3725);
  assert.equal(formatIsoDuration('PT4M13S'), '4:13');
  assert.equal(formatIsoDuration('PT1H02M05S'), '1:02:05');
  assert.equal(formatIsoDuration('PT9S'), '0:09');
  assert.equal(formatIsoDuration('invalid'), '');

  assert.equal(formatCompactViews('1250000'), '1.3M views');
  assert.equal(formatCompactViews(4200), '4.2K views');
  assert.equal(formatCompactViews('0'), '');
});

test('TicTacToe win line, Chess legal moves/AI, and Checkers mandatory captures work cleanly', () => {
  assert.deepEqual(getTicTacToeWinLine(['X', 'X', 'X', null, 'O', null, null, null, null]), [0, 1, 2]);
  assert.equal(getTicTacToeWinLine(['X', 'O', 'X', null, null, null, null, null, null]), null);

  // Chess opening has 20 legal White moves (16 pawn + 4 knight)
  const chess = createChessState();
  const whiteMoves = getLegalChessMoves(chess);
  assert.equal(whiteMoves.length, 20);
  const e2e4 = whiteMoves.find((m) => m.from === 52 && m.to === 36);
  assert.ok(e2e4);
  const afterE4 = applyChessMove(chess, e2e4);
  assert.equal(afterE4.turn, 'b');
  const aiReply = pickAiChessMove(afterE4);
  assert.ok(aiReply !== null);

  // Checkers enforces mandatory capture when available
  const checkers = createCheckersState();
  assert.equal(getLegalCheckersMoves(checkers).length, 7);
  const capBoard = createCheckersState();
  capBoard.board.fill(null);
  capBoard.board[4 * 8 + 3] = { color: 'r', king: false };
  capBoard.board[3 * 8 + 4] = { color: 'b', king: false };
  capBoard.board[5 * 8 + 0] = { color: 'r', king: false };
  const forcedMoves = getLegalCheckersMoves(capBoard);
  assert.equal(forcedMoves.length, 1);
  assert.equal(forcedMoves[0].capturedSq, 3 * 8 + 4);
  const afterCap = applyCheckersMove(capBoard, forcedMoves[0]);
  assert.equal(afterCap.board[3 * 8 + 4], null);
  assert.equal(afterCap.board[2 * 8 + 5]?.color, 'r');
});

test('i18n translates dictionaries and categories cleanly across supported languages', () => {
  assert.ok(SUPPORTED_LANGUAGES.some((l) => l.code === 'ru'));
  assert.ok(SUPPORTED_LANGUAGES.some((l) => l.code === 'uz'));

  const ru = getTranslations('ru');
  assert.equal(ru.navDirectory, 'Каталог');
  assert.equal(translateCategory('AI Games', 'ru'), 'ИИ и игры');

  const uz = getTranslations('uz');
  assert.equal(uz.navDirectory, 'Katalog');
  assert.equal(translateCategory('AI Games', 'uz'), 'AI Oʻyinlar');
  assert.equal(translateCategory('AI Games', 'en'), 'AI Games');
});

test('Chess Coach ELO engine supports presets, legal moves across ratings, mate-in-1 detection at high ELO, and position eval', () => {
  assert.ok(CHESS_BOT_PRESETS.length >= 6);
  assert.equal(CHESS_BOT_PRESETS[0].elo, 250);

  const opening = createChessState();
  for (const elo of [250, 1200, 2400]) {
    const move = pickAiChessMoveWithElo(opening, elo, () => 0.42);
    assert.ok(move !== null, `Expected legal move at ELO ${elo}`);
  }

  // Mate-in-1 position for White: White Rook back-rank mate on a8 (0)
  const matePos = createChessState();
  matePos.board.fill(null);
  matePos.board[7] = { type: 'k', color: 'b' }; // h8
  matePos.board[14] = { type: 'p', color: 'b' }; // g7
  matePos.board[15] = { type: 'p', color: 'b' }; // h7
  matePos.board[13] = { type: 'p', color: 'b' }; // f7
  matePos.board[56] = { type: 'r', color: 'w' }; // a1
  matePos.board[60] = { type: 'k', color: 'w' }; // e1
  matePos.turn = 'w';

  const bestAt2400 = pickAiChessMoveWithElo(matePos, 2400, () => 0.5);
  assert.ok(bestAt2400);
  const afterMate = applyChessMove(matePos, bestAt2400);
  assert.equal(afterMate.status, 'checkmate');

  const coachReport = evaluateChessPosition(matePos);
  assert.ok(coachReport.bestMove);
  assert.equal(coachReport.bestMove.from, 56);
  assert.equal(coachReport.bestMove.to, 0);
  assert.ok(coachReport.evalPawns > 0);
});

test('expanded catalog contains >= 130 unique tools including 3D studios, Academy Pro, Global Library, and Document Studio', () => {
  assert.ok(TOOLS_CATALOG.length >= 130, `Expected >= 130 tools, got ${TOOLS_CATALOG.length}`);
  const expectedIds = [
    'medical-3d-lab',
    'voxel-world-2',
    'time-travel-earth',
    'world-map-explorer',
    'global-library',
    'document-studio',
    'academy-ielts-pro',
    'academy-languages-pro',
    'academy-math-grapher',
    'academy-grant-prep',
    'interactive-whiteboard',
    'scientific-calculator-pro',
    'sql-playground-pro',
  ];
  for (const id of expectedIds) {
    assert.ok(TOOLS_CATALOG.some((t) => t.id === id), `Missing catalog tool: ${id}`);
  }
});

test('mathParser safely evaluates arithmetic, trig, factorials, variables, and division-by-zero errors', () => {
  const basic = evaluateMathExpression('2 + 3 * 4');
  assert.equal(basic.ok, true);
  assert.equal(basic.value, 14);

  const trig = evaluateMathExpression('sin(rad(90))');
  assert.equal(trig.ok, true);
  assert.ok(Math.abs((trig.value ?? 0) - 1) < 1e-9);

  const fact = evaluateMathExpression('5!');
  assert.equal(fact.ok, true);
  assert.equal(fact.value, 120);

  const fnVal = evaluateMathExpression('x^2 + 2*x', { x: 3 });
  assert.equal(fnVal.ok, true);
  assert.equal(fnVal.value, 15);
  assert.equal(formatMathNumber(fnVal.value ?? 0), '15');

  const divZero = evaluateMathExpression('10 / 0');
  assert.equal(divZero.ok, false);
});

test('sqlEngine runs SELECT, WHERE, GROUP BY, SUM, INSERT INTO, and CREATE TABLE cleanly', () => {
  const db = createStarterSqlDatabase();

  const groupRes = executeSqlStatement(
    db,
    'SELECT agency, COUNT(*) AS total, SUM(budget_m) AS spend FROM missions GROUP BY agency ORDER BY spend DESC'
  );
  assert.equal(groupRes.ok, true);
  assert.ok(groupRes.rows.length >= 2);

  const createRes = executeSqlStatement(db, 'CREATE TABLE notes (id, topic)');
  assert.equal(createRes.ok, true);

  const insRes = executeSqlStatement(db, "INSERT INTO notes VALUES (1, 'Optics')");
  assert.equal(insRes.ok, true);

  const selRes = executeSqlStatement(db, "SELECT id, topic FROM notes WHERE topic = 'Optics'");
  assert.equal(selRes.ok, true);
  assert.equal(selRes.rows.length, 1);
  assert.equal(selRes.rows[0].topic, 'Optics');
});

test('spreadsheet formula evaluator computes cell arithmetic, SUM/AVG ranges, and cycle detection', () => {
  const cells: Record<string, string> = {
    B2: '45',
    C2: '4',
    D2: '=B2*C2',
    D3: '20',
    D4: '50',
    D5: '=SUM(D2:D4)',
    D6: '=AVG(D2:D4)',
    E1: '=E2',
    E2: '=E1',
  };

  assert.equal(evaluateSpreadsheetCell(cells.D2, cells), '180');
  assert.equal(evaluateSpreadsheetCell(cells.D5, cells), '250');
  assert.equal(evaluateSpreadsheetCell(cells.D6, cells), '83.33');
  assert.equal(evaluateSpreadsheetCell(cells.E1, cells), '#CYCLE!');
});

test('UNO Card Engine deals 7 cards, validates plays, resolves +2/wild4, and runs AI move selection', () => {
  assert.ok(TOOLS_CATALOG.some((t) => t.id === 'uno-card-arena'));

  const state = createUnoState(() => 0.37);
  assert.equal(state.hands[0].length, 7);
  assert.equal(state.hands[1].length, 7);
  assert.equal(state.currentPlayer, 0);

  // Put a guaranteed red Draw2 in Player 1 hand and red 5 on top
  state.discard = [{ id: 'top', color: 'red', value: '5' }];
  state.activeColor = 'red';
  state.hands[0] = [
    { id: 'p1-draw2', color: 'red', value: 'draw2' },
    { id: 'p1-wild4', color: 'wild', value: 'wild4' },
  ];
  state.hands[1] = [
    { id: 'p2-blue1', color: 'blue', value: '1' },
    { id: 'p2-green3', color: 'green', value: '3' },
  ];

  assert.equal(canPlayUnoCard(state.hands[0][0], state.discard[0], 'red'), true);
  assert.equal(canPlayUnoCard({ id: 'x', color: 'blue', value: '9' }, state.discard[0], 'red'), false);

  const afterDraw2 = playUnoCard(state, 0, 'p1-draw2');
  assert.equal(afterDraw2.hands[1].length, 4);
  assert.equal(afterDraw2.currentPlayer, 0); // +2 skips opponent

  const afterWild4 = playUnoCard(afterDraw2, 0, 'p1-wild4', 'blue');
  assert.equal(afterWild4.winner, 0);
  assert.equal(afterWild4.activeColor, 'blue');

  const drawnState = drawUnoCard(state, 0);
  assert.equal(drawnState.hands[0].length, 3);
  assert.equal(drawnState.currentPlayer, 1);

  const aiDecision = pickAiUnoMove(drawnState);
  assert.ok(aiDecision.action === 'draw' || aiDecision.action === 'play');
});

test('expanded 195+ catalog, Academy 40Q/35Q/30Q mock builders, and 4-player UNO Reverse/Skip mechanics work cleanly', () => {
  assert.ok(TOOLS_CATALOG.length >= 190, `Expected >= 190 tools, got ${TOOLS_CATALOG.length}`);
  const expectedNewIds = [
    'ms-paint-classic',
    'smart-product-finder',
    'academy-cefr-pro',
    'academy-dtm-sat-pro',
    'academy-certificate-forge',
  ];
  for (const id of expectedNewIds) {
    assert.ok(TOOLS_CATALOG.some((t) => t.id === id), `Missing catalog tool: ${id}`);
  }

  const ieltsRead = buildIeltsReading40();
  assert.equal(ieltsRead.questions.length, 40);
  const ieltsListen = buildIeltsListening40();
  assert.equal(ieltsListen.questions.length, 40);
  const cefrB2 = buildCefrMock35('B2');
  assert.equal(cefrB2.questions.length, 35);
  const dtm = buildDtmSatMock30('dtm');
  assert.equal(dtm.questions.length, 30);
  const sat = buildDtmSatMock30('sat');
  assert.equal(sat.questions.length, 30);

  const uno4 = createUnoState(() => 0.37, 4);
  assert.equal(uno4.hands.length, 4);
  assert.equal(uno4.direction, 1);
  uno4.discard = [{ id: 'top4', color: 'blue', value: '4' }];
  uno4.activeColor = 'blue';
  uno4.hands[0] = [
    { id: 'rev-blue', color: 'blue', value: 'reverse' },
    { id: 'num-blue', color: 'blue', value: '7' },
  ];
  uno4.hands[1] = [{ id: 's1', color: 'red', value: '2' }];
  uno4.hands[2] = [{ id: 's2', color: 'green', value: '3' }];
  uno4.hands[3] = [{ id: 's3', color: 'blue', value: '8' }];

  const afterReverse = playUnoCard(uno4, 0, 'rev-blue');
  assert.equal(afterReverse.direction, -1);
  assert.equal(afterReverse.currentPlayer, 3);

  const afterNext = playUnoCard(afterReverse, 3, 's3');
  assert.equal(afterNext.winner, 3);
});

test('Melord AI assistant catalog, calculator operator replacement, 5120+ voxel blocks, 206 bones, and differentiated CEFR/IELTS/DTM/SAT mocks', () => {
  assert.ok(TOOLS_CATALOG.some((t) => t.id === 'melord-ai-assistant'), 'Missing melord-ai-assistant in catalog');

  // Calculator operator deduplication & decimal safety
  let calc = '0';
  calc = applyCalculatorToken(calc, '8');
  calc = applyCalculatorToken(calc, '×');
  calc = applyCalculatorToken(calc, '×');
  calc = applyCalculatorToken(calc, '×');
  assert.equal(calc, '8×');
  assert.equal(getTrailingBinaryOperator(calc), '×');
  calc = applyCalculatorToken(calc, '+');
  assert.equal(calc, '8+');
  assert.equal(getTrailingBinaryOperator(calc), '+');
  let dec = applyCalculatorToken('1.2', '.');
  assert.equal(dec, '1.2');
  dec = applyCalculatorToken(dec, '+');
  dec = applyCalculatorToken(dec, '3');
  dec = applyCalculatorToken(dec, '.');
  dec = applyCalculatorToken(dec, '5');
  assert.equal(dec, '1.2+3.5');

  // Voxel block universe >= 5000 blocks
  assert.ok(VOXEL_BLOCK_COUNT >= 5000, `Expected >= 5000 voxel blocks, got ${VOXEL_BLOCK_COUNT}`);
  const sampleBlock0 = getVoxelBlockMeta(0);
  const sampleBlock5000 = getVoxelBlockMeta(5000);
  assert.ok(sampleBlock0.name.length > 0);
  assert.notEqual(sampleBlock0.name, sampleBlock5000.name);

  // Human skeletal atlas totals 206 bones
  assert.equal(TOTAL_HUMAN_BONES, 206);
  assert.ok(HUMAN_BONE_ATLAS.length >= 6);

  // Academy mocks: distinct non-duplicated questions across parts & CEFR tiers
  const ieltsR = buildIeltsReading40();
  const ieltsL = buildIeltsListening40();
  assert.equal(ieltsR.questions.length, 40);
  assert.equal(ieltsL.questions.length, 40);
  assert.equal(new Set(ieltsR.questions.map((q) => q.question)).size, 40);
  assert.equal(new Set(ieltsL.questions.map((q) => q.question)).size, 40);

  const cefrA1 = buildCefrMock35('A1');
  const cefrB2 = buildCefrMock35('B2');
  const cefrC1 = buildCefrMock35('C1');
  assert.equal(cefrA1.questions.length, 35);
  assert.equal(cefrB2.questions.length, 35);
  assert.equal(cefrC1.questions.length, 35);
  assert.equal(new Set(cefrA1.questions.map((q) => q.question)).size, 35);
  assert.equal(new Set(cefrB2.questions.map((q) => q.question)).size, 35);
  assert.equal(new Set(cefrC1.questions.map((q) => q.question)).size, 35);
  assert.notEqual(cefrA1.questions[0].question, cefrB2.questions[0].question);
  assert.notEqual(cefrB2.questions[0].question, cefrC1.questions[0].question);

  const dtm = buildDtmSatMock30('dtm');
  const sat = buildDtmSatMock30('sat');
  assert.equal(dtm.questions.length, 30);
  assert.equal(sat.questions.length, 30);
  assert.equal(new Set(dtm.questions.map((q) => q.question)).size, 30);
  assert.equal(new Set(sat.questions.map((q) => q.question)).size, 30);
});

test('Academy multi-set Test 1/2/3 builders generate distinct question sets and balanced A/B/C/D distribution', () => {
  const r1 = buildIeltsReading40(1);
  const r2 = buildIeltsReading40(2);
  const r3 = buildIeltsReading40(3);
  assert.equal(r1.questions.length, 40);
  assert.equal(r2.questions.length, 40);
  assert.equal(r3.questions.length, 40);
  assert.notEqual(r1.questions[0].question, r2.questions[0].question);
  assert.notEqual(r2.questions[0].question, r3.questions[0].question);

  const l1 = buildIeltsListening40(1);
  const l2 = buildIeltsListening40(2);
  const l3 = buildIeltsListening40(3);
  assert.equal(l1.questions.length, 40);
  assert.equal(l2.questions.length, 40);
  assert.equal(l3.questions.length, 40);
  assert.notEqual(l1.questions[0].question, l2.questions[0].question);
  assert.notEqual(l2.questions[0].question, l3.questions[0].question);

  const c1 = buildCefrMock35('B2', 1);
  const c2 = buildCefrMock35('B2', 2);
  const c3 = buildCefrMock35('B2', 3);
  assert.equal(c1.questions.length, 35);
  assert.equal(c2.questions.length, 35);
  assert.equal(c3.questions.length, 35);
  assert.notEqual(c1.questions[0].question, c2.questions[0].question);
  assert.notEqual(c2.questions[0].question, c3.questions[0].question);

  const d1 = buildDtmSatMock30('dtm', 1);
  const d2 = buildDtmSatMock30('dtm', 2);
  const s1 = buildDtmSatMock30('sat', 1);
  const s3 = buildDtmSatMock30('sat', 3);
  assert.notEqual(d1.questions[0].question, d2.questions[0].question);
  assert.notEqual(s1.questions[0].question, s3.questions[0].question);

  // Check balanced answer distribution (A/B/C/D each >= 5 of 40)
  for (const mock of [r1, l1]) {
    const counts = [0, 0, 0, 0];
    for (const q of mock.questions) {
      counts[q.correctIndex] = (counts[q.correctIndex] ?? 0) + 1;
    }
    for (let idx = 0; idx < 4; idx++) {
      assert.ok(counts[idx] >= 5, `Expected option index ${idx} >= 5 in 40Q mock, got ${JSON.stringify(counts)}`);
    }
  }
});

test('fallingSand lava melts metals and heat-sensitive materials while preserving obsidian and wall', () => {
  const meltGrid = createSandGrid(8, 8);
  // Wall basin so lava stays next to iron
  meltGrid[4 * 8 + 2] = ELEMENT.WALL;
  meltGrid[4 * 8 + 5] = ELEMENT.WALL;
  meltGrid[5 * 8 + 2] = ELEMENT.WALL;
  meltGrid[5 * 8 + 3] = ELEMENT.WALL;
  meltGrid[5 * 8 + 4] = ELEMENT.WALL;
  meltGrid[5 * 8 + 5] = ELEMENT.WALL;
  meltGrid[4 * 8 + 3] = ELEMENT.LAVA;
  meltGrid[4 * 8 + 4] = ELEMENT.IRON;
  // RNG low enough to trigger melt probability
  for (let t = 0; t < 4; t++) {
    stepSandGrid(meltGrid, 8, 8, () => 0.01);
  }
  assert.notEqual(meltGrid[4 * 8 + 4], ELEMENT.IRON, 'Lava should melt adjacent IRON');
  assert.equal(meltGrid[5 * 8 + 3], ELEMENT.WALL, 'WALL should resist lava melting');

  const obsGrid = createSandGrid(6, 6);
  obsGrid[3 * 6 + 2] = ELEMENT.LAVA;
  obsGrid[3 * 6 + 3] = ELEMENT.OBSIDIAN;
  obsGrid[4 * 6 + 2] = ELEMENT.OBSIDIAN;
  obsGrid[4 * 6 + 3] = ELEMENT.OBSIDIAN;
  stepSandGrid(obsGrid, 6, 6, () => 0.01);
  assert.equal(obsGrid[3 * 6 + 3], ELEMENT.OBSIDIAN, 'OBSIDIAN should resist lava melting');
});

test('Chess 3500 ELO presets and zero-jitter max tier plus Russian Checkers backward capture, flying king, and promotion multi-jump work', () => {
  const maxPreset = CHESS_BOT_PRESETS[CHESS_BOT_PRESETS.length - 1];
  assert.equal(maxPreset.elo, 3500);
  const opening = createChessState();
  const moveA = pickAiChessMoveWithElo(opening, 3500, () => 0.05);
  const moveB = pickAiChessMoveWithElo(opening, 3500, () => 0.95);
  assert.ok(moveA && moveB);
  assert.equal(moveA.from, moveB.from, '3500 ELO should be deterministic');
  assert.equal(moveA.to, moveB.to, '3500 ELO should be deterministic');

  // Russian Checkers: regular White piece ('r', moves UP toward row 0) can capture BACKWARD (down toward row 7)
  const backCap = createCheckersState();
  backCap.board.fill(null);
  backCap.turn = 'r';
  backCap.board[2 * 8 + 3] = { color: 'r', king: false };
  backCap.board[3 * 8 + 4] = { color: 'b', king: false }; // behind white!
  const backMoves = getLegalCheckersMoves(backCap);
  assert.equal(backMoves.length, 1);
  assert.equal(backMoves[0].to, 4 * 8 + 5);
  assert.equal(backMoves[0].capturedSq, 3 * 8 + 4);

  // Russian Checkers: Flying King (damka) slides & captures across multiple squares and lands on any square beyond
  const flyKing = createCheckersState();
  flyKing.board.fill(null);
  flyKing.turn = 'r';
  flyKing.board[6 * 8 + 1] = { color: 'r', king: true };
  flyKing.board[4 * 8 + 3] = { color: 'b', king: false };
  const kingMoves = getLegalCheckersMoves(flyKing);
  assert.ok(kingMoves.some((m) => m.capturedSq === 4 * 8 + 3 && m.to === 3 * 8 + 4));
  assert.ok(kingMoves.some((m) => m.capturedSq === 4 * 8 + 3 && m.to === 2 * 8 + 5));
  assert.ok(kingMoves.some((m) => m.capturedSq === 4 * 8 + 3 && m.to === 1 * 8 + 6));
  assert.ok(kingMoves.some((m) => m.capturedSq === 4 * 8 + 3 && m.to === 0 * 8 + 7));

  // Russian Checkers: Multi-jump continues even after promoting to king mid-sequence
  const promoJump = createCheckersState();
  promoJump.board.fill(null);
  promoJump.turn = 'r';
  promoJump.board[2 * 8 + 1] = { color: 'r', king: false };
  promoJump.board[1 * 8 + 2] = { color: 'b', king: false };
  promoJump.board[2 * 8 + 5] = { color: 'b', king: false };
  const firstPromoCap = getLegalCheckersMoves(promoJump).find((m) => m.to === 0 * 8 + 3);
  assert.ok(firstPromoCap);
  const afterPromoCap = applyCheckersMove(promoJump, firstPromoCap);
  assert.equal(afterPromoCap.board[0 * 8 + 3]?.king, true, 'Piece should promote to Damka');
  assert.equal(afterPromoCap.forcedFrom, 0 * 8 + 3, 'Should continue multi-jump as Damka');
  assert.equal(afterPromoCap.turn, 'r', 'Turn should stay with White during multi-jump');
});
