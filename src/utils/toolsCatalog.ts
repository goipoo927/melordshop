export type VariantId = 'midnight' | 'editorial';

export type ToolCategory =
  | 'All'
  | 'AI Games'
  | 'AI Image Studio'
  | 'AI Video Tools'
  | 'AI Music and Audio'
  | 'AI Writing'
  | 'AI Chat and Characters'
  | 'AI Education'
  | 'AI Productivity'
  | 'AI Experiments'
  | 'Physics and Simulations'
  | 'YouTube and Media Discovery'
  | 'Creative Generators'
  | 'Fun and Entertainment'
  | 'Developer Tools'
  | 'Random Generators';

export type ToolId = string;

export type ToolEngineType =
  | 'falling-sand'
  | 'simulation'
  | 'game'
  | 'mystery'
  | 'dystopia'
  | 'chat'
  | 'picture-studio'
  | 'youtube'
  | 'audio'
  | 'dev-utility'
  | 'creative-json'
  | 'ai-parametric'
  | 'medical-3d'
  | 'voxel-world'
  | 'time-travel-earth'
  | 'world-map'
  | 'academy'
  | 'library'
  | 'document-studio'
  | 'whiteboard'
  | 'utility-pro'
  | 'pro-suite'
  | 'ms-paint'
  | 'shopping-finder'
  | 'math-studio'
  | 'ai-assistant';

export interface ParametricAiConfig {
  inputLabel: string;
  inputPlaceholder: string;
  exampleInputs: string[];
  optionLabel?: string;
  options?: string[];
  promptGuidance: string;
}

export interface ToolDefinition {
  id: ToolId;
  indexNumber: string;
  title: string;
  category: Exclude<ToolCategory, 'All'>;
  subcategory: string;
  kindLabel: string;
  description: string;
  tags: string[];
  engineType: ToolEngineType;
  enginePreset?: string;
  featured?: boolean;
  published?: boolean;
  isCustom?: boolean;
  imageUrl?: string;
  aiConfig?: ParametricAiConfig;
}

export const HERO_IMAGE_URL = '/src/assets/images/hero_bored_playground_1797366857480.jpg';

export const TOOL_CATEGORIES: ToolCategory[] = [
  'All',
  'Physics and Simulations',
  'AI Games',
  'AI Image Studio',
  'YouTube and Media Discovery',
  'AI Chat and Characters',
  'AI Writing',
  'AI Video Tools',
  'AI Music and Audio',
  'AI Education',
  'AI Productivity',
  'AI Experiments',
  'Creative Generators',
  'Fun and Entertainment',
  'Developer Tools',
  'Random Generators',
];

function makeAiTool(
  index: number,
  id: string,
  title: string,
  category: Exclude<ToolCategory, 'All'>,
  subcategory: string,
  kindLabel: string,
  description: string,
  tags: string[],
  aiConfig: ParametricAiConfig
): ToolDefinition {
  return {
    id,
    indexNumber: String(index).padStart(3, '0'),
    title,
    category,
    subcategory,
    kindLabel,
    description,
    tags,
    engineType: 'ai-parametric',
    published: true,
    aiConfig,
  };
}

export const TOOLS_CATALOG: ToolDefinition[] = [
  {
    id: 'melord-ai-assistant',
    indexNumber: '000',
    title: 'Melord AI Assistant & Vision Studio',
    category: 'AI Chat and Characters',
    subcategory: 'AI Assistant',
    kindLabel: 'AI Chat & Vision',
    description:
      'Chat with Melord AI, upload photos for instant visual analysis, generate custom vector illustrations, or jump directly to any workspace.',
    tags: ['ai', 'assistant', 'chat', 'vision', 'svg', 'melord', 'helper'],
    engineType: 'ai-assistant',
    featured: true,
    published: true,
  },
  // 1. Physics and Simulations (5 tools)
  {
    id: 'falling-sand',
    indexNumber: '001',
    title: 'Falling Sand Lab Pro',
    category: 'Physics and Simulations',
    subcategory: 'Cellular Automata',
    kindLabel: '56-Material Sandbox',
    description:
      'Draw with 56+ interacting elements—sand, lava, oil, acid, energy cores, mercury, liquid nitrogen, plasma, clone, termites, and void—with zoom, heat view, and presets.',
    tags: ['sand', 'physics', 'lava', 'water', 'electricity', 'energy', 'plasma', 'sandbox', 'particles'],
    engineType: 'falling-sand',
    featured: true,
    published: true,
    imageUrl: '/src/assets/images/tool_falling_sand_1797366857217.jpg',
  },
  {
    id: 'game-of-life',
    indexNumber: '002',
    title: "Conway's Game of Life",
    category: 'Physics and Simulations',
    subcategory: 'Cellular Automata',
    kindLabel: 'Life Simulator',
    description:
      'Paint living cells onto an infinite-feeling toroidal grid with Glider Gun, Pulsar, and Spaceship presets plus variable step speed.',
    tags: ['conway', 'cellular', 'automata', 'simulation', 'math'],
    engineType: 'simulation',
    enginePreset: 'game-of-life',
    published: true,
  },
  {
    id: 'gravity-orbits',
    indexNumber: '003',
    title: 'Gravity & Orbit Lab',
    category: 'Physics and Simulations',
    subcategory: 'Astrophysics',
    kindLabel: 'N-Body Sandbox',
    description:
      'Launch planets around a central star, adjust gravitational constant, and trace real-time orbital ellipses and slingshots.',
    tags: ['gravity', 'orbits', 'space', 'physics', 'planets'],
    engineType: 'simulation',
    enginePreset: 'gravity-orbits',
    published: true,
  },
  {
    id: 'boids-swarm',
    indexNumber: '004',
    title: 'Boids Flocking Swarm',
    category: 'Physics and Simulations',
    subcategory: 'Emergent Behavior',
    kindLabel: 'Swarm Dynamics',
    description:
      'Tune separation, alignment, and cohesion sliders to watch autonomous flocks weave around your cursor in real time.',
    tags: ['boids', 'swarm', 'flocking', 'emergence', 'simulation'],
    engineType: 'simulation',
    enginePreset: 'boids-swarm',
    published: true,
  },
  {
    id: 'wave-tank',
    indexNumber: '005',
    title: 'Wave Interference Tank',
    category: 'Physics and Simulations',
    subcategory: 'Fluid & Optics',
    kindLabel: 'Ripple Physics',
    description:
      'Tap the surface or drop dual harmonic emitters to observe constructive and destructive wave interference patterns.',
    tags: ['waves', 'ripples', 'interference', 'water', 'physics'],
    engineType: 'simulation',
    enginePreset: 'wave-tank',
    published: true,
  },

  // 2. AI Games (14 tools)
  {
    id: 'dystopia-2030',
    indexNumber: '006',
    title: 'Dystopia 2030',
    category: 'AI Games',
    subcategory: 'Interactive Fiction',
    kindLabel: 'Survival RPG',
    description:
      'Survive a rain-slicked 2030 metropolis of flying transit pods, ration kiosks, inventory gear, and underground relay hackers.',
    tags: ['rpg', 'cyberpunk', 'story', 'adventure', '2030'],
    engineType: 'dystopia',
    featured: true,
    published: true,
    imageUrl: '/src/assets/images/tool_dystopia_2030_1797366857580.jpg',
  },
  {
    id: 'murder-mystery',
    indexNumber: '007',
    title: 'Murder Mystery Noir',
    category: 'AI Games',
    subcategory: 'Detective & Deduction',
    kindLabel: 'Case Solver',
    description:
      'Inspect a freshly generated noir crime scene, interrogate three suspects, spot alibi cracks, and solve the case.',
    tags: ['mystery', 'detective', 'noir', 'deduction', 'crime'],
    engineType: 'mystery',
    published: true,
  },
  {
    id: 'game-trivia',
    indexNumber: '008',
    title: 'Trivia Showdown Arena',
    category: 'AI Games',
    subcategory: 'Trivia & Quiz',
    kindLabel: 'Custom Quiz',
    description:
      'Challenge yourself with 5-question AI-generated trivia rounds on any niche topic, difficulty level, and instant explanations.',
    tags: ['trivia', 'quiz', 'knowledge', 'game'],
    engineType: 'game',
    enginePreset: 'trivia',
    published: true,
  },
  {
    id: 'game-2048',
    indexNumber: '009',
    title: '2048 Neon Grid',
    category: 'AI Games',
    subcategory: 'Puzzle & Number',
    kindLabel: 'Tile Merge',
    description:
      'Slide and merge matching powers of two on a 4x4 board with undo support, keyboard controls, and local high-score tracking.',
    tags: ['2048', 'puzzle', 'numbers', 'strategy'],
    engineType: 'game',
    enginePreset: '2048',
    published: true,
  },
  {
    id: 'game-minesweeper',
    indexNumber: '010',
    title: 'Minesweeper Tactician',
    category: 'AI Games',
    subcategory: 'Logic & Grid',
    kindLabel: 'Mine Logic',
    description:
      'Clear hidden minefields across Easy, Medium, and Hard grids with flag-placement mode, timer, and cascade reveals.',
    tags: ['minesweeper', 'logic', 'puzzle', 'classic'],
    engineType: 'game',
    enginePreset: 'minesweeper',
    published: true,
  },
  {
    id: 'game-wordle',
    indexNumber: '011',
    title: 'Five-Letter Cipher',
    category: 'AI Games',
    subcategory: 'Word Games',
    kindLabel: 'Word Deduction',
    description:
      'Crack the secret 5-letter word in six guesses using an interactive keyboard with clear color and symbol feedback.',
    tags: ['word', 'puzzle', 'vocabulary', 'cipher'],
    engineType: 'game',
    enginePreset: 'wordle',
    published: true,
  },
  {
    id: 'game-memory',
    indexNumber: '012',
    title: 'Memory Card Matrix',
    category: 'AI Games',
    subcategory: 'Memory',
    kindLabel: 'Pair Matching',
    description:
      'Flip cards and match pairs across 4x4 or 6x4 grids while tracking moves, streak accuracy, and fastest clear times.',
    tags: ['memory', 'cards', 'brain', 'matching'],
    engineType: 'game',
    enginePreset: 'memory',
    published: true,
  },
  {
    id: 'game-reaction',
    indexNumber: '013',
    title: 'Reflex & Reaction Lab',
    category: 'AI Games',
    subcategory: 'Reaction & Reflex',
    kindLabel: 'Speed Test',
    description:
      'Measure your visual reaction speed in milliseconds and chase shrinking precision targets with personal best tracking.',
    tags: ['reaction', 'reflex', 'aim', 'speed'],
    engineType: 'game',
    enginePreset: 'reaction',
    published: true,
  },
  {
    id: 'game-anagram',
    indexNumber: '014',
    title: 'Anagram Blitz',
    category: 'AI Games',
    subcategory: 'Word Games',
    kindLabel: 'Word Scramble',
    description:
      'Unscramble rapid-fire jumbled words before the clock runs down, or switch to Zen mode with letter hints.',
    tags: ['anagram', 'words', 'scramble', 'speed'],
    engineType: 'game',
    enginePreset: 'anagram',
    published: true,
  },
  {
    id: 'game-sudoku',
    indexNumber: '015',
    title: 'Mini Sudoku 6x6',
    category: 'AI Games',
    subcategory: 'Logic & Number',
    kindLabel: 'Number Grid',
    description:
      'Solve crisp 6x6 Sudoku boards with instant conflict highlighting, multiple difficulty seeds, and completion validation.',
    tags: ['sudoku', 'logic', 'numbers', 'puzzle'],
    engineType: 'game',
    enginePreset: 'sudoku',
    published: true,
  },
  {
    id: 'game-tictactoe',
    indexNumber: '016',
    title: 'Minimax Tic-Tac-Toe',
    category: 'AI Games',
    subcategory: 'Strategy',
    kindLabel: 'AI or 2P Local',
    description:
      'Challenge an unbeatable Minimax AI, Casual AI, or play 2-Player Local pass-and-play on one device with illuminated win lines.',
    tags: ['tictactoe', 'strategy', 'minimax', 'ai', '2player', 'local'],
    engineType: 'game',
    enginePreset: 'tictactoe',
    published: true,
  },
  {
    id: 'game-chess',
    indexNumber: '107',
    title: 'Chess Studio (AI & 2P)',
    category: 'AI Games',
    subcategory: 'Board & Strategy',
    kindLabel: 'Chess · AI or 2P',
    description:
      'Full-rules 8×8 Chess with castling, en passant, pawn promotion, tactical AI engine, undo, move history, and 2-Player pass-and-play.',
    tags: ['chess', 'board', 'strategy', '2player', 'ai', 'checkmate'],
    engineType: 'game',
    enginePreset: 'chess',
    featured: true,
    published: true,
  },
  {
    id: 'game-checkers',
    indexNumber: '108',
    title: 'Checkers & Draughts Arena',
    category: 'AI Games',
    subcategory: 'Board & Strategy',
    kindLabel: 'Checkers · AI or 2P',
    description:
      'Classic 8×8 Draughts with mandatory captures, multi-jump chaining, crowned Kings, smart AI opponent, and 2-Player same-device mode.',
    tags: ['checkers', 'draughts', 'board', '2player', 'strategy'],
    engineType: 'game',
    enginePreset: 'checkers',
    published: true,
  },
  {
    id: 'game-snake',
    indexNumber: '017',
    title: 'Retro Snake Grid',
    category: 'AI Games',
    subcategory: 'Arcade',
    kindLabel: 'Arcade Classic',
    description:
      'Steer through crisp arcade lanes with arrow keys or touch pads, toggle wrap-around walls, and chase your high score.',
    tags: ['snake', 'arcade', 'retro', 'canvas'],
    engineType: 'game',
    enginePreset: 'snake',
    published: true,
  },
  {
    id: 'game-simon',
    indexNumber: '018',
    title: 'Synth Tone Simon',
    category: 'AI Games',
    subcategory: 'Memory & Rhythm',
    kindLabel: 'Audio Memory',
    description:
      'Repeat escalating Web Audio synthesizer tone sequences across four luminous pads with mute and speed controls.',
    tags: ['simon', 'memory', 'audio', 'synth'],
    engineType: 'game',
    enginePreset: 'simon',
    published: true,
  },
  {
    id: 'game-number-guess',
    indexNumber: '019',
    title: 'Binary Signal Hunter',
    category: 'AI Games',
    subcategory: 'Logic',
    kindLabel: 'Deduction',
    description:
      'Pinpoint a hidden frequency between 1 and 1,000 in optimal binary-search steps using hot/cold distance telemetry.',
    tags: ['logic', 'binary', 'numbers', 'deduction'],
    engineType: 'game',
    enginePreset: 'binary-hunter',
    published: true,
  },

  // 3. AI Image Studio (10 tools)
  {
    id: 'picture-studio',
    indexNumber: '020',
    title: 'Picture Studio Pro',
    category: 'AI Image Studio',
    subcategory: 'Full Editor',
    kindLabel: 'Complete Studio',
    description:
      'Upload or drop photos for real browser-side color grading, cropping, resizing, background keying, text overlays, before/after compare, and AI critique.',
    tags: ['image', 'photo', 'editor', 'crop', 'resize', 'filters', 'studio'],
    engineType: 'picture-studio',
    enginePreset: 'editor',
    featured: true,
    published: true,
  },
  {
    id: 'bg-remover-studio',
    indexNumber: '021',
    title: 'Background Remover & Swapper',
    category: 'AI Image Studio',
    subcategory: 'Backgrounds',
    kindLabel: 'Chroma & Flood Key',
    description:
      'Click any background color or edge in your image to knock out solid backdrops locally and replace them with clean colors or gradients.',
    tags: ['background removal', 'transparent', 'png', 'cutout', 'backdrop'],
    engineType: 'picture-studio',
    enginePreset: 'background',
    published: true,
  },
  {
    id: 'image-crop-resize',
    indexNumber: '022',
    title: 'Precision Crop & Resizer',
    category: 'AI Image Studio',
    subcategory: 'Dimensions',
    kindLabel: 'Crop & Scale',
    description:
      'Crop images to 1:1, 16:9, 4:3, or custom dimensions and resize pixel exports cleanly with aspect-ratio lock.',
    tags: ['crop', 'resize', 'dimensions', 'aspect ratio'],
    engineType: 'picture-studio',
    enginePreset: 'crop',
    published: true,
  },
  {
    id: 'image-compressor',
    indexNumber: '023',
    title: 'Format & Compression Lab',
    category: 'AI Image Studio',
    subcategory: 'Optimization',
    kindLabel: 'PNG / JPEG / WebP',
    description:
      'Convert images between PNG, JPEG, and WebP locally while previewing exact output file sizes and quality trade-offs.',
    tags: ['compress', 'webp', 'jpeg', 'png', 'convert'],
    engineType: 'picture-studio',
    enginePreset: 'compress',
    published: true,
  },
  {
    id: 'image-filters-lab',
    indexNumber: '024',
    title: 'Color Grading & Filters',
    category: 'AI Image Studio',
    subcategory: 'Color & Tone',
    kindLabel: 'Filter Deck',
    description:
      'Dial brightness, contrast, saturation, hue shift, sepia, blur, and crisp noir presets with an instant before/after wipe.',
    tags: ['filters', 'color', 'grading', 'noir', 'vintage'],
    engineType: 'picture-studio',
    enginePreset: 'filters',
    published: true,
  },
  {
    id: 'image-text-overlay',
    indexNumber: '025',
    title: 'Caption & Meme Typography',
    category: 'AI Image Studio',
    subcategory: 'Overlays',
    kindLabel: 'Text Stamp',
    description:
      'Stamp crisp headlines, watermarks, or captions directly onto uploaded images with custom colors, positions, and scale.',
    tags: ['meme', 'text overlay', 'watermark', 'typography'],
    engineType: 'picture-studio',
    enginePreset: 'text',
    published: true,
  },
  {
    id: 'image-batch-processor',
    indexNumber: '026',
    title: 'Batch Image Converter',
    category: 'AI Image Studio',
    subcategory: 'Batch Tools',
    kindLabel: 'Multi-File Export',
    description:
      'Drop multiple images at once, apply unified max-width scaling, format conversion, and export each processed file cleanly.',
    tags: ['batch', 'bulk', 'resize', 'convert'],
    engineType: 'picture-studio',
    enginePreset: 'batch',
    published: true,
  },
  {
    id: 'pixel-art-canvas',
    indexNumber: '027',
    title: 'Pixel Art Sprite Studio',
    category: 'AI Image Studio',
    subcategory: 'Drawing',
    kindLabel: '16x16 / 32x32 Grid',
    description:
      'Paint crisp retro sprites on a grid canvas with color swatches, mirror mode, eraser, and instant PNG download.',
    tags: ['pixel art', 'sprite', 'drawing', 'retro'],
    engineType: 'picture-studio',
    enginePreset: 'pixel-art',
    published: true,
  },
  {
    id: 'ascii-art-converter',
    indexNumber: '028',
    title: 'Photo to ASCII Converter',
    category: 'AI Image Studio',
    subcategory: 'Conversion',
    kindLabel: 'ASCII Matrix',
    description:
      'Transform any uploaded image into dense monochrome ASCII character art using real canvas luminance sampling.',
    tags: ['ascii', 'art', 'text art', 'photo'],
    engineType: 'picture-studio',
    enginePreset: 'ascii-art',
    published: true,
  },
  {
    id: 'palette-extractor',
    indexNumber: '029',
    title: 'Image Color Palette Extractor',
    category: 'AI Image Studio',
    subcategory: 'Color Science',
    kindLabel: 'Hex Swatches',
    description:
      'Sample dominant hex colors directly from any uploaded photo and copy CSS variables or individual hex codes in one click.',
    tags: ['palette', 'hex', 'colors', 'design'],
    engineType: 'picture-studio',
    enginePreset: 'palette',
    published: true,
  },

  // 4. YouTube and Media Discovery (4 tools)
  {
    id: 'youtube-finder',
    indexNumber: '030',
    title: 'Smart Video Finder & Search',
    category: 'YouTube and Media Discovery',
    subcategory: 'Natural Language Search',
    kindLabel: 'Smart Video Discovery',
    description:
      'Describe what you want to watch in plain English—the AI extracts keywords, sort order, and channel hints to search YouTube.',
    tags: ['youtube', 'videos', 'tutorials', 'search', 'channels'],
    engineType: 'youtube',
    enginePreset: 'general',
    featured: true,
    published: true,
  },
  {
    id: 'youtube-channel-radar',
    indexNumber: '031',
    title: 'Creator & Channel Explorer',
    category: 'YouTube and Media Discovery',
    subcategory: 'Channels',
    kindLabel: 'Channel Search',
    description:
      'Look up recent uploads from a specific creator, handle, or channel URL with publication sorting and embedded playback.',
    tags: ['youtube', 'channel', 'creator', 'latest'],
    engineType: 'youtube',
    enginePreset: 'channel',
    published: true,
  },
  {
    id: 'youtube-tutorial-finder',
    indexNumber: '032',
    title: 'Course & Tutorial Curated Search',
    category: 'YouTube and Media Discovery',
    subcategory: 'Learning',
    kindLabel: 'Deep Tutorials',
    description:
      'Find long-form step-by-step tutorials and lectures on coding, Blender, design, or science sorted by relevance or recency.',
    tags: ['tutorials', 'learning', 'blender', 'react', 'youtube'],
    engineType: 'youtube',
    enginePreset: 'tutorials',
    published: true,
  },
  {
    id: 'youtube-watchlist',
    indexNumber: '033',
    title: 'Saved Video Watchlist',
    category: 'YouTube and Media Discovery',
    subcategory: 'Collections',
    kindLabel: 'Bookmarks',
    description:
      'Review, play, and organize your favorite discovered YouTube videos and recent search queries stored in your browser.',
    tags: ['watchlist', 'favorites', 'youtube', 'saved'],
    engineType: 'youtube',
    enginePreset: 'saved',
    published: true,
  },

  // 5. Creative Generators (6 tools — includes classic BoredHumans favorites)
  {
    id: 'impossible-animals',
    indexNumber: '034',
    title: 'Impossible Animals',
    category: 'Creative Generators',
    subcategory: 'Specimens',
    kindLabel: 'Hybrid Field Guide',
    description:
      'Fuse any two creatures into an illustrated natural-history specimen with Latin taxonomy, biome notes, and custom SVG artwork.',
    tags: ['animals', 'hybrid', 'svg', 'creature', 'field guide'],
    engineType: 'creative-json',
    featured: true,
    published: true,
    imageUrl: '/src/assets/images/tool_impossible_animals_1797366858719.jpg',
  },
  {
    id: 'crazy-concepts',
    indexNumber: '035',
    title: 'Crazy Poster Pitch',
    category: 'Creative Generators',
    subcategory: 'Visual Pitch',
    kindLabel: 'Concept Poster',
    description:
      'Turn absurd what-if scenarios into fake blockbuster movie pitches complete with genre, cast list, and custom poster SVG art.',
    tags: ['crazy', 'poster', 'movie', 'pitch', 'surreal'],
    engineType: 'creative-json',
    published: true,
  },
  {
    id: 'fortune-cookie',
    indexNumber: '036',
    title: 'Fortune Cookie Oracle',
    category: 'Creative Generators',
    subcategory: 'Oracles',
    kindLabel: 'Daily Omen',
    description:
      'Crack open a crisp virtual cookie for uncanny wisdom, six lucky numbers, word of the day, and an oddly specific omen.',
    tags: ['fortune', 'cookie', 'oracle', 'lucky numbers'],
    engineType: 'creative-json',
    published: true,
  },
  {
    id: 'lyrics-generator',
    indexNumber: '037',
    title: 'Lyrics Studio',
    category: 'Creative Generators',
    subcategory: 'Songwriting',
    kindLabel: 'Songwriter',
    description:
      'Compose structured verses, hooks, and bridges tailored to any topic, genre, tempo, or artist vibe.',
    tags: ['lyrics', 'song', 'music', 'poetry'],
    engineType: 'creative-json',
    published: true,
  },
  {
    id: 'travel-guide',
    indexNumber: '038',
    title: 'Pocket Travel Guide',
    category: 'Creative Generators',
    subcategory: 'Trip Planning',
    kindLabel: 'Itinerary Builder',
    description:
      'Generate day-by-day city itineraries packed with neighborhood walks, hidden food spots, and packing tips.',
    tags: ['travel', 'itinerary', 'city', 'guide'],
    engineType: 'creative-json',
    published: true,
  },
  {
    id: 'joke-machine',
    indexNumber: '039',
    title: 'Comedy & Roast Machine',
    category: 'Creative Generators',
    subcategory: 'Humor',
    kindLabel: 'Stand-Up Bit',
    description:
      'Spin up deadpan observations, tech satire, dad jokes, or playful roasts aimed at any topic or job title.',
    tags: ['jokes', 'comedy', 'roast', 'humor'],
    engineType: 'creative-json',
    published: true,
  },

  // 6. AI Chat and Characters (7 tools)
  {
    id: 'celebrity-chat',
    indexNumber: '040',
    title: 'Celebrity & Icon Chat',
    category: 'AI Chat and Characters',
    subcategory: 'Personas',
    kindLabel: 'Multi-Turn Chat',
    description:
      'Hold sharp, in-character conversations with historical thinkers, pop icons, or any custom persona with tone & length controls.',
    tags: ['chat', 'celebrity', 'roleplay', 'tesla', 'persona'],
    engineType: 'chat',
    enginePreset: 'celebrity',
    published: true,
  },
  {
    id: 'virtual-date',
    indexNumber: '041',
    title: 'Virtual Date & Scenario Sim',
    category: 'AI Chat and Characters',
    subcategory: 'Roleplay',
    kindLabel: 'Scenario Sim',
    description:
      'Test your charm or improv skills in quirky scenarios—from haunted diners to skeptical housecat job interviews.',
    tags: ['date', 'improv', 'roleplay', 'simulator'],
    engineType: 'chat',
    enginePreset: 'date',
    published: true,
  },
  {
    id: 'devils-advocate',
    indexNumber: '042',
    title: "Devil's Advocate Debater",
    category: 'AI Chat and Characters',
    subcategory: 'Debate',
    kindLabel: 'Counter-Argument',
    description:
      'Pitch any opinion or product idea and spar with an articulate debater who challenges weak assumptions constructively.',
    tags: ['debate', 'logic', 'argument', 'critical thinking'],
    engineType: 'chat',
    enginePreset: 'debate',
    published: true,
  },
  {
    id: 'socratic-mentor',
    indexNumber: '043',
    title: 'Socratic Question Coach',
    category: 'AI Chat and Characters',
    subcategory: 'Coaching',
    kindLabel: 'Guided Dialogue',
    description:
      'Explore complex philosophy, coding, or career questions through sharp Socratic prompts rather than passive lectures.',
    tags: ['socratic', 'mentor', 'learning', 'chat'],
    engineType: 'chat',
    enginePreset: 'tutor',
    published: true,
  },
  makeAiTool(
    44,
    'villain-monologue',
    'Fictional Villain Monologue',
    'AI Chat and Characters',
    'Drama',
    'Character Script',
    'Write a theatrical, slightly absurd supervillain speech built around a petty grievance or sci-fi scheme.',
    ['villain', 'monologue', 'drama', 'writing'],
    {
      inputLabel: 'Villain Archetype & Petty Grievance',
      inputPlaceholder: 'e.g., A clockmaker furious about daylight saving time',
      exampleInputs: ['A clockmaker furious about daylight saving time', 'An orbital AI tired of captcha tests'],
      optionLabel: 'Delivery Style',
      options: ['Shakespearean', 'Bond Villain', 'Deadpan Bureaucrat'],
      promptGuidance: 'Write a dramatic theatrical villain monologue with stage directions and memorable closing line.',
    }
  ),
  makeAiTool(
    45,
    'mock-interviewer',
    'Roleplay Job Interview Coach',
    'AI Chat and Characters',
    'Career',
    'Interview Prep',
    'Generate realistic behavioral and technical interview questions plus sample strong answers for any target role.',
    ['interview', 'career', 'questions', 'practice'],
    {
      inputLabel: 'Target Role & Experience Level',
      inputPlaceholder: 'e.g., Senior Frontend Engineer at a design tools startup',
      exampleInputs: ['Frontend Engineer at a creative startup', 'Product Manager for climate tech'],
      optionLabel: 'Focus',
      options: ['Balanced Mix', 'Technical Deep-Dive', 'Behavioral'],
      promptGuidance: 'Generate realistic interview questions, what interviewers look for, and strong answer frameworks.',
    }
  ),
  makeAiTool(
    46,
    'time-traveler-dispatch',
    'Time Traveler Field Dispatch',
    'AI Chat and Characters',
    'Sci-Fi Roleplay',
    'Temporal Log',
    'Receive an urgent historical or future field report from a stranded observer landing in any year you specify.',
    ['time travel', 'history', 'sci-fi', 'dispatch'],
    {
      inputLabel: 'Year & City of Arrival',
      inputPlaceholder: 'e.g., 1503 Florence or 2180 Neo-Reykjavik',
      exampleInputs: ['1503 Florence', '1969 Cape Canaveral', '2195 Lunar Commons'],
      promptGuidance: 'Write an authentic first-person temporal field report detailing sensory details, cultural shock, and an urgent anomaly.',
    }
  ),

  // 7. AI Music and Audio (7 tools)
  {
    id: 'chiptune-sequencer',
    indexNumber: '047',
    title: '16-Step Chiptune Sequencer',
    category: 'AI Music and Audio',
    subcategory: 'Synthesizer',
    kindLabel: 'Web Audio Synth',
    description:
      'Program live 4-track 16-step synth patterns using real Web Audio oscillators with BPM control and scale presets.',
    tags: ['music', 'synth', 'sequencer', 'beats', 'web audio'],
    engineType: 'audio',
    enginePreset: 'sequencer',
    published: true,
  },
  {
    id: 'binaural-focus',
    indexNumber: '048',
    title: 'Binaural & Ambient Tone Lab',
    category: 'AI Music and Audio',
    subcategory: 'Soundscapes',
    kindLabel: 'Tone Generator',
    description:
      'Generate pure harmonic drones and gentle binaural beat frequencies locally in your browser for focus or relaxation.',
    tags: ['ambient', 'focus', 'frequency', 'audio'],
    engineType: 'audio',
    enginePreset: 'binaural',
    published: true,
  },
  {
    id: 'metronome-tap',
    indexNumber: '049',
    title: 'Precision Metronome & Tap Tempo',
    category: 'AI Music and Audio',
    subcategory: 'Rhythm',
    kindLabel: 'Tempo Lab',
    description:
      'Lock in rhythm with visual beat accents, synthesized woodblock clicks, time signatures, and live tap-tempo detection.',
    tags: ['metronome', 'tempo', 'bpm', 'music'],
    engineType: 'audio',
    enginePreset: 'metronome',
    published: true,
  },
  makeAiTool(
    50,
    'chord-progression-lab',
    'Chord Progression Architect',
    'AI Music and Audio',
    'Harmony',
    'Music Theory',
    'Build evocative chord progressions in any key and mood complete with Roman numerals, voicings, and melody tips.',
    ['chords', 'music theory', 'guitar', 'piano'],
    {
      inputLabel: 'Mood, Instrument & Key',
      inputPlaceholder: 'e.g., Nostalgic lo-fi jazz piano in F minor',
      exampleInputs: ['Nostalgic lo-fi jazz piano in F minor', 'Uplifting acoustic folk in G major'],
      optionLabel: 'Complexity',
      options: ['Simple 4-Chord', 'Extended 7th/9th', 'Modal Shift'],
      promptGuidance: 'Provide a clear chord chart, Roman numeral analysis, voicing tips, and rhythm suggestions.',
    }
  ),
  makeAiTool(
    51,
    'podcast-episode-planner',
    'Podcast Episode & Script Outliner',
    'AI Music and Audio',
    'Podcasting',
    'Show Rundown',
    'Turn any episode topic into a tight cold open, segment timestamps, guest questions, and outro call-to-action.',
    ['podcast', 'audio', 'script', 'interview'],
    {
      inputLabel: 'Episode Topic & Guest Vibe',
      inputPlaceholder: 'e.g., Why cities are redesigning streets for shade and walking',
      exampleInputs: ['Why cities are redesigning streets for shade', 'The hidden math of board game balance'],
      promptGuidance: 'Build a timed podcast rundown with cold open hook, 3 core segments, and sharp listener questions.',
    }
  ),
  makeAiTool(
    52,
    'soundtrack-brief',
    'Film Score & Soundscape Brief',
    'AI Music and Audio',
    'Scoring',
    'Audio Direction',
    'Design instrumentation, tempo arcs, and foley layers for a movie scene, game level, or trailer.',
    ['soundtrack', 'foley', 'scoring', 'film'],
    {
      inputLabel: 'Scene Description',
      inputPlaceholder: 'e.g., Quiet submarine docking beneath Antarctic ice',
      exampleInputs: ['Quiet submarine docking beneath Antarctic ice', 'Busy sunrise bakery in Lisbon'],
      promptGuidance: 'Outline instrumentation palette, BPM, dynamic cues, and foley textures.',
    }
  ),
  makeAiTool(
    53,
    'rhyme-meter-workbench',
    'Rhyme & Meter Flow Checker',
    'AI Music and Audio',
    'Lyric Craft',
    'Prosody Lab',
    'Drop rough lyric lines and get multi-syllable rhyme alternatives, internal rhyme tweaks, and cadence improvements.',
    ['rhyme', 'rap', 'poetry', 'lyrics'],
    {
      inputLabel: 'Paste Lines or Theme Words',
      inputPlaceholder: 'e.g., Neon streetlights humming on wet asphalt',
      exampleInputs: ['Neon streetlights humming on wet asphalt', 'Coffee cooling beside an open sketchbook'],
      promptGuidance: 'Suggest slant rhymes, multi-syllable rhymes, and tighter rhythmic phrasing.',
    }
  ),

  // 8. AI Writing (8 tools)
  makeAiTool(
    54,
    'plot-twist-engine',
    'Plot Twist & Story Hook Engine',
    'AI Writing',
    'Fiction',
    'Narrative Design',
    'Feed in your story premise and get three escalating plot twists that reframe earlier clues without cheap gimmicks.',
    ['story', 'plot twist', 'fiction', 'writing'],
    {
      inputLabel: 'Current Story Premise',
      inputPlaceholder: 'e.g., Two rival lighthouse keepers discover a locked brass hatch',
      exampleInputs: ['Two rival lighthouse keepers discover a locked brass hatch', 'An archivist finds her own handwriting in a 1920s ledger'],
      optionLabel: 'Genre',
      options: ['Mystery', 'Sci-Fi', 'Literary Drama', 'Thriller'],
      promptGuidance: 'Provide 3 distinct, earned plot twists, foreshadowing ideas, and emotional stakes.',
    }
  ),
  makeAiTool(
    55,
    'worldbuilding-atlas',
    'Worldbuilding Atlas Maker',
    'AI Writing',
    'Fantasy & Sci-Fi',
    'Lore Builder',
    'Generate cohesive geography, local laws, economy, slang, and daily rituals for an original city or planet.',
    ['worldbuilding', 'lore', 'fantasy', 'sci-fi'],
    {
      inputLabel: 'Setting Seed or Core Constraint',
      inputPlaceholder: 'e.g., A vertical canyon city powered by giant wind turbines',
      exampleInputs: ['A vertical canyon city powered by wind turbines', 'An archipelago where tides reverse every decade'],
      promptGuidance: 'Create a detailed worldbuilding dossier covering geography, economy, local customs, and conflicts.',
    }
  ),
  makeAiTool(
    56,
    'haiku-sonnet-loom',
    'Poetry & Sonnet Loom',
    'AI Writing',
    'Poetry',
    'Verse Craft',
    'Weave haikus, limericks, or 14-line Shakespearean sonnets grounded in vivid sensory imagery.',
    ['poetry', 'haiku', 'sonnet', 'verse'],
    {
      inputLabel: 'Subject or Emotion',
      inputPlaceholder: 'e.g., Waiting at a train platform in early autumn',
      exampleInputs: ['Waiting at a train platform in early autumn', 'A retired astronaut tending tomatoes'],
      optionLabel: 'Form',
      options: ['3 Haikus', 'Shakespearean Sonnet', 'Free Verse', 'Playful Limerick'],
      promptGuidance: 'Compose expressive poetry strictly matching the requested poetic form and imagery.',
    }
  ),
  makeAiTool(
    57,
    'book-blurb-studio',
    'Book Blurb & Tagline Studio',
    'AI Writing',
    'Publishing',
    'Back-Cover Copy',
    'Draft punchy back-cover jacket copy, hook taglines, and comparative title positioning for any manuscript.',
    ['book', 'blurb', 'publishing', 'copywriting'],
    {
      inputLabel: 'Book Concept & Protagonist',
      inputPlaceholder: 'e.g., Cozy mystery about a botanical illustrator solving cold cases',
      exampleInputs: ['Botanical illustrator solving cold cases', 'Hard sci-fi heist aboard a solar sail freighter'],
      promptGuidance: 'Deliver a crisp back-cover blurb, 3 punchy taglines, and audience positioning.',
    }
  ),
  makeAiTool(
    58,
    'dialogue-punchup',
    'Scene Dialogue Polish',
    'AI Writing',
    'Screenwriting',
    'Subtext Editor',
    'Transform stiff exposition into sharp character subtext with distinct speaking voices and beat notes.',
    ['dialogue', 'screenplay', 'editing', 'fiction'],
    {
      inputLabel: 'Paste Dialogue or Describe Character Tension',
      inputPlaceholder: 'e.g., Two siblings arguing over who sells their late uncle’s diner',
      exampleInputs: ['Two siblings arguing over selling a family diner', 'Astronauts hiding a sensor failure before launch'],
      promptGuidance: 'Write a snappy dialogue exchange rich in subtext plus brief notes on pacing.',
    }
  ),
  makeAiTool(
    59,
    'essay-outline-builder',
    'Argument & Essay Architect',
    'AI Writing',
    'Non-Fiction',
    'Structure Map',
    'Turn a broad essay question into a crisp thesis, supporting pillars, counterargument rebuttal, and closing synthesis.',
    ['essay', 'writing', 'outline', 'thesis'],
    {
      inputLabel: 'Essay Topic or Question',
      inputPlaceholder: 'e.g., How public libraries remain vital social infrastructure',
      exampleInputs: ['Why public libraries remain vital social infrastructure', 'The ethics of urban dark-sky lighting'],
      promptGuidance: 'Produce a clear thesis statement, section-by-section outline, evidence prompts, and rebuttal.',
    }
  ),
  makeAiTool(
    60,
    'newsletter-curator',
    'Newsletter Issue Draftsman',
    'AI Writing',
    'Editorial',
    'Newsletter',
    'Structure an engaging weekly editorial issue with subject lines, opening anecdote, curated takeaways, and reader prompt.',
    ['newsletter', 'editorial', 'writing', 'content'],
    {
      inputLabel: 'Issue Theme & Audience',
      inputPlaceholder: 'e.g., Analog tools that make digital work calmer for indie builders',
      exampleInputs: ['Analog tools that make digital work calmer', 'Weekend urban sketching field notes'],
      promptGuidance: 'Generate 3 subject lines, a warm opening hook, 3 structured sections, and a closing question.',
    }
  ),
  makeAiTool(
    61,
    'clarity-rewriter',
    'Prose Tightener & Tone Shifter',
    'AI Writing',
    'Editing',
    'Copy Editor',
    'Paste wordy paragraphs to strip fluff, improve rhythm, and adapt the tone for plain, warm, or executive readers.',
    ['rewrite', 'editing', 'clarity', 'prose'],
    {
      inputLabel: 'Paste Draft Text',
      inputPlaceholder: 'Paste a paragraph you want tightened and clarified...',
      exampleInputs: ['Our team is currently in the process of exploring synergistic ways to optimize user onboarding flows.'],
      optionLabel: 'Target Tone',
      options: ['Crisp & Direct', 'Warm & Conversational', 'Academic Clear'],
      promptGuidance: 'Provide a tightened rewrite, a punchy 1-line summary, and 3 specific edits explained.',
    }
  ),

  // 9. AI Video Tools (6 tools)
  makeAiTool(
    62,
    'video-storyboarder',
    'Video Storyboarder',
    'AI Video Tools',
    'Pre-Production',
    'Shot Breakdown',
    'Convert a video idea into a beat-by-beat visual storyboard with framing, voiceover lines, and motion notes.',
    ['video', 'storyboard', 'shots', 'script'],
    {
      inputLabel: 'Video Concept & Length',
      inputPlaceholder: 'e.g., 60-second mini-documentary on mechanical watchmakers',
      exampleInputs: ['60-second mini-doc on mechanical watchmakers', '90-second product launch film for a desk lamp'],
      optionLabel: 'Format',
      options: ['Short Vertical (60s)', 'YouTube Essay (8m)', 'Commercial Spot (30s)'],
      promptGuidance: 'Break down scene-by-scene shot framing, visual action, narration, and transition cues.',
    }
  ),
  makeAiTool(
    63,
    'youtube-hook-lab',
    'Video Hook & Title Lab',
    'AI Video Tools',
    'Packaging',
    'Retention Hooks',
    'Craft high-curiosity video titles, thumbnail visual concepts, and strong 15-second spoken intros without clickbait.',
    ['youtube', 'titles', 'hooks', 'thumbnails'],
    {
      inputLabel: 'Video Topic & Core Payoff',
      inputPlaceholder: 'e.g., Building a solar-powered weather station for under $40',
      exampleInputs: ['Building a solar-powered weather station for under $40', 'Testing 5 classic bread baking myths'],
      promptGuidance: 'Generate 5 honest high-curiosity titles, 3 thumbnail visual compositions, and 2 spoken 15s opening hooks.',
    }
  ),
  makeAiTool(
    64,
    'broll-shot-list',
    'B-Roll & Cutaway Shot Planner',
    'AI Video Tools',
    'Filming',
    'Shot List',
    'Paste a narration script and receive a practical B-roll shot list covering macro details, motion shots, and lighting.',
    ['b-roll', 'filmmaking', 'camera', 'shots'],
    {
      inputLabel: 'Script Snippet or Location',
      inputPlaceholder: 'e.g., Morning espresso routine and coding setup tour',
      exampleInputs: ['Morning espresso routine and desk setup tour', 'Restoring a vintage bicycle frame'],
      promptGuidance: 'List concrete camera angles, lens/motion ideas, and ambient audio pickups.',
    }
  ),
  makeAiTool(
    65,
    'short-reel-script',
    'Short-Form Reel Scriptwriter',
    'AI Video Tools',
    'Short Video',
    '60s Script',
    'Draft tightly paced 30-to-60 second scripts with on-screen caption cues, pattern interrupts, and crisp takeaways.',
    ['reels', 'shorts', 'tiktok', 'script'],
    {
      inputLabel: 'Topic or Quick Tip',
      inputPlaceholder: 'e.g., One CSS grid trick that replaces 3 media queries',
      exampleInputs: ['One CSS grid trick that replaces media queries', 'Why airplane windows have a tiny pinhole'],
      promptGuidance: 'Write a 45-second timed script with visual caption overlays and crisp payoff.',
    }
  ),
  {
    id: 'video-chapterizer',
    indexNumber: '066',
    title: 'Transcript Chapters',
    category: 'AI Video Tools',
    subcategory: 'Post-Production',
    kindLabel: 'Chapters & Audio',
    description:
      'Drop MP3/WAV/M4A/MP4 audio-video files or paste a transcript to extract full text, timestamped chapters, key quotes, and a clean summary.',
    tags: ['chapters', 'timestamps', 'summary', 'video', 'transcribe', 'upload'],
    engineType: 'pro-suite',
    enginePreset: 'transcript-chapters',
    published: true,
  },
  makeAiTool(
    67,
    'documentary-pitch-deck',
    'Mini-Documentary Pitch Builder',
    'AI Video Tools',
    'Storytelling',
    'Treatment',
    'Shape a real-world curiosity or local history topic into a compelling three-act documentary treatment.',
    ['documentary', 'film', 'treatment', 'pitch'],
    {
      inputLabel: 'Subject or Local Story',
      inputPlaceholder: 'e.g., The volunteers maintaining a 100-year-old neighborhood cinema',
      exampleInputs: ['Volunteers maintaining a 100-year-old cinema', 'Urban beekeepers on Tokyo rooftops'],
      promptGuidance: 'Create logline, three-act narrative arc, interview subjects, and visual motif notes.',
    }
  ),

  // 10. AI Education (7 tools)
  makeAiTool(
    68,
    'eli5-simplifier',
    'ELI5 Concept Simplifier',
    'AI Education',
    'Conceptual Learning',
    'Plain Explanations',
    'Break down intimidating science, finance, or tech topics at three reading levels: 10-year-old, high school, and expert.',
    ['eli5', 'learn', 'science', 'explain'],
    {
      inputLabel: 'Concept to Explain',
      inputPlaceholder: 'e.g., How CRISPR gene editing works or What is a zero-knowledge proof?',
      exampleInputs: ['How CRISPR gene editing works', 'What is a zero-knowledge proof?', 'Why do tides happen twice a day?'],
      promptGuidance: 'Explain clearly across 3 levels (Age 10 analogy, Everyday intuitive, Technical summary) plus a real-world example.',
    }
  ),
  makeAiTool(
    69,
    'flashcard-deck-builder',
    'Study Flashcard Deck Builder',
    'AI Education',
    'Active Recall',
    'Study Cards',
    'Generate crisp question-and-answer study flashcards and memory mnemonics for any exam or subject.',
    ['flashcards', 'study', 'memory', 'exam'],
    {
      inputLabel: 'Subject or Chapter Notes',
      inputPlaceholder: 'e.g., Human cardiovascular anatomy or JavaScript Promises',
      exampleInputs: ['JavaScript Event Loop and Promises', 'Causes of the 1929 Market Crash'],
      promptGuidance: 'Create 8 concise Q&A flashcards plus 2 memory mnemonics.',
    }
  ),
  makeAiTool(
    70,
    'historical-timeline',
    'Historical Timeline Explorer',
    'AI Education',
    'History',
    'Chronology',
    'Trace any invention, empire, or artistic movement through turning-point dates, key figures, and ripple effects.',
    ['history', 'timeline', 'chronology', 'learning'],
    {
      inputLabel: 'Topic or Era',
      inputPlaceholder: 'e.g., History of mechanical computing from 1830 to 1970',
      exampleInputs: ['History of mechanical computing', 'The Silk Road trade network'],
      promptGuidance: 'Build a chronological timeline with exact dates/eras, turning points, and lasting impact.',
    }
  ),
  makeAiTool(
    71,
    'language-phrase-coach',
    'Travel Language Phrase Coach',
    'AI Education',
    'Languages',
    'Phrasebook',
    'Learn practical, natural everyday phrases in any language with phonetic pronunciation and cultural etiquette notes.',
    ['language', 'spanish', 'japanese', 'french', 'learn'],
    {
      inputLabel: 'Target Language & Situation',
      inputPlaceholder: 'e.g., Japanese — ordering at an izakaya',
      exampleInputs: ['Japanese — ordering at an izakaya', 'Italian — buying train tickets and asking directions'],
      promptGuidance: 'Provide practical phrases with native script, phonetic guide, literal meaning, and etiquette tips.',
    }
  ),
  makeAiTool(
    72,
    'math-step-tutor',
    'Step-by-Step Math Tutor',
    'AI Education',
    'STEM',
    'Worked Solutions',
    'Walk through algebra, calculus, probability, or geometry problems line by line without skipping conceptual leaps.',
    ['math', 'calculus', 'probability', 'tutor'],
    {
      inputLabel: 'Math Problem or Concept',
      inputPlaceholder: 'e.g., Explain Bayes theorem with a medical test example',
      exampleInputs: ['Explain Bayes theorem with a concrete example', 'Solve 2x^2 - 5x - 3 = 0 step by step'],
      promptGuidance: 'Break down each algebraic or logical step cleanly and include a verification check.',
    }
  ),
  makeAiTool(
    73,
    'science-hypothesis-lab',
    'Science Hypothesis & Experiment Lab',
    'AI Education',
    'Scientific Method',
    'Lab Design',
    'Turn a curious everyday observation into a testable hypothesis, control variables, and safe home/classroom experiment.',
    ['science', 'experiment', 'hypothesis', 'stem'],
    {
      inputLabel: 'Observation or Question',
      inputPlaceholder: 'e.g., Does warm water freeze faster or slower than cold water?',
      exampleInputs: ['Why do sliced apples brown faster in open air?', 'How does blade angle affect paper windmill speed?'],
      promptGuidance: 'Formulate hypothesis, independent/dependent/control variables, materials, and measurement steps.',
    }
  ),
  makeAiTool(
    74,
    'book-concept-distiller',
    'Classic Book & Theory Distiller',
    'AI Education',
    'Literature & Ideas',
    'Key Takeaways',
    'Get a thoughtful, accurate breakdown of core arguments, motifs, and critical questions for any classic book or paper.',
    ['books', 'literature', 'philosophy', 'summary'],
    {
      inputLabel: 'Book Title or Thinker',
      inputPlaceholder: 'e.g., The Design of Everyday Things by Don Norman',
      exampleInputs: ['The Design of Everyday Things by Don Norman', 'Meditations by Marcus Aurelius'],
      promptGuidance: 'Summarize central ideas, key vocabulary, real applications, and thought-provoking discussion questions.',
    }
  ),

  // 11. AI Productivity (7 tools)
  makeAiTool(
    75,
    'meeting-notes-distiller',
    'Meeting Notes & Action Extractor',
    'AI Productivity',
    'Meetings',
    'Action Items',
    'Paste messy meeting notes to extract clean decisions, owners, open questions, and next steps.',
    ['meeting', 'notes', 'action items', 'summary'],
    {
      inputLabel: 'Paste Raw Meeting Notes',
      inputPlaceholder: 'Paste bullet points or rough transcript notes...',
      exampleInputs: ['Discussed Q3 launch: Maya will finish checkout QA by Thursday, Sam to check CDN caching, pricing tier still open.'],
      promptGuidance: 'Extract Decisions Made, Action Items (Owner + Task), Open Questions, and a 2-sentence recap.',
    }
  ),
  makeAiTool(
    76,
    'email-tone-polisher',
    'Email Clarity & Tone Polisher',
    'AI Productivity',
    'Communication',
    'Email Drafts',
    'Turn rough bullet points into clear, polite, concise emails calibrated for clients, teammates, or cold outreach.',
    ['email', 'communication', 'writing', 'polite'],
    {
      inputLabel: 'What You Need to Say',
      inputPlaceholder: 'e.g., Tell a client the design prototype needs two more days for accessibility testing',
      exampleInputs: ['Tell a client the prototype needs 2 extra days for testing', 'Follow up politely after a product demo'],
      optionLabel: 'Tone',
      options: ['Warm & Professional', 'Concise & Direct', 'Firm Boundary'],
      promptGuidance: 'Write 2 clean email versions (Subject + Body) matching the chosen tone.',
    }
  ),
  makeAiTool(
    77,
    'decision-matrix-builder',
    'Weighted Decision Matrix',
    'AI Productivity',
    'Decision Making',
    'Trade-Off Analysis',
    'Compare two or three tough options across weighted criteria, hidden risks, and reversible vs. irreversible stakes.',
    ['decision', 'compare', 'pros cons', 'strategy'],
    {
      inputLabel: 'Options You Are Weighing',
      inputPlaceholder: 'e.g., Stay at current remote job vs. join a 12-person robotics startup',
      exampleInputs: ['Move to a smaller walkable city vs. stay in metro hub', 'Build custom auth vs. use managed provider'],
      promptGuidance: 'Evaluate options across 5 criteria, surface blind spots, and suggest a small low-risk test.',
    }
  ),
  makeAiTool(
    78,
    'weekly-habit-architect',
    'Realistic Weekly Habit Planner',
    'AI Productivity',
    'Routines',
    'Habit Design',
    'Build a sustainable 7-day routine around your actual work hours, energy dips, and one concrete goal.',
    ['habits', 'schedule', 'routine', 'planning'],
    {
      inputLabel: 'Goal & Schedule Constraints',
      inputPlaceholder: 'e.g., Sketch 20 mins daily and run 3x/week while working 9-6',
      exampleInputs: ['Learn Spanish 20 mins daily around a 9-5 job', 'Finish a side project in 4 focused hours a week'],
      promptGuidance: 'Design a realistic, low-friction weekly schedule with cue-routine triggers and recovery buffers.',
    }
  ),
  makeAiTool(
    79,
    'resume-bullet-sharpener',
    'Impact Resume Bullet Builder',
    'AI Productivity',
    'Career',
    'Resume Craft',
    'Rewrite vague job duties into crisp, honest, outcome-driven resume bullets without exaggerated buzzwords.',
    ['resume', 'career', 'cv', 'bullets'],
    {
      inputLabel: 'Describe What You Actually Built or Improved',
      inputPlaceholder: 'e.g., Rebuilt warehouse inventory dashboard and cut page load from 5s to 0.8s',
      exampleInputs: ['Rebuilt inventory dashboard cutting load time from 5s to 0.8s', 'Trained 6 new support specialists and wrote onboarding playbook'],
      promptGuidance: 'Deliver 4 sharp, grounded resume bullet variations plus tips on quantifying real impact.',
    }
  ),
  makeAiTool(
    80,
    'project-premortem',
    'Project Pre-Mortem Risk Scanner',
    'AI Productivity',
    'Planning',
    'Risk Analysis',
    'Imagine your project failed six months from now and surface the top technical, UX, and scope failure modes today.',
    ['premortem', 'risks', 'project', 'planning'],
    {
      inputLabel: 'Describe Your Upcoming Project or Launch',
      inputPlaceholder: 'e.g., Launching a weekend neighborhood tool-lending library app',
      exampleInputs: ['Launching a neighborhood tool-lending web app', 'Migrating 50k customer records over a weekend'],
      promptGuidance: 'List top 5 failure scenarios, early warning signals, and practical mitigations.',
    }
  ),
  makeAiTool(
    81,
    'sop-checklist-maker',
    'SOP & Playbook Generator',
    'AI Productivity',
    'Operations',
    'Checklists',
    'Turn any recurring workflow into a clean step-by-step standard operating checklist with verification gates.',
    ['checklist', 'sop', 'workflow', 'operations'],
    {
      inputLabel: 'Workflow to Standardize',
      inputPlaceholder: 'e.g., Pre-release web app deployment and smoke test checklist',
      exampleInputs: ['Pre-release web app deployment checklist', 'Podcast episode editing and publishing workflow'],
      promptGuidance: 'Output numbered phases, actionable checklist steps, and final sign-off checks.',
    }
  ),

  // 12. AI Experiments (6 tools)
  makeAiTool(
    82,
    'what-if-simulator',
    'Counterfactual History Lab',
    'AI Experiments',
    'Speculative Simulation',
    'Alternate Timeline',
    'Ask "What if X happened differently?" and trace plausible 10-year, 50-year, and 100-year ripple effects.',
    ['what if', 'alternate history', 'experiment', 'simulation'],
    {
      inputLabel: 'Counterfactual Premise',
      inputPlaceholder: 'e.g., What if commercial supersonic airliners had become cheap in 1985?',
      exampleInputs: ['What if batteries were 10x lighter in 1920?', 'What if the Library of Alexandria had full duplicate branches?'],
      promptGuidance: 'Trace realistic cascading technological, economic, and cultural effects across 10, 50, and 100 years.',
    }
  ),
  makeAiTool(
    83,
    'emoji-story-decoder',
    'Emoji Cryptogram & Story Forge',
    'AI Experiments',
    'Symbolic AI',
    'Emoji Translator',
    'Encode any movie plot or secret note into an emoji puzzle, or decode a string of emojis into a wild mini-story.',
    ['emoji', 'puzzle', 'story', 'cipher'],
    {
      inputLabel: 'Enter Emojis or a Story Idea',
      inputPlaceholder: 'e.g., 🦊🚀🧀🌙 OR "A detective fox steals cheese from the moon"',
      exampleInputs: ['🦊🚀🧀🌙', 'A sleepy librarian discovers a staircase beneath the fiction aisle'],
      promptGuidance: 'Provide both an expressive emoji sequence and a witty decoded narrative.',
    }
  ),
  makeAiTool(
    84,
    'dream-symbol-journal',
    'Surreal Dream Journal Weaver',
    'AI Experiments',
    'Creative Reflection',
    'Dream Explorer',
    'Log fragments of a strange dream and explore playful symbolic motifs, narrative patterns, and a surrealist title.',
    ['dream', 'surreal', 'journal', 'symbols'],
    {
      inputLabel: 'Dream Fragments',
      inputPlaceholder: 'e.g., Riding an escalator inside a giant greenhouse while clocks floated',
      exampleInputs: ['Riding an escalator inside a giant greenhouse while clocks floated'],
      promptGuidance: 'Examine symbolic motifs playfully (not medical advice), suggest a surreal painting title, and creative prompt.',
    }
  ),
  makeAiTool(
    85,
    'reverse-dictionary',
    'Tip-of-the-Tongue Word Finder',
    'AI Experiments',
    'Lexicon',
    'Reverse Dictionary',
    'Describe a feeling, object, or obscure concept you cannot quite name and discover exact English and cross-cultural words.',
    ['dictionary', 'words', 'vocabulary', 'language'],
    {
      inputLabel: 'Describe the Concept or Feeling',
      inputPlaceholder: 'e.g., The quiet relief of hearing rain outside while cozy indoors',
      exampleInputs: ['Hearing rain outside while warm indoors', 'The smell of dry earth right after first summer rain'],
      promptGuidance: 'Offer 5 precise words (English + untranslatable international terms) with definitions and usage examples.',
    }
  ),
  makeAiTool(
    86,
    'startup-chaos-auditor',
    'Absurd Startup Idea Stress-Test',
    'AI Experiments',
    'Satire & Strategy',
    'Idea Roast + Pivot',
    'Pitch a wild or silly startup idea and get both a hilarious VC roast and a surprisingly viable real-world pivot.',
    ['startup', 'pitch', 'roast', 'ideas'],
    {
      inputLabel: 'Your Wild Startup Idea',
      inputPlaceholder: 'e.g., Uber for borrowing someone’s golden retriever for 20 minutes',
      exampleInputs: ['Subscription box of mismatched antique socks', 'Airbnb for quiet backyard hammocks'],
      promptGuidance: 'Deliver a witty reality check, unit economics trap, and one genuinely clever pivot.',
    }
  ),
  makeAiTool(
    87,
    'alien-anthropologist',
    'Alien Anthropologist Report',
    'AI Experiments',
    'Satire',
    'Field Observation',
    'See any ordinary human habit—like waiting in line, birthdays, or coffee shops—analyzed solemnly by an alien scientist.',
    ['alien', 'satire', 'comedy', 'observation'],
    {
      inputLabel: 'Human Custom or Everyday Place',
      inputPlaceholder: 'e.g., Blowing out candles on a birthday cake or Black Friday shopping',
      exampleInputs: ['Blowing out candles on a birthday cake', 'Waiting at a baggage claim carousel'],
      promptGuidance: 'Write a deadpan extraterrestrial ethnography report misinterpreting mundane details with cosmic seriousness.',
    }
  ),

  // 13. Fun and Entertainment (6 tools)
  makeAiTool(
    88,
    'conspiracy-parody',
    'Harmless Conspiracy Parody Lab',
    'Fun and Entertainment',
    'Comedy Parody',
    'Satire Generator',
    'Invent utterly harmless, hilarious fake conspiracies about squirrels, traffic lights, or lost Tupperware lids.',
    ['parody', 'funny', 'satire', 'comedy'],
    {
      inputLabel: 'Mundane Subject',
      inputPlaceholder: 'e.g., Why socks vanish in the dryer or why pigeons nod when walking',
      exampleInputs: ['Why pigeons nod their heads when walking', 'Where missing Tupperware lids actually go'],
      promptGuidance: 'Invent an obviously playful, harmless satirical conspiracy theory with fake "evidence" and comic relief.',
    }
  ),
  makeAiTool(
    89,
    'excuse-generator',
    'Creative Excuse Architect',
    'Fun and Entertainment',
    'Humor',
    'Alibi Builder',
    'Craft polite, believable, or gloriously dramatic excuses for missing a casual hangout or replying late to a text.',
    ['excuse', 'funny', 'social', 'text'],
    {
      inputLabel: 'Situation',
      inputPlaceholder: 'e.g., Replying three days late to a friend’s group chat',
      exampleInputs: ['Replying three days late to a friend', 'Leaving a slow networking mixer early'],
      optionLabel: 'Believability',
      options: ['100% Plausible', 'Mildly Eccentric', 'Pure Absurdity'],
      promptGuidance: 'Provide 3 ready-to-send messages matching the requested believability level.',
    }
  ),
  makeAiTool(
    90,
    'gift-idea-oracle',
    'Thoughtful Gift Idea Oracle',
    'Fun and Entertainment',
    'Lifestyle',
    'Gift Finder',
    'Enter someone’s quirky hobbies and budget to uncover creative, non-generic gift ideas they will actually use.',
    ['gift', 'ideas', 'shopping', 'hobbies'],
    {
      inputLabel: 'Recipient Hobbies & Budget',
      inputPlaceholder: 'e.g., Loves birdwatching, sourdough bread, and mystery novels — under $50',
      exampleInputs: ['Loves birdwatching, sourdough, and mystery novels — under $50', 'Coffee nerd who hates clutter — under $35'],
      promptGuidance: 'Suggest 5 specific, thoughtful gifts across handmade, experiential, and practical categories.',
    }
  ),
  makeAiTool(
    91,
    'recipe-remix-chef',
    'Fridge Leftover Remix Chef',
    'Fun and Entertainment',
    'Food & Cooking',
    'Pantry Recipe',
    'Type whatever random ingredients are left in your fridge and get an inventive, delicious real recipe in 20 minutes.',
    ['recipe', 'cooking', 'food', 'ingredients'],
    {
      inputLabel: 'Ingredients on Hand',
      inputPlaceholder: 'e.g., Eggs, spinach, half a lemon, canned chickpeas, garlic',
      exampleInputs: ['Eggs, spinach, lemon, chickpeas, garlic', 'Rice, scallions, peanut butter, carrots'],
      promptGuidance: 'Create a real, tasty recipe with prep time, clear cooking steps, and clever seasoning swaps.',
    }
  ),
  makeAiTool(
    92,
    'movie-night-roulette',
    'Mood-Based Movie Night Picker',
    'Fun and Entertainment',
    'Cinema',
    'Watch Picker',
    'Describe your exact evening mood—not just a genre—and get tailored movie double-feature pairings and snack ideas.',
    ['movies', 'cinema', 'recommendations', 'weekend'],
    {
      inputLabel: 'Your Mood & Who Is Watching',
      inputPlaceholder: 'e.g., Rainy Friday, want a smart heist movie that is not too bleak',
      exampleInputs: ['Smart heist movie that is upbeat and stylish', 'Cozy animated film with gorgeous hand-drawn art'],
      promptGuidance: 'Recommend 3 films with spoiler-free hooks, runtime vibe, and a themed snack pairing.',
    }
  ),
  makeAiTool(
    93,
    'bucket-list-generator',
    'Unusual Bucket List Curations',
    'Fun and Entertainment',
    'Experiences',
    'Life Quests',
    'Generate memorable, achievable micro-adventures and creative life quests tailored to your city or budget.',
    ['bucket list', 'adventure', 'travel', 'weekend'],
    {
      inputLabel: 'Vibe, Budget & Season',
      inputPlaceholder: 'e.g., Autumn weekend micro-adventures near the coast under $100',
      exampleInputs: ['Autumn coastal micro-adventures under $100', 'Creative solo Sunday rituals at home'],
      promptGuidance: 'List 6 specific, memorable experiences with first concrete steps.',
    }
  ),

  // 14. Developer Tools (7 tools — 6 instant local tools + 1 live AI sketcher)
  {
    id: 'code-sketcher',
    indexNumber: '094',
    title: 'Micro-Site Sketcher',
    category: 'Developer Tools',
    subcategory: 'UI Prototyping',
    kindLabel: 'Live Code Preview',
    description:
      'Describe a tiny interactive widget or layout in plain English and preview the live HTML/CSS snippet instantly.',
    tags: ['html', 'css', 'widget', 'prototype', 'code'],
    engineType: 'creative-json',
    published: true,
  },
  {
    id: 'dev-json-formatter',
    indexNumber: '095',
    title: 'JSON Formatter & Validator',
    category: 'Developer Tools',
    subcategory: 'Data',
    kindLabel: 'Local Parser',
    description:
      'Validate, pretty-print, minify, and inspect key counts of raw JSON payloads instantly in your browser.',
    tags: ['json', 'formatter', 'validator', 'parser'],
    engineType: 'dev-utility',
    enginePreset: 'json',
    published: true,
  },
  {
    id: 'dev-regex-tester',
    indexNumber: '096',
    title: 'Regex Live Matcher',
    category: 'Developer Tools',
    subcategory: 'Pattern Matching',
    kindLabel: 'Regex Lab',
    description:
      'Test regular expressions and flags against multi-line sample text with live match highlighting and capture groups.',
    tags: ['regex', 'regular expression', 'matcher', 'test'],
    engineType: 'dev-utility',
    enginePreset: 'regex',
    published: true,
  },
  {
    id: 'dev-encoder-hash',
    indexNumber: '097',
    title: 'Base64, URL & SHA-256 Lab',
    category: 'Developer Tools',
    subcategory: 'Encoding & Crypto',
    kindLabel: 'WebCrypto Tool',
    description:
      'Encode/decode Base64 and URL components and compute genuine browser WebCrypto SHA-256 digests locally.',
    tags: ['base64', 'url', 'sha256', 'hash', 'encode'],
    engineType: 'dev-utility',
    enginePreset: 'encode',
    published: true,
  },
  {
    id: 'dev-diff-checker',
    indexNumber: '098',
    title: 'Line-by-Line Diff Checker',
    category: 'Developer Tools',
    subcategory: 'Comparison',
    kindLabel: 'Text Diff',
    description:
      'Compare two versions of code or prose side by side and highlight added, removed, and unchanged lines locally.',
    tags: ['diff', 'compare', 'text', 'code'],
    engineType: 'dev-utility',
    enginePreset: 'diff',
    published: true,
  },
  {
    id: 'dev-markdown-preview',
    indexNumber: '099',
    title: 'Markdown & Word Counter',
    category: 'Developer Tools',
    subcategory: 'Documentation',
    kindLabel: 'Live Preview',
    description:
      'Write Markdown with instant formatted preview, reading-time estimation, character count, and HTML export.',
    tags: ['markdown', 'preview', 'docs', 'word count'],
    engineType: 'dev-utility',
    enginePreset: 'markdown',
    published: true,
  },
  {
    id: 'dev-uuid-password',
    indexNumber: '100',
    title: 'UUID & Secure Password Forge',
    category: 'Developer Tools',
    subcategory: 'Generators',
    kindLabel: 'WebCrypto CSPRNG',
    description:
      'Generate cryptographically random UUID v4 identifiers and customizable high-entropy passwords using window.crypto.',
    tags: ['uuid', 'password', 'crypto', 'generator'],
    engineType: 'dev-utility',
    enginePreset: 'uuid',
    published: true,
  },

  // 15. Random Generators (6 tools)
  makeAiTool(
    101,
    'rpg-character-roller',
    'RPG Character Sheet Roller',
    'Random Generators',
    'Tabletop',
    'Character Forge',
    'Roll a quirky tabletop hero or NPC with class, flaws, prized trinket, backstory hook, and stat spreads.',
    ['rpg', 'dnd', 'character', 'npc', 'random'],
    {
      inputLabel: 'Setting & Character Seed',
      inputPlaceholder: 'e.g., Cozy steampunk airship navigator or Swamp wizard',
      exampleInputs: ['Steampunk airship navigator', 'Retired tavern bouncer turned paladin'],
      promptGuidance: 'Create an entertaining character sheet with stats, flaw, signature item, and quest hook.',
    }
  ),
  makeAiTool(
    102,
    'brand-name-lab',
    'Brand & Side-Project Name Lab',
    'Random Generators',
    'Naming',
    'Name Generator',
    'Brainstorm crisp, memorable names and 1-line positioning hooks for apps, bakeries, podcasts, or studios.',
    ['brand', 'naming', 'startup', 'ideas'],
    {
      inputLabel: 'What Are You Naming?',
      inputPlaceholder: 'e.g., A quiet neighborhood bookstore that sells espresso and notebooks',
      exampleInputs: ['Neighborhood bookstore with espresso', 'Minimalist habit tracker app'],
      promptGuidance: 'Generate 8 distinct name concepts grouped by style (Evocative, Playful, Compound) with rationale.',
    }
  ),
  makeAiTool(
    103,
    'dinner-roulette',
    'Dinner & Cuisine Roulette',
    'Random Generators',
    'Food Decisions',
    'Meal Picker',
    'Spin the culinary wheel based on dietary preferences, spice tolerance, and prep effort to end the "what to eat" debate.',
    ['dinner', 'food', 'random', 'meal'],
    {
      inputLabel: 'Dietary Notes & Effort Level',
      inputPlaceholder: 'e.g., Vegetarian, medium spice, under 30 minutes or takeout',
      exampleInputs: ['Vegetarian, medium spice, quick weeknight meal', 'Comfort soup for a cold evening'],
      promptGuidance: 'Pick 1 decisive winner dish + 2 runner-ups with quick prep or ordering tips.',
    }
  ),
  makeAiTool(
    104,
    'weekend-quest-spinner',
    'Random Creative Prompt Spinner',
    'Random Generators',
    'Inspiration',
    'Prompt Deck',
    'Beat creative block with an unexpected combination of medium, color constraint, subject, and 30-minute challenge.',
    ['creative', 'drawing', 'writing', 'prompt'],
    {
      inputLabel: 'Medium (Sketching, Photo, Writing, Code)',
      inputPlaceholder: 'e.g., Ink sketching or 15-minute creative coding',
      exampleInputs: ['Ink sketching in a pocket notebook', '15-minute street photography walk'],
      promptGuidance: 'Produce a constrained creative challenge with subject, rule twist, and timer goal.',
    }
  ),
  makeAiTool(
    105,
    'secret-cipher-maker',
    'Puzzle & Cipher Riddle Forge',
    'Random Generators',
    'Puzzles',
    'Code Riddle',
    'Create a clever custom Caesar/symbol riddle or treasure-hunt clue tailored to a birthday, escape room, or classroom.',
    ['cipher', 'riddle', 'escape room', 'puzzle'],
    {
      inputLabel: 'Secret Word or Room Theme',
      inputPlaceholder: 'e.g., Secret phrase "UNDER THE STAIRS" for a home escape game',
      exampleInputs: ['Secret word "LANTERN" for a pirate treasure hunt', 'Library mystery clue'],
      promptGuidance: 'Generate an encoded puzzle, rhyming clue, and step-by-step answer key.',
    }
  ),
  makeAiTool(
    106,
    'sci-fi-planet-roller',
    'Exoplanet & Star System Roller',
    'Random Generators',
    'Astronomy Fiction',
    'Planet Generator',
    'Roll a scientifically grounded fictional exoplanet complete with gravity, sky color, orbital period, and hazards.',
    ['planet', 'space', 'exoplanet', 'sci-fi'],
    {
      inputLabel: 'Star Type or Atmospheric Twist',
      inputPlaceholder: 'e.g., Tidally locked ocean world orbiting a red dwarf',
      exampleInputs: ['Tidally locked ocean world around a red dwarf', 'High-gravity desert super-Earth'],
      promptGuidance: 'Detail orbital mechanics, gravity, sky hue, weather extremes, and survival notes.',
    }
  ),

  // 16. Flagship 3D Studios, Academy Pro, Global Library & Pro Productivity Suites (109–135)
  {
    id: 'medical-3d-lab',
    indexNumber: '109',
    title: '3D Human Anatomy & Oncology Lab',
    category: 'Physics and Simulations',
    subcategory: 'Medical 3D',
    kindLabel: 'Three.js Anatomy',
    description:
      'Inspect an interactive 3D human anatomy rig with X-Ray slice mode, bone/organ impact diagnosis, and an 18-week oncology & hair-follicle simulation.',
    tags: ['3d', 'anatomy', 'medical', 'xray', 'oncology', 'hair', 'simulation'],
    engineType: 'medical-3d',
    featured: true,
    published: true,
  },
  {
    id: 'voxel-world-2',
    indexNumber: '110',
    title: '3D Voxel Block World (Minecraft 2.0)',
    category: 'AI Games',
    subcategory: '3D Sandbox',
    kindLabel: 'Voxel Engine',
    description:
      'Build, sculpt, and detonate voxel terrain in a 3D block sandbox with 8 material types, TNT blast carving, day/night sky cycles, and local save slots.',
    tags: ['minecraft', 'voxel', '3d', 'blocks', 'sandbox', 'tnt', 'game'],
    engineType: 'voxel-world',
    featured: true,
    published: true,
  },
  {
    id: 'time-travel-earth',
    indexNumber: '111',
    title: '3D Time Travel Atlas & Monuments',
    category: 'AI Games',
    subcategory: 'Temporal Exploration',
    kindLabel: '3D Globe Atlas',
    description:
      'Spin a 3D Earth across 5,000 years (3000 BCE to 2026 CE), inspect reconstructed 3D monuments, and summon live AI historical dispatches.',
    tags: ['3d', 'earth', 'globe', 'history', 'monuments', 'time travel'],
    engineType: 'time-travel-earth',
    published: true,
  },
  {
    id: 'world-map-explorer',
    indexNumber: '112',
    title: 'World Map & Landmark Explorer',
    category: 'AI Experiments',
    subcategory: 'Geospatial',
    kindLabel: 'Slippy Map + AI Guide',
    description:
      'Explore live OpenStreetMap tiles anywhere on Earth, search real cities, drop a street explorer pin, view Wikimedia landmark photos, and ask the AI guide.',
    tags: ['map', 'world', 'street', 'travel', 'landmarks', 'osm'],
    engineType: 'world-map',
    featured: true,
    published: true,
  },
  {
    id: 'global-library',
    indexNumber: '113',
    title: 'Global Open Library & Reader',
    category: 'AI Education',
    subcategory: 'Books & Papers',
    kindLabel: 'Library + AI Reader',
    description:
      'Search real public-domain classics, Wikipedia articles, Open Library books, and arXiv papers—read distraction-free, ask AI Q&A, or export to Document Studio.',
    tags: ['library', 'books', 'arxiv', 'wikipedia', 'reading', 'research'],
    engineType: 'library',
    featured: true,
    published: true,
  },
  {
    id: 'document-studio',
    indexNumber: '114',
    title: 'Word Document Studio Pro',
    category: 'AI Writing',
    subcategory: 'Word Processor',
    kindLabel: 'DOCX / HTML / PDF',
    description:
      'Write, format, find-and-replace, co-draft with AI, and export real Microsoft Word (.docx), clean HTML, Markdown, or print-ready PDF documents.',
    tags: ['word', 'docx', 'document', 'editor', 'writing', 'export'],
    engineType: 'document-studio',
    featured: true,
    published: true,
  },
  {
    id: 'academy-ielts-pro',
    indexNumber: '115',
    title: 'IELTS Essay & Band 9 Grader',
    category: 'AI Education',
    subcategory: 'Exam Prep',
    kindLabel: 'Mock Exam + Grader',
    description:
      'Practice timed 40-minute IELTS Task 2 essays with real-time word counts and detailed Band 0–9 rubric feedback across Coherence, Lexical, and Grammar.',
    tags: ['ielts', 'exam', 'essay', 'english', 'band score', 'study'],
    engineType: 'academy',
    enginePreset: 'ielts',
    featured: true,
    published: true,
  },
  {
    id: 'academy-languages-pro',
    indexNumber: '116',
    title: 'Languages & Neural Pronunciation Lab',
    category: 'AI Education',
    subcategory: 'Languages',
    kindLabel: 'Speaking + TTS',
    description:
      'Practice Spanish, Japanese, French, German, Russian, or Uzbek with interactive scenario lessons and real Gemini neural speech synthesis playback.',
    tags: ['languages', 'speaking', 'tts', 'pronunciation', 'study'],
    engineType: 'academy',
    enginePreset: 'languages',
    published: true,
  },
  {
    id: 'academy-math-grapher',
    indexNumber: '117',
    title: 'Math & Graphing Studio',
    category: 'AI Education',
    subcategory: 'Mathematics',
    kindLabel: 'Plotter + Solver',
    description:
      'Plot multi-curve equations with root detection, coordinate tracing, unit-circle explorer, and step-by-step AI calculus & algebra solutions.',
    tags: ['math', 'graphing', 'calculus', 'algebra', 'stem'],
    engineType: 'math-studio',
    published: true,
  },
  {
    id: 'academy-grant-prep',
    indexNumber: '118',
    title: 'Presidential & Scholarship Grant Prep',
    category: 'AI Education',
    subcategory: 'Olympiad & Grants',
    kindLabel: 'Logic + Essay Coach',
    description:
      'Train for competitive presidential and STEM scholarships with timed quantitative logic drills and an AI grant statement reviewer.',
    tags: ['scholarship', 'grant', 'olympiad', 'exam', 'admissions'],
    engineType: 'academy',
    enginePreset: 'grant',
    published: true,
  },
  {
    id: 'interactive-whiteboard',
    indexNumber: '119',
    title: 'Infinite Concept Whiteboard & Flowcharts',
    category: 'AI Productivity',
    subcategory: 'Visual Thinking',
    kindLabel: 'Canvas Whiteboard',
    description:
      'Sketch architectures, sticky notes, arrows, highlighters, and instant flowchart diagrams with multi-step undo/redo and crisp PNG export.',
    tags: ['whiteboard', 'diagram', 'flowchart', 'sketch', 'notes'],
    engineType: 'whiteboard',
    published: true,
  },
  {
    id: 'scientific-calculator-pro',
    indexNumber: '120',
    title: 'Smart Calculator & Unit Lab',
    category: 'AI Productivity',
    subcategory: 'Computation',
    kindLabel: 'Math + Unit Engine',
    description:
      'Evaluate trig, logs, powers, factorials, and engineering unit conversions safely using a pure client-side expression parser.',
    tags: ['calculator', 'scientific', 'math', 'units', 'converter'],
    engineType: 'utility-pro',
    enginePreset: 'calculator',
    published: true,
  },
  {
    id: 'live-currency-fx',
    indexNumber: '121',
    title: 'Live Currency & Exchange Desk',
    category: 'AI Productivity',
    subcategory: 'Finance',
    kindLabel: 'Live FX Rates',
    description:
      'Convert global currencies using live Frankfurter market rates with instant cross-rate comparisons and offline fallback protection.',
    tags: ['currency', 'fx', 'exchange', 'finance', 'usd', 'eur'],
    engineType: 'utility-pro',
    enginePreset: 'currency',
    published: true,
  },
  {
    id: 'live-news-desk',
    indexNumber: '122',
    title: 'Global Live News & Topic Wire',
    category: 'AI Productivity',
    subcategory: 'Current Events',
    kindLabel: 'Live Wire Feed',
    description:
      'Pull real-time global and tech news headlines across science, technology, world, and business feeds with source timestamps.',
    tags: ['news', 'headlines', 'wire', 'science', 'world'],
    engineType: 'utility-pro',
    enginePreset: 'news',
    published: true,
  },
  {
    id: 'ai-translator-pro',
    indexNumber: '123',
    title: 'Nuance Translator & Voice',
    category: 'AI Writing',
    subcategory: 'Translation',
    kindLabel: 'Contextual + TTS',
    description:
      'Translate prose across 12+ languages with register control (Natural, Formal, Technical), cultural notes, and spoken audio playback.',
    tags: ['translate', 'languages', 'tts', 'localization', 'writing'],
    engineType: 'utility-pro',
    enginePreset: 'translator',
    published: true,
  },
  {
    id: 'file-zip-packager',
    indexNumber: '124',
    title: 'Browser ZIP Archive Studio',
    category: 'AI Productivity',
    subcategory: 'Files',
    kindLabel: 'Local ZIP Builder',
    description:
      'Bundle multiple local files and notes into a downloadable .zip archive directly in your browser without uploading private files.',
    tags: ['zip', 'archive', 'files', 'bundle', 'compression'],
    engineType: 'utility-pro',
    enginePreset: 'files',
    published: true,
  },
  {
    id: 'qr-studio-pro',
    indexNumber: '125',
    title: 'Custom QR Code Designer',
    category: 'Developer Tools',
    subcategory: 'Sharing',
    kindLabel: 'SVG / PNG QR',
    description:
      'Generate crisp high-contrast QR codes for links, Wi-Fi credentials, or notes with custom color styling and instant PNG download.',
    tags: ['qr', 'barcode', 'links', 'export'],
    engineType: 'utility-pro',
    enginePreset: 'qr',
    published: true,
  },
  {
    id: 'ai-fact-checker',
    indexNumber: '126',
    title: 'Critical Claim & Source Checker',
    category: 'AI Experiments',
    subcategory: 'Verification',
    kindLabel: 'Claim Analyst',
    description:
      'Stress-test viral headlines or statistical claims by breaking down verifiable premises, missing context, and reliable corroboration paths.',
    tags: ['fact check', 'analysis', 'media literacy', 'research'],
    engineType: 'utility-pro',
    enginePreset: 'fact-checker',
    published: true,
  },
  {
    id: 'sql-playground-pro',
    indexNumber: '127',
    title: 'In-Browser SQL Query Lab',
    category: 'Developer Tools',
    subcategory: 'Databases',
    kindLabel: 'SQL Engine',
    description:
      'Run SELECT, WHERE, GROUP BY, SUM, ORDER BY, INSERT, and CREATE TABLE queries live against preloaded datasets directly in your browser.',
    tags: ['sql', 'database', 'queries', 'data', 'analytics'],
    engineType: 'pro-suite',
    enginePreset: 'sql',
    published: true,
  },
  {
    id: 'formula-spreadsheet',
    indexNumber: '128',
    title: 'Formula Spreadsheet Grid',
    category: 'AI Productivity',
    subcategory: 'Spreadsheets',
    kindLabel: 'SUM / AVG Engine',
    description:
      'Build quick budgets and tables with live formula recalculation supporting =SUM(), =AVG(), =MIN(), =MAX(), =COUNT(), and arithmetic.',
    tags: ['spreadsheet', 'excel', 'formulas', 'tables', 'finance'],
    engineType: 'pro-suite',
    enginePreset: 'spreadsheet',
    published: true,
  },
  {
    id: 'code-sandbox-playground',
    indexNumber: '129',
    title: 'Sandboxed HTML/JS Code Playground',
    category: 'Developer Tools',
    subcategory: 'Code Runner',
    kindLabel: 'Isolated Iframe',
    description:
      'Write HTML, CSS, and interactive JavaScript prototypes side by side with an isolated sandboxed live preview runner.',
    tags: ['html', 'javascript', 'sandbox', 'ide', 'preview'],
    engineType: 'pro-suite',
    enginePreset: 'code-playground',
    published: true,
  },
  {
    id: 'http-api-tester',
    indexNumber: '130',
    title: 'HTTP & REST API Inspector',
    category: 'Developer Tools',
    subcategory: 'Networking',
    kindLabel: 'API Client',
    description:
      'Send GET or POST requests safely through the server proxy to inspect JSON API responses, status codes, and response latency.',
    tags: ['api', 'rest', 'http', 'postman', 'json', 'debug'],
    engineType: 'pro-suite',
    enginePreset: 'api-tester',
    published: true,
  },
  {
    id: 'logic-circuit-sim',
    indexNumber: '131',
    title: 'Digital Logic Gate Lab',
    category: 'Physics and Simulations',
    subcategory: 'Computer Science',
    kindLabel: 'Boolean Gates',
    description:
      'Toggle binary A/B inputs and inspect real-time truth-table outputs across AND, OR, XOR, and NAND digital logic gates.',
    tags: ['logic', 'gates', 'boolean', 'circuit', 'cs'],
    engineType: 'pro-suite',
    enginePreset: 'logic-circuit',
    published: true,
  },
  {
    id: 'git-dag-visualizer',
    indexNumber: '132',
    title: 'Git Branch & Commit Visualizer',
    category: 'Developer Tools',
    subcategory: 'Version Control',
    kindLabel: 'Branch Simulator',
    description:
      'Experiment with commits across main and feature branches, visualize commit history nodes, and merge branches cleanly.',
    tags: ['git', 'branches', 'commits', 'version control'],
    engineType: 'pro-suite',
    enginePreset: 'git-viz',
    published: true,
  },
  {
    id: 'sprint-kanban',
    indexNumber: '133',
    title: 'Interactive Sprint Kanban Board',
    category: 'AI Productivity',
    subcategory: 'Project Management',
    kindLabel: 'Task Board',
    description:
      'Organize personal sprints and experiments across To Do, In Progress, and Done columns with instant card creation and stage transitions.',
    tags: ['kanban', 'tasks', 'agile', 'productivity'],
    engineType: 'pro-suite',
    enginePreset: 'kanban',
    published: true,
  },
  {
    id: 'data-chart-studio',
    indexNumber: '134',
    title: 'CSV & Metric Chart Builder',
    category: 'AI Productivity',
    subcategory: 'Visualization',
    kindLabel: 'Live Bar Charts',
    description:
      'Paste comma-separated labels and values to instantly render responsive comparative data bars and quantitative breakdowns.',
    tags: ['charts', 'csv', 'data', 'visualization', 'analytics'],
    engineType: 'pro-suite',
    enginePreset: 'data-viz',
    published: true,
  },
  {
    id: 'voice-transcribe-tts-lab',
    indexNumber: '135',
    title: 'Neural Voice TTS & Audio Transcribe Lab',
    category: 'AI Music and Audio',
    subcategory: 'Speech AI',
    kindLabel: 'Gemini Voice Lab',
    description:
      'Synthesize natural spoken WAV audio from any script using Gemini TTS or upload short audio clips for fast neural transcription.',
    tags: ['voice', 'tts', 'speech', 'transcribe', 'audio', 'gemini'],
    engineType: 'pro-suite',
    enginePreset: 'voice-audio',
    published: true,
  },
  {
    id: 'uno-card-arena',
    indexNumber: '136',
    title: 'UNO Card Arena',
    category: 'AI Games',
    subcategory: 'Card Games',
    kindLabel: 'Cards · Bot or 2P',
    description:
      'Play full UNO rounds with Skip, Reverse, Draw +2, Wild, and Wild +4 cards against an adaptive bot or 2-Player pass-and-play on one device.',
    tags: ['uno', 'cards', '2player', 'local', 'strategy', 'family'],
    engineType: 'game',
    enginePreset: 'uno',
    featured: true,
    published: true,
  },
  // 17. Dedicated Standalone Suites & Expanded 195-Tool Catalog (137–195)
  {
    id: 'ms-paint-classic',
    indexNumber: '137',
    title: 'MS Paint Classic Studio',
    category: 'AI Image Studio',
    subcategory: 'Pixel & Paint',
    kindLabel: 'Classic Paint',
    description:
      'Authentic 28-color Windows Paint canvas with Pencil, Brush, Airbrush, Flood Fill, Color Picker, Shapes, Text, Flip/Rotate, and PNG export.',
    tags: ['paint', 'ms paint', 'draw', 'pixel', 'canvas', 'retro'],
    engineType: 'ms-paint',
    featured: true,
    published: true,
  },
  {
    id: 'smart-product-finder',
    indexNumber: '138',
    title: 'Product & Price Finder',
    category: 'AI Productivity',
    subcategory: 'Shopping Research',
    kindLabel: 'Photos + Store Links',
    description:
      'Search real products with verified product photos, specs, and live comparison links across Amazon, Uzum, Wildberries, eBay, and brand stores.',
    tags: ['shopping', 'prices', 'nike', 'products', 'compare', 'stores'],
    engineType: 'shopping-finder',
    featured: true,
    published: true,
  },
  {
    id: 'academy-cefr-pro',
    indexNumber: '139',
    title: 'CEFR Mock Exam (A1–C2)',
    category: 'AI Education',
    subcategory: 'Language Exams',
    kindLabel: '35Q Timed Mock',
    description:
      'Full 35-question CEFR A1 through C2 exam with audio listening, academic reading, grammar syntax, countdown timer, and end-of-test score report.',
    tags: ['cefr', 'b2', 'c1', 'listening', 'mock test', 'english'],
    engineType: 'academy',
    enginePreset: 'cefr',
    featured: true,
    published: true,
  },
  {
    id: 'academy-dtm-sat-pro',
    indexNumber: '140',
    title: 'DTM & Digital SAT Simulator',
    category: 'AI Education',
    subcategory: 'University Entry',
    kindLabel: '30Q Timed Exam',
    description:
      'Dedicated 30-question Uzbekistan State DTM & Digital SAT mock exam featuring mandatory subjects, math logic, JumpTo navigation, and final grading.',
    tags: ['dtm', 'sat', 'university', 'math', 'exam', 'uzbekistan'],
    engineType: 'academy',
    enginePreset: 'dtm-sat',
    featured: true,
    published: true,
  },
  {
    id: 'academy-certificate-forge',
    indexNumber: '141',
    title: 'Certificate & Diploma Forge',
    category: 'AI Education',
    subcategory: 'Credentials',
    kindLabel: 'SVG / Print PDF',
    description:
      'Design printable achievement certificates and course honors with recipient credentials, band scores, timestamps, and crisp SVG/PDF export.',
    tags: ['certificate', 'diploma', 'award', 'print', 'pdf'],
    engineType: 'academy',
    enginePreset: 'certificates',
    published: true,
  },
  makeAiTool(142, 'physics-orbital-sim', 'Orbital Gravity Sandbox', 'Physics and Simulations', 'Astrophysics', 'Sim Coach', 'Design custom multi-planet orbits and calculate orbital velocity, escape energy, and tidal stability.', ['orbit', 'gravity', 'planets', 'physics'], { inputLabel: 'Star & Planet Configuration', inputPlaceholder: 'e.g., Binary star system with two rocky worlds', exampleInputs: ['Jupiter-mass planet inside Earth orbit', 'Ringed ice giant with 3 moons'], promptGuidance: 'Model orbital stability, period in days, and surface gravity.' }),
  makeAiTool(143, 'chem-reaction-lab', 'Chemistry Reaction Balancer', 'Physics and Simulations', 'Chemistry', 'Lab AI', 'Balance chemical equations, inspect stoichiometry yields, and understand reaction enthalpy safely.', ['chemistry', 'equations', 'reactions', 'lab'], { inputLabel: 'Reactants & Products', inputPlaceholder: 'e.g., Fe + O2 -> Fe2O3 or baking soda + vinegar', exampleInputs: ['KMnO4 + HCl reaction balancing', 'Combustion of ethanol'], promptGuidance: 'Show balanced equation, molar ratios, and visual observations.' }),
  makeAiTool(144, 'aerodynamics-wing-lab', 'Airfoil & Lift Calculator', 'Physics and Simulations', 'Aerodynamics', 'Engineering', 'Compare wing chord, angle of attack, and airspeed to estimate aerodynamic lift and stall margin.', ['flight', 'aerodynamics', 'wings', 'physics'], { inputLabel: 'Aircraft Speed & Wing Profile', inputPlaceholder: 'e.g., Glider wing at 45 km/h with 6 degree angle', exampleInputs: ['RC plane delta wing at 60 km/h', 'Commercial jet takeoff flap setup'], promptGuidance: 'Break down lift coefficient, Reynolds regime, and stall warning.' }),
  makeAiTool(145, 'optics-prism-lab', 'Optics & Lens Ray Lab', 'Physics and Simulations', 'Optics', 'Physics Lab', 'Compute focal lengths, Snell refraction angles, and telescope magnification ratios.', ['optics', 'lenses', 'laser', 'physics'], { inputLabel: 'Lens or Prism Setup', inputPlaceholder: 'e.g., Double convex lens f=120mm, object at 300mm', exampleInputs: ['Newtonian telescope 200mm aperture f/5', 'Glass prism dispersion angles'], promptGuidance: 'Give exact image distance, magnification, and ray diagram summary.' }),
  makeAiTool(146, 'dnd-dungeon-master', 'AI Dungeon Campaign Master', 'AI Games', 'Tabletop RPG', 'RPG Engine', 'Play dynamic tabletop RPG quests with inventory tracking, dice skill checks, and branching encounters.', ['rpg', 'dnd', 'fantasy', 'quest', 'game'], { inputLabel: 'Hero Class & Quest Hook', inputPlaceholder: 'e.g., Elven rogue sneaking into a sunken clockwork vault', exampleInputs: ['Dwarven engineer defending an airship', 'Cyberpunk courier in Neo-Tashkent'], promptGuidance: 'Run one vivid encounter scene with 3 tactical action choices and DC checks.' }),
  makeAiTool(147, 'escape-room-architect', 'AI Escape Room Game', 'AI Games', 'Mystery Puzzles', 'Escape Engine', 'Solve locked-room riddle chains with hidden codes, object combinations, and progressive clues.', ['escape room', 'puzzle', 'mystery', 'game'], { inputLabel: 'Room Theme or Action', inputPlaceholder: 'e.g., Submarine control room, inspect sonar console', exampleInputs: ['Victorian observatory puzzle box', 'Space station airlock override'], promptGuidance: 'Describe puzzle state, inventory clues, and code lock feedback.' }),
  makeAiTool(148, 'strategy-empire-sim', 'Civilization Turn Strategist', 'AI Games', 'Grand Strategy', 'Turn Strategy', 'Lead an ancient or futuristic nation across diplomacy, trade routes, tech trees, and crisis turns.', ['strategy', 'civilization', 'empire', 'game'], { inputLabel: 'Nation & Turn Decision', inputPlaceholder: 'e.g., Bronze Age Silk Road hub, invest in canals or scouts?', exampleInputs: ['Mars colony Year 12 resource crisis', 'Mediterranean merchant republic'], promptGuidance: 'Simulate turn outcome across treasury, stability, and rival actions.' }),
  makeAiTool(149, 'thumbnail-ab-tester', 'Thumbnail Title & CTR Critic', 'AI Image Studio', 'Creator Design', 'Design Audit', 'Audit YouTube and poster concepts for visual hierarchy, focal contrast, and scroll-stopping clarity.', ['thumbnail', 'youtube', 'design', 'contrast'], { inputLabel: 'Thumbnail Visual Concept & Title', inputPlaceholder: 'e.g., Split-screen before/after desk setup with 3-word hook', exampleInputs: ['Minimalist camera review thumbnail', 'Gaming boss fight highlight cover'], promptGuidance: 'Score legibility, emotional curiosity, and suggest 3 tighter layout variants.' }),
  makeAiTool(150, 'brand-palette-smith', 'UI Color & Font Pairer', 'AI Image Studio', 'Design Systems', 'Theme Tokens', 'Generate accessible WCAG-checked color tokens, dark/light surfaces, and matching display/body typography.', ['colors', 'palette', 'ui', 'typography', 'design'], { inputLabel: 'Product Vibe & Industry', inputPlaceholder: 'e.g., Warm minimalist architecture studio editorial site', exampleInputs: ['Fintech dark terminal dashboard', 'Organic matcha cafe branding'], promptGuidance: 'Output hex palette, contrast ratios, and Google Font pairing.' }),
  makeAiTool(151, 'pixel-sprite-designer', 'Pixel Art Sprite Blueprint', 'AI Image Studio', 'Game Art', 'Grid Pattern', 'Turn character ideas into 16×16 pixel grid coordinates and palette swaps ready for MS Paint.', ['pixel art', 'sprite', '16x16', 'game art'], { inputLabel: 'Sprite Subject & Pose', inputPlaceholder: 'e.g., Golden knight holding a glowing cyan sword', exampleInputs: ['Retro cyberpunk cat', 'Potion bottle RPG icon'], promptGuidance: 'Provide color legend and clean row-by-row 16x16 sprite art blueprint.' }),
  makeAiTool(152, 'youtube-hook-doctor', 'Video Intro & Hook Rewriter', 'AI Video Tools', 'Creator Studio', 'Retention AI', 'Transform flat opening 15 seconds into high-retention visual hooks with B-roll cues.', ['youtube', 'hooks', 'script', 'video'], { inputLabel: 'Video Topic & Target Viewer', inputPlaceholder: 'e.g., 10-minute review of budget mechanical keyboards', exampleInputs: ['Travel vlog in Samarkand', 'Coding tutorial on React hooks'], promptGuidance: 'Deliver 3 opening 15-second hooks with spoken lines and camera shots.' }),
  makeAiTool(153, 'storyboard-shot-planner', 'Cinema Shot List & Storyboard', 'AI Video Tools', 'Filmmaking', 'Director Pack', 'Break any scene into shot sizes, camera movement, lens focal lengths, and lighting setups.', ['cinema', 'storyboard', 'shots', 'film'], { inputLabel: 'Scene Description', inputPlaceholder: 'e.g., Two detectives meet on a rainy rooftop at midnight', exampleInputs: ['Product launch hero commercial 30s', 'Chase scene in an old bazaar'], promptGuidance: 'Format an 8-shot production list with lens mm and lighting mood.' }),
  makeAiTool(154, 'podcast-clip-finder', 'Short-Form Viral Clip Cutter', 'AI Video Tools', 'Short Video', 'Reel Planner', 'Identify punchy 30–60 second Reels/Shorts moments, captions, and pacing beats from topic notes.', ['reels', 'shorts', 'tiktok', 'editing'], { inputLabel: 'Long Video Summary or Transcript', inputPlaceholder: 'e.g., 40-minute interview about building an indie game engine', exampleInputs: ['Cooking masterclass highlights', 'Founder lessons episode'], promptGuidance: 'Highlight 4 short-form clip hooks, on-screen caption text, and cut timings.' }),
  makeAiTool(155, 'chord-progression-smith', 'Chord Progression & Scale Lab', 'AI Music and Audio', 'Composition', 'Harmony AI', 'Build expressive chord voicings, modulations, and basslines tailored to lo-fi, synthwave, jazz, or classical.', ['chords', 'music theory', 'piano', 'midi'], { inputLabel: 'Genre, Mood & Key', inputPlaceholder: 'e.g., Melancholic midnight lo-fi hip hop in F minor', exampleInputs: ['Uplifting anime rock chorus in D major', 'Cinematic Hans Zimmer brass motif'], promptGuidance: 'List Roman numerals, exact chord notes, BPM, and arrangement tips.' }),
  makeAiTool(156, 'lyric-rhyme-forge', 'Songwriter Rhyme & Meter Coach', 'AI Music and Audio', 'Songwriting', 'Lyrics Lab', 'Craft multisyllabic rhymes, chorus hooks, and rhythmic verse phrasing without generic cliches.', ['lyrics', 'songwriting', 'rap', 'melody'], { inputLabel: 'Song Theme & Vibe', inputPlaceholder: 'e.g., Late-night highway drive after finishing exams', exampleInputs: ['Upbeat summer pop chorus', 'Acoustic folk ballad'], promptGuidance: 'Write Verse 1, Pre-Chorus, and Chorus with syllable/rhyme markers.' }),
  makeAiTool(157, 'mix-eq-advisor', 'Audio Mastering & EQ Guide', 'AI Music and Audio', 'Sound Engineering', 'Mix Coach', 'Diagnose muddy vocals, clashing kick/bass frequencies, and loudness targets for Spotify or YouTube.', ['mixing', 'eq', 'mastering', 'vocals'], { inputLabel: 'Track Elements & Mix Problem', inputPlaceholder: 'e.g., Male vocal buried behind acoustic guitar and 808 sub', exampleInputs: ['Podcast voice sounds echoey', 'EDM drop lacks punch'], promptGuidance: 'Recommend exact Hz EQ cuts/boosts, compression attack/release, and LUFS target.' }),
  makeAiTool(158, 'cold-email-rewriter', 'Clear Outreach & Email Editor', 'AI Writing', 'Communication', 'Writing AI', 'Tighten verbose drafts into polite, persuasive messages for clients, professors, or hiring managers.', ['email', 'outreach', 'writing', 'business'], { inputLabel: 'Draft Message or Goal', inputPlaceholder: 'e.g., Ask an engineering lead for a 15-minute coffee chat', exampleInputs: ['Follow up after technical interview', 'Request research lab internship'], promptGuidance: 'Give Concise, Warm, and Executive versions with clear subject lines.' }),
  makeAiTool(159, 'story-plot-architect', 'Novel Plot & Scene Outliner', 'AI Writing', 'Fiction Craft', 'Story Engine', 'Structure gripping three-act arcs, character flaws, and unexpected chapter twists.', ['fiction', 'novel', 'plot', 'writing'], { inputLabel: 'Story Premise & Genre', inputPlaceholder: 'e.g., Time-loop mystery inside a transcontinental night train', exampleInputs: ['Cozy fantasy bakery', 'Near-future ocean colony thriller'], promptGuidance: 'Outline Act I-III turning points and 3 key character motivations.' }),
  makeAiTool(160, 'speech-rhetoric-polisher', 'Keynote & Debate Speechwriter', 'AI Writing', 'Public Speaking', 'Rhetoric AI', 'Turn bullet notes into memorable opening stories, persuasive evidence, and applause-ready closings.', ['speech', 'debate', 'keynote', 'writing'], { inputLabel: 'Speech Topic & Audience', inputPlaceholder: 'e.g., Graduation speech about resilience and curiosity', exampleInputs: ['Startup demo day 2-minute pitch', 'Model UN opening statement'], promptGuidance: 'Provide timed spoken script with pause and emphasis markers.' }),
  makeAiTool(161, 'socratic-philosophy-chat', 'Socratic Philosophy Mentor', 'AI Chat and Characters', 'Philosophy', 'Persona Chat', 'Test ethical dilemmas and logic arguments against a sharp, questioning Socratic philosopher.', ['philosophy', 'socrates', 'ethics', 'chat'], { inputLabel: 'Question or Belief to Examine', inputPlaceholder: 'e.g., Is technology making human memory stronger or weaker?', exampleInputs: ['Can AI ever create true art?', 'What makes a society fair?'], promptGuidance: 'Respond in character with probing questions and historical nuance.' }),
  makeAiTool(162, 'mock-interviewer-pro', 'FAANG & Startup Mock Interviewer', 'AI Chat and Characters', 'Career Coach', 'Interview Prep', 'Practice behavioral STAR answers and system design follow-ups with realistic hiring feedback.', ['interview', 'career', 'software', 'jobs'], { inputLabel: 'Role & Your Practice Answer', inputPlaceholder: 'e.g., Frontend Engineer — tell me about a tough bug you solved', exampleInputs: ['Product Manager prioritization question', 'Data Analyst SQL case'], promptGuidance: 'Score clarity/impact, ask 2 tough follow-ups, and model a tighter answer.' }),
  makeAiTool(163, 'flashcard-spaced-forge', 'Active-Recall Flashcard Maker', 'AI Education', 'Memory Tools', 'Study Cards', 'Convert dense textbook notes into high-yield Q&A flashcards and mnemonic hooks.', ['flashcards', 'study', 'anki', 'memory'], { inputLabel: 'Notes or Topic to Memorize', inputPlaceholder: 'e.g., Cranial nerves, Krebs cycle, or World War I alliances', exampleInputs: ['HTTP status codes', 'Uzbekistan Silk Road dynasties'], promptGuidance: 'Produce 10 crisp Question / Answer / Mnemonic flashcards.' }),
  makeAiTool(164, 'feynman-concept-simplifier', 'Feynman 12-Year-Old Explainer', 'AI Education', 'Deep Understanding', 'Concept Coach', 'Unpack tough university topics using zero-jargon everyday analogies and self-test questions.', ['feynman', 'learn', 'science', 'study'], { inputLabel: 'Complex Topic', inputPlaceholder: 'e.g., Quantum entanglement, Fourier transforms, or inflation', exampleInputs: ['How public-key cryptography works', 'CRISPR gene editing'], promptGuidance: 'Explain clearly using concrete analogies plus 3 comprehension checks.' }),
  makeAiTool(165, 'essay-thesis-builder', 'Argument & Essay Structure Lab', 'AI Education', 'Academic Writing', 'Thesis Coach', 'Sharpen weak essay topics into arguable thesis statements backed by evidence and counterarguments.', ['essay', 'thesis', 'academic', 'university'], { inputLabel: 'Assignment Prompt or Topic', inputPlaceholder: 'e.g., Should urban public transit be fare-free?', exampleInputs: ['Impact of nuclear energy on grid stability', 'Remote work urban economics'], promptGuidance: 'Draft a strong thesis, 3 body topic sentences, and a rebuttal paragraph.' }),
  makeAiTool(166, 'meeting-action-extractor', 'Meeting Notes & Action Planner', 'AI Productivity', 'Team Ops', 'Task Extractor', 'Convert messy transcripts or voice notes into owners, deadlines, risks, and crisp follow-up items.', ['meetings', 'notes', 'productivity', 'tasks'], { inputLabel: 'Raw Meeting Notes', inputPlaceholder: 'Paste raw bullet notes or brainstorm dump...', exampleInputs: ['Weekly product sync deciding launch scope', 'Client feedback call notes'], promptGuidance: 'Extract Decisions, Action Items (Owner + Deadline), and Open Questions.' }),
  makeAiTool(167, 'weekly-timeblock-planner', 'Deep-Work Weekly Scheduler', 'AI Productivity', 'Time Management', 'Focus Plan', 'Balance classes, coding sprints, gym, and rest into realistic hourly timeblocks.', ['schedule', 'calendar', 'focus', 'productivity'], { inputLabel: 'Goals, Deadlines & Available Hours', inputPlaceholder: 'e.g., Prepare IELTS + build React portfolio from 6pm-10pm', exampleInputs: ['Finals week study plan across 4 exams', 'Startup founder weekly routine'], promptGuidance: 'Output structured timeblocks with buffer slots and priority rules.' }),
  makeAiTool(168, 'decision-matrix-scorer', 'Weighted Decision Analyzer', 'AI Productivity', 'Decisions', 'Pros & Cons', 'Compare cars, laptops, job offers, or universities with weighted scoring criteria.', ['decision', 'compare', 'matrix', 'career'], { inputLabel: 'Options & What Matters Most', inputPlaceholder: 'e.g., Compare M3 MacBook Air vs ThinkPad X1 for CS major', exampleInputs: ['Local tech job vs graduate scholarship abroad', 'Compact mirrorless camera pick'], promptGuidance: 'Build a scored comparison table and clear recommendation.' }),
  makeAiTool(169, 'future-gadget-patent', 'Sci-Fi Patent & Spec Writer', 'AI Experiments', 'Speculative Tech', 'Patent Engine', 'Turn wild futuristic inventions into authentic engineering claims, schematics, and risk warnings.', ['invention', 'patent', 'sci-fi', 'future'], { inputLabel: 'Invention Concept', inputPlaceholder: 'e.g., Solar-powered acoustic rain repellent umbrella', exampleInputs: ['Pocket atmospheric water condenser', 'Neural sleep-cycle alarm pillow'], promptGuidance: 'Format Abstract, Technical Architecture, Claims 1-3, and Failure Modes.' }),
  makeAiTool(170, 'alternate-timeline-sim', 'Alternate History What-If Lab', 'AI Experiments', 'Worldbuilding', 'Timeline Sim', 'Trace geopolitical, scientific, and cultural ripple effects from a single historical divergence.', ['history', 'what if', 'timeline', 'experiments'], { inputLabel: 'Historical Turning Point', inputPlaceholder: 'e.g., What if the Library of Alexandria never burned?', exampleInputs: ['What if electric cars dominated in 1920?', 'What if Steam engines appeared in Samarkand?'], promptGuidance: 'Trace ripples across 10 years, 50 years, and the modern world.' }),
  makeAiTool(171, 'mind-bending-paradoxes', 'Paradox & Logic Brainteaser Lab', 'AI Experiments', 'Philosophy & Logic', 'Paradox Lab', 'Unravel famous paradoxes like Newcomb’s Problem, Banach-Tarski, or Bootstrap loops interactively.', ['paradox', 'logic', 'puzzle', 'mind'], { inputLabel: 'Paradox or Custom Riddle', inputPlaceholder: 'e.g., Grandfather paradox vs Novikov self-consistency', exampleInputs: ['Ship of Theseus applied to software rewrites', 'Monty Hall 100-door intuition'], promptGuidance: 'Explain intuition trap, mathematical/logical resolution, and twist.' }),
  makeAiTool(172, 'regex-builder-debugger', 'Regex Pattern & Test Explainer', 'Developer Tools', 'Text Parsing', 'Regex Lab', 'Write tested regular expressions for emails, dates, URLs, or custom logs with group breakdowns.', ['regex', 'developer', 'parsing', 'code'], { inputLabel: 'What You Need to Match', inputPlaceholder: 'e.g., Match semantic versions like v2.14.0-beta', exampleInputs: ['Extract hashtags ignoring URLs', 'Validate Uzbekistan phone numbers'], promptGuidance: 'Provide regex pattern, flags, test matches/non-matches, and JS/Python snippet.' }),
  makeAiTool(173, 'big-o-complexity-auditor', 'Algorithm & Big-O Optimizer', 'Developer Tools', 'Computer Science', 'Code Review', 'Paste nested loops or slow queries to identify O(n²) bottlenecks and clean O(n) refactors.', ['algorithms', 'performance', 'code', 'big-o'], { inputLabel: 'Paste Function or Algorithm Idea', inputPlaceholder: 'e.g., Finding duplicate pairs across 50,000 user records', exampleInputs: ['Optimize sliding-window substring search', 'Avoid N+1 database queries'], promptGuidance: 'Analyze Time/Space complexity and supply clean refactored TypeScript/Python.' }),
  makeAiTool(174, 'docker-ci-architect', 'Dockerfile & CI/CD Generator', 'Developer Tools', 'DevOps', 'Infra Config', 'Generate slim multi-stage Dockerfiles and GitHub Actions deploy pipelines with cache layers.', ['docker', 'devops', 'ci/cd', 'github actions'], { inputLabel: 'Stack & Deployment Target', inputPlaceholder: 'e.g., Node 22 Vite + Express TypeScript app with PostgreSQL', exampleInputs: ['Python FastAPI microservice container', 'Static Next.js nginx image'], promptGuidance: 'Output clean multi-stage Dockerfile and YAML workflow with security best practices.' }),
  makeAiTool(175, 'ui-accessibility-audit', 'A11y & Keyboard UX Checker', 'Developer Tools', 'Frontend QA', 'Audit Tool', 'Catch missing ARIA roles, focus traps, contrast issues, and mobile tap-target flaws in components.', ['accessibility', 'aria', 'frontend', 'qa'], { inputLabel: 'Component HTML/JSX or UI Pattern', inputPlaceholder: 'e.g., Custom searchable dropdown modal with keyboard navigation', exampleInputs: ['Accessible toast notification queue', 'Sortable data table header'], promptGuidance: 'Detail keyboard behavior, ARIA attributes, and semantic HTML fixes.' }),
  makeAiTool(176, 'startup-name-domain', 'Startup Brand & Tagline Forge', 'Creative Generators', 'Naming', 'Brand Pack', 'Brainstorm punchy, memorable product names with clean .com/.io angles and one-line positioning.', ['startup', 'naming', 'brand', 'creative'], { inputLabel: 'What Your Product Does', inputPlaceholder: 'e.g., Collaborative whiteboard for hardware engineers', exampleInputs: ['AI flashcard app for medical students', 'Zero-waste coffee subscription'], promptGuidance: 'Deliver 10 original brand names grouped by style + taglines.' }),
  makeAiTool(177, 'gift-concierge-genius', 'Hyper-Personal Gift Finder', 'Creative Generators', 'Lifestyle', 'Gift Ideas', 'Move beyond mugs and gift cards with thoughtful gift ideas matched to hobbies and budget.', ['gifts', 'ideas', 'shopping', 'creative'], { inputLabel: 'Recipient Hobbies, Age & Budget', inputPlaceholder: 'e.g., Architect sister who loves pour-over coffee & film cameras, $60', exampleInputs: ['Dad into woodworking and jazz vinyl, $80', 'Best friend moving into first apartment'], promptGuidance: 'Suggest 6 specific, memorable gift ideas with personal wrapping notes.' }),
  makeAiTool(178, 'board-game-inventor', 'Custom Tabletop Game Designer', 'Creative Generators', 'Game Design', 'Rulebook Forge', 'Invent original card or board games complete with win conditions, turn loop, and printable cards.', ['board game', 'card game', 'rules', 'creative'], { inputLabel: 'Theme & Player Count', inputPlaceholder: 'e.g., 2-4 player Silk Road spice trading bluffing game', exampleInputs: ['15-minute cooperative train heist game', 'Space station sabotage deckbuilder'], promptGuidance: 'Produce Components List, Setup, Turn Order, and Sample Card Abilities.' }),
  makeAiTool(179, 'compliment-roast-duel', 'Witty Roast & Compliment Arena', 'Fun and Entertainment', 'Comedy', 'Humor Engine', 'Switch between playful comedy roasts and outrageously poetic hype-up compliments.', ['roast', 'comedy', 'funny', 'entertainment'], { inputLabel: 'Person, Habit, or Pet to Hyped/Roast', inputPlaceholder: 'e.g., My friend who buys 47 unread Steam games during sales', exampleInputs: ['Someone who drinks iced espresso in January', 'Overconfident programmer'], promptGuidance: 'Deliver 3 clever playful roasts AND 3 heartwarming hype compliments.' }),
  makeAiTool(180, 'movie-night-matchmaker', 'Mood & Group Movie Picker', 'Fun and Entertainment', 'Cinema', 'Watchlist AI', 'End 40 minutes of scrolling with exact film picks tuned to overlapping group tastes.', ['movies', 'cinema', 'watchlist', 'recommendations'], { inputLabel: 'Mood, Likes & Dealbreakers', inputPlaceholder: 'e.g., Clever sci-fi thriller like Arrival, no jump scares, under 2h15m', exampleInputs: ['Cozy animated adventure for family night', 'Sharp Korean mystery'], promptGuidance: 'Recommend 4 standout films with spoiler-free pitches and vibe tags.' }),
  makeAiTool(181, 'personality-animal-spirit', 'Vibe & Alter-Ego Analyzer', 'Fun and Entertainment', 'Personality', 'Fun Quiz', 'Describe your daily habits to uncover your mythological creature, RPG class, and coffee order.', ['personality', 'quiz', 'fun', 'rpg'], { inputLabel: '3 Traits or Habits About You', inputPlaceholder: 'e.g., Night owl, keeps 90 browser tabs open, loves rainy hikes', exampleInputs: ['Early runner, spreadsheet organizer, sci-fi reader', 'Chaotic baker & vinyl collector'], promptGuidance: 'Assign RPG Class, Spirit Beast, Signature Item, and Funny Stat Sheet.' }),
  makeAiTool(182, 'travel-packing-wheel', 'Random Micro-Adventure Picker', 'Random Generators', 'Travel & outdoors', 'Trip Spinner', 'Roll a spontaneous weekend itinerary, packing twist, and photo scavenger mission.', ['travel', 'random', 'weekend', 'adventure'], { inputLabel: 'Starting City & Transport Mode', inputPlaceholder: 'e.g., Tashkent by morning train or bicycle within 2 hours', exampleInputs: ['Rainy Saturday city walk with film camera', 'Mountain picnic day trip'], promptGuidance: 'Roll destination vibe, 3 mandatory stops, food quest, and photo challenge.' }),
  makeAiTool(183, 'dice-npc-encounter', 'Random RPG Loot & NPC Roller', 'Random Generators', 'Tabletop', 'D100 Roller', 'Generate quirky tavern keepers, cursed magic artifacts, and weird rumors on demand.', ['npc', 'loot', 'rpg', 'random'], { inputLabel: 'Location & Campaign Tone', inputPlaceholder: 'e.g., Neon orbital bazaar, high-stakes heist tone', exampleInputs: ['Foggy coastal lighthouse town', 'Ancient desert library'], promptGuidance: 'Roll 2 detailed NPCs, 2 unique magic/tech items, and 2 plot hooks.' }),
  makeAiTool(184, 'world-currency-travel-budget', 'Trip Budget & Daily Spend Planner', 'AI Productivity', 'Travel Finance', 'Budget Calc', 'Plan realistic daily costs across flights, transit, food, and museum tickets for any destination.', ['budget', 'travel', 'finance', 'currency'], { inputLabel: 'Destination, Days & Comfort Style', inputPlaceholder: 'e.g., 6 days in Istanbul, mid-range boutique + street food', exampleInputs: ['4 days in Samarkand & Bukhara', '5-day Tokyo rail pass budget'], promptGuidance: 'Itemize daily costs in local currency + USD and highlight money-saving tips.' }),
  makeAiTool(185, 'headline-news-brief', '5-Bullet Topic Explainer', 'AI Productivity', 'Research', 'Quick Brief', 'Summarize complicated current affairs, economic shifts, or tech standards in 60 seconds.', ['briefing', 'news', 'summary', 'research'], { inputLabel: 'Topic or Headline', inputPlaceholder: 'e.g., Solid-state EV batteries vs LFP timeline', exampleInputs: ['How sovereign wealth funds work', 'EU AI Act key compliance dates'], promptGuidance: 'Output What Happened, Why It Matters, Key Numbers, and What to Watch Next.' }),
  makeAiTool(186, 'guitar-tab-transcriber', 'Acoustic Strumming & Capo Guide', 'AI Music and Audio', 'Guitar', 'Chord Helper', 'Find easy open-chord shapes and capo positions tailored to your vocal range.', ['guitar', 'capo', 'chords', 'acoustic'], { inputLabel: 'Song Chords or Vocal Range Shift', inputPlaceholder: 'e.g., Simplify F-Bb-C progression using Capo 3 open chords', exampleInputs: ['Bossa nova fingerstyle pattern in A minor', 'Campfire strumming patterns'], promptGuidance: 'Provide Capo fret, transposed open chord shapes, and strumming notation.' }),
  makeAiTool(187, 'code-interview-whiteboard', 'Live DSA & LeetCode Coach', 'Developer Tools', 'Algorithms', 'Coding Prep', 'Step through two-pointers, trees, graphs, and dynamic programming without giving away the answer too fast.', ['leetcode', 'dsa', 'coding', 'interview'], { inputLabel: 'Problem Name or Stuck Approach', inputPlaceholder: 'e.g., Longest Substring Without Repeating Characters', exampleInputs: ['Course Schedule topological sort', 'Merge K Sorted Lists'], promptGuidance: 'Give Progressive Hint -> Optimal Intuition -> Clean TypeScript Solution.' }),
  makeAiTool(188, 'photo-lighting-critic', 'Portrait Lighting & Composition Lab', 'AI Image Studio', 'Photography', 'Photo Coach', 'Plan Rembrandt lighting, golden-hour angles, and rule-of-thirds framing for portraits and products.', ['photography', 'lighting', 'portrait', 'camera'], { inputLabel: 'Subject & Available Lights', inputPlaceholder: 'e.g., Window-lit coffee mug product shot using 50mm f/1.8', exampleInputs: ['Dramatic studio headshot with 1 softbox', 'Night neon street portrait'], promptGuidance: 'Specify light placement clock angles, camera settings, and reflector setup.' }),
  makeAiTool(189, 'podcast-guest-prep', 'Guest Interview Question Forge', 'AI Video Tools', 'Podcasting', 'Host Prep', 'Craft original, non-cliche interview questions that spark stories instead of rehearsed answers.', ['podcast', 'interview', 'questions', 'video'], { inputLabel: 'Guest Background & Audience', inputPlaceholder: 'e.g., Urban architect redesigning shaded tram plazas', exampleInputs: ['Indie game composer', 'Robotics founder'], promptGuidance: 'Generate 8 sharp arc-ordered questions + follow-up probes.' }),
  makeAiTool(190, 'fitness-mobility-coach', 'Desk & Athlete Mobility Routine', 'AI Productivity', 'Wellness', 'Routine AI', 'Generate 10-minute neck, hip, and thoracic mobility flows tailored to long coding/study sessions.', ['mobility', 'fitness', 'posture', 'health'], { inputLabel: 'Tight Areas & Available Equipment', inputPlaceholder: 'e.g., Stiff lower back and shoulders after 6 hours at a laptop', exampleInputs: ['Runner knee & ankle warmup', 'Morning 8-minute energy flow'], promptGuidance: 'List 6 exercises with reps, breathing cues, and form checks.' }),
  makeAiTool(191, 'diplomat-negotiation-sim', 'Salary & Contract Negotiator Chat', 'AI Chat and Characters', 'Negotiation', 'Roleplay Sim', 'Rehearse salary offers, freelance scope changes, or rent renewals against a realistic counterpart.', ['negotiation', 'salary', 'career', 'chat'], { inputLabel: 'Offer Numbers & Your Target', inputPlaceholder: 'e.g., Offered $85k, market range is $95k-$102k with equity', exampleInputs: ['Freelance client asking for free extra revision', 'Vendor pricing discount'], promptGuidance: 'Provide calm counter-offer script, BATNA anchor, and likely pushback replies.' }),
  makeAiTool(192, 'quantum-circuit-intro', 'Qubit & Superposition Explainer', 'Physics and Simulations', 'Quantum Tech', 'Lab Guide', 'Simulate Hadamard, Pauli-X, and CNOT qubit logic conceptually with measurement probabilities.', ['quantum', 'qubits', 'physics', 'computing'], { inputLabel: 'Gate Sequence or Concept', inputPlaceholder: 'e.g., Apply H gate then CNOT to |00> Bell state', exampleInputs: ['Why Shor algorithm threatens RSA', 'Bloch sphere intuition'], promptGuidance: 'Trace state vectors, probabilities, and clear physical intuition.' }),
  makeAiTool(193, 'random-color-poetry', 'Sensory Metaphor & Haiku Wheel', 'Random Generators', 'Poetry', 'Verse Spinner', 'Spin unexpected color-mood-season seeds into vivid haikus and short lyrical vignettes.', ['haiku', 'poetry', 'random', 'creative'], { inputLabel: 'Season, Color, or Object', inputPlaceholder: 'e.g., Copper, November rain, warm bakery window', exampleInputs: ['Cobalt midnight harbor', 'Apricot orchard breeze'], promptGuidance: 'Create 3 sharp haikus + 1 4-line imagist poem.' }),
  makeAiTool(194, 'dialect-slang-explorer', 'Idioms & Natural Phrasing Lab', 'AI Writing', 'Style & Voice', 'Idiom Coach', 'Replace stiff textbook English with natural conversational idioms across US, UK, and academic registers.', ['idioms', 'english', 'writing', 'speaking'], { inputLabel: 'Textbook Sentence to Naturalize', inputPlaceholder: 'e.g., "I am very much excited to participate in this endeavor."', exampleInputs: ['Make business update sound natural', 'Casual podcast expressions'], promptGuidance: 'Contrast Textbook vs Natural Everyday vs Polite Formal versions.' }),
  makeAiTool(195, 'speed-reading-comprehension', 'Active Reading & Skimming Drill', 'AI Education', 'Reading Skills', 'Speed Lab', 'Boost academic reading pace for IELTS and SAT passages using keyword chunking and structure mapping.', ['reading', 'ielts', 'sat', 'study'], { inputLabel: 'Topic or Sample Paragraph', inputPlaceholder: 'Paste a dense paragraph or pick a science subject...', exampleInputs: ['Economics journal abstract', 'Marine biology passage'], promptGuidance: 'Break passage into structural claims, pivot words, and 3 timed recall questions.' }),
];

export type SortMode = 'featured' | 'alphabetical' | 'category' | 'popular';

export function mergeCatalogWithOverrides(
  baseCatalog: ToolDefinition[],
  overrides: Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    subcategory?: string;
    kindLabel: string;
    tags: string[];
    published: boolean;
    featured: boolean;
    isCustom?: boolean;
    aiPromptTemplate?: string;
    thumbnailUrl?: string;
  }>,
  deletedIds: string[],
  includeUnpublished = false
): ToolDefinition[] {
  const deletedSet = new Set(deletedIds);
  const overrideMap = new Map(overrides.map((o) => [o.id, o]));

  const merged: ToolDefinition[] = [];
  for (const tool of baseCatalog) {
    if (deletedSet.has(tool.id)) continue;
    const ov = overrideMap.get(tool.id);
    if (ov) {
      const next: ToolDefinition = {
        ...tool,
        title: ov.title,
        description: ov.description,
        category: (TOOL_CATEGORIES.includes(ov.category as ToolCategory) && ov.category !== 'All'
          ? ov.category
          : tool.category) as Exclude<ToolCategory, 'All'>,
        subcategory: ov.subcategory || tool.subcategory,
        kindLabel: ov.kindLabel || tool.kindLabel,
        tags: ov.tags.length > 0 ? ov.tags : tool.tags,
        featured: ov.featured,
        published: ov.published,
        imageUrl: ov.thumbnailUrl || tool.imageUrl,
      };
      if (includeUnpublished || next.published !== false) {
        merged.push(next);
      }
      overrideMap.delete(tool.id);
    } else if (includeUnpublished || tool.published !== false) {
      merged.push(tool);
    }
  }

  let nextIdx = baseCatalog.length + 1;
  for (const ov of overrideMap.values()) {
    if (deletedSet.has(ov.id)) continue;
    if (!includeUnpublished && !ov.published) continue;
    merged.push({
      id: ov.id,
      indexNumber: String(nextIdx++).padStart(3, '0'),
      title: ov.title,
      category: (TOOL_CATEGORIES.includes(ov.category as ToolCategory) && ov.category !== 'All'
        ? ov.category
        : 'AI Experiments') as Exclude<ToolCategory, 'All'>,
      subcategory: ov.subcategory || 'Custom',
      kindLabel: ov.kindLabel || 'Custom AI Tool',
      description: ov.description,
      tags: ov.tags,
      engineType: 'ai-parametric',
      featured: ov.featured,
      published: ov.published,
      isCustom: true,
      imageUrl: ov.thumbnailUrl || undefined,
      aiConfig: {
        inputLabel: 'Your Prompt or Topic',
        inputPlaceholder: 'Enter your topic or instructions...',
        exampleInputs: ['Give me a creative example'],
        promptGuidance: ov.aiPromptTemplate || ov.description,
      },
    });
  }
  return merged;
}

export function filterTools(
  tools: ToolDefinition[],
  category: ToolCategory,
  searchQuery: string
): ToolDefinition[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const tokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

  const filtered = tools.filter((tool) => {
    const matchesCategory = category === 'All' || tool.category === category;
    if (!matchesCategory) return false;
    if (tokens.length === 0) return true;
    const haystack = [
      tool.title,
      tool.description,
      tool.category,
      tool.subcategory,
      tool.kindLabel,
      ...tool.tags,
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((tok) => haystack.includes(tok));
  });

  if (tokens.length === 0) return filtered;

  return filtered.sort((a, b) => {
    const aTitle = a.title.toLowerCase().includes(normalizedQuery) ? 2 : 0;
    const bTitle = b.title.toLowerCase().includes(normalizedQuery) ? 2 : 0;
    const aTag = a.tags.some((t) => t.toLowerCase().includes(normalizedQuery)) ? 1 : 0;
    const bTag = b.tags.some((t) => t.toLowerCase().includes(normalizedQuery)) ? 1 : 0;
    return bTitle + bTag - (aTitle + aTag);
  });
}

export function sortTools(
  tools: ToolDefinition[],
  sortMode: SortMode,
  usageCounts: Record<string, number> = {}
): ToolDefinition[] {
  const copy = [...tools];
  if (sortMode === 'alphabetical') {
    return copy.sort((a, b) => a.title.localeCompare(b.title));
  }
  if (sortMode === 'category') {
    return copy.sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title));
  }
  if (sortMode === 'popular') {
    return copy.sort((a, b) => (usageCounts[b.id] ?? 0) - (usageCounts[a.id] ?? 0));
  }
  return copy.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
}

export function getRelatedTools(tools: ToolDefinition[], current: ToolDefinition, limit = 3): ToolDefinition[] {
  const tagSet = new Set(current.tags);
  return tools
    .filter((t) => t.id !== current.id)
    .map((t) => {
      const sharedTags = t.tags.filter((tag) => tagSet.has(tag)).length;
      const sameCategory = t.category === current.category ? 2 : 0;
      return { tool: t, score: sameCategory + sharedTags };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.tool);
}

export function pickRandomTool(
  tools: ToolDefinition[],
  excludeId?: ToolId,
  randomValue = Math.random()
): ToolDefinition {
  const pool = excludeId ? tools.filter((t) => t.id !== excludeId) : tools;
  const candidates = pool.length > 0 ? pool : tools;
  const clamped = Math.min(Math.max(randomValue, 0), 0.999999);
  const idx = Math.floor(clamped * candidates.length);
  return candidates[idx];
}

export function getCategoryCounts(tools: ToolDefinition[]): Record<ToolCategory, number> {
  const counts = Object.fromEntries(TOOL_CATEGORIES.map((c) => [c, 0])) as Record<ToolCategory, number>;
  counts.All = tools.length;
  for (const tool of tools) {
    if (counts[tool.category] !== undefined) {
      counts[tool.category] += 1;
    }
  }
  return counts;
}
