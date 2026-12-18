import type { ToolId } from './toolsCatalog';

export interface SavedCreation {
  id: string;
  toolId: ToolId;
  toolTitle: string;
  title: string;
  summary: string;
  createdAt: string;
}

export interface SavedVideo {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  watchUrl: string;
  savedAt: string;
}

export const SAVED_CREATIONS_KEY = 'boredhumans_v2_saved_creations';
export const FAVORITE_TOOLS_KEY = 'boredhumans_v2_favorite_tools';
export const RECENT_TOOLS_KEY = 'boredhumans_v2_recent_tools';
export const RECENT_SEARCHES_KEY = 'boredhumans_v2_recent_searches';
export const SAVED_VIDEOS_KEY = 'boredhumans_v2_saved_videos';
export const HIGH_SCORES_KEY = 'boredhumans_v2_high_scores';

export function parseSavedCreations(raw: string | null): SavedCreation[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedCreation =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.toolId === 'string' &&
        typeof item.title === 'string' &&
        typeof item.summary === 'string'
    );
  } catch {
    return [];
  }
}

export function addSavedCreation(
  existing: SavedCreation[],
  item: Omit<SavedCreation, 'id' | 'createdAt'>,
  idOverride?: string,
  dateOverride?: string
): SavedCreation[] {
  const newItem: SavedCreation = {
    ...item,
    id: idOverride ?? `cr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: dateOverride ?? new Date().toISOString(),
  };
  return [newItem, ...existing].slice(0, 80);
}

export function removeSavedCreation(existing: SavedCreation[], id: string): SavedCreation[] {
  return existing.filter((item) => item.id !== id);
}

export function toggleFavoriteTool(favorites: ToolId[], toolId: ToolId): ToolId[] {
  return favorites.includes(toolId)
    ? favorites.filter((id) => id !== toolId)
    : [...favorites, toolId];
}

export function pushRecentItem(existing: string[], next: string, max = 8): string[] {
  const clean = next.trim();
  if (!clean) return existing;
  return [clean, ...existing.filter((x) => x !== clean)].slice(0, max);
}
