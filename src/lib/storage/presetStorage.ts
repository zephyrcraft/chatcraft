import type { ChatThemeConfig, SavedPreset } from '../../types/theme';
import { isLikelyConfigObject, isRecord, mergeWithDefaults } from './configSanitizer';

const SAVED_PRESETS_KEY = 'chatcraft_saved_presets';
const BUILT_IN_OVERRIDES_KEY = 'chatcraft_builtin_preset_overrides_v1';
const MAX_JSON_IMPORT_CHARS = 2 * 1024 * 1024; // 2 MB cap for JSON imports
const MAX_IMPORTED_PRESETS = 100;
export function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(SAVED_PRESETS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => isRecord(item) && typeof item.id === 'string' && typeof item.name === 'string')
      .map((item) => ({
        id: item.id as string,
        name: item.name as string,
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
        ...(item.source === 'imported' ? { source: 'imported' as const } : {}),
        config: mergeWithDefaults(item.config),
      }));
  } catch {
    return [];
  }
}

export function saveCustomPreset(name: string, config: ChatThemeConfig): SavedPreset[] {
  const trimmed = name.trim().slice(0, 80) || 'Untitled Preset';
  const existing = loadSavedPresets();
  const matchIdx = existing.findIndex((p) => p.name.toLowerCase() === trimmed.toLowerCase());
  const entry: SavedPreset = {
    id: matchIdx >= 0 ? existing[matchIdx].id : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed,
    updatedAt: new Date().toISOString(),
    config: mergeWithDefaults(config),
  };

  const next =
    matchIdx >= 0
      ? existing.map((item, idx) => (idx === matchIdx ? entry : item))
      : [entry, ...existing];

  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function deleteCustomPreset(id: string): SavedPreset[] {
  const next = loadSavedPresets().filter((p) => p.id !== id);
  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function exportAllPresetsToJson(presets: SavedPreset[]): string {
  return JSON.stringify(
    {
      app: 'ChatCraft',
      type: 'presets-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      presets,
    },
    null,
    2
  );
}

export function importAllPresetsFromJson(
  raw: string,
  fallbackName?: string
): { ok: true; presets: SavedPreset[]; importedCount: number } | { ok: false; error: string } {
  if (raw.length > MAX_JSON_IMPORT_CHARS) {
    return { ok: false, error: 'Backup file exceeds maximum allowed size.' };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    const list = Array.isArray(parsed)
      ? parsed
      : isRecord(parsed) && Array.isArray(parsed.presets)
        ? parsed.presets
        : null;

    let incoming: SavedPreset[] = [];

    if (list) {
      incoming = list
        .filter(
          (item): item is Record<string, unknown> =>
            isRecord(item) && typeof item.name === 'string' && isLikelyConfigObject(item.config)
        )
        .slice(0, MAX_IMPORTED_PRESETS)
        .map((item) => ({
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.slice(0, 80)
              : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: (item.name as string).trim().slice(0, 80) || 'Imported Preset',
          updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt.slice(0, 40) : new Date().toISOString(),
          source: 'imported' as const,
          config: mergeWithDefaults(item.config),
        }));
    } else if (isRecord(parsed)) {
      const candidate = isRecord(parsed.config) ? parsed.config : parsed;
      if (isLikelyConfigObject(candidate)) {
        const rawName =
          typeof parsed.name === 'string' && parsed.name.trim()
            ? parsed.name.trim()
            : fallbackName?.trim() || 'Imported Preset';
        incoming = [
          {
            id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: rawName.slice(0, 80),
            updatedAt: new Date().toISOString(),
            source: 'imported' as const,
            config: mergeWithDefaults(candidate),
          },
        ];
      } else {
        return { ok: false, error: 'Backup file does not contain valid preset or theme data.' };
      }
    } else {
      return { ok: false, error: 'Backup file does not contain a presets array.' };
    }

    if (incoming.length === 0) {
      return { ok: false, error: 'No valid presets found in backup file.' };
    }

    const existing = loadSavedPresets();
    const byName = new Map<string, SavedPreset>();
    for (const p of existing) {
      byName.set(p.name.toLowerCase(), p);
    }
    for (const p of incoming) {
      byName.set(p.name.toLowerCase(), p);
    }
    const merged = Array.from(byName.values());
    try {
      localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage quota errors
    }
    return { ok: true, presets: merged, importedCount: incoming.length };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }
}

export function exportConfigToJson(config: ChatThemeConfig, name?: string): string {
  const payload = {
    app: 'ChatCraft',
    version: 1,
    name: name?.trim() || 'ChatCraft Theme',
    exportedAt: new Date().toISOString(),
    config,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedJson(
  raw: string
): { ok: true; config: ChatThemeConfig; name?: string } | { ok: false; error: string } {
  if (raw.length > MAX_JSON_IMPORT_CHARS) {
    return { ok: false, error: 'Imported JSON file exceeds maximum allowed size.' };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return { ok: false, error: 'JSON root must be an object.' };
    }

    const candidate = isRecord(parsed.config) ? parsed.config : parsed;
    if (!isLikelyConfigObject(candidate)) {
      return { ok: false, error: 'Missing required ChatCraft theme configuration fields.' };
    }

    return {
      ok: true,
      config: mergeWithDefaults(candidate),
      name: typeof parsed.name === 'string' ? parsed.name : undefined,
    };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }
}

export function updateSavedPreset(id: string, config: ChatThemeConfig): SavedPreset[] {
  const existing = loadSavedPresets();
  const next = existing.map((item) =>
    item.id === id ? { ...item, updatedAt: new Date().toISOString(), config: mergeWithDefaults(config) } : item
  );
  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function renameSavedPreset(id: string, newName: string): SavedPreset[] {
  const trimmed = newName.trim().slice(0, 80);
  const existing = loadSavedPresets();
  if (!trimmed) return existing;
  const next = existing.map((item) =>
    item.id === id ? { ...item, name: trimmed, updatedAt: new Date().toISOString() } : item
  );
  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function loadBuiltInOverrides(): Record<string, ChatThemeConfig> {
  try {
    const raw = localStorage.getItem(BUILT_IN_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return {};
    const result: Record<string, ChatThemeConfig> = {};
    for (const [id, cfg] of Object.entries(parsed)) {
      if (id === 'youtube-default') continue;
      if (isLikelyConfigObject(cfg)) {
        result[id] = mergeWithDefaults(cfg);
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveBuiltInOverride(
  presetId: string,
  config: ChatThemeConfig
): Record<string, ChatThemeConfig> {
  const existing = loadBuiltInOverrides();
  if (presetId === 'youtube-default') return existing;
  const next: Record<string, ChatThemeConfig> = {
    ...existing,
    [presetId]: mergeWithDefaults(config),
  };
  try {
    localStorage.setItem(BUILT_IN_OVERRIDES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function restoreBuiltInOverride(presetId: string): Record<string, ChatThemeConfig> {
  const existing = loadBuiltInOverrides();
  if (!(presetId in existing)) return existing;
  const next = { ...existing };
  delete next[presetId];
  try {
    if (Object.keys(next).length === 0) {
      localStorage.removeItem(BUILT_IN_OVERRIDES_KEY);
    } else {
      localStorage.setItem(BUILT_IN_OVERRIDES_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function restoreAllBuiltInOverrides(): Record<string, ChatThemeConfig> {
  try {
    localStorage.removeItem(BUILT_IN_OVERRIDES_KEY);
  } catch {
    // Ignore storage quota errors
  }
  return {};
}

const FAVORITE_PRESETS_KEY = 'chatcraft-favorite-presets-v1';

export function loadFavoritePresets(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITE_PRESETS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
  } catch {
    return [];
  }
}

export function toggleFavoritePreset(presetId: string): string[] {
  const existing = loadFavoritePresets();
  const next = existing.includes(presetId)
    ? existing.filter((id) => id !== presetId)
    : [...existing, presetId];
  try {
    localStorage.setItem(FAVORITE_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

