import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Bomb,
  Compass,
  Download,
  Gamepad2,
  Hammer,
  Heart,
  Layers,
  Menu,
  Moon,
  Mountain,
  PackageOpen,
  Play,
  PlusSquare,
  RotateCcw,
  Search,
  Settings,
  Shuffle,
  Sparkles,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface VoxelWorldToolProps {
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

type BiomeId = 'meadow' | 'canyon' | 'alpine' | 'crystal';
type InventoryCat = 'All' | 'Natural' | 'Building' | 'Ores & Glow' | 'Glass & Deco';
export type BlockShape =
  | 'cube'
  | 'lamp'
  | 'lantern'
  | 'bed'
  | 'torch'
  | 'stairs'
  | 'slab'
  | 'fence'
  | 'table'
  | 'furnace'
  | 'chest'
  | 'door'
  | 'flower';

export interface VoxelBlockMeta {
  id: number;
  name: string;
  color: number;
  hex: string;
  category: Exclude<InventoryCat, 'All'>;
  shape: BlockShape;
  transparent?: boolean;
  emissive?: number;
}

interface BaseMaterialDef {
  name: string;
  r: number;
  g: number;
  b: number;
  category: Exclude<InventoryCat, 'All'>;
  shape?: BlockShape;
  transparent?: boolean;
  glow?: boolean;
}

// 40 distinct base blocks & architectural objects (with non-cubic silhouettes for lamps, lanterns, beds, torches, stairs, slabs, fences, tables, furnaces, chests, doors, flowers)
const BASE_MATERIALS: BaseMaterialDef[] = [
  { name: 'Grass Block', r: 74, g: 185, b: 92, category: 'Natural', shape: 'cube' },
  { name: 'Rich Dirt', r: 130, g: 82, b: 42, category: 'Natural', shape: 'cube' },
  { name: 'Granite Stone', r: 112, g: 120, b: 132, category: 'Natural', shape: 'cube' },
  { name: 'Oak Log', r: 134, g: 76, b: 36, category: 'Building', shape: 'cube' },
  { name: 'Oak Planks', r: 196, g: 136, b: 74, category: 'Building', shape: 'cube' },
  { name: 'Cobblestone', r: 96, g: 102, b: 110, category: 'Building', shape: 'cube' },
  { name: 'Clear Glass', r: 186, g: 230, b: 253, category: 'Glass & Deco', shape: 'cube', transparent: true },
  { name: 'Ocean Water', r: 22, g: 126, b: 204, category: 'Natural', shape: 'cube', transparent: true },
  { name: 'Glowstone', r: 251, g: 198, b: 72, category: 'Ores & Glow', shape: 'cube', glow: true },
  { name: 'TNT Charge', r: 215, g: 42, b: 56, category: 'Glass & Deco', shape: 'cube', glow: true },
  { name: 'Redstone Lamp', r: 249, g: 148, b: 42, category: 'Ores & Glow', shape: 'lamp', glow: true },
  { name: 'Iron Lantern', r: 253, g: 186, b: 74, category: 'Glass & Deco', shape: 'lantern', glow: true },
  { name: 'Oak Bed', r: 210, g: 54, b: 54, category: 'Glass & Deco', shape: 'bed' },
  { name: 'Wall Torch', r: 251, g: 176, b: 59, category: 'Glass & Deco', shape: 'torch', glow: true },
  { name: 'Cobble Stairs', r: 116, g: 122, b: 132, category: 'Building', shape: 'stairs' },
  { name: 'Oak Slab', r: 188, g: 128, b: 68, category: 'Building', shape: 'slab' },
  { name: 'Oak Fence', r: 168, g: 112, b: 54, category: 'Building', shape: 'fence' },
  { name: 'Crafting Table', r: 182, g: 116, b: 56, category: 'Building', shape: 'table' },
  { name: 'Blast Furnace', r: 102, g: 108, b: 118, category: 'Building', shape: 'furnace', glow: true },
  { name: 'Loot Chest', r: 176, g: 114, b: 42, category: 'Glass & Deco', shape: 'chest' },
  { name: 'Oak Door', r: 164, g: 104, b: 48, category: 'Building', shape: 'door' },
  { name: 'Sunlit Flower', r: 244, g: 114, b: 64, category: 'Glass & Deco', shape: 'flower' },
  { name: 'Molten Lava', r: 249, g: 104, b: 22, category: 'Ores & Glow', shape: 'cube', glow: true },
  { name: 'Desert Sand', r: 234, g: 204, b: 128, category: 'Natural', shape: 'cube' },
  { name: 'Sandstone', r: 196, g: 148, b: 78, category: 'Building', shape: 'cube' },
  { name: 'Packed Ice', r: 135, g: 208, b: 246, category: 'Glass & Deco', shape: 'cube', transparent: true },
  { name: 'Alpine Snow', r: 244, g: 248, b: 252, category: 'Natural', shape: 'cube' },
  { name: 'Diamond Ore', r: 56, g: 214, b: 230, category: 'Ores & Glow', shape: 'cube', glow: true },
  { name: 'Gold Ore', r: 238, g: 184, b: 24, category: 'Ores & Glow', shape: 'cube', glow: true },
  { name: 'Emerald Ore', r: 22, g: 188, b: 120, category: 'Ores & Glow', shape: 'cube', glow: true },
  { name: 'Iron Ore', r: 196, g: 178, b: 164, category: 'Ores & Glow', shape: 'cube' },
  { name: 'Obsidian', r: 34, g: 26, b: 54, category: 'Building', shape: 'cube', glow: true },
  { name: 'Kiln Bricks', r: 174, g: 64, b: 52, category: 'Building', shape: 'cube' },
  { name: 'Mossy Stone', r: 64, g: 134, b: 72, category: 'Natural', shape: 'cube' },
  { name: 'Terracotta', r: 192, g: 88, b: 44, category: 'Building', shape: 'cube' },
  { name: 'Amethyst Block', r: 168, g: 85, b: 247, category: 'Ores & Glow', shape: 'cube', glow: true },
  { name: 'Copper Grate', r: 216, g: 108, b: 44, category: 'Building', shape: 'cube' },
  { name: 'Redstone Ore', r: 228, g: 56, b: 56, category: 'Ores & Glow', shape: 'cube', glow: true },
  { name: 'Canopy Leaves', r: 44, g: 148, b: 62, category: 'Natural', shape: 'cube', transparent: true },
  { name: 'Bedrock', r: 24, g: 24, b: 30, category: 'Natural', shape: 'cube' },
];

const VARIANT_PREFIXES = [
  'Classic',
  'Polished',
  'Chiseled',
  'Mossy',
  'Deepslate',
  'Gilded',
  'Frosted',
  'Cracked',
  'Smooth',
  'Reinforced',
  'Carved',
  'Radiant',
  'Ancient',
  'Runed',
  'Royal',
  'Obsidian',
];

const VARIANT_SHADES = [
  { label: 'Standard', dr: 0, dg: 0, db: 0 },
  { label: 'Warm', dr: 18, dg: 8, db: -12 },
  { label: 'Cool', dr: -12, dg: 6, db: 18 },
  { label: 'Deep', dr: -24, dg: -22, db: -16 },
  { label: 'Sunlit', dr: 24, dg: 20, db: 8 },
  { label: 'Amber', dr: 28, dg: 12, db: -18 },
  { label: 'Crimson', dr: 26, dg: -16, db: -12 },
  { label: 'Emerald', dr: -16, dg: 24, db: -10 },
];

// 40 * 16 * 8 = 5,120 unique catalog entries!
export const VOXEL_BLOCK_COUNT = BASE_MATERIALS.length * VARIANT_PREFIXES.length * VARIANT_SHADES.length;

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function getVoxelBlockMeta(rawId: number): VoxelBlockMeta {
  const id = Math.max(1, Math.min(VOXEL_BLOCK_COUNT, Math.floor(rawId)));
  const zero = id - 1;
  const baseIdx = zero % BASE_MATERIALS.length;
  const rest = Math.floor(zero / BASE_MATERIALS.length);
  const prefixIdx = rest % VARIANT_PREFIXES.length;
  const shadeIdx = Math.floor(rest / VARIANT_PREFIXES.length) % VARIANT_SHADES.length;

  const base = BASE_MATERIALS[baseIdx];
  const prefix = VARIANT_PREFIXES[prefixIdx];
  const shade = VARIANT_SHADES[shadeIdx];

  const r = clampByte(base.r + shade.dr + (prefixIdx % 4) * 5 - 7);
  const g = clampByte(base.g + shade.dg + ((prefixIdx >> 1) % 4) * 4 - 6);
  const b = clampByte(base.b + shade.db + ((prefixIdx >> 2) % 4) * 5 - 7);
  const color = (r << 16) | (g << 8) | b;
  const hex = `#${color.toString(16).padStart(6, '0')}`;
  const isClassic = prefixIdx === 0 && shadeIdx === 0;
  const name = isClassic ? base.name : `${prefix} ${shade.label} ${base.name}`;

  return {
    id,
    name,
    color,
    hex,
    category: base.category,
    shape: base.shape ?? 'cube',
    transparent: base.transparent,
    emissive: base.glow ? color : undefined,
  };
}

// 9 diverse starter hotbar items including real lamps, lanterns, beds, torches & stairs!
const DEFAULT_HOTBAR_IDS = [1, 5, 6, 7, 11, 12, 13, 14, 15];

// 80 x 24 x 80 = 153,600 logical blocks
const GRID_X = 80;
const GRID_Y = 24;
const GRID_Z = 80;
const LOGICAL_CAPACITY = GRID_X * GRID_Y * GRID_Z;
const VOXEL_STORAGE_KEY = 'melord_voxel_5k_v3';

interface ModEntry {
  id: string;
  name: string;
  category: 'Explosives' | 'Structures' | 'Physics' | 'Visuals' | 'Harvesting';
  downloads: string;
  description: string;
  type: 'toggle' | 'action';
}

const FEATURED_MODS: ModEntry[] = [
  { id: 'mega-tnt', name: 'Mega TNT Nuke (12x Blast)', category: 'Explosives', downloads: '4.2M', description: 'Expands TNT blasts into massive crater detonations.', type: 'toggle' },
  { id: 'vein-miner', name: 'Vein Miner Chain Break', category: 'Harvesting', downloads: '3.8M', description: 'Breaking a block harvests connected matching blocks automatically.', type: 'toggle' },
  { id: 'moon-gravity', name: 'Low Gravity / Super Jump', category: 'Physics', downloads: '2.9M', description: 'Reduces fall gravity and doubles jump height across hills.', type: 'toggle' },
  { id: 'vibrant-shaders', name: 'Vibrant Shaders & Glow', category: 'Visuals', downloads: '6.1M', description: 'Boosts sun exposure and crisp contrast across voxels.', type: 'toggle' },
  { id: 'spawn-castle', name: 'Instant Medieval Keep', category: 'Structures', downloads: '5.4M', description: 'Generates a furnished stone keep with lanterns & torches.', type: 'action' },
  { id: 'spawn-pyramid', name: 'Sandstone & Gold Pyramid', category: 'Structures', downloads: '2.1M', description: 'Constructs a stepped desert monument with an illuminated crown.', type: 'action' },
  { id: 'diamond-rush', name: 'Diamond & Amethyst Rush', category: 'Harvesting', downloads: '3.3M', description: 'Scatters rich Diamond, Emerald & Amethyst veins into hills.', type: 'action' },
  { id: 'forest-grove', name: 'Oak Forest Biome Pack', category: 'Structures', downloads: '1.9M', description: 'Plants grounded Oak trees & wildflowers around the valley.', type: 'action' },
];

function idx3D(x: number, y: number, z: number): number {
  return (y * GRID_Z + z) * GRID_X + x;
}

function hashSeed(seedText: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 10000;
}

function buildBiomeGrid(biome: BiomeId, seedText = 'melord-4096'): Uint16Array {
  const grid = new Uint16Array(LOGICAL_CAPACITY);
  const sOff = (hashSeed(seedText) % 97) * 0.13;
  const cx = Math.floor(GRID_X / 2);
  const cz = Math.floor(GRID_Z / 2);

  for (let x = 0; x < GRID_X; x++) {
    for (let z = 0; z < GRID_Z; z++) {
      const distCenter = Math.hypot(x - cx, z - cz);
      const wave =
        biome === 'alpine'
          ? 6.0 + Math.sin((x + sOff) * 0.13) * 3.1 + Math.cos((z + sOff) * 0.12) * 2.8
          : biome === 'canyon'
            ? 5.0 + Math.abs(Math.sin((x + sOff) * 0.11) * 3.2) + Math.cos((z + sOff) * 0.12) * 1.4
            : biome === 'crystal'
              ? 4.6 + Math.sin((x + z + sOff) * 0.12) * 2.1
              : 4.2 + Math.sin((x + sOff) * 0.14) * 1.4 + Math.cos((z + sOff) * 0.13) * 1.4;

      // Flatten starter valley smoothly near center (radius <= 9) so zero awkward holes/glitches appear near cabin
      const flatBlend = distCenter < 7 ? 1 : distCenter < 11 ? (11 - distCenter) / 4 : 0;
      const hRaw = Math.round(wave * (1 - flatBlend) + 4 * flatBlend);
      const h = Math.max(1, Math.min(GRID_Y - 7, hRaw));

      for (let y = 0; y <= h; y++) {
        let block = 3; // Stone
        if (y === 0) block = 40; // Bedrock
        else if (y === h) {
          if (y <= 2 && distCenter > 9) block = biome === 'alpine' ? 26 : 8;
          else if (biome === 'alpine') block = y >= 7 ? 27 : 3;
          else if (biome === 'canyon') block = y >= 7 ? 35 : 24;
          else if (biome === 'crystal') block = (x + z) % 9 === 0 ? 36 : 32;
          else block = 1; // Grass Block
        } else if (y >= h - 2) {
          block = biome === 'canyon' ? 25 : biome === 'crystal' ? 3 : 2;
        } else if ((x * 13 + y * 29 + z * 17) % 43 === 0) {
          block = biome === 'crystal' ? 36 : 28;
        }
        grid[idx3D(x, y, z)] = block;
      }

      // Grounded Oak Trees & Wildflowers outside center pavilion
      if (biome === 'meadow' && distCenter > 11 && x > 4 && x < GRID_X - 5 && z > 4 && z < GRID_Z - 5) {
        if (x % 14 === 0 && z % 13 === 0 && h >= 3) {
          for (let ty = 1; ty <= 3; ty++) {
            if (h + ty < GRID_Y) grid[idx3D(x, h + ty, z)] = 4; // Oak Log
          }
          for (let lx = -1; lx <= 1; lx++) {
            for (let lz = -1; lz <= 1; lz++) {
              for (let ly = 3; ly <= 4; ly++) {
                if (h + ly < GRID_Y && grid[idx3D(x + lx, h + ly, z + lz)] === 0) {
                  grid[idx3D(x + lx, h + ly, z + lz)] = 39; // Canopy Leaves
                }
              }
            }
          }
        } else if ((x * 7 + z * 11) % 37 === 0 && h >= 3 && h + 1 < GRID_Y) {
          grid[idx3D(x, h + 1, z)] = 22; // Sunlit Flower on top of grass
        }
      }
    }
  }

  // Grounded Starter Craftsman Cabin at center (x: cx-3..cx+3, z: cz-3..cz+3)
  for (let dx = -3; dx <= 3; dx++) {
    for (let dz = -3; dz <= 3; dz++) {
      // Clear above floor
      for (let clearY = 5; clearY <= 12; clearY++) {
        grid[idx3D(cx + dx, clearY, cz + dz)] = 0;
      }
      // Solid Oak Planks + Cobblestone foundation at y=4 and y=5 path
      grid[idx3D(cx + dx, 4, cz + dz)] = Math.abs(dx) === 3 || Math.abs(dz) === 3 ? 6 : 5;
      // Corner Oak Log pillars (y=5..7)
      const isCorner = Math.abs(dx) === 3 && Math.abs(dz) === 3;
      if (isCorner) {
        grid[idx3D(cx + dx, 5, cz + dz)] = 4;
        grid[idx3D(cx + dx, 6, cz + dz)] = 4;
        grid[idx3D(cx + dx, 7, cz + dz)] = 11; // Redstone Lamp corner cap
      }
      // Perimeter Oak Fence rails on porch front/sides
      const isBackWall = dz === -3 && Math.abs(dx) < 3;
      if (isBackWall) {
        grid[idx3D(cx + dx, 5, cz + dz)] = Math.abs(dx) === 0 ? 19 : 5; // Blast Furnace + wall
        grid[idx3D(cx + dx, 6, cz + dz)] = Math.abs(dx) === 1 ? 7 : 5; // Clear Glass windows
      }
    }
  }
  // Entrance cobblestone steps on south side
  grid[idx3D(cx, 5, cz + 3)] = 15; // Cobble Stairs
  grid[idx3D(cx - 1, 5, cz + 3)] = 17; // Oak Fence
  grid[idx3D(cx + 1, 5, cz + 3)] = 17; // Oak Fence

  // Authentic Non-Cubic Interior Props
  grid[idx3D(cx - 2, 5, cz - 2)] = 13; // Oak Bed
  grid[idx3D(cx + 2, 5, cz - 2)] = 18; // Crafting Table
  grid[idx3D(cx + 2, 5, cz - 1)] = 20; // Loot Chest
  grid[idx3D(cx - 2, 5, cz + 2)] = 12; // Iron Lantern
  grid[idx3D(cx + 2, 5, cz + 2)] = 14; // Wall Torch
  grid[idx3D(cx - 1, 5, cz - 1)] = 22; // Flower pot accent outside/side
  return grid;
}

function createVoxelPixelTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#efefef';
    ctx.fillRect(0, 0, size, size);
    const step = 4;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const edge = x === 0 || y === 0 || x >= size - step || y >= size - step;
        const n = ((x * 17 + y * 31) % 23) - 11;
        const v = clampByte((edge ? 215 : 244) + n);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, step, step);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildSpecialBlockMesh(meta: VoxelBlockMeta): THREE.Group {
  const grp = new THREE.Group();
  const baseMat = new THREE.MeshLambertMaterial({ color: meta.color });
  const darkWoodMat = new THREE.MeshLambertMaterial({ color: 0x6b3e1b });
  const darkIronMat = new THREE.MeshLambertMaterial({ color: 0x262b34 });
  const whiteClothMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7b00 });

  const addPart = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    grp.add(m);
  };

  switch (meta.shape) {
    case 'bed': {
      // Wooden bed legs + base + red blanket + white pillow
      addPart(0.16, 0.18, 0.16, -0.38, 0.09, -0.38, darkWoodMat);
      addPart(0.16, 0.18, 0.16, 0.38, 0.09, -0.38, darkWoodMat);
      addPart(0.16, 0.18, 0.16, -0.38, 0.09, 0.38, darkWoodMat);
      addPart(0.16, 0.18, 0.16, 0.38, 0.09, 0.38, darkWoodMat);
      addPart(0.92, 0.22, 0.94, 0, 0.28, 0, baseMat);
      addPart(0.84, 0.16, 0.32, 0, 0.44, -0.28, whiteClothMat);
      break;
    }
    case 'lantern': {
      addPart(0.46, 0.1, 0.46, 0, 0.05, 0, darkIronMat);
      addPart(0.38, 0.44, 0.38, 0, 0.32, 0, glowMat);
      addPart(0.48, 0.12, 0.48, 0, 0.58, 0, darkIronMat);
      addPart(0.24, 0.1, 0.24, 0, 0.69, 0, darkIronMat);
      addPart(0.08, 0.22, 0.08, 0, 0.85, 0, darkIronMat);
      break;
    }
    case 'lamp': {
      addPart(0.92, 0.92, 0.92, 0, 0.5, 0, glowMat);
      // Exterior iron frame bars
      addPart(1.0, 0.14, 1.0, 0, 0.93, 0, darkIronMat);
      addPart(1.0, 0.14, 1.0, 0, 0.07, 0, darkIronMat);
      addPart(0.14, 0.86, 0.14, -0.43, 0.5, -0.43, darkIronMat);
      addPart(0.14, 0.86, 0.14, 0.43, 0.5, -0.43, darkIronMat);
      addPart(0.14, 0.86, 0.14, -0.43, 0.5, 0.43, darkIronMat);
      addPart(0.14, 0.86, 0.14, 0.43, 0.5, 0.43, darkIronMat);
      break;
    }
    case 'torch': {
      addPart(0.16, 0.62, 0.16, 0, 0.31, 0, darkWoodMat);
      addPart(0.2, 0.18, 0.2, 0, 0.71, 0, flameMat);
      addPart(0.12, 0.12, 0.12, 0, 0.84, 0, glowMat);
      break;
    }
    case 'stairs': {
      addPart(1.0, 0.5, 1.0, 0, 0.25, 0, baseMat);
      addPart(1.0, 0.5, 0.5, 0, 0.75, -0.25, baseMat);
      break;
    }
    case 'slab': {
      addPart(1.0, 0.5, 1.0, 0, 0.25, 0, baseMat);
      break;
    }
    case 'fence': {
      addPart(0.24, 1.0, 0.24, 0, 0.5, 0, baseMat);
      addPart(1.0, 0.16, 0.12, 0, 0.72, 0, baseMat);
      addPart(1.0, 0.16, 0.12, 0, 0.38, 0, baseMat);
      break;
    }
    case 'table': {
      addPart(0.96, 0.78, 0.96, 0, 0.45, 0, baseMat);
      addPart(1.0, 0.18, 1.0, 0, 0.91, 0, darkWoodMat);
      addPart(0.18, 0.2, 0.28, 0.38, 0.5, 0.38, darkIronMat);
      break;
    }
    case 'furnace': {
      addPart(0.98, 0.98, 0.98, 0, 0.5, 0, baseMat);
      addPart(0.56, 0.36, 0.08, 0, 0.28, 0.48, flameMat);
      addPart(0.62, 0.22, 0.08, 0, 0.68, 0.48, darkIronMat);
      break;
    }
    case 'chest': {
      addPart(0.86, 0.54, 0.86, 0, 0.27, 0, baseMat);
      addPart(0.88, 0.28, 0.88, 0, 0.68, 0, darkWoodMat);
      addPart(0.18, 0.22, 0.1, 0, 0.54, 0.45, glowMat);
      break;
    }
    case 'door': {
      addPart(0.88, 0.98, 0.18, 0, 0.5, 0, baseMat);
      addPart(0.1, 0.14, 0.26, 0.28, 0.48, 0, darkIronMat);
      break;
    }
    case 'flower': {
      const stemMat = new THREE.MeshLambertMaterial({ color: 0x22c55e });
      addPart(0.1, 0.48, 0.1, 0, 0.24, 0, stemMat);
      addPart(0.36, 0.12, 0.14, 0, 0.54, 0, baseMat);
      addPart(0.14, 0.12, 0.36, 0, 0.54, 0, baseMat);
      addPart(0.14, 0.16, 0.14, 0, 0.58, 0, glowMat);
      break;
    }
    default: {
      addPart(1, 1, 1, 0, 0.5, 0, baseMat);
    }
  }
  return grp;
}

const BlockItemIcon: React.FC<{ meta: VoxelBlockMeta; size?: 'sm' | 'md' }> = ({ meta, size = 'md' }) => {
  const cls = size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';
  switch (meta.shape) {
    case 'lamp':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" fill="#f97316" stroke="#334155" strokeWidth="2.5" />
          <rect x="7" y="7" width="10" height="10" rx="1" fill="#fde68a" />
          <path d="M3 12 H21 M12 3 V21" stroke="#334155" strokeWidth="1.5" opacity="0.55" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path d="M9 4 H15 V6 H17 V18 H7 V6 H9 Z" fill="#1e293b" />
          <rect x="9" y="8" width="6" height="8" fill="#fbbf24" />
          <rect x="10.5" y="10" width="3" height="4" fill="#fef3c7" />
        </svg>
      );
    case 'bed':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect x="3" y="12" width="18" height="5" rx="1" fill={meta.hex} />
          <rect x="4" y="10" width="6" height="4" rx="1" fill="#f8fafc" />
          <rect x="3" y="17" width="3" height="3" fill="#78350f" />
          <rect x="18" y="17" width="3" height="3" fill="#78350f" />
        </svg>
      );
    case 'torch':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect x="10.5" y="9" width="3" height="12" fill="#78350f" />
          <path d="M12 2 L15 8 H9 Z" fill="#fb923c" />
          <circle cx="12" cy="7" r="2" fill="#fef08a" />
        </svg>
      );
    case 'stairs':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path d="M4 20 V12 H12 V4 H20 V20 Z" fill={meta.hex} stroke="#1f2937" strokeWidth="1.2" />
        </svg>
      );
    case 'slab':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect x="3" y="12" width="18" height="8" rx="1" fill={meta.hex} stroke="#1f2937" strokeWidth="1.2" />
        </svg>
      );
    case 'fence':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect x="5" y="4" width="4" height="16" fill={meta.hex} />
          <rect x="15" y="4" width="4" height="16" fill={meta.hex} />
          <rect x="3" y="8" width="18" height="3" fill={meta.hex} stroke="#451a03" strokeWidth="0.8" />
          <rect x="3" y="14" width="18" height="3" fill={meta.hex} stroke="#451a03" strokeWidth="0.8" />
        </svg>
      );
    case 'table':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="1" fill={meta.hex} stroke="#451a03" strokeWidth="1.5" />
          <rect x="6" y="7" width="12" height="5" fill="#92400e" />
          <path d="M10 7 V12 M14 7 V12" stroke="#f59e0b" strokeWidth="1" />
        </svg>
      );
    case 'furnace':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="1" fill={meta.hex} stroke="#1f2937" strokeWidth="1.4" />
          <rect x="7" y="13" width="10" height="5" fill="#f97316" />
          <rect x="7" y="7" width="10" height="3" fill="#1e293b" />
        </svg>
      );
    case 'chest':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect x="4" y="6" width="16" height="13" rx="1.5" fill={meta.hex} stroke="#451a03" strokeWidth="1.5" />
          <line x1="4" y1="11" x2="20" y2="11" stroke="#451a03" strokeWidth="1.8" />
          <rect x="10.5" y="10" width="3" height="4" fill="#fbbf24" />
        </svg>
      );
    case 'door':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect x="7" y="3" width="10" height="18" rx="1" fill={meta.hex} stroke="#451a03" strokeWidth="1.4" />
          <rect x="9" y="5.5" width="6" height="5" fill="#78350f" opacity="0.55" />
          <circle cx="15" cy="13" r="1.2" fill="#e2e8f0" />
        </svg>
      );
    case 'flower':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect x="11" y="11" width="2" height="9" fill="#22c55e" />
          <circle cx="12" cy="8" r="4.2" fill={meta.hex} />
          <circle cx="12" cy="8" r="1.8" fill="#fef08a" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <polygon points="12,3 21,7.5 12,12 3,7.5" fill={meta.hex} />
          <polygon points="3,7.5 12,12 12,21 3,16.5" fill={meta.hex} opacity="0.82" />
          <polygon points="21,7.5 12,12 12,21 21,16.5" fill={meta.hex} opacity="0.62" />
          <polygon points="12,3 21,7.5 21,16.5 12,21 3,16.5 3,7.5" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        </svg>
      );
  }
};

function playVoxelSfx(kind: 'break' | 'place' | 'tnt', enabled: boolean) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'tnt' ? 'sawtooth' : kind === 'break' ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(kind === 'tnt' ? 95 : kind === 'break' ? 180 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'tnt' ? 35 : 90, now + (kind === 'tnt' ? 0.28 : 0.08));
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'tnt' ? 0.3 : 0.09));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (kind === 'tnt' ? 0.31 : 0.1));
    window.setTimeout(() => ctx.close().catch(() => {}), 380);
  } catch {
    // ignore browser audio lock
  }
}

export const VoxelWorldTool: React.FC<VoxelWorldToolProps> = ({ variant, onSaveCreation }) => {
  const isDark = variant === 'midnight';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [worldName, setWorldName] = useState('Melord Valley');
  const [worldSeed, setWorldSeed] = useState('GARGANTUA-7');
  const [gameMode, setGameMode] = useState<'survival' | 'creative' | 'hardcore' | 'spectator'>('survival');
  const gridRef = useRef<Uint16Array>(buildBiomeGrid('meadow', 'GARGANTUA-7'));

  const [biome, setBiome] = useState<BiomeId>('meadow');
  const [hotbar, setHotbar] = useState<number[]>(DEFAULT_HOTBAR_IDS);
  const [activeSlot, setActiveSlot] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState<'day' | 'sunset' | 'night'>('day');
  const [activeBlockCount, setActiveBlockCount] = useState(0);
  const [xp, setXp] = useState(0);
  const [playerPos, setPlayerPos] = useState({ x: 40, y: 7, z: 45 });

  // Playable FPS / Pointer Lock + Game Menu + Creative Inventory + Options
  const [controlMode, setControlMode] = useState<'fps' | 'orbit'>('fps');
  const [pointerLocked, setPointerLocked] = useState(false);
  const [menuOpen, setMenuOpen] = useState(true);
  const [menuView, setMenuView] = useState<'main' | 'options'>('main');
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [invCategory, setInvCategory] = useState<InventoryCat>('All');
  const [invPage, setInvPage] = useState(0);
  const [blockSearch, setBlockSearch] = useState('');
  const [modStoreOpen, setModStoreOpen] = useState(false);
  const [modSearch, setModSearch] = useState('');
  const [activeMods, setActiveMods] = useState<string[]>([]);
  const [flyMode, setFlyMode] = useState(false);
  const [fov, setFov] = useState(72);
  const [mouseSensitivity, setMouseSensitivity] = useState(1.0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [buildActionMode, setBuildActionMode] = useState<'place' | 'break'>('place');
  const [statusNotice, setStatusNotice] = useState('Configure world seed or click "Play FPS" to enter.');

  const selectedBlockId = hotbar[activeSlot] ?? 1;
  const selectedBlockMeta = useMemo(() => getVoxelBlockMeta(selectedBlockId), [selectedBlockId]);
  const level = Math.floor(xp / 20);
  const levelProgress = ((xp % 20) / 20) * 100;

  const rebuildMeshesRef = useRef<() => void>(() => {});
  const spawnBurstRef = useRef<(x: number, y: number, z: number, color: number) => void>(() => {});
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlStateRef = useRef({
    controlMode,
    pointerLocked,
    menuOpen,
    inventoryOpen,
    modStoreOpen,
    selectedBlockId,
    buildActionMode,
    flyMode,
    mouseSensitivity,
    soundEnabled,
    activeMods,
    gameMode,
  });

  useEffect(() => {
    controlStateRef.current = {
      controlMode,
      pointerLocked,
      menuOpen,
      inventoryOpen,
      modStoreOpen,
      selectedBlockId,
      buildActionMode,
      flyMode,
      mouseSensitivity,
      soundEnabled,
      activeMods,
      gameMode,
    };
  }, [
    controlMode,
    pointerLocked,
    menuOpen,
    inventoryOpen,
    modStoreOpen,
    selectedBlockId,
    buildActionMode,
    flyMode,
    mouseSensitivity,
    soundEnabled,
    activeMods,
    gameMode,
  ]);

  useEffect(() => {
    if (cameraRef.current) {
      cameraRef.current.fov = fov;
      cameraRef.current.updateProjectionMatrix();
    }
  }, [fov]);

  const assignBlockToActiveSlot = (blockId: number) => {
    setHotbar((prev) => {
      const next = [...prev];
      next[activeSlot] = blockId;
      return next;
    });
    const meta = getVoxelBlockMeta(blockId);
    setStatusNotice(`Equipped #${meta.id} ${meta.name}`);
  };

  const filteredBlockIds = useMemo(() => {
    const q = blockSearch.trim().toLowerCase();
    const out: number[] = [];
    for (let id = 1; id <= VOXEL_BLOCK_COUNT; id++) {
      const m = getVoxelBlockMeta(id);
      if (invCategory !== 'All' && m.category !== invCategory) continue;
      if (q && !m.name.toLowerCase().includes(q) && !String(id).includes(q)) continue;
      out.push(id);
    }
    return out;
  }, [invCategory, blockSearch]);

  const PAGE_ITEMS = 60;
  const totalInvPages = Math.max(1, Math.ceil(filteredBlockIds.length / PAGE_ITEMS));
  const pagedInventory = useMemo(
    () => filteredBlockIds.slice(invPage * PAGE_ITEMS, (invPage + 1) * PAGE_ITEMS),
    [filteredBlockIds, invPage]
  );

  const generatedModCatalog = useMemo(() => {
    const q = modSearch.trim().toLowerCase();
    const combined = [...FEATURED_MODS];
    const prefixes = ['Hyper', 'Ultra', 'Better', 'Neo', 'Sky', 'Nether', 'Deep', 'Pixel', 'Redstone', 'Biome'];
    const nouns = ['Biomes+', 'Shaders', 'Crafting', 'Portals', 'Furniture', 'Railcraft', 'Mobs', 'Dungeons', 'Jetpack', 'MiniMap'];
    if (q) {
      for (let i = 0; i < prefixes.length; i++) {
        for (let j = 0; j < nouns.length; j++) {
          const title = `${prefixes[i]} ${nouns[j]} Pack v${((i + j) % 9) + 1}.${(i * 3 + j) % 10}`;
          if (title.toLowerCase().includes(q)) {
            combined.push({
              id: `ext-${i}-${j}`,
              name: title,
              category: j % 2 === 0 ? 'Structures' : 'Visuals',
              downloads: `${((i + 2) * 140 + j * 19)}K`,
              description: 'Community pack module synced to active 153k-block world.',
              type: j % 3 === 0 ? 'action' : 'toggle',
            });
          }
        }
      }
    }
    return combined.slice(0, 18);
  }, [modSearch]);

  const detonateTnt = () => {
    const grid = gridRef.current;
    const isMega = activeMods.includes('mega-tnt');
    const radius = isMega ? 7 : 4;
    let centerX = Math.floor(GRID_X / 2) + 2;
    let centerY = 6;
    let centerZ = Math.floor(GRID_Z / 2) - 2;
    let foundTnt = false;
    for (let y = GRID_Y - 1; y >= 1 && !foundTnt; y--) {
      for (let z = 0; z < GRID_Z && !foundTnt; z++) {
        for (let x = 0; x < GRID_X && !foundTnt; x++) {
          const b = grid[idx3D(x, y, z)];
          if (b === 10 || (b > 0 && getVoxelBlockMeta(b).name.includes('TNT Charge'))) {
            centerX = x;
            centerY = y;
            centerZ = z;
            foundTnt = true;
          }
        }
      }
    }

    let destroyed = 0;
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dz = -radius; dz <= radius; dz++) {
          if (dx * dx + dy * dy + dz * dz <= radius * radius) {
            const tx = centerX + dx;
            const ty = centerY + dy;
            const tz = centerZ + dz;
            if (tx >= 0 && tx < GRID_X && ty >= 1 && ty < GRID_Y && tz >= 0 && tz < GRID_Z) {
              if (grid[idx3D(tx, ty, tz)] !== 0) {
                grid[idx3D(tx, ty, tz)] = 0;
                destroyed++;
              }
            }
          }
        }
      }
    }
    setXp((x) => x + Math.min(40, destroyed));
    playVoxelSfx('tnt', soundEnabled);
    spawnBurstRef.current(centerX, centerY, centerZ, 0xf97316);
    rebuildMeshesRef.current();
    setStatusNotice(`TNT detonated (${destroyed} blocks carved).`);
  };

  const applyModAction = (mod: ModEntry) => {
    const grid = gridRef.current;
    const cx = Math.floor(GRID_X / 2);
    const cz = Math.floor(GRID_Z / 2);

    if (mod.type === 'toggle') {
      setActiveMods((prev) => (prev.includes(mod.id) ? prev.filter((m) => m !== mod.id) : [...prev, mod.id]));
      setStatusNotice(`Toggled mod: ${mod.name}`);
      return;
    }

    if (mod.id === 'spawn-castle' || mod.category === 'Structures') {
      for (let y = 5; y <= 13; y++) {
        for (let dx = -5; dx <= 5; dx++) {
          for (let dz = -5; dz <= 5; dz++) {
            const edge = Math.abs(dx) === 5 || Math.abs(dz) === 5;
            const doorway = dx === 0 && dz === 5 && y <= 7;
            if (y === 5) grid[idx3D(cx + dx, y, cz + dz)] = 6;
            else if (edge && !doorway) {
              grid[idx3D(cx + dx, y, cz + dz)] = y === 13 && (dx + dz) % 2 === 0 ? 11 : 6;
            } else {
              grid[idx3D(cx + dx, y, cz + dz)] = 0;
            }
          }
        }
      }
      grid[idx3D(cx, 6, cz)] = 12; // Lantern
      grid[idx3D(cx - 2, 6, cz - 2)] = 13; // Oak Bed
      setStatusNotice(`Built ${mod.name} at center plaza.`);
    } else if (mod.id === 'spawn-pyramid') {
      for (let layer = 0; layer < 8; layer++) {
        const half = 7 - layer;
        const py = 5 + layer;
        for (let dx = -half; dx <= half; dx++) {
          for (let dz = -half; dz <= half; dz++) {
            grid[idx3D(cx + dx, py, cz + dz)] = layer === 7 ? 29 : 25;
          }
        }
      }
      setStatusNotice('Built Sandstone & Gold Pyramid.');
    } else if (mod.id === 'diamond-rush') {
      for (let i = 0; i < 40; i++) {
        const rx = 8 + ((i * 19) % (GRID_X - 16));
        const rz = 8 + ((i * 23) % (GRID_Z - 16));
        // Anchor directly onto surface terrain so nothing floats
        let topY = 4;
        for (let y = GRID_Y - 2; y >= 1; y--) {
          if (grid[idx3D(rx, y, rz)] !== 0) {
            topY = y;
            break;
          }
        }
        if (topY + 1 < GRID_Y) {
          grid[idx3D(rx, topY + 1, rz)] = i % 3 === 0 ? 28 : i % 3 === 1 ? 30 : 36;
        }
      }
      setStatusNotice('Placed Diamond, Emerald & Amethyst veins on hills.');
    } else if (mod.id === 'forest-grove') {
      for (let i = 0; i < 16; i++) {
        const tx = 10 + ((i * 17) % (GRID_X - 20));
        const tz = 10 + ((i * 29) % (GRID_Z - 20));
        let topY = 4;
        for (let y = GRID_Y - 6; y >= 1; y--) {
          if (grid[idx3D(tx, y, tz)] !== 0) {
            topY = y;
            break;
          }
        }
        for (let ty = 1; ty <= 4; ty++) grid[idx3D(tx, topY + ty, tz)] = 4;
        for (let lx = -1; lx <= 1; lx++) {
          for (let lz = -1; lz <= 1; lz++) {
            grid[idx3D(tx + lx, topY + 4, tz + lz)] = 39;
          }
        }
      }
      setStatusNotice('Spawned grounded Oak Forest grove.');
    }
    rebuildMeshesRef.current();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    rendererRef.current = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 720, 480);
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';

    const glCtx = renderer.getContext();
    const dbg = glCtx.getExtension('WEBGL_debug_renderer_info');
    const glName = dbg ? String(glCtx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(glCtx.getParameter(glCtx.RENDERER) || '');
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Subzero/i.test(glName);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x52a6df);
    scene.fog = new THREE.Fog(0x52a6df, 42, 105);

    const camera = new THREE.PerspectiveCamera(fov, (container.clientWidth || 720) / 480, 0.15, 220);
    cameraRef.current = camera;

    const player = {
      x: 40.5,
      y: 7.4,
      z: 45.2,
      vy: 0,
      yaw: 0,
      pitch: -0.18,
      onGround: false,
      lastSpaceMs: 0,
    };

    let orbitTheta = 0.72;
    let orbitPhi = 0.88;
    let orbitDist = 30;
    const orbitTarget = new THREE.Vector3(GRID_X / 2, 5.2, GRID_Z / 2);

    const syncCamera = () => {
      if (controlStateRef.current.controlMode === 'fps') {
        camera.position.set(player.x, player.y, player.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = player.yaw;
        camera.rotation.x = player.pitch;
      } else {
        camera.rotation.order = 'XYZ';
        camera.position.set(
          orbitTarget.x + orbitDist * Math.sin(orbitPhi) * Math.sin(orbitTheta),
          orbitTarget.y + orbitDist * Math.cos(orbitPhi),
          orbitTarget.z + orbitDist * Math.sin(orbitPhi) * Math.cos(orbitTheta)
        );
        camera.lookAt(orbitTarget);
      }
    };
    syncCamera();

    const hemi = new THREE.HemisphereLight(0xfef9c3, 0x262b34, 1.08);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.42);
    sun.position.set(55, 70, 35);
    scene.add(sun);

    const blockTex = createVoxelPixelTexture();
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const opaqueMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: blockTex });
    const transMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: blockTex, transparent: true, opacity: 0.78 });

    const maxInstances = 48000;
    const opaqueMesh = new THREE.InstancedMesh(boxGeo, opaqueMat, maxInstances);
    opaqueMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const transMesh = new THREE.InstancedMesh(boxGeo, transMat, 14000);
    transMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const specialGroup = new THREE.Group();
    scene.add(opaqueMesh, transMesh, specialGroup);

    const opaqueCoords: Array<{ x: number; y: number; z: number }> = [];
    const transCoords: Array<{ x: number; y: number; z: number }> = [];
    const specialProxies: THREE.Mesh[] = [];

    const wireGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02));
    const wireMat = new THREE.LineBasicMaterial({ color: 0xf97316, linewidth: 2 });
    const highlightBox = new THREE.LineSegments(wireGeo, wireMat);
    highlightBox.visible = false;
    scene.add(highlightBox);

    const particles: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number }> = [];
    const pGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    const spawnBurst = (bx: number, by: number, bz: number, colorHex: number) => {
      for (let i = 0; i < 8; i++) {
        const pMat = new THREE.MeshBasicMaterial({ color: colorHex });
        const m = new THREE.Mesh(pGeo, pMat);
        m.position.set(bx + 0.5, by + 0.5, bz + 0.5);
        scene.add(m);
        particles.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 4.2,
          vy: 2 + Math.random() * 3.2,
          vz: (Math.random() - 0.5) * 4.2,
          life: 0.5,
        });
      }
    };
    spawnBurstRef.current = spawnBurst;

    const matrix = new THREE.Matrix4();
    const colorTmp = new THREE.Color();
    const invisibleMat = new THREE.MeshBasicMaterial({ visible: false });

    const disposeSpecialGroup = () => {
      specialGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry && obj.geometry !== boxGeo) obj.geometry.dispose();
          if (obj.material && obj.material !== invisibleMat) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        }
      });
      specialGroup.clear();
      specialProxies.length = 0;
    };

    const rebuildMeshes = () => {
      const grid = gridRef.current;
      opaqueCoords.length = 0;
      transCoords.length = 0;
      disposeSpecialGroup();

      let opCount = 0;
      let trCount = 0;
      let totalActive = 0;

      for (let y = 0; y < GRID_Y; y++) {
        for (let z = 0; z < GRID_Z; z++) {
          for (let x = 0; x < GRID_X; x++) {
            const b = grid[idx3D(x, y, z)];
            if (b === 0) continue;
            totalActive++;

            const meta = getVoxelBlockMeta(b);
            if (meta.shape !== 'cube') {
              const partGroup = buildSpecialBlockMesh(meta);
              partGroup.position.set(x + 0.5, y, z + 0.5);
              specialGroup.add(partGroup);

              // Invisible raycast proxy box so clicking/breaking/placing against non-cubic furniture works reliably
              const proxy = new THREE.Mesh(boxGeo, invisibleMat);
              proxy.position.set(x + 0.5, y + 0.5, z + 0.5);
              proxy.userData.coord = { x, y, z };
              specialGroup.add(proxy);
              specialProxies.push(proxy);
              continue;
            }

            const isTransparentNeighbor = (nx: number, ny: number, nz: number) => {
              const nb = grid[idx3D(nx, ny, nz)];
              if (nb === 0) return true;
              const nm = getVoxelBlockMeta(nb);
              return Boolean(nm.transparent || nm.shape !== 'cube');
            };

            const exposed =
              x === 0 ||
              x === GRID_X - 1 ||
              y === 0 ||
              y === GRID_Y - 1 ||
              z === 0 ||
              z === GRID_Z - 1 ||
              isTransparentNeighbor(x + 1, y, z) ||
              isTransparentNeighbor(x - 1, y, z) ||
              isTransparentNeighbor(x, y + 1, z) ||
              isTransparentNeighbor(x, y - 1, z) ||
              isTransparentNeighbor(x, y, z + 1) ||
              isTransparentNeighbor(x, y, z - 1);

            if (!exposed) continue;

            matrix.makeTranslation(x + 0.5, y + 0.5, z + 0.5);
            colorTmp.setHex(meta.color);

            if (meta.transparent) {
              if (trCount < 14000) {
                transMesh.setMatrixAt(trCount, matrix);
                transMesh.setColorAt(trCount, colorTmp);
                transCoords.push({ x, y, z });
                trCount++;
              }
            } else if (opCount < maxInstances) {
              opaqueMesh.setMatrixAt(opCount, matrix);
              opaqueMesh.setColorAt(opCount, colorTmp);
              opaqueCoords.push({ x, y, z });
              opCount++;
            }
          }
        }
      }

      opaqueMesh.count = opCount;
      opaqueMesh.instanceMatrix.needsUpdate = true;
      if (opaqueMesh.instanceColor) opaqueMesh.instanceColor.needsUpdate = true;
      opaqueMesh.computeBoundingSphere();

      transMesh.count = trCount;
      transMesh.instanceMatrix.needsUpdate = true;
      if (transMesh.instanceColor) transMesh.instanceColor.needsUpdate = true;
      transMesh.computeBoundingSphere();

      setActiveBlockCount(totalActive);
    };

    rebuildMeshesRef.current = rebuildMeshes;
    rebuildMeshes();

    const raycaster = new THREE.Raycaster();
    const hitCheck = (ndcX: number, ndcY: number) => {
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const targets: THREE.Object3D[] = [opaqueMesh, transMesh, ...specialProxies];
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length === 0) return null;
      const hit = hits[0];
      if (hit.distance > 12 && controlStateRef.current.controlMode === 'fps') return null;

      if (hit.object.userData?.coord) {
        return {
          coord: hit.object.userData.coord as { x: number; y: number; z: number },
          faceNormal: hit.face?.normal ?? new THREE.Vector3(0, 1, 0),
        };
      }
      if (hit.instanceId === undefined) return null;
      const list = hit.object === opaqueMesh ? opaqueCoords : transCoords;
      const coord = list[hit.instanceId];
      if (!coord) return null;
      return { coord, faceNormal: hit.face?.normal ?? new THREE.Vector3(0, 1, 0) };
    };

    const handleBlockAction = (action: 'break' | 'place', ndcX: number, ndcY: number) => {
      const target = hitCheck(ndcX, ndcY);
      if (!target) return;
      const grid = gridRef.current;
      const { coord, faceNormal } = target;

      if (action === 'break') {
        if (coord.y <= 0) return;
        const brokenId = grid[idx3D(coord.x, coord.y, coord.z)];
        if (brokenId === 0) return;
        const meta = getVoxelBlockMeta(brokenId);
        grid[idx3D(coord.x, coord.y, coord.z)] = 0;

        if (controlStateRef.current.activeMods.includes('vein-miner')) {
          let chain = 0;
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              for (let dz = -1; dz <= 1; dz++) {
                if (chain >= 8) break;
                const nx = coord.x + dx;
                const ny = coord.y + dy;
                const nz = coord.z + dz;
                if (nx >= 0 && nx < GRID_X && ny >= 1 && ny < GRID_Y && nz >= 0 && nz < GRID_Z) {
                  if (grid[idx3D(nx, ny, nz)] === brokenId) {
                    grid[idx3D(nx, ny, nz)] = 0;
                    chain++;
                  }
                }
              }
            }
          }
        }
        setXp((prev) => prev + (meta.shape === 'cube' ? 4 : 6));
        playVoxelSfx('break', controlStateRef.current.soundEnabled);
        spawnBurst(coord.x, coord.y, coord.z, meta.color);
        rebuildMeshes();
        setStatusNotice(`Broke ${meta.name} at ${coord.x}/${coord.y}/${coord.z}`);
      } else {
        const px = Math.round(coord.x + faceNormal.x);
        const py = Math.round(coord.y + faceNormal.y);
        const pz = Math.round(coord.z + faceNormal.z);
        if (px < 0 || px >= GRID_X || py < 1 || py >= GRID_Y || pz < 0 || pz >= GRID_Z) return;
        if (
          controlStateRef.current.controlMode === 'fps' &&
          controlStateRef.current.gameMode !== 'spectator' &&
          Math.abs(px + 0.5 - player.x) < 0.56 &&
          Math.abs(pz + 0.5 - player.z) < 0.56 &&
          py >= Math.floor(player.y - 1.15) &&
          py <= Math.floor(player.y + 0.25)
        ) {
          return;
        }
        const placeId = controlStateRef.current.selectedBlockId;
        grid[idx3D(px, py, pz)] = placeId;
        setXp((prev) => prev + 3);
        playVoxelSfx('place', controlStateRef.current.soundEnabled);
        rebuildMeshes();
        const meta = getVoxelBlockMeta(placeId);
        setStatusNotice(`Placed ${meta.name} at ${px}/${py}/${pz}`);
      }
    };

    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const code = e.code;
      keys.add(code);

      if (code === 'KeyE') {
        e.preventDefault();
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock();
        }
        setInventoryOpen((v) => !v);
        setMenuOpen(false);
        setModStoreOpen(false);
        return;
      }

      if (code === 'Escape') {
        setInventoryOpen(false);
        setModStoreOpen(false);
        setMenuOpen((m) => !m);
        return;
      }

      if (code === 'KeyF') {
        setFlyMode((f) => !f);
        return;
      }

      if (code === 'Space' && controlStateRef.current.controlMode === 'fps') {
        e.preventDefault();
        const now = performance.now();
        if (now - player.lastSpaceMs < 240) {
          setFlyMode((f) => !f);
          player.lastSpaceMs = 0;
        } else {
          player.lastSpaceMs = now;
          if (player.onGround) {
            player.vy = controlStateRef.current.activeMods.includes('moon-gravity') ? 10.5 : 8.2;
            player.onGround = false;
          }
        }
      }

      if (code.startsWith('Digit')) {
        const num = Number(code.slice(5));
        if (num >= 1 && num <= 9) {
          setActiveSlot(num - 1);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement;
      setPointerLocked(locked);
      if (locked) {
        setMenuOpen(false);
        setInventoryOpen(false);
        setModStoreOpen(false);
      }
    };

    let draggingOrbit = false;
    let lastX = 0;
    let lastY = 0;
    let downX = 0;
    let downY = 0;

    const onMouseDown = (e: MouseEvent) => {
      const st = controlStateRef.current;
      if (st.menuOpen || st.inventoryOpen || st.modStoreOpen) return;

      if (st.controlMode === 'fps') {
        if (document.pointerLockElement !== renderer.domElement) {
          renderer.domElement.requestPointerLock?.();
          return;
        }
        if (e.button === 0) {
          handleBlockAction('break', 0, 0);
        } else if (e.button === 2) {
          handleBlockAction('place', 0, 0);
        }
        return;
      }

      draggingOrbit = true;
      lastX = e.clientX;
      lastY = e.clientY;
      downX = e.clientX;
      downY = e.clientY;
    };

    const onMouseMove = (e: MouseEvent) => {
      const st = controlStateRef.current;
      if (st.controlMode === 'fps' && document.pointerLockElement === renderer.domElement) {
        const sens = 0.0022 * st.mouseSensitivity;
        player.yaw -= e.movementX * sens;
        player.pitch = Math.max(-1.48, Math.min(1.48, player.pitch - e.movementY * sens));
        return;
      }
      if (!draggingOrbit) return;
      orbitTheta -= (e.clientX - lastX) * 0.007;
      orbitPhi = Math.max(0.22, Math.min(1.42, orbitPhi - (e.clientY - lastY) * 0.007));
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onMouseUp = (e: MouseEvent) => {
      if (controlStateRef.current.controlMode !== 'orbit') return;
      if (!draggingOrbit) return;
      draggingOrbit = false;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist < 5) {
        const rect = renderer.domElement.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const act = e.button === 2 ? 'place' : controlStateRef.current.buildActionMode;
        handleBlockAction(act, ndcX, ndcY);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (controlStateRef.current.controlMode === 'orbit') {
        e.preventDefault();
        orbitDist = Math.max(10, Math.min(68, orbitDist + e.deltaY * 0.03));
      } else {
        setActiveSlot((s) => (e.deltaY > 0 ? (s + 1) % 9 : (s + 8) % 9));
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    const isSolidAt = (wx: number, wy: number, wz: number) => {
      const gx = Math.floor(wx);
      const gy = Math.floor(wy);
      const gz = Math.floor(wz);
      if (gx < 0 || gx >= GRID_X || gz < 0 || gz >= GRID_Z) return true;
      if (gy < 0) return true;
      if (gy >= GRID_Y) return false;
      const b = gridRef.current[idx3D(gx, gy, gz)];
      if (b === 0) return false;
      const meta = getVoxelBlockMeta(b);
      if (meta.transparent || meta.shape === 'flower' || meta.shape === 'torch') return false;
      return true;
    };

    const collides = (px: number, py: number, pz: number) => {
      for (const oy of [-1.45, -0.75, 0.1]) {
        for (const ox of [-0.26, 0.26]) {
          for (const oz of [-0.26, 0.26]) {
            if (isSolidAt(px + ox, py + oy, pz + oz)) return true;
          }
        }
      }
      return false;
    };

    let rafId = 0;
    let disposed = false;
    let lastTs = performance.now();
    let hudTick = 0;
    let frameFence: WebGLSync | null = null;
    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && glCtx instanceof WebGL2RenderingContext;

    const animate = () => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden) return;

      if (isSoftwareGl && isWebGL2) {
        const gl2 = glCtx as WebGL2RenderingContext;
        if (frameFence) {
          const sig = gl2.clientWaitSync(frameFence, 0, 0);
          if (sig === gl2.TIMEOUT_EXPIRED) return;
          gl2.deleteSync(frameFence);
          frameFence = null;
        }
      }

      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const st = controlStateRef.current;

      if (!st.menuOpen && !st.inventoryOpen && !st.modStoreOpen) {
        if (st.controlMode === 'fps') {
          let forward = 0;
          let strafe = 0;
          if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;

          const isSpectator = st.gameMode === 'spectator';
          const moveSpeedMult = isSpectator ? 1.55 : 1.0;
          const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 9.2 : 5.4) * moveSpeedMult * dt;
          const sinY = Math.sin(player.yaw);
          const cosY = Math.cos(player.yaw);
          const moveX = (-sinY * forward + cosY * strafe) * speed;
          const moveZ = (-cosY * forward - sinY * strafe) * speed;

          if (isSpectator) {
            player.x += moveX;
            player.z += moveZ;
            player.vy = 0;
            if (keys.has('Space')) player.y = Math.min(GRID_Y + 12, player.y + 9.0 * dt);
            if (keys.has('KeyC')) player.y = Math.max(1.5, player.y - 9.0 * dt);
          } else {
            if (!collides(player.x + moveX, player.y, player.z)) {
              player.x += moveX;
            } else if (!collides(player.x + moveX, player.y + 1.05, player.z) && player.onGround) {
              player.x += moveX;
              player.y += 1.05;
            }

            if (!collides(player.x, player.y, player.z + moveZ)) {
              player.z += moveZ;
            } else if (!collides(player.x, player.y + 1.05, player.z + moveZ) && player.onGround) {
              player.z += moveZ;
              player.y += 1.05;
            }

            if (st.flyMode) {
              player.vy = 0;
              if (keys.has('Space')) player.y = Math.min(GRID_Y + 8, player.y + 7.5 * dt);
              if (keys.has('KeyC')) player.y = Math.max(2.2, player.y - 7.5 * dt);
            } else {
              const grav = st.activeMods.includes('moon-gravity') ? -11 : -22;
              player.vy += grav * dt;
              const nextY = player.y + player.vy * dt;
              if (!collides(player.x, nextY, player.z)) {
                player.y = nextY;
                player.onGround = false;
              } else {
                if (player.vy < 0) player.onGround = true;
                player.vy = 0;
              }
            }
          }

          player.x = Math.max(1.5, Math.min(GRID_X - 1.5, player.x));
          player.z = Math.max(1.5, Math.min(GRID_Z - 1.5, player.z));
        } else {
          const panSpeed = 12 * dt;
          if (keys.has('KeyW')) orbitTarget.z = Math.max(4, orbitTarget.z - panSpeed);
          if (keys.has('KeyS')) orbitTarget.z = Math.min(GRID_Z - 4, orbitTarget.z + panSpeed);
          if (keys.has('KeyA')) orbitTarget.x = Math.max(4, orbitTarget.x - panSpeed);
          if (keys.has('KeyD')) orbitTarget.x = Math.min(GRID_X - 4, orbitTarget.x + panSpeed);
        }
      }

      if (st.controlMode === 'fps' && !st.menuOpen && !st.inventoryOpen) {
        const hit = hitCheck(0, 0);
        if (hit) {
          highlightBox.visible = true;
          highlightBox.position.set(hit.coord.x + 0.5, hit.coord.y + 0.5, hit.coord.z + 0.5);
        } else {
          highlightBox.visible = false;
        }
      } else {
        highlightBox.visible = false;
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy -= 14 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.life -= dt;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
        }
      }

      hudTick++;
      if (hudTick % 10 === 0) {
        const px = Math.round(st.controlMode === 'fps' ? player.x : orbitTarget.x);
        const py = Math.round(st.controlMode === 'fps' ? player.y : orbitTarget.y);
        const pz = Math.round(st.controlMode === 'fps' ? player.z : orbitTarget.z);
        setPlayerPos({ x: px, y: py, z: pz });

        // Live top-down minimap radar draw
        const rCanvas = radarCanvasRef.current;
        if (rCanvas) {
          const rCtx = rCanvas.getContext('2d');
          if (rCtx) {
            const w = rCanvas.width;
            const h = rCanvas.height;
            rCtx.fillStyle = '#050507';
            rCtx.fillRect(0, 0, w, h);
            const g = gridRef.current;
            const radius = 16;
            const cell = w / (radius * 2);
            for (let dz = -radius; dz < radius; dz++) {
              for (let dx = -radius; dx < radius; dx++) {
                const gx = px + dx;
                const gz = pz + dz;
                if (gx < 0 || gx >= GRID_X || gz < 0 || gz >= GRID_Z) continue;
                let topB = 0;
                for (let gy = GRID_Y - 1; gy >= 0; gy--) {
                  const val = g[idx3D(gx, gy, gz)];
                  if (val !== 0) {
                    topB = val;
                    break;
                  }
                }
                if (topB !== 0) {
                  rCtx.fillStyle = getVoxelBlockMeta(topB).hex;
                  rCtx.fillRect((dx + radius) * cell, (dz + radius) * cell, Math.ceil(cell), Math.ceil(cell));
                }
              }
            }
            // Player direction indicator
            rCtx.fillStyle = '#f97316';
            rCtx.beginPath();
            rCtx.arc(w / 2, h / 2, 3, 0, Math.PI * 2);
            rCtx.fill();
            rCtx.strokeStyle = '#ffffff';
            rCtx.lineWidth = 1.4;
            rCtx.beginPath();
            rCtx.moveTo(w / 2, h / 2);
            rCtx.lineTo(w / 2 - Math.sin(player.yaw) * 8, h / 2 - Math.cos(player.yaw) * 8);
            rCtx.stroke();
          }
        }
      }

      syncCamera();
      renderer.render(scene, camera);
      if (isSoftwareGl && isWebGL2) {
        frameFence = (glCtx as WebGL2RenderingContext).fenceSync((glCtx as WebGL2RenderingContext).SYNC_GPU_COMMANDS_COMPLETE, 0);
      }
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      renderer.setSize(w, 480);
      camera.aspect = w / 480;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      disposeSpecialGroup();
      blockTex.dispose();
      boxGeo.dispose();
      wireGeo.dispose();
      pGeo.dispose();
      opaqueMat.dispose();
      transMat.dispose();
      invisibleMat.dispose();
      wireMat.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    renderer.toneMappingExposure = activeMods.includes('vibrant-shaders') ? 1.32 : 1.05;
  }, [activeMods]);

  const enterFpsPlay = () => {
    setControlMode('fps');
    setMenuOpen(false);
    setInventoryOpen(false);
    setModStoreOpen(false);
    const canvas = rendererRef.current?.domElement;
    canvas?.requestPointerLock?.();
  };

  const resetBiomeWorld = (nextBiome: BiomeId, nextSeed = worldSeed) => {
    setBiome(nextBiome);
    setWorldSeed(nextSeed);
    gridRef.current = buildBiomeGrid(nextBiome, nextSeed);
    rebuildMeshesRef.current();
    setStatusNotice(`Generated "${worldName}" (${nextBiome} · seed ${nextSeed}).`);
  };

  const saveWorld = () => {
    try {
      const payload = Array.from(gridRef.current);
      localStorage.setItem(VOXEL_STORAGE_KEY, JSON.stringify({ biome, worldName, worldSeed, xp, blocks: payload }));
      setStatusNotice(`Saved "${worldName}" (${activeBlockCount.toLocaleString()} blocks).`);
      onSaveCreation?.(`Voxel World (${worldName})`, `Saved ${activeBlockCount.toLocaleString()} blocks.`);
    } catch {
      setStatusNotice('World too large for browser quota.');
    }
  };

  const loadWorld = () => {
    try {
      const raw = localStorage.getItem(VOXEL_STORAGE_KEY);
      if (!raw) {
        setStatusNotice('No saved world found yet.');
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.blocks) && parsed.blocks.length === LOGICAL_CAPACITY) {
        gridRef.current = new Uint16Array(parsed.blocks);
        if (parsed.biome) setBiome(parsed.biome);
        if (parsed.worldName) setWorldName(parsed.worldName);
        if (parsed.worldSeed) setWorldSeed(parsed.worldSeed);
        if (typeof parsed.xp === 'number') setXp(parsed.xp);
        rebuildMeshesRef.current();
        setStatusNotice(`Loaded "${parsed.worldName || 'Saved World'}".`);
      }
    } catch {
      setStatusNotice('Could not load saved world.');
    }
  };

  const btnCls = `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
    isDark
      ? 'bg-[#0C0C10] border-neutral-800 text-neutral-200 hover:border-orange-500'
      : 'bg-white border-stone-300 text-stone-800 hover:border-orange-500'
  }`;

  const skyTint =
    timeOfDay === 'night'
      ? 'bg-gradient-to-b from-[#040406] to-[#0B0B10]'
      : timeOfDay === 'sunset'
        ? 'bg-gradient-to-b from-[#F97316] via-[#FB7185] to-[#1A0E0A]'
        : '';

  return (
    <div className="space-y-4">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={enterFpsPlay}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-orange-500 text-neutral-950 hover:bg-orange-400 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            {pointerLocked ? 'FPS Active' : 'Play FPS (WASD)'}
          </button>

          <button
            type="button"
            onClick={() => {
              const next = controlMode === 'fps' ? 'orbit' : 'fps';
              setControlMode(next);
              if (next === 'orbit' && document.pointerLockElement) document.exitPointerLock();
            }}
            className={btnCls}
          >
            <Compass className="w-3.5 h-3.5 text-orange-400" />
            {controlMode === 'fps' ? 'Orbit Cam' : 'FPS Cam'}
          </button>

          {controlMode === 'orbit' && (
            <>
              <button
                type="button"
                onClick={() => setBuildActionMode('place')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  buildActionMode === 'place' ? 'bg-orange-500 text-neutral-950 border-orange-400' : btnCls
                }`}
              >
                <PlusSquare className="w-3.5 h-3.5" /> Place
              </button>
              <button
                type="button"
                onClick={() => setBuildActionMode('break')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  buildActionMode === 'break' ? 'bg-rose-500 text-white border-rose-400' : btnCls
                }`}
              >
                <Hammer className="w-3.5 h-3.5" /> Break
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setInventoryOpen((v) => !v);
              setMenuOpen(false);
              setModStoreOpen(false);
            }}
            className={btnCls}
          >
            <Layers className="w-3.5 h-3.5 text-orange-400" />
            Inventory ({VOXEL_BLOCK_COUNT.toLocaleString()})
          </button>

          <button
            type="button"
            onClick={detonateTnt}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-500/40 bg-red-500/15 text-red-300 cursor-pointer"
          >
            <Bomb className="w-3.5 h-3.5" /> TNT
          </button>

          <button
            type="button"
            onClick={() => {
              setModStoreOpen((m) => !m);
              setInventoryOpen(false);
              setMenuOpen(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-300 cursor-pointer"
          >
            <PackageOpen className="w-3.5 h-3.5" /> Mods
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuView('options');
              setMenuOpen(true);
              setInventoryOpen(false);
              setModStoreOpen(false);
            }}
            className={btnCls}
            aria-label="Settings"
          >
            <Settings className="w-3.5 h-3.5 text-orange-400" /> Options
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuView('main');
              setMenuOpen((m) => !m);
              setInventoryOpen(false);
              setModStoreOpen(false);
            }}
            className={btnCls}
          >
            <Menu className="w-3.5 h-3.5" /> Lobby (Esc)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setTimeOfDay('day')} className={btnCls} aria-label="Day"><Sun className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => setTimeOfDay('sunset')} className={btnCls} aria-label="Sunset"><Sunset className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => setTimeOfDay('night')} className={btnCls} aria-label="Night"><Moon className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={saveWorld} className={btnCls}><Download className="w-3.5 h-3.5" /> Save</button>
          <button type="button" onClick={loadWorld} className={btnCls}><RotateCcw className="w-3.5 h-3.5" /> Load</button>
        </div>
      </div>

      {/* Live Viewport + Crosshair + Title Lobby + Inventory + Hotbar */}
      <div className={`relative rounded-2xl overflow-hidden border ${isDark ? 'border-neutral-800' : 'border-stone-300'} ${skyTint}`}>
        <div ref={mountRef} className="w-full h-[480px] cursor-crosshair select-none" />

        {/* FPS Center Crosshair */}
        {controlMode === 'fps' && !menuOpen && !inventoryOpen && !modStoreOpen && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative w-5 h-5">
              <div className="absolute left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2 bg-white/90 mix-blend-difference" />
              <div className="absolute top-1/2 left-0 right-0 h-0.5 -translate-y-1/2 bg-white/90 mix-blend-difference" />
            </div>
          </div>
        )}

        {/* Top-Left Coordinate & Item HUD */}
        <div className="pointer-events-none absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-[#050507]/85 border border-neutral-800 text-[11px] font-mono text-neutral-100">
          <div>
            {worldName} · XYZ {playerPos.x}/{playerPos.y}/{playerPos.z} · {gameMode.toUpperCase()} {flyMode || gameMode === 'spectator' ? '(FLY)' : ''}
          </div>
          <div className="text-orange-300">
            Blocks: {activeBlockCount.toLocaleString()} · Held: #{selectedBlockMeta.id} {selectedBlockMeta.name}
          </div>
        </div>

        {/* Top-Right Live Terrain Radar / Minimap */}
        <div className="pointer-events-none absolute top-3 right-3 rounded-xl overflow-hidden border border-orange-500/40 bg-[#050507]/90 shadow-lg">
          <canvas ref={radarCanvasRef} width={88} height={88} className="block w-[88px] h-[88px]" />
          <div className="text-[9px] font-mono text-center text-orange-300 bg-black/80 py-0.5 tracking-wider">
            RADAR · N↑
          </div>
        </div>

        {/* First-Person Held Block / Hand (Bottom Right) */}
        {controlMode === 'fps' && !menuOpen && !inventoryOpen && !modStoreOpen && gameMode !== 'spectator' && (
          <div className="pointer-events-none absolute bottom-16 right-6 select-none drop-shadow-2xl">
            <div className="relative w-24 h-24 flex items-center justify-center rotate-[-12deg] transition-transform duration-150">
              {/* Forearm sleeve */}
              <div className="absolute -bottom-8 -right-4 w-10 h-20 rounded-md bg-gradient-to-b from-[#d99b78] to-[#b57b5a] border border-black/30 rotate-[-24deg]" />
              {/* Held block preview */}
              <div className="relative z-10 p-2 rounded-xl bg-[#07070A]/60 border border-white/10 shadow-xl scale-150">
                <BlockItemIcon meta={selectedBlockMeta} size="md" />
              </div>
            </div>
          </div>
        )}

        {/* Minecraft World Title Lobby Overlay (No backdrop-filter!) */}
        {menuOpen && (
          <div className="absolute inset-0 bg-[#050507]/90 flex items-center justify-center p-4 z-20 overflow-y-auto">
            <div className="w-full max-w-lg rounded-2xl bg-[#0D0D12] border border-orange-500/35 p-5 text-neutral-100 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="w-5 h-5 text-orange-400" />
                  <h3 className="text-base font-display font-bold">
                    {menuView === 'main' ? 'Melord Craft · World Lobby' : 'World & Camera Options'}
                  </h3>
                </div>
                <button type="button" onClick={() => setMenuOpen(false)} className="p-1 rounded hover:bg-neutral-800 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {menuView === 'main' ? (
                <div className="space-y-3 text-xs">
                  <div className="grid sm:grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] text-neutral-400">World Name</span>
                      <input
                        type="text"
                        value={worldName}
                        onChange={(e) => setWorldName(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-[#07070A] border border-neutral-800 text-white focus:border-orange-500 outline-none"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-neutral-400">World Seed</span>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={worldSeed}
                          onChange={(e) => setWorldSeed(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#07070A] border border-neutral-800 text-white font-mono focus:border-orange-500 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const nextSeed = `MLD-${Math.floor(1000 + Math.random() * 8999)}`;
                            resetBiomeWorld(biome, nextSeed);
                          }}
                          title="Randomize Seed"
                          className="px-2 rounded-lg bg-[#07070A] border border-neutral-800 text-orange-400 hover:border-orange-500 cursor-pointer"
                        >
                          <Shuffle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['survival', 'creative', 'hardcore', 'spectator'] as const).map((gm) => (
                      <button
                        key={gm}
                        type="button"
                        onClick={() => {
                          setGameMode(gm);
                          if (gm === 'creative' || gm === 'spectator') setFlyMode(true);
                          else setFlyMode(false);
                        }}
                        className={`py-2 px-1 rounded-lg border font-semibold capitalize text-[11px] cursor-pointer ${
                          gameMode === gm
                            ? gm === 'hardcore'
                              ? 'bg-red-600 text-white border-red-400'
                              : gm === 'spectator'
                                ? 'bg-amber-400 text-neutral-950 border-amber-300'
                                : 'bg-orange-500 text-neutral-950 border-orange-400'
                            : 'bg-[#07070A] border-neutral-800 text-neutral-300 hover:border-orange-500/40'
                        }`}
                      >
                        {gm}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(['meadow', 'canyon', 'alpine', 'crystal'] as BiomeId[]).map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => resetBiomeWorld(b, worldSeed)}
                        className={`py-2 rounded-lg border font-medium capitalize cursor-pointer ${
                          biome === b
                            ? 'bg-orange-500/20 text-orange-300 border-orange-500/60'
                            : 'bg-[#07070A] border-neutral-800 text-neutral-300 hover:border-neutral-600'
                        }`}
                      >
                        <Mountain className="w-3.5 h-3.5 inline mr-1" />
                        {b} Biome
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={enterFpsPlay}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-neutral-950 font-bold cursor-pointer"
                  >
                    Launch FPS World (WASD + Mouse · LMB Break / RMB Place)
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setControlMode('orbit');
                        setMenuOpen(false);
                      }}
                      className="py-2 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-orange-500/50 text-neutral-100 font-semibold cursor-pointer"
                    >
                      Orbit Inspector
                    </button>
                    <button
                      type="button"
                      onClick={() => setMenuView('options')}
                      className="py-2 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-orange-500/50 text-neutral-200 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Options
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <label className="block space-y-1">
                    <span className="flex justify-between">
                      <span>Field of View (FOV)</span>
                      <span className="font-mono text-orange-300">{fov}°</span>
                    </span>
                    <input type="range" min={50} max={105} value={fov} onChange={(e) => setFov(Number(e.target.value))} className="w-full accent-orange-500" />
                  </label>
                  <label className="block space-y-1">
                    <span className="flex justify-between">
                      <span>Mouse Sensitivity</span>
                      <span className="font-mono text-orange-300">{mouseSensitivity.toFixed(1)}x</span>
                    </span>
                    <input type="range" min={0.4} max={2.4} step={0.1} value={mouseSensitivity} onChange={(e) => setMouseSensitivity(Number(e.target.value))} className="w-full accent-orange-500" />
                  </label>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setFlyMode((f) => !f)}
                      className={`flex-1 py-2 rounded-lg border font-semibold cursor-pointer ${
                        flyMode ? 'bg-orange-500 text-neutral-950 border-orange-400' : 'bg-[#07070A] border-neutral-800'
                      }`}
                    >
                      Fly Mode (F): {flyMode ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSoundEnabled((s) => !s)}
                      className={`flex-1 py-2 rounded-lg border font-semibold cursor-pointer ${
                        soundEnabled ? 'bg-orange-500 text-neutral-950 border-orange-400' : 'bg-[#07070A] border-neutral-800'
                      }`}
                    >
                      Audio SFX: {soundEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <button type="button" onClick={() => setMenuView('main')} className="w-full py-2 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-orange-500 font-semibold cursor-pointer">
                    Back to World Lobby
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Creative Block Inventory Modal (5,120 Distinct Items with Shape SVG Thumbnails) */}
        {inventoryOpen && (
          <div className="absolute inset-0 bg-[#050507]/95 p-4 z-20 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-100">
              <div className="font-bold text-sm">Block &amp; Furniture Catalog ({VOXEL_BLOCK_COUNT.toLocaleString()} Items)</div>
              <button type="button" onClick={() => setInventoryOpen(false)} className="px-2.5 py-1 rounded bg-neutral-900 border border-neutral-700 cursor-pointer">
                Close (E)
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={blockSearch}
                  onChange={(e) => {
                    setBlockSearch(e.target.value);
                    setInvPage(0);
                  }}
                  placeholder="Search lamps, beds, stairs, lanterns, doors, ores..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#0D0D12] border border-neutral-800 text-neutral-100 outline-none focus:border-orange-500"
                />
              </div>
              {(['All', 'Natural', 'Building', 'Ores & Glow', 'Glass & Deco'] as InventoryCat[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setInvCategory(cat);
                    setInvPage(0);
                  }}
                  className={`px-2.5 py-1.5 text-[11px] rounded-lg border cursor-pointer ${
                    invCategory === cat ? 'bg-orange-500 text-neutral-950 border-orange-400 font-semibold' : 'bg-[#0D0D12] border-neutral-800 text-neutral-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5 overflow-y-auto flex-1 pr-1">
              {pagedInventory.map((bid) => {
                const b = getVoxelBlockMeta(bid);
                return (
                  <button
                    key={bid}
                    type="button"
                    onClick={() => {
                      assignBlockToActiveSlot(bid);
                      setInventoryOpen(false);
                    }}
                    title={`#${bid} ${b.name} (${b.shape})`}
                    className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 text-[10px] cursor-pointer ${
                      selectedBlockId === bid ? 'border-orange-400 bg-orange-500/20 text-white' : 'border-neutral-800 bg-[#0D0D12] text-neutral-300 hover:border-orange-500/50'
                    }`}
                  >
                    <BlockItemIcon meta={b} size="sm" />
                    <span className="truncate w-full text-center">{b.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>{filteredBlockIds.length.toLocaleString()} matching items</span>
              <div className="flex items-center gap-2">
                <button type="button" disabled={invPage === 0} onClick={() => setInvPage((p) => Math.max(0, p - 1))} className="px-2 py-1 rounded bg-[#0D0D12] border border-neutral-800 disabled:opacity-40 cursor-pointer">Prev</button>
                <span>Page {invPage + 1} / {totalInvPages}</span>
                <button type="button" disabled={invPage + 1 >= totalInvPages} onClick={() => setInvPage((p) => Math.min(totalInvPages - 1, p + 1))} className="px-2 py-1 rounded bg-[#0D0D12] border border-neutral-800 disabled:opacity-40 cursor-pointer">Next</button>
              </div>
            </div>
          </div>
        )}

        {/* Mod Store Modal */}
        {modStoreOpen && (
          <div className="absolute inset-0 bg-[#050507]/95 p-4 z-20 flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs text-neutral-100">
              <div className="font-bold text-sm flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-orange-400" />
                Melord Mod &amp; Structure Store
              </div>
              <button type="button" onClick={() => setModStoreOpen(false)} className="px-2.5 py-1 rounded bg-neutral-900 border border-neutral-700 cursor-pointer">
                Close
              </button>
            </div>
            <input
              type="text"
              value={modSearch}
              onChange={(e) => setModSearch(e.target.value)}
              placeholder="Search mods (castle, pyramid, shaders, vein miner)..."
              className="px-3 py-1.5 text-xs rounded-lg bg-[#0D0D12] border border-neutral-800 text-neutral-100 outline-none focus:border-orange-500"
            />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 overflow-y-auto flex-1 pr-1">
              {generatedModCatalog.map((mod) => {
                const enabled = activeMods.includes(mod.id);
                return (
                  <div key={mod.id} className="rounded-xl border border-neutral-800 bg-[#0D0D12] p-3 flex flex-col justify-between gap-2 text-xs text-neutral-200">
                    <div>
                      <div className="font-semibold text-white">{mod.name}</div>
                      <div className="text-[11px] text-neutral-400">{mod.category} · {mod.downloads} installs</div>
                      <p className="text-[11px] text-neutral-300 mt-1">{mod.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => applyModAction(mod)}
                      className={`py-1.5 rounded-lg font-semibold cursor-pointer ${
                        mod.type === 'toggle' && enabled ? 'bg-orange-500 text-neutral-950' : 'bg-orange-600 hover:bg-orange-500 text-white'
                      }`}
                    >
                      {mod.type === 'toggle' ? (enabled ? 'Enabled' : 'Enable Mod') : 'Spawn in World'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom HUD: Starts at Lv. 0 & fills live XP */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-5 px-3 py-1 rounded-lg bg-[#050507]/85 border border-neutral-800 text-[11px]">
            <div className={`flex items-center gap-0.5 ${gameMode === 'hardcore' ? 'text-red-600' : 'text-red-500'}`} title={gameMode === 'hardcore' ? 'Hardcore Hearts (1 Life)' : 'Health'}>
              {Array.from({ length: 10 }).map((_, i) => <Heart key={i} className={`w-3 h-3 fill-current ${gameMode === 'hardcore' ? 'drop-shadow-[0_0_4px_rgba(220,38,38,0.8)]' : ''}`} />)}
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="font-mono font-bold text-orange-400 leading-none">Lv. {level}</span>
              <span className="w-16 h-1 rounded-full bg-neutral-800 overflow-hidden">
                <span className="block h-full bg-orange-400 transition-all" style={{ width: `${levelProgress}%` }} />
              </span>
            </div>
            <div className="flex items-center gap-0.5" title="Hunger / Food Bar">
              {Array.from({ length: 10 }).map((_, i) => (
                <svg key={i} viewBox="0 0 16 16" className="w-3 h-3" aria-hidden="true">
                  <path d="M5.5 2.5 C8.5 2, 11.5 4.2, 10.8 7 C10.4 8.6, 8.8 9.2, 7.6 9.2 L5.2 11.6 L3.8 10.2 L6.2 7.8 C4.2 6.8, 3.6 3.6, 5.5 2.5 Z" fill="#d97706" stroke="#78350f" strokeWidth="0.9" />
                  <circle cx="3.2" cy="12.2" r="1.2" fill="#f5f5f4" />
                  <circle cx="4.6" cy="13.2" r="1.1" fill="#f5f5f4" />
                </svg>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1 p-1.5 rounded-xl bg-[#050507]/90 border border-neutral-800 shadow-xl">
            {hotbar.map((bid, slot) => {
              const b = getVoxelBlockMeta(bid);
              return (
                <button
                  key={`${slot}-${bid}`}
                  type="button"
                  onClick={() => setActiveSlot(slot)}
                  title={`${slot + 1}: ${b.name}`}
                  className={`relative w-10 h-10 rounded-lg border-2 flex items-center justify-center cursor-pointer transition-transform ${
                    activeSlot === slot ? 'border-orange-400 scale-110 bg-neutral-800' : 'border-neutral-800 bg-[#0D0D12]'
                  }`}
                >
                  <span className="text-[9px] font-mono text-neutral-400 absolute top-0.5 left-1">{slot + 1}</span>
                  <BlockItemIcon meta={b} size="sm" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className={`flex flex-wrap items-center justify-between gap-2 text-xs ${isDark ? 'text-neutral-400' : 'text-stone-600'}`}>
        <span>{statusNotice}</span>
        <span>Controls: WASD Move · Shift Sprint · Space Jump · F Fly · E Inventory (5,120) · Esc Lobby</span>
      </div>
    </div>
  );
};
