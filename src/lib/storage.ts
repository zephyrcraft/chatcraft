import { DEFAULT_THEME_CONFIG } from '../data/presets';
import type { ChatThemeConfig } from '../types/theme';
import { isLikelyConfigObject, mergeWithDefaults } from './storage/configSanitizer';

export { isLikelyConfigObject, mergeWithDefaults } from './storage/configSanitizer';
export {
  deleteCustomPreset,
  exportAllPresetsToJson,
  exportConfigToJson,
  importAllPresetsFromJson,
  loadBuiltInOverrides,
  loadFavoritePresets,
  loadSavedPresets,
  parseImportedJson,
  renameSavedPreset,
  restoreAllBuiltInOverrides,
  restoreBuiltInOverride,
  saveBuiltInOverride,
  saveCustomPreset,
  toggleFavoritePreset,
  updateSavedPreset,
} from './storage/presetStorage';

const ACTIVE_CONFIG_KEY = 'chatcraft_active_config_v3';
const ACTIVE_PRESET_ID_KEY = 'chatcraft_active_preset_id_v1';
export const TOUR_COMPLETED_KEY = 'chatcraft_tour_completed_v1';

export function loadActivePresetId(fallback: string | null): string | null {
  try {
    const raw = localStorage.getItem(ACTIVE_PRESET_ID_KEY);
    if (raw === null) return fallback;
    if (raw === '') return null;
    return raw;
  } catch {
    return fallback;
  }
}

export function saveActivePresetId(id: string | null): void {
  try {
    localStorage.setItem(ACTIVE_PRESET_ID_KEY, id ?? '');
  } catch {
    // Ignore storage quota or private mode errors gracefully
  }
}

export function loadActiveConfig(): ChatThemeConfig {
  try {
    const raw = localStorage.getItem(ACTIVE_CONFIG_KEY);
    if (!raw) return mergeWithDefaults(DEFAULT_THEME_CONFIG);
    const parsed: unknown = JSON.parse(raw);
    if (!isLikelyConfigObject(parsed)) {
      return mergeWithDefaults(DEFAULT_THEME_CONFIG);
    }
    return mergeWithDefaults(parsed);
  } catch {
    return mergeWithDefaults(DEFAULT_THEME_CONFIG);
  }
}

export function saveActiveConfig(config: ChatThemeConfig): void {
  try {
    localStorage.setItem(ACTIVE_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota or private mode errors gracefully
  }
}

export function hasCompletedTour(): boolean {
  try {
    return localStorage.getItem(TOUR_COMPLETED_KEY) === '1';
  } catch {
    return true;
  }
}

export function markTourCompleted(): void {
  try {
    localStorage.setItem(TOUR_COMPLETED_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

export function resetTourCompleted(): void {
  try {
    localStorage.removeItem(TOUR_COMPLETED_KEY);
  } catch {
    // Ignore storage quota errors
  }
}
