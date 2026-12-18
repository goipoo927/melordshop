export const ELEMENT = {
  EMPTY: 0,
  SAND: 1,
  WATER: 2,
  LAVA: 3,
  WOOD: 4,
  FIRE: 5,
  ACID: 6,
  STONE: 7,
  STEAM: 8,
  WALL: 9,
  DIRT: 10,
  GRAVEL: 11,
  SALT: 12,
  GLASS: 13,
  OIL: 14,
  HONEY: 15,
  MUD: 16,
  SMOKE: 17,
  CLOUD: 18,
  OXYGEN: 19,
  ICE: 20,
  SNOW: 21,
  PLANT: 22,
  GRASS: 23,
  SEED: 24,
  TREE: 25,
  FLOWER: 26,
  METAL: 27,
  COPPER: 28,
  IRON: 29,
  GOLD: 30,
  MAGNET: 31,
  ELECTRICITY: 32,
  LIGHT: 33,
  VOID: 34,
  STARDUST: 35,
  PULSE_CORE: 36,
  NOVA_CHARGE: 37,
  AETHER_GEL: 38,
  FIREWORK: 39,
  FUSE: 40,
  ASH: 41,
  COAL: 42,
  WAX: 43,
  OBSIDIAN: 44,
  RUBBER: 45,
  MERCURY: 46,
  LIQUID_NITROGEN: 47,
  SOAP: 48,
  SLIME: 49,
  HYDROGEN: 50,
  METHANE: 51,
  BUBBLE: 52,
  FUNGUS: 53,
  TERMITE: 54,
  PLASMA: 55,
  CLONE: 56,
} as const;

export type ElementId = (typeof ELEMENT)[keyof typeof ELEMENT];

export type MaterialGroup = 'All' | 'Basic' | 'Liquids' | 'Gases' | 'Nature' | 'Energy' | 'Special';

export type BrushShape = 'circle' | 'square' | 'spray';
export type BrushMode = 'draw' | 'replace' | 'fill';

export interface ElementMeta {
  id: ElementId;
  name: string;
  group: Exclude<MaterialGroup, 'All'>;
  swatch: string;
  rgb: [number, number, number];
  temp: number; // -196 cold to +120 hot
  hint: string;
}

export const SAND_ELEMENTS: ElementMeta[] = [
  // Basic
  { id: ELEMENT.SAND, name: 'Sand', group: 'Basic', swatch: '#F5B841', rgb: [245, 184, 65], temp: 22, hint: 'Falls & piles; melts into Glass with extreme heat' },
  { id: ELEMENT.STONE, name: 'Stone', group: 'Basic', swatch: '#64748B', rgb: [100, 116, 139], temp: 20, hint: 'Solid rock barrier; melts under extreme Plasma/Lava' },
  { id: ELEMENT.WALL, name: 'Wall', group: 'Basic', swatch: '#475569', rgb: [71, 85, 105], temp: 20, hint: 'Indestructible structural containment wall' },
  { id: ELEMENT.WOOD, name: 'Wood', group: 'Basic', swatch: '#854D0E', rgb: [133, 77, 14], temp: 20, hint: 'Flammable timber structure; Termites tunnel through it' },
  { id: ELEMENT.DIRT, name: 'Dirt', group: 'Basic', swatch: '#78502B', rgb: [120, 80, 43], temp: 18, hint: 'Turns to Mud when soaked with Water; supports Seeds' },
  { id: ELEMENT.GRAVEL, name: 'Gravel', group: 'Basic', swatch: '#94A3B8', rgb: [148, 163, 184], temp: 20, hint: 'Heavy coarse grains that sink through liquids' },
  { id: ELEMENT.SALT, name: 'Salt', group: 'Basic', swatch: '#F1F5F9', rgb: [241, 245, 249], temp: 20, hint: 'Granular crystal; dissolves when submerged in Water' },
  { id: ELEMENT.GLASS, name: 'Glass', group: 'Basic', swatch: '#BAE6FD', rgb: [186, 230, 253], temp: 20, hint: 'Translucent solid immune to Acid' },
  { id: ELEMENT.ASH, name: 'Ash', group: 'Basic', swatch: '#9CA3AF', rgb: [156, 163, 175], temp: 30, hint: 'Fine warm powder left over from glowing reactions' },
  { id: ELEMENT.COAL, name: 'Coal', group: 'Basic', swatch: '#27272A', rgb: [39, 39, 42], temp: 22, hint: 'Dense fuel chunk that burns slowly into Fire & Ash' },
  { id: ELEMENT.WAX, name: 'Wax', group: 'Basic', swatch: '#FDE68A', rgb: [253, 230, 138], temp: 22, hint: 'Soft solid that drips downward when warmed' },
  { id: ELEMENT.OBSIDIAN, name: 'Obsidian', group: 'Basic', swatch: '#4C1D95', rgb: [76, 29, 149], temp: 18, hint: 'Resilient volcanic crystal resistant to Lava & Acid' },
  { id: ELEMENT.RUBBER, name: 'Rubber', group: 'Basic', swatch: '#312E81', rgb: [49, 46, 129], temp: 20, hint: 'Electrical insulator resistant to Acid corrosion' },
  { id: ELEMENT.EMPTY, name: 'Eraser', group: 'Basic', swatch: '#1E293B', rgb: [0, 0, 0], temp: 20, hint: 'Clears painted cells back to empty space' },

  // Liquids
  { id: ELEMENT.WATER, name: 'Water', group: 'Liquids', swatch: '#38BDF8', rgb: [56, 189, 248], temp: 15, hint: 'Flows freely, extinguishes Fire, cools Lava into Stone' },
  { id: ELEMENT.OIL, name: 'Oil', group: 'Liquids', swatch: '#A16207', rgb: [161, 98, 7], temp: 22, hint: 'Floats above Water and burns brightly on Fire/Lava' },
  { id: ELEMENT.LAVA, name: 'Lava', group: 'Liquids', swatch: '#F97316', rgb: [249, 115, 22], temp: 95, hint: 'Molten rock; melts metals, stone, glass, wax & rubber; cools to Stone in Water' },
  { id: ELEMENT.ACID, name: 'Acid', group: 'Liquids', swatch: '#84CC16', rgb: [132, 204, 22], temp: 28, hint: 'Corrodes Sand, Wood, Dirt, Metal, and Stone (Glass/Obsidian resist)' },
  { id: ELEMENT.HONEY, name: 'Honey', group: 'Liquids', swatch: '#D97706', rgb: [217, 119, 6], temp: 24, hint: 'Viscous slow-flowing golden syrup' },
  { id: ELEMENT.MUD, name: 'Mud', group: 'Liquids', swatch: '#573B22', rgb: [87, 59, 34], temp: 16, hint: 'Heavy wet slurry from Dirt + Water' },
  { id: ELEMENT.MERCURY, name: 'Mercury', group: 'Liquids', swatch: '#CBD5E1', rgb: [203, 213, 225], temp: 20, hint: 'Dense liquid metal that sinks under Water and conducts Electricity' },
  { id: ELEMENT.LIQUID_NITROGEN, name: 'Liquid N2', group: 'Liquids', swatch: '#A5F3FC', rgb: [165, 243, 252], temp: -190, hint: 'Cryogenic liquid; freezes Water to Ice and Lava to Obsidian' },
  { id: ELEMENT.SOAP, name: 'Soap', group: 'Liquids', swatch: '#2DD4BF', rgb: [45, 212, 191], temp: 20, hint: 'Bubbly liquid that reacts with Water to release floating Bubbles' },
  { id: ELEMENT.SLIME, name: 'Slime', group: 'Liquids', swatch: '#10B981', rgb: [16, 185, 129], temp: 18, hint: 'Thick bio-gel that oozes slowly and neutralizes Acid' },

  // Gases
  { id: ELEMENT.STEAM, name: 'Steam', group: 'Gases', swatch: '#CBD5E1', rgb: [203, 213, 225], temp: 65, hint: 'Rises and condenses back into Water at top or in cold' },
  { id: ELEMENT.SMOKE, name: 'Smoke', group: 'Gases', swatch: '#52525B', rgb: [82, 82, 91], temp: 45, hint: 'Drifts upward from glowing reactions and dissipates' },
  { id: ELEMENT.CLOUD, name: 'Cloud', group: 'Gases', swatch: '#E2E8F0', rgb: [226, 232, 240], temp: 5, hint: 'Hovers aloft and periodically rains Water droplets' },
  { id: ELEMENT.OXYGEN, name: 'Oxygen', group: 'Gases', swatch: '#67E8F9', rgb: [103, 232, 249], temp: 20, hint: 'Light gas that intensifies radiant combustion' },
  { id: ELEMENT.HYDROGEN, name: 'Hydrogen', group: 'Gases', swatch: '#C084FC', rgb: [192, 132, 252], temp: 20, hint: 'Ultralight solar gas; flares into bright Light on Fire or Spark' },
  { id: ELEMENT.METHANE, name: 'Methane', group: 'Gases', swatch: '#FBBF24', rgb: [251, 191, 36], temp: 20, hint: 'Rising gas that glows brightly when warmed' },
  { id: ELEMENT.BUBBLE, name: 'Bubble', group: 'Gases', swatch: '#99F6E4', rgb: [153, 246, 228], temp: 20, hint: 'Delicate floating bubble that pops into a tiny Water droplet' },

  // Nature
  { id: ELEMENT.FIRE, name: 'Fire', group: 'Nature', swatch: '#EF4444', rgb: [239, 68, 68], temp: 88, hint: 'Rises, warms Wood/Oil/Plant/Energy cells, melts Ice' },
  { id: ELEMENT.ICE, name: 'Ice', group: 'Nature', swatch: '#7DD3FC', rgb: [125, 211, 252], temp: -15, hint: 'Frozen solid; melts to Water near Fire or Lava' },
  { id: ELEMENT.SNOW, name: 'Snow', group: 'Nature', swatch: '#FFFFFF', rgb: [248, 250, 252], temp: -8, hint: 'Drifts softly down and melts near heat' },
  { id: ELEMENT.PLANT, name: 'Plant', group: 'Nature', swatch: '#22C55E', rgb: [34, 197, 94], temp: 20, hint: 'Grows upward when absorbing adjacent Water' },
  { id: ELEMENT.GRASS, name: 'Grass', group: 'Nature', swatch: '#4ADE80', rgb: [74, 222, 128], temp: 20, hint: 'Lush turf nourished by rain and soil' },
  { id: ELEMENT.SEED, name: 'Seed', group: 'Nature', swatch: '#CA8A04', rgb: [202, 138, 4], temp: 20, hint: 'Sprouts into Plants & Flowers when touching Dirt + Water' },
  { id: ELEMENT.TREE, name: 'Tree', group: 'Nature', swatch: '#15803D', rgb: [21, 128, 61], temp: 20, hint: 'Organic canopy that glows warm near Fire' },
  { id: ELEMENT.FLOWER, name: 'Flower', group: 'Nature', swatch: '#EC4899', rgb: [236, 72, 153], temp: 20, hint: 'Delicate bloom nourished by Water' },
  { id: ELEMENT.FUNGUS, name: 'Fungus', group: 'Nature', swatch: '#A855F7', rgb: [168, 85, 247], temp: 18, hint: 'Spore colony that slowly spreads over damp Dirt, Wood, or Plant' },
  { id: ELEMENT.TERMITE, name: 'Termite', group: 'Nature', swatch: '#FB923C', rgb: [251, 146, 60], temp: 22, hint: 'Crawling critter that tunnels through Wood, Tree, Plant, and Fuse' },

  // Abstract Energy & Light Bursts
  { id: ELEMENT.STARDUST, name: 'Stardust', group: 'Energy', swatch: '#6366F1', rgb: [99, 102, 241], temp: 24, hint: 'Cosmic mineral dust that bursts into Light & Plasma sparkles on Fire or Spark' },
  { id: ELEMENT.PULSE_CORE, name: 'Pulse Core', group: 'Energy', swatch: '#F43F5E', rgb: [244, 63, 94], temp: 30, hint: 'Harmonic energy block that radiates Plasma & Light waves when energized' },
  { id: ELEMENT.NOVA_CHARGE, name: 'Nova Charge', group: 'Energy', swatch: '#A855F7', rgb: [168, 85, 247], temp: 25, hint: 'Kinetic crystal cell releasing bright radial starlight waves when sparked' },
  { id: ELEMENT.AETHER_GEL, name: 'Aether Gel', group: 'Energy', swatch: '#38BDF8', rgb: [56, 189, 248], temp: 22, hint: 'Luminescent heavy gel that flashes into Light & Steam on Plasma/Fire contact' },
  { id: ELEMENT.FIREWORK, name: 'Firework', group: 'Energy', swatch: '#EC4899', rgb: [236, 72, 153], temp: 25, hint: 'Launches upward when sparked and blooms into shimmering Light & Plasma' },
  { id: ELEMENT.FUSE, name: 'Fuse', group: 'Energy', swatch: '#D97706', rgb: [217, 119, 6], temp: 22, hint: 'Conductive ember cord that carries sparks steadily to Energy cells' },

  // Special
  { id: ELEMENT.METAL, name: 'Metal', group: 'Special', swatch: '#9CA3AF', rgb: [156, 163, 175], temp: 20, hint: 'Conducts Electricity cleanly' },
  { id: ELEMENT.COPPER, name: 'Copper', group: 'Special', swatch: '#EA580C', rgb: [234, 88, 12], temp: 20, hint: 'High-speed electrical conductor wire' },
  { id: ELEMENT.IRON, name: 'Iron', group: 'Special', swatch: '#71717A', rgb: [113, 113, 122], temp: 20, hint: 'Heavy magnetic particles pulled toward Magnet' },
  { id: ELEMENT.GOLD, name: 'Gold', group: 'Special', swatch: '#FACC15', rgb: [250, 204, 21], temp: 20, hint: 'Dense noble metal immune to Acid' },
  { id: ELEMENT.MAGNET, name: 'Magnet', group: 'Special', swatch: '#B91C1C', rgb: [185, 28, 28], temp: 20, hint: 'Attracts nearby Iron grains across empty air' },
  { id: ELEMENT.ELECTRICITY, name: 'Electricity', group: 'Special', swatch: '#FEF08A', rgb: [254, 240, 138], temp: 70, hint: 'Arcs along Copper, Metal & Mercury and energizes Energy cells' },
  { id: ELEMENT.LIGHT, name: 'Light', group: 'Special', swatch: '#FEF9C3', rgb: [254, 249, 195], temp: 30, hint: 'Radiant beams shimmering briefly in mid-air' },
  { id: ELEMENT.PLASMA, name: 'Plasma', group: 'Special', swatch: '#E879F9', rgb: [232, 121, 249], temp: 120, hint: 'Superheated ionized energy that melts Stone & Sand into Glass' },
  { id: ELEMENT.CLONE, name: 'Clone', group: 'Special', swatch: '#34D399', rgb: [52, 211, 153], temp: 20, hint: 'Replicates whatever active material touches it into empty space' },
  { id: ELEMENT.VOID, name: 'Void', group: 'Special', swatch: '#7C3AED', rgb: [124, 58, 237], temp: 0, hint: 'Black-hole sink that absorbs adjacent matter' },
];

export const ELEMENT_BY_ID = new Map<number, ElementMeta>(SAND_ELEMENTS.map((m) => [m.id, m]));

const FALLING_SOLIDS = new Set<number>([
  ELEMENT.SAND,
  ELEMENT.DIRT,
  ELEMENT.GRAVEL,
  ELEMENT.SALT,
  ELEMENT.SNOW,
  ELEMENT.SEED,
  ELEMENT.IRON,
  ELEMENT.GOLD,
  ELEMENT.STARDUST,
  ELEMENT.ASH,
  ELEMENT.FIREWORK,
]);

const LIQUIDS = new Set<number>([
  ELEMENT.WATER,
  ELEMENT.OIL,
  ELEMENT.LAVA,
  ELEMENT.ACID,
  ELEMENT.HONEY,
  ELEMENT.MUD,
  ELEMENT.AETHER_GEL,
  ELEMENT.MERCURY,
  ELEMENT.LIQUID_NITROGEN,
  ELEMENT.SOAP,
  ELEMENT.SLIME,
]);

const FLAMMABLE = new Set<number>([
  ELEMENT.WOOD,
  ELEMENT.OIL,
  ELEMENT.PLANT,
  ELEMENT.GRASS,
  ELEMENT.SEED,
  ELEMENT.TREE,
  ELEMENT.FLOWER,
  ELEMENT.OXYGEN,
  ELEMENT.COAL,
  ELEMENT.FUNGUS,
  ELEMENT.METHANE,
]);

const CONDUCTIVE = new Set<number>([
  ELEMENT.METAL,
  ELEMENT.COPPER,
  ELEMENT.IRON,
  ELEMENT.GOLD,
  ELEMENT.WATER,
  ELEMENT.MERCURY,
]);

const SOLID_STAMP_ELEMENTS = new Set<number>([
  ELEMENT.EMPTY,
  ELEMENT.WALL,
  ELEMENT.STONE,
  ELEMENT.WOOD,
  ELEMENT.GLASS,
  ELEMENT.METAL,
  ELEMENT.COPPER,
  ELEMENT.MAGNET,
  ELEMENT.VOID,
  ELEMENT.PULSE_CORE,
  ELEMENT.NOVA_CHARGE,
  ELEMENT.FUSE,
  ELEMENT.COAL,
  ELEMENT.WAX,
  ELEMENT.OBSIDIAN,
  ELEMENT.RUBBER,
  ELEMENT.FUNGUS,
  ELEMENT.CLONE,
]);

const ENERGY_SHIELDED = new Set<number>([
  ELEMENT.WALL,
  ELEMENT.OBSIDIAN,
  ELEMENT.VOID,
  ELEMENT.CLONE,
]);

function emitEnergyPulse(
  grid: Uint8Array,
  moved: Uint8Array,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  rng: () => number
): void {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius) continue;
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      const nIdx = ny * width + nx;
      const target = grid[nIdx];
      if (ENERGY_SHIELDED.has(target)) continue;

      if (
        (target === ELEMENT.PULSE_CORE ||
          target === ELEMENT.NOVA_CHARGE ||
          target === ELEMENT.AETHER_GEL ||
          target === ELEMENT.STARDUST ||
          target === ELEMENT.HYDROGEN) &&
        !moved[nIdx]
      ) {
        grid[nIdx] = ELEMENT.PLASMA;
        moved[nIdx] = 1;
        continue;
      }

      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < radius * 0.65) {
        grid[nIdx] = rng() < 0.72 ? ELEMENT.LIGHT : ELEMENT.PLASMA;
      } else {
        grid[nIdx] = rng() < 0.45 ? ELEMENT.LIGHT : rng() < 0.5 ? ELEMENT.STEAM : ELEMENT.EMPTY;
      }
      moved[nIdx] = 1;
    }
  }
}

export function createSandGrid(width: number, height: number): Uint8Array {
  return new Uint8Array(width * height);
}

export function stampBrush(
  grid: Uint8Array,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  element: ElementId,
  rng: () => number = Math.random,
  shape: BrushShape = 'circle',
  mode: BrushMode = 'draw'
): void {
  if (mode === 'fill') {
    const startX = Math.min(width - 1, Math.max(0, Math.round(cx)));
    const startY = Math.min(height - 1, Math.max(0, Math.round(cy)));
    const target = grid[startY * width + startX];
    if (target === element) return;
    const queue: number[] = [startY * width + startX];
    const visited = new Uint8Array(width * height);
    visited[startY * width + startX] = 1;
    let filled = 0;
    while (queue.length > 0 && filled < 4500) {
      const idx = queue.shift()!;
      grid[idx] = element;
      filled++;
      const x = idx % width;
      const y = (idx - x) / width;
      const neighbors = [
        x > 0 ? idx - 1 : -1,
        x < width - 1 ? idx + 1 : -1,
        y > 0 ? idx - width : -1,
        y < height - 1 ? idx + width : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && !visited[n] && grid[n] === target) {
          visited[n] = 1;
          queue.push(n);
        }
      }
    }
    return;
  }

  const r2 = radius * radius;
  const minX = Math.max(0, Math.floor(cx - radius));
  const maxX = Math.min(width - 1, Math.ceil(cx + radius));
  const minY = Math.max(0, Math.floor(cy - radius));
  const maxY = Math.min(height - 1, Math.ceil(cy + radius));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (shape === 'circle' && dx * dx + dy * dy > r2) continue;
      if (shape === 'spray' && (dx * dx + dy * dy > r2 || rng() > 0.32)) continue;

      const idx = y * width + x;
      if (mode === 'replace' && grid[idx] === ELEMENT.EMPTY) continue;

      if (SOLID_STAMP_ELEMENTS.has(element)) {
        grid[idx] = element;
      } else if (shape === 'spray' || rng() > 0.18) {
        grid[idx] = element;
      }
    }
  }
}

export function countParticles(grid: Uint8Array): number {
  let count = 0;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== ELEMENT.EMPTY) count++;
  }
  return count;
}

export function stepSandGrid(
  grid: Uint8Array,
  width: number,
  height: number,
  rng: () => number = Math.random
): void {
  const moved = new Uint8Array(grid.length);
  const dirs4: ReadonlyArray<readonly [number, number]> = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  for (let y = height - 1; y >= 0; y--) {
    const leftFirst = rng() < 0.5;
    for (let xi = 0; xi < width; xi++) {
      const x = leftFirst ? xi : width - 1 - xi;
      const idx = y * width + x;
      if (moved[idx]) continue;

      const el = grid[idx];
      if (
        el === ELEMENT.EMPTY ||
        el === ELEMENT.WALL ||
        el === ELEMENT.STONE ||
        el === ELEMENT.GLASS ||
        el === ELEMENT.METAL ||
        el === ELEMENT.COPPER ||
        el === ELEMENT.OBSIDIAN ||
        el === ELEMENT.RUBBER
      ) {
        continue;
      }

      // Void absorbs adjacent matter
      if (el === ELEMENT.VOID) {
        for (const [dx, dy] of dirs4) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const nIdx = ny * width + nx;
            if (grid[nIdx] !== ELEMENT.EMPTY && grid[nIdx] !== ELEMENT.VOID && grid[nIdx] !== ELEMENT.WALL) {
              grid[nIdx] = ELEMENT.EMPTY;
            }
          }
        }
        continue;
      }

      // Clone duplicates adjacent non-static matter into empty cells
      if (el === ELEMENT.CLONE) {
        let sourceEl: number | null = null;
        for (const [dx, dy] of dirs4) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const nEl = grid[ny * width + nx];
            if (nEl !== ELEMENT.EMPTY && nEl !== ELEMENT.CLONE && nEl !== ELEMENT.WALL && nEl !== ELEMENT.VOID) {
              sourceEl = nEl;
              break;
            }
          }
        }
        if (sourceEl !== null && rng() < 0.25) {
          for (const [dx, dy] of dirs4) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const nIdx = ny * width + nx;
              if (grid[nIdx] === ELEMENT.EMPTY) {
                grid[nIdx] = sourceEl;
                moved[nIdx] = 1;
                break;
              }
            }
          }
        }
        continue;
      }

      // Magnet attracts nearby Iron grains
      if (el === ELEMENT.MAGNET) {
        for (let dy = -6; dy <= 6; dy++) {
          for (let dx = -6; dx <= 6; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
            const nIdx = ny * width + nx;
            if (grid[nIdx] === ELEMENT.IRON && !moved[nIdx]) {
              const stepX = dx > 0 ? -1 : dx < 0 ? 1 : 0;
              const stepY = dy > 0 ? -1 : dy < 0 ? 1 : 0;
              const tx = nx + stepX;
              const ty = ny + stepY;
              const tIdx = ty * width + tx;
              if (grid[tIdx] === ELEMENT.EMPTY) {
                grid[tIdx] = ELEMENT.IRON;
                grid[nIdx] = ELEMENT.EMPTY;
                moved[tIdx] = 1;
              }
            }
          }
        }
        continue;
      }

      // Abstract Energy Cores & Fuse reaction checks
      if (el === ELEMENT.PULSE_CORE || el === ELEMENT.NOVA_CHARGE || el === ELEMENT.FUSE) {
        let energized = false;
        for (const [dx, dy] of dirs4) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const nEl = grid[ny * width + nx];
          if (nEl === ELEMENT.FIRE || nEl === ELEMENT.LAVA || nEl === ELEMENT.ELECTRICITY || nEl === ELEMENT.PLASMA) {
            energized = true;
            break;
          }
        }
        if (energized) {
          if (el === ELEMENT.FUSE) {
            if (rng() < 0.45) {
              grid[idx] = ELEMENT.FIRE;
              moved[idx] = 1;
            }
          } else {
            emitEnergyPulse(grid, moved, width, height, x, y, el === ELEMENT.NOVA_CHARGE ? 6 : 4, rng);
          }
        }
        continue;
      }

      // Coal & Wax thermal behavior
      if (el === ELEMENT.COAL || el === ELEMENT.WAX) {
        for (const [dx, dy] of dirs4) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const nEl = grid[ny * width + nx];
          if (nEl === ELEMENT.FIRE || nEl === ELEMENT.LAVA || nEl === ELEMENT.PLASMA) {
            if (el === ELEMENT.COAL && rng() < 0.05) {
              grid[idx] = ELEMENT.FIRE;
              if (y > 0 && grid[(y - 1) * width + x] === ELEMENT.EMPTY) {
                grid[(y - 1) * width + x] = ELEMENT.SMOKE;
              }
              moved[idx] = 1;
            } else if (el === ELEMENT.WAX && y + 1 < height && grid[(y + 1) * width + x] === ELEMENT.EMPTY && rng() < 0.25) {
              grid[(y + 1) * width + x] = ELEMENT.WAX;
              grid[idx] = ELEMENT.EMPTY;
              moved[(y + 1) * width + x] = 1;
            }
            break;
          }
        }
        continue;
      }

      // Fungus spreads slowly over damp organic blocks
      if (el === ELEMENT.FUNGUS) {
        if (rng() < 0.04) {
          for (const [dx, dy] of dirs4) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
            const nIdx = ny * width + nx;
            const nEl = grid[nIdx];
            if (nEl === ELEMENT.DIRT || nEl === ELEMENT.WOOD || nEl === ELEMENT.PLANT || nEl === ELEMENT.MUD) {
              grid[nIdx] = ELEMENT.FUNGUS;
              moved[nIdx] = 1;
              break;
            }
          }
        }
        continue;
      }

      // Termite crawls and eats Wood/Tree/Plant/Fuse
      if (el === ELEMENT.TERMITE) {
        let ate = false;
        for (const [dx, dy] of dirs4) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const nIdx = ny * width + nx;
          const nEl = grid[nIdx];
          if (nEl === ELEMENT.WOOD || nEl === ELEMENT.TREE || nEl === ELEMENT.PLANT || nEl === ELEMENT.FUSE) {
            grid[nIdx] = ELEMENT.TERMITE;
            grid[idx] = rng() < 0.12 ? ELEMENT.TERMITE : ELEMENT.EMPTY;
            moved[nIdx] = 1;
            ate = true;
            break;
          }
        }
        if (ate) continue;
        if (y + 1 < height && grid[(y + 1) * width + x] === ELEMENT.EMPTY) {
          grid[(y + 1) * width + x] = ELEMENT.TERMITE;
          grid[idx] = ELEMENT.EMPTY;
          moved[(y + 1) * width + x] = 1;
        } else {
          const d = rng() < 0.5 ? -1 : 1;
          const nx = x + d;
          if (nx >= 0 && nx < width && grid[y * width + nx] === ELEMENT.EMPTY) {
            grid[y * width + nx] = ELEMENT.TERMITE;
            grid[idx] = ELEMENT.EMPTY;
            moved[y * width + nx] = 1;
          }
        }
        continue;
      }

      // Electricity conducts through Copper / Metal / Iron / Gold / Water / Mercury
      if (el === ELEMENT.ELECTRICITY) {
        if (rng() < 0.25) {
          grid[idx] = ELEMENT.EMPTY;
          continue;
        }
        for (const [dx, dy] of dirs4) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const nIdx = ny * width + nx;
            const nEl = grid[nIdx];
            if (nEl === ELEMENT.OIL || nEl === ELEMENT.OXYGEN || nEl === ELEMENT.HYDROGEN || nEl === ELEMENT.METHANE) {
              grid[nIdx] = ELEMENT.FIRE;
              moved[nIdx] = 1;
            } else if (nEl === ELEMENT.STARDUST || nEl === ELEMENT.PULSE_CORE || nEl === ELEMENT.NOVA_CHARGE || nEl === ELEMENT.AETHER_GEL) {
              emitEnergyPulse(grid, moved, width, height, nx, ny, nEl === ELEMENT.NOVA_CHARGE ? 6 : 4, rng);
            } else if (nEl === ELEMENT.FIREWORK) {
              grid[nIdx] = ELEMENT.LIGHT;
              moved[nIdx] = 1;
            } else if (CONDUCTIVE.has(nEl) && rng() < 0.35) {
              const sy = ny - 1;
              if (sy >= 0 && grid[sy * width + nx] === ELEMENT.EMPTY) {
                grid[sy * width + nx] = ELEMENT.ELECTRICITY;
                moved[sy * width + nx] = 1;
              }
            }
          }
        }
        if (y + 1 < height && grid[(y + 1) * width + x] === ELEMENT.EMPTY) {
          grid[(y + 1) * width + x] = ELEMENT.ELECTRICITY;
          grid[idx] = ELEMENT.EMPTY;
          moved[(y + 1) * width + x] = 1;
        }
        continue;
      }

      // Plasma superheats and decays into Light
      if (el === ELEMENT.PLASMA) {
        if (rng() < 0.22) {
          grid[idx] = ELEMENT.LIGHT;
          continue;
        }
        for (const [dx, dy] of dirs4) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const nIdx = ny * width + nx;
          const nEl = grid[nIdx];
          if (nEl === ELEMENT.SAND) grid[nIdx] = ELEMENT.GLASS;
          else if (nEl === ELEMENT.STONE && rng() < 0.3) grid[nIdx] = ELEMENT.LAVA;
          else if (FLAMMABLE.has(nEl)) grid[nIdx] = ELEMENT.FIRE;
        }
        const dx = rng() < 0.33 ? -1 : rng() < 0.5 ? 1 : 0;
        const dy = rng() < 0.5 ? -1 : 1;
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height && grid[ny * width + nx] === ELEMENT.EMPTY) {
          grid[ny * width + nx] = ELEMENT.PLASMA;
          grid[idx] = ELEMENT.EMPTY;
          moved[ny * width + nx] = 1;
        }
        continue;
      }

      // Light sparkles and fades
      if (el === ELEMENT.LIGHT) {
        if (rng() < 0.16) {
          grid[idx] = ELEMENT.EMPTY;
        }
        continue;
      }

      // Cloud hovers and rains water
      if (el === ELEMENT.CLOUD) {
        if (y + 1 < height && grid[(y + 1) * width + x] === ELEMENT.EMPTY && rng() < 0.015) {
          grid[(y + 1) * width + x] = ELEMENT.WATER;
          moved[(y + 1) * width + x] = 1;
        }
        const drift = rng() < 0.15 ? (rng() < 0.5 ? -1 : 1) : 0;
        const nx = x + drift;
        if (drift !== 0 && nx >= 0 && nx < width && grid[y * width + nx] === ELEMENT.EMPTY) {
          grid[y * width + nx] = ELEMENT.CLOUD;
          grid[idx] = ELEMENT.EMPTY;
          moved[y * width + nx] = 1;
        }
        continue;
      }

      // Rising Gases & Fire (Fire, Steam, Smoke, Oxygen, Hydrogen, Methane, Bubble)
      if (
        el === ELEMENT.FIRE ||
        el === ELEMENT.STEAM ||
        el === ELEMENT.SMOKE ||
        el === ELEMENT.OXYGEN ||
        el === ELEMENT.HYDROGEN ||
        el === ELEMENT.METHANE ||
        el === ELEMENT.BUBBLE
      ) {
        if (el === ELEMENT.FIRE && rng() < 0.14) {
          grid[idx] = rng() < 0.35 ? ELEMENT.SMOKE : ELEMENT.EMPTY;
          continue;
        }
        if (el === ELEMENT.SMOKE && rng() < 0.07) {
          grid[idx] = ELEMENT.EMPTY;
          continue;
        }
        if (el === ELEMENT.BUBBLE && (y === 0 || rng() < 0.06)) {
          grid[idx] = rng() < 0.25 ? ELEMENT.WATER : ELEMENT.EMPTY;
          continue;
        }
        if (el === ELEMENT.STEAM && (y === 0 || rng() < 0.025)) {
          grid[idx] = y === 0 && rng() < 0.35 ? ELEMENT.WATER : ELEMENT.EMPTY;
          continue;
        }
        if (el === ELEMENT.FIRE) {
          for (const [dx, dy] of dirs4) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const nIdx = ny * width + nx;
              const nEl = grid[nIdx];
              if (nEl === ELEMENT.HYDROGEN || nEl === ELEMENT.STARDUST || nEl === ELEMENT.AETHER_GEL) {
                emitEnergyPulse(grid, moved, width, height, nx, ny, 3, rng);
                break;
              } else if (nEl === ELEMENT.FIREWORK) {
                // Burst firework light & plasma sparks
                for (let fdy = -3; fdy <= 3; fdy++) {
                  for (let fdx = -3; fdx <= 3; fdx++) {
                    const fx = nx + fdx;
                    const fy = Math.max(0, ny - 6 + fdy);
                    if (fx >= 0 && fx < width && fy >= 0 && fy < height && grid[fy * width + fx] === ELEMENT.EMPTY && rng() < 0.45) {
                      grid[fy * width + fx] = rng() < 0.65 ? ELEMENT.LIGHT : ELEMENT.PLASMA;
                      moved[fy * width + fx] = 1;
                    }
                  }
                }
                grid[nIdx] = ELEMENT.SMOKE;
                moved[nIdx] = 1;
              } else if (FLAMMABLE.has(nEl) && rng() < 0.3) {
                grid[nIdx] = ELEMENT.FIRE;
                moved[nIdx] = 1;
              } else if (nEl === ELEMENT.ICE && rng() < 0.35) {
                grid[nIdx] = ELEMENT.WATER;
                moved[nIdx] = 1;
              } else if (nEl === ELEMENT.SNOW && rng() < 0.5) {
                grid[nIdx] = ELEMENT.WATER;
                moved[nIdx] = 1;
              } else if (nEl === ELEMENT.SAND && rng() < 0.03) {
                grid[nIdx] = ELEMENT.GLASS;
                moved[nIdx] = 1;
              } else if (nEl === ELEMENT.WATER) {
                grid[idx] = ELEMENT.STEAM;
                break;
              }
            }
          }
        }
        if (y > 0) {
          const drift = rng() < 0.35 ? (rng() < 0.5 ? -1 : 1) : 0;
          const nx = Math.min(width - 1, Math.max(0, x + drift));
          const upIdx = (y - 1) * width + nx;
          if (grid[upIdx] === ELEMENT.EMPTY) {
            grid[upIdx] = el;
            grid[idx] = ELEMENT.EMPTY;
            moved[upIdx] = 1;
          }
        }
        continue;
      }

      // Plant, Grass, Tree, Flower reactions
      if (el === ELEMENT.PLANT || el === ELEMENT.GRASS || el === ELEMENT.TREE || el === ELEMENT.FLOWER) {
        if (el === ELEMENT.PLANT && y > 0) {
          for (const [dx, dy] of dirs4) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const nIdx = ny * width + nx;
              if (grid[nIdx] === ELEMENT.WATER) {
                grid[nIdx] = ELEMENT.PLANT;
                moved[nIdx] = 1;
                if (rng() < 0.15 && y > 1 && grid[(y - 1) * width + x] === ELEMENT.EMPTY) {
                  grid[(y - 1) * width + x] = ELEMENT.FLOWER;
                  moved[(y - 1) * width + x] = 1;
                }
                break;
              }
            }
          }
        }
        continue;
      }

      if (y === height - 1) continue;
      const belowIdx = (y + 1) * width + x;
      const belowEl = grid[belowIdx];

      // Ice freezes adjacent water slowly
      if (el === ELEMENT.ICE) {
        if (belowEl === ELEMENT.WATER && rng() < 0.04) {
          grid[belowIdx] = ELEMENT.ICE;
          moved[belowIdx] = 1;
        }
        continue;
      }

      // Falling Solids
      if (FALLING_SOLIDS.has(el)) {
        if (el === ELEMENT.STARDUST && (belowEl === ELEMENT.FIRE || belowEl === ELEMENT.LAVA || belowEl === ELEMENT.PLASMA)) {
          emitEnergyPulse(grid, moved, width, height, x, y, 3, rng);
          continue;
        }

        if (el === ELEMENT.SEED && (belowEl === ELEMENT.DIRT || belowEl === ELEMENT.MUD || belowEl === ELEMENT.WATER)) {
          if (belowEl === ELEMENT.WATER || (y > 0 && grid[(y - 1) * width + x] === ELEMENT.WATER)) {
            grid[idx] = ELEMENT.PLANT;
            continue;
          }
        }

        if (el === ELEMENT.DIRT && belowEl === ELEMENT.WATER) {
          grid[belowIdx] = ELEMENT.MUD;
          grid[idx] = ELEMENT.EMPTY;
          moved[belowIdx] = 1;
          continue;
        }

        if (el === ELEMENT.SALT && belowEl === ELEMENT.WATER && rng() < 0.35) {
          grid[idx] = ELEMENT.EMPTY;
          continue;
        }

        const canSinkThrough =
          belowEl === ELEMENT.EMPTY ||
          belowEl === ELEMENT.STEAM ||
          belowEl === ELEMENT.SMOKE ||
          belowEl === ELEMENT.OXYGEN ||
          belowEl === ELEMENT.HYDROGEN ||
          belowEl === ELEMENT.METHANE ||
          (el !== ELEMENT.SNOW && el !== ELEMENT.ASH && LIQUIDS.has(belowEl));

        if (canSinkThrough) {
          grid[belowIdx] = el;
          grid[idx] = belowEl;
          moved[belowIdx] = 1;
          continue;
        }

        if (el !== ELEMENT.GRAVEL) {
          const dir = rng() < 0.5 ? -1 : 1;
          for (const d of [dir, -dir]) {
            const nx = x + d;
            if (nx >= 0 && nx < width) {
              const diagIdx = (y + 1) * width + nx;
              const dEl = grid[diagIdx];
              if (dEl === ELEMENT.EMPTY || dEl === ELEMENT.WATER) {
                grid[diagIdx] = el;
                grid[idx] = dEl;
                moved[diagIdx] = 1;
                break;
              }
            }
          }
        }
        continue;
      }

      // Liquids
      if (LIQUIDS.has(el)) {
        if (el === ELEMENT.LIQUID_NITROGEN) {
          for (const [dx, dy] of dirs4) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
            const nIdx = ny * width + nx;
            const nEl = grid[nIdx];
            if (nEl === ELEMENT.WATER) {
              grid[nIdx] = ELEMENT.ICE;
              grid[idx] = ELEMENT.CLOUD;
              moved[nIdx] = 1;
              break;
            } else if (nEl === ELEMENT.LAVA) {
              grid[nIdx] = ELEMENT.OBSIDIAN;
              grid[idx] = ELEMENT.STEAM;
              moved[nIdx] = 1;
              break;
            } else if (nEl === ELEMENT.FIRE) {
              grid[nIdx] = ELEMENT.SMOKE;
              grid[idx] = ELEMENT.CLOUD;
              break;
            }
          }
        }

        if (el === ELEMENT.SOAP && (belowEl === ELEMENT.WATER || (y > 0 && grid[(y - 1) * width + x] === ELEMENT.WATER))) {
          if (y > 0 && grid[(y - 1) * width + x] === ELEMENT.EMPTY && rng() < 0.25) {
            grid[(y - 1) * width + x] = ELEMENT.BUBBLE;
            moved[(y - 1) * width + x] = 1;
          }
        }

        if (el === ELEMENT.SLIME) {
          for (const [dx, dy] of dirs4) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const nIdx = ny * width + nx;
              if (grid[nIdx] === ELEMENT.ACID) {
                grid[nIdx] = ELEMENT.SALT;
                grid[idx] = ELEMENT.SMOKE;
                moved[nIdx] = 1;
                break;
              }
            }
          }
        }

        if (el === ELEMENT.AETHER_GEL) {
          for (const [dx, dy] of dirs4) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const nEl = grid[ny * width + nx];
              if (nEl === ELEMENT.FIRE || nEl === ELEMENT.LAVA || nEl === ELEMENT.PLASMA || nEl === ELEMENT.ELECTRICITY) {
                emitEnergyPulse(grid, moved, width, height, x, y, 4, rng);
                break;
              }
            }
          }
          if (grid[idx] !== ELEMENT.AETHER_GEL) continue;
        }

        // Lava + Water reaction -> Stone + Steam
        if (el === ELEMENT.LAVA || el === ELEMENT.WATER) {
          const targetEl = el === ELEMENT.LAVA ? ELEMENT.WATER : ELEMENT.LAVA;
          let reacted = false;
          for (const [dx, dy] of dirs4) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const nIdx = ny * width + nx;
              if (grid[nIdx] === targetEl) {
                grid[el === ELEMENT.LAVA ? idx : nIdx] = ELEMENT.STONE;
                grid[el === ELEMENT.LAVA ? nIdx : idx] = ELEMENT.STEAM;
                moved[idx] = 1;
                moved[nIdx] = 1;
                reacted = true;
                break;
              }
              if (el === ELEMENT.LAVA) {
                const nEl = grid[nIdx];
                if (FLAMMABLE.has(nEl) || nEl === ELEMENT.ICE) {
                  grid[nIdx] = nEl === ELEMENT.ICE ? ELEMENT.WATER : ELEMENT.FIRE;
                  moved[nIdx] = 1;
                } else if (
                  nEl === ELEMENT.METAL ||
                  nEl === ELEMENT.COPPER ||
                  nEl === ELEMENT.IRON ||
                  nEl === ELEMENT.GOLD
                ) {
                  const meltChance = nEl === ELEMENT.GOLD ? 0.12 : 0.2;
                  if (rng() < meltChance) {
                    grid[nIdx] = rng() < 0.78 ? ELEMENT.LAVA : ELEMENT.SMOKE;
                    moved[nIdx] = 1;
                  }
                } else if (nEl === ELEMENT.STONE && rng() < 0.06) {
                  grid[nIdx] = ELEMENT.LAVA;
                  moved[nIdx] = 1;
                } else if (nEl === ELEMENT.GLASS && rng() < 0.08) {
                  grid[nIdx] = ELEMENT.LAVA;
                  moved[nIdx] = 1;
                } else if (nEl === ELEMENT.RUBBER && rng() < 0.25) {
                  grid[nIdx] = rng() < 0.65 ? ELEMENT.FIRE : ELEMENT.SMOKE;
                  moved[nIdx] = 1;
                } else if (nEl === ELEMENT.WAX && rng() < 0.22) {
                  grid[nIdx] = rng() < 0.7 ? ELEMENT.FIRE : ELEMENT.LAVA;
                  moved[nIdx] = 1;
                } else if (nEl === ELEMENT.COAL && rng() < 0.22) {
                  grid[nIdx] = ELEMENT.FIRE;
                  if (ny > 0 && grid[(ny - 1) * width + nx] === ELEMENT.EMPTY) {
                    grid[(ny - 1) * width + nx] = ELEMENT.SMOKE;
                  }
                  moved[nIdx] = 1;
                } else if (nEl === ELEMENT.SAND && rng() < 0.08) {
                  grid[nIdx] = ELEMENT.GLASS;
                  moved[nIdx] = 1;
                }
              }
            }
          }
          if (reacted) continue;
        }

        if (el === ELEMENT.WATER && belowEl === ELEMENT.OIL) {
          grid[belowIdx] = ELEMENT.WATER;
          grid[idx] = ELEMENT.OIL;
          moved[belowIdx] = 1;
          continue;
        }
        if (el === ELEMENT.MERCURY && (belowEl === ELEMENT.WATER || belowEl === ELEMENT.OIL || belowEl === ELEMENT.ACID)) {
          grid[belowIdx] = ELEMENT.MERCURY;
          grid[idx] = belowEl;
          moved[belowIdx] = 1;
          continue;
        }

        if (el === ELEMENT.ACID) {
          if (
            belowEl !== ELEMENT.EMPTY &&
            belowEl !== ELEMENT.ACID &&
            belowEl !== ELEMENT.GLASS &&
            belowEl !== ELEMENT.GOLD &&
            belowEl !== ELEMENT.OBSIDIAN &&
            belowEl !== ELEMENT.RUBBER &&
            belowEl !== ELEMENT.WALL &&
            belowEl !== ELEMENT.VOID &&
            belowEl !== ELEMENT.SLIME
          ) {
            if (rng() < 0.35) {
              grid[belowIdx] = ELEMENT.EMPTY;
              grid[idx] = rng() < 0.45 ? ELEMENT.EMPTY : ELEMENT.SMOKE;
              continue;
            }
          }
        }

        if ((el === ELEMENT.HONEY || el === ELEMENT.SLIME) && rng() < 0.55) continue;

        if (belowEl === ELEMENT.EMPTY || belowEl === ELEMENT.STEAM || belowEl === ELEMENT.SMOKE) {
          grid[belowIdx] = el;
          grid[idx] = belowEl;
          moved[belowIdx] = 1;
          continue;
        }

        const dir = rng() < 0.5 ? -1 : 1;
        let flowed = false;
        for (const d of [dir, -dir]) {
          const nx = x + d;
          if (nx >= 0 && nx < width) {
            const diagIdx = (y + 1) * width + nx;
            if (grid[diagIdx] === ELEMENT.EMPTY) {
              grid[diagIdx] = el;
              grid[idx] = ELEMENT.EMPTY;
              moved[diagIdx] = 1;
              flowed = true;
              break;
            }
          }
        }
        if (flowed) continue;

        const spreadSpeed = el === ELEMENT.HONEY || el === ELEMENT.SLIME ? 1 : el === ELEMENT.LAVA ? 1 : 3;
        for (const d of [dir, -dir]) {
          for (let step = 1; step <= spreadSpeed; step++) {
            const nx = x + d * step;
            if (nx < 0 || nx >= width) break;
            const sideIdx = y * width + nx;
            if (grid[sideIdx] === ELEMENT.EMPTY) {
              grid[sideIdx] = el;
              grid[idx] = ELEMENT.EMPTY;
              moved[sideIdx] = 1;
              flowed = true;
              break;
            } else {
              break;
            }
          }
          if (flowed) break;
        }
      }
    }
  }
}

export type SandPresetId =
  | 'volcano'
  | 'oil-fire'
  | 'ecosystem'
  | 'circuit'
  | 'tundra'
  | 'fireworks'
  | 'alchemy';

export function buildSandPreset(
  preset: SandPresetId,
  width: number,
  height: number
): Uint8Array {
  const g = createSandGrid(width, height);
  if (preset === 'volcano') {
    for (let x = 20; x < width - 20; x++) {
      g[(height - 8) * width + x] = ELEMENT.STONE;
      g[(height - 7) * width + x] = ELEMENT.STONE;
    }
    for (let y = height - 35; y < height - 8; y++) {
      g[y * width + 20] = ELEMENT.STONE;
      g[y * width + (width - 21)] = ELEMENT.STONE;
    }
    stampBrush(g, width, height, width * 0.3, height * 0.25, 12, ELEMENT.WATER);
    stampBrush(g, width, height, width * 0.7, height * 0.25, 12, ELEMENT.SAND);
    stampBrush(g, width, height, width * 0.5, height * 0.72, 10, ELEMENT.LAVA);
  } else if (preset === 'oil-fire') {
    for (let x = 25; x < width - 25; x++) {
      g[(height - 10) * width + x] = ELEMENT.WALL;
    }
    for (let y = height - 42; y < height - 10; y++) {
      g[y * width + 25] = ELEMENT.WALL;
      g[y * width + (width - 26)] = ELEMENT.WALL;
    }
    stampBrush(g, width, height, width * 0.5, height - 22, 16, ELEMENT.WATER);
    stampBrush(g, width, height, width * 0.5, height - 38, 12, ELEMENT.OIL);
    stampBrush(g, width, height, width * 0.5, height - 52, 4, ELEMENT.FIRE);
  } else if (preset === 'ecosystem') {
    for (let x = 15; x < width - 15; x++) {
      g[(height - 10) * width + x] = ELEMENT.DIRT;
      g[(height - 9) * width + x] = ELEMENT.DIRT;
      g[(height - 8) * width + x] = ELEMENT.STONE;
    }
    stampBrush(g, width, height, width * 0.35, height - 15, 7, ELEMENT.PLANT);
    stampBrush(g, width, height, width * 0.65, height - 15, 7, ELEMENT.SEED);
    stampBrush(g, width, height, width * 0.5, 16, 14, ELEMENT.CLOUD);
  } else if (preset === 'circuit') {
    for (let x = 28; x < width - 28; x++) {
      g[Math.floor(height * 0.5) * width + x] = ELEMENT.COPPER;
      g[(Math.floor(height * 0.5) + 1) * width + x] = ELEMENT.COPPER;
    }
    stampBrush(g, width, height, 32, Math.floor(height * 0.5) - 6, 5, ELEMENT.ELECTRICITY);
    stampBrush(g, width, height, width * 0.5, height * 0.25, 8, ELEMENT.MAGNET);
    stampBrush(g, width, height, width * 0.5, height * 0.72, 10, ELEMENT.IRON);
  } else if (preset === 'tundra') {
    for (let x = 20; x < width - 20; x++) {
      g[(height - 10) * width + x] = ELEMENT.ICE;
      g[(height - 9) * width + x] = ELEMENT.ICE;
    }
    stampBrush(g, width, height, width * 0.5, 18, 16, ELEMENT.SNOW);
    stampBrush(g, width, height, width * 0.5, height - 24, 7, ELEMENT.LAVA);
  } else if (preset === 'fireworks') {
    for (let x = 25; x < width - 25; x++) {
      g[(height - 10) * width + x] = ELEMENT.OBSIDIAN;
      g[(height - 9) * width + x] = ELEMENT.OBSIDIAN;
    }
    for (let x = 40; x < 95; x++) {
      g[(height - 14) * width + x] = ELEMENT.FUSE;
    }
    stampBrush(g, width, height, 102, height - 16, 6, ELEMENT.PULSE_CORE);
    stampBrush(g, width, height, 130, height - 16, 6, ELEMENT.STARDUST);
    stampBrush(g, width, height, 155, height - 16, 5, ELEMENT.FIREWORK);
    stampBrush(g, width, height, 40, height - 15, 3, ELEMENT.FIRE);
  } else if (preset === 'alchemy') {
    for (let x = 30; x < width - 30; x++) {
      g[(height - 10) * width + x] = ELEMENT.GLASS;
    }
    stampBrush(g, width, height, width * 0.28, 28, 5, ELEMENT.CLONE);
    stampBrush(g, width, height, width * 0.28, 20, 4, ELEMENT.WATER);
    stampBrush(g, width, height, width * 0.45, height - 24, 8, ELEMENT.SOAP);
    stampBrush(g, width, height, width * 0.68, 28, 5, ELEMENT.CLONE);
    stampBrush(g, width, height, width * 0.68, 20, 4, ELEMENT.MERCURY);
    stampBrush(g, width, height, width * 0.8, height - 24, 6, ELEMENT.LIQUID_NITROGEN);
  }
  return g;
}

export function buildStarterShowcase(width: number, height: number): Uint8Array {
  const g = createSandGrid(width, height);
  // Stone basin floor + glass divider
  for (let x = 14; x < width - 14; x++) {
    g[(height - 8) * width + x] = ELEMENT.STONE;
    g[(height - 7) * width + x] = ELEMENT.OBSIDIAN;
  }
  for (let y = height - 34; y < height - 8; y++) {
    g[y * width + Math.floor(width * 0.48)] = ELEMENT.GLASS;
    g[y * width + 14] = ELEMENT.STONE;
    g[y * width + (width - 15)] = ELEMENT.STONE;
  }
  // Right copper bridge + Clone waterfall + Sand dunes + Lava glow
  for (let x = Math.floor(width * 0.56); x < width - 26; x++) {
    g[Math.floor(height * 0.48) * width + x] = ELEMENT.COPPER;
  }
  stampBrush(g, width, height, width * 0.26, 20, 12, ELEMENT.CLOUD);
  stampBrush(g, width, height, width * 0.26, 36, 6, ELEMENT.WATER);
  stampBrush(g, width, height, width * 0.34, height - 18, 9, ELEMENT.SAND);
  stampBrush(g, width, height, width * 0.68, 26, 4, ELEMENT.CLONE);
  stampBrush(g, width, height, width * 0.68, 19, 3, ELEMENT.STARDUST);
  stampBrush(g, width, height, width * 0.72, height - 20, 7, ELEMENT.LAVA);
  return g;
}
