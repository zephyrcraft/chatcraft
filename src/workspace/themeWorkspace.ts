import { BUILT_IN_PRESETS, DEFAULT_PRESET_ID, DEFAULT_THEME_CONFIG } from '../data/presets';
import {
  clearComposerOverridesForTab,
  syncComposerWithEventPatch,
  syncComposerWithLayoutPatch,
  syncComposerWithRolePatch,
  syncComposerWithTypographyPatch,
} from '../engine/css/cardComposer';
import type { ExtractedPalette } from '../lib/paletteExtractor';
import {
  deleteCustomPreset,
  loadActiveConfig,
  loadActivePresetId,
  loadBuiltInOverrides,
  loadFavoritePresets,
  loadSavedPresets,
  mergeWithDefaults,
  renameSavedPreset,
  restoreAllBuiltInOverrides,
  restoreBuiltInOverride,
  saveActiveConfig,
  saveActivePresetId,
  saveBuiltInOverride,
  saveCustomPreset,
  toggleFavoritePreset,
  updateSavedPreset,
} from '../lib/storage';
import type {
  ChatAvatarAndMetaConfig,
  ChatEventsConfig,
  ChatLayoutConfig,
  ChatRolesConfig,
  ChatThemeConfig,
  ChatTypographyConfig,
  RoleStyleConfig,
  SavedPreset,
  SpecialEventConfig,
} from '../types/theme';

export interface WorkspaceStorageAdapter {
  loadActiveConfig(): ChatThemeConfig;
  saveActiveConfig(config: ChatThemeConfig): void;
  loadActivePresetId(fallback: string | null): string | null;
  saveActivePresetId(id: string | null): void;
  loadSavedPresets(): SavedPreset[];
  saveCustomPreset(name: string, config: ChatThemeConfig): SavedPreset[];
  updateSavedPreset(id: string, config: ChatThemeConfig): SavedPreset[];
  renameSavedPreset(id: string, name: string): SavedPreset[];
  deleteCustomPreset(id: string): SavedPreset[];
  loadBuiltInOverrides(): Record<string, ChatThemeConfig>;
  saveBuiltInOverride(id: string, config: ChatThemeConfig): Record<string, ChatThemeConfig>;
  restoreBuiltInOverride(id: string): Record<string, ChatThemeConfig>;
  restoreAllBuiltInOverrides(): Record<string, ChatThemeConfig>;
  loadFavoritePresets(): string[];
  toggleFavoritePreset(id: string): string[];
}

export const browserWorkspaceStorageAdapter: WorkspaceStorageAdapter = {
  loadActiveConfig,
  saveActiveConfig,
  loadActivePresetId,
  saveActivePresetId,
  loadSavedPresets,
  saveCustomPreset,
  updateSavedPreset,
  renameSavedPreset,
  deleteCustomPreset,
  loadBuiltInOverrides,
  saveBuiltInOverride,
  restoreBuiltInOverride,
  restoreAllBuiltInOverrides,
  loadFavoritePresets,
  toggleFavoritePreset,
};

export function createInMemoryWorkspaceStorageAdapter(initial?: {
  activeConfig?: ChatThemeConfig;
  activePresetId?: string | null;
  savedPresets?: SavedPreset[];
  builtInOverrides?: Record<string, ChatThemeConfig>;
  favoriteIds?: string[];
}): WorkspaceStorageAdapter {
  let activeConfig = mergeWithDefaults(initial?.activeConfig ?? DEFAULT_THEME_CONFIG);
  let activePresetId: string | null =
    initial?.activePresetId !== undefined ? initial.activePresetId : DEFAULT_PRESET_ID;
  let savedPresets: SavedPreset[] = structuredClone(initial?.savedPresets ?? []);
  let builtInOverrides: Record<string, ChatThemeConfig> = structuredClone(
    initial?.builtInOverrides ?? {}
  );
  let favoriteIds: string[] = [...(initial?.favoriteIds ?? [])];

  return {
    loadActiveConfig: () => structuredClone(activeConfig),
    saveActiveConfig: (cfg) => {
      activeConfig = structuredClone(cfg);
    },
    loadActivePresetId: (fallback) => (activePresetId === undefined ? fallback : activePresetId),
    saveActivePresetId: (id) => {
      activePresetId = id;
    },
    loadSavedPresets: () => structuredClone(savedPresets),
    saveCustomPreset: (name, cfg) => {
      const trimmed = name.trim();
      const existing = savedPresets.find((p) => p.name.toLowerCase() === trimmed.toLowerCase());
      const now = new Date().toISOString();
      if (existing) {
        savedPresets = savedPresets.map((p) =>
          p.id === existing.id ? { ...p, name: trimmed, updatedAt: now, config: structuredClone(cfg) } : p
        );
      } else {
        savedPresets = [
          {
            id: `preset-${savedPresets.length + 1}`,
            name: trimmed,
            updatedAt: now,
            config: structuredClone(cfg),
          },
          ...savedPresets,
        ];
      }
      return structuredClone(savedPresets);
    },
    updateSavedPreset: (id, cfg) => {
      savedPresets = savedPresets.map((p) =>
        p.id === id ? { ...p, updatedAt: new Date().toISOString(), config: structuredClone(cfg) } : p
      );
      return structuredClone(savedPresets);
    },
    renameSavedPreset: (id, name) => {
      savedPresets = savedPresets.map((p) =>
        p.id === id ? { ...p, name: name.trim(), updatedAt: new Date().toISOString() } : p
      );
      return structuredClone(savedPresets);
    },
    deleteCustomPreset: (id) => {
      savedPresets = savedPresets.filter((p) => p.id !== id);
      return structuredClone(savedPresets);
    },
    loadBuiltInOverrides: () => structuredClone(builtInOverrides),
    saveBuiltInOverride: (id, cfg) => {
      if (id !== 'youtube-default') {
        builtInOverrides = { ...builtInOverrides, [id]: structuredClone(cfg) };
      }
      return structuredClone(builtInOverrides);
    },
    restoreBuiltInOverride: (id) => {
      const next = { ...builtInOverrides };
      delete next[id];
      builtInOverrides = next;
      return structuredClone(builtInOverrides);
    },
    restoreAllBuiltInOverrides: () => {
      builtInOverrides = {};
      return {};
    },
    loadFavoritePresets: () => [...favoriteIds],
    toggleFavoritePreset: (id) => {
      favoriteIds = favoriteIds.includes(id)
        ? favoriteIds.filter((f) => f !== id)
        : [...favoriteIds, id];
      return [...favoriteIds];
    },
  };
}

export interface ThemeHistorySnapshot {
  config: ChatThemeConfig;
  baselineConfig: ChatThemeConfig;
  activePresetId: string | null;
  importedJsonName: string | null;
}

export interface ThemeWorkspaceState {
  config: ChatThemeConfig;
  baselineConfig: ChatThemeConfig;
  past: ThemeHistorySnapshot[];
  future: ThemeHistorySnapshot[];
  activePresetId: string | null;
  importedJsonName: string | null;
  savedPresets: SavedPreset[];
  builtInOverrides: Record<string, ChatThemeConfig>;
  favoriteIds: string[];
}

export type WorkspaceTabKey =
  | 'layout'
  | 'typography'
  | 'avatarMeta'
  | 'roles'
  | 'events'
  | 'animation'
  | 'customCss';

export interface ThemeWorkspaceStore {
  getState: () => ThemeWorkspaceState;
  subscribe: (listener: () => void) => () => void;
  commitConfig: (next: ChatThemeConfig, forceSnapshot?: boolean) => void;
  undo: () => void;
  redo: () => void;
  selectPreset: (presetId: string, presetConfig: ChatThemeConfig) => void;
  saveCustomPreset: (name: string) => void;
  updateSavedPreset: (id: string) => void;
  renameSavedPreset: (id: string, name: string) => void;
  deleteCustomPreset: (id: string) => void;
  updateBuiltInPreset: (id: string) => void;
  restoreBuiltInPreset: (id: string) => void;
  restoreAllBuiltInPresets: () => void;
  toggleFavorite: (id: string) => void;
  resetToDefault: () => void;
  applyImportedConfig: (config: ChatThemeConfig, sourceName: string | null) => void;
  setSavedPresets: (presets: SavedPreset[]) => void;
  patchLayout: (patch: Partial<ChatLayoutConfig>) => void;
  patchTypography: (patch: Partial<ChatTypographyConfig>) => void;
  patchAvatarMeta: (patch: Partial<ChatAvatarAndMetaConfig>) => void;
  patchRole: (roleKey: keyof ChatRolesConfig, patch: Partial<RoleStyleConfig>) => void;
  patchEvent: (eventKey: keyof ChatEventsConfig, patch: Partial<SpecialEventConfig>) => void;
  applyExtractedPalette: (palette: ExtractedPalette) => void;
  resetTab: (tab: WorkspaceTabKey) => void;
}

function resolveInitialWorkspaceState(adapter: WorkspaceStorageAdapter): ThemeWorkspaceState {
  const savedPresets = adapter.loadSavedPresets();
  const builtInOverrides = adapter.loadBuiltInOverrides();
  const favoriteIds = adapter.loadFavoritePresets();
  const rawStoredId = adapter.loadActivePresetId(DEFAULT_PRESET_ID);

  let activePresetId: string | null = DEFAULT_PRESET_ID;
  if (rawStoredId === null) {
    activePresetId = null;
  } else if (
    BUILT_IN_PRESETS.some((p) => p.id === rawStoredId) ||
    savedPresets.some((p) => p.id === rawStoredId)
  ) {
    activePresetId = rawStoredId;
  }

  let baselineConfig = mergeWithDefaults(DEFAULT_THEME_CONFIG);
  if (activePresetId) {
    if (builtInOverrides[activePresetId]) {
      baselineConfig = mergeWithDefaults(builtInOverrides[activePresetId]);
    } else {
      const builtIn = BUILT_IN_PRESETS.find((p) => p.id === activePresetId);
      if (builtIn) {
        baselineConfig = mergeWithDefaults(builtIn.config);
      } else {
        const saved = savedPresets.find((p) => p.id === activePresetId);
        if (saved) baselineConfig = mergeWithDefaults(saved.config);
      }
    }
  }

  return {
    config: adapter.loadActiveConfig(),
    baselineConfig,
    past: [],
    future: [],
    activePresetId,
    importedJsonName: null,
    savedPresets,
    builtInOverrides,
    favoriteIds,
  };
}

export function createThemeWorkspaceStore(
  adapter: WorkspaceStorageAdapter = browserWorkspaceStorageAdapter
): ThemeWorkspaceStore {
  let state = resolveInitialWorkspaceState(adapter);
  let lastHistoryPush = 0;
  const listeners = new Set<() => void>();

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const setState = (next: ThemeWorkspaceState) => {
    state = next;
    emit();
  };

  const captureSnapshot = (s: ThemeWorkspaceState): ThemeHistorySnapshot => ({
    config: structuredClone(s.config),
    baselineConfig: structuredClone(s.baselineConfig),
    activePresetId: s.activePresetId,
    importedJsonName: s.importedJsonName,
  });

  const resolveRestoredPresetId = (
    id: string | null,
    savedPresets: SavedPreset[]
  ): string | null => {
    if (id === null) return null;
    if (
      BUILT_IN_PRESETS.some((p) => p.id === id) ||
      savedPresets.some((p) => p.id === id)
    ) {
      return id;
    }
    return null;
  };

  const commitConfig = (next: ChatThemeConfig, forceSnapshot = false) => {
    const now = Date.now();
    const shouldPush = forceSnapshot || now - lastHistoryPush > 350;
    let nextPast = state.past;
    let nextFuture = state.future;
    if (shouldPush) {
      lastHistoryPush = now;
      nextPast = [...state.past.slice(-39), captureSnapshot(state)];
      nextFuture = [];
    }
    setState({
      ...state,
      config: next,
      past: nextPast,
      future: nextFuture,
    });
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    commitConfig,
    undo: () => {
      if (state.past.length === 0) return;
      const previous = state.past[state.past.length - 1];
      const restoredPresetId = resolveRestoredPresetId(previous.activePresetId, state.savedPresets);
      adapter.saveActivePresetId(restoredPresetId);
      setState({
        ...state,
        past: state.past.slice(0, -1),
        future: [captureSnapshot(state), ...state.future.slice(0, 39)],
        config: previous.config,
        baselineConfig: previous.baselineConfig,
        activePresetId: restoredPresetId,
        importedJsonName: previous.importedJsonName,
      });
    },
    redo: () => {
      if (state.future.length === 0) return;
      const next = state.future[0];
      const restoredPresetId = resolveRestoredPresetId(next.activePresetId, state.savedPresets);
      adapter.saveActivePresetId(restoredPresetId);
      setState({
        ...state,
        future: state.future.slice(1),
        past: [...state.past.slice(-39), captureSnapshot(state)],
        config: next.config,
        baselineConfig: next.baselineConfig,
        activePresetId: restoredPresetId,
        importedJsonName: next.importedJsonName,
      });
    },
    selectPreset: (presetId, presetConfig) => {
      const normalized = mergeWithDefaults(presetConfig);
      adapter.saveActivePresetId(presetId);
      const now = Date.now();
      lastHistoryPush = now;
      setState({
        ...state,
        config: normalized,
        baselineConfig: structuredClone(normalized),
        past: [...state.past.slice(-39), captureSnapshot(state)],
        future: [],
        activePresetId: presetId,
        importedJsonName: null,
      });
    },
    saveCustomPreset: (name) => {
      const updated = adapter.saveCustomPreset(name, state.config);
      const saved = updated.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
      const nextId = saved ? saved.id : state.activePresetId;
      adapter.saveActivePresetId(nextId);
      setState({
        ...state,
        savedPresets: updated,
        activePresetId: nextId,
        importedJsonName: null,
        baselineConfig: structuredClone(state.config),
      });
    },
    updateSavedPreset: (id) => {
      const updated = adapter.updateSavedPreset(id, state.config);
      setState({
        ...state,
        savedPresets: updated,
        baselineConfig: structuredClone(state.config),
      });
    },
    renameSavedPreset: (id, name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const updated = adapter.renameSavedPreset(id, trimmed);
      setState({
        ...state,
        savedPresets: updated,
      });
    },
    deleteCustomPreset: (id) => {
      const updated = adapter.deleteCustomPreset(id);
      const nextActiveId = state.activePresetId === id ? null : state.activePresetId;
      if (nextActiveId !== state.activePresetId) {
        adapter.saveActivePresetId(nextActiveId);
      }
      setState({
        ...state,
        savedPresets: updated,
        activePresetId: nextActiveId,
      });
    },
    updateBuiltInPreset: (id) => {
      if (id === 'youtube-default') return;
      const nextOverrides = adapter.saveBuiltInOverride(id, state.config);
      setState({
        ...state,
        builtInOverrides: nextOverrides,
        baselineConfig: structuredClone(state.config),
      });
    },
    restoreBuiltInPreset: (id) => {
      const nextOverrides = adapter.restoreBuiltInOverride(id);
      if (state.activePresetId === id) {
        const original = BUILT_IN_PRESETS.find((p) => p.id === id);
        if (original) {
          const normalized = mergeWithDefaults(original.config);
          commitConfig(normalized, true);
          setState({
            ...state,
            builtInOverrides: nextOverrides,
            baselineConfig: structuredClone(normalized),
          });
          return;
        }
      }
      setState({
        ...state,
        builtInOverrides: nextOverrides,
      });
    },
    restoreAllBuiltInPresets: () => {
      const hadActiveOverride = Boolean(
        state.activePresetId && state.builtInOverrides[state.activePresetId]
      );
      const nextOverrides = adapter.restoreAllBuiltInOverrides();
      if (hadActiveOverride && state.activePresetId) {
        const original = BUILT_IN_PRESETS.find((p) => p.id === state.activePresetId);
        if (original) {
          const normalized = mergeWithDefaults(original.config);
          commitConfig(normalized, true);
          setState({
            ...state,
            builtInOverrides: nextOverrides,
            baselineConfig: structuredClone(normalized),
          });
          return;
        }
      }
      setState({
        ...state,
        builtInOverrides: nextOverrides,
      });
    },
    toggleFavorite: (id) => {
      const nextFavs = adapter.toggleFavoritePreset(id);
      setState({
        ...state,
        favoriteIds: nextFavs,
      });
    },
    resetToDefault: () => {
      const normalized = mergeWithDefaults(DEFAULT_THEME_CONFIG);
      adapter.saveActivePresetId(DEFAULT_PRESET_ID);
      lastHistoryPush = Date.now();
      setState({
        ...state,
        config: normalized,
        baselineConfig: structuredClone(normalized),
        past: [...state.past.slice(-39), captureSnapshot(state)],
        future: [],
        activePresetId: DEFAULT_PRESET_ID,
        importedJsonName: null,
      });
    },
    applyImportedConfig: (incoming, sourceName) => {
      const normalized = mergeWithDefaults(incoming);
      adapter.saveActivePresetId(null);
      lastHistoryPush = Date.now();
      setState({
        ...state,
        config: normalized,
        past: [...state.past.slice(-39), captureSnapshot(state)],
        future: [],
        activePresetId: null,
        importedJsonName: sourceName,
      });
    },
    setSavedPresets: (presets) => {
      setState({
        ...state,
        savedPresets: presets,
      });
    },
    patchLayout: (patch) => {
      commitConfig({
        ...state.config,
        layout: { ...state.config.layout, ...patch },
        cardComposer: syncComposerWithLayoutPatch(state.config.cardComposer, patch),
      });
    },
    patchTypography: (patch) => {
      commitConfig({
        ...state.config,
        typography: { ...state.config.typography, ...patch },
        cardComposer: syncComposerWithTypographyPatch(state.config.cardComposer, patch),
      });
    },
    patchAvatarMeta: (patch) => {
      commitConfig({
        ...state.config,
        avatarAndMeta: { ...state.config.avatarAndMeta, ...patch },
      });
    },
    patchRole: (roleKey, patch) => {
      commitConfig({
        ...state.config,
        roles: {
          ...state.config.roles,
          [roleKey]: { ...state.config.roles[roleKey], ...patch },
        },
        cardComposer: syncComposerWithRolePatch(state.config.cardComposer, roleKey, patch),
      });
    },
    patchEvent: (eventKey, patch) => {
      commitConfig({
        ...state.config,
        events: {
          ...state.config.events,
          [eventKey]: { ...state.config.events[eventKey], ...patch },
        },
        cardComposer: syncComposerWithEventPatch(state.config.cardComposer, eventKey, patch),
      });
    },
    applyExtractedPalette: (palette) => {
      const layoutPatch: Partial<ChatLayoutConfig> = {
        containerBgColor: palette.cardBg,
        containerBgOpacity: Math.max(88, state.config.layout.containerBgOpacity),
        useGradientBg: false,
        paletteCycleEnabled: false,
        borderWidth: Math.max(1, state.config.layout.borderWidth),
        borderColor: palette.borderColor,
        accentBorderLeftWidth: Math.max(3, state.config.layout.accentBorderLeftWidth),
        accentBorderLeftColor: palette.accentColor,
        accentBorderRightColor: palette.accentColor,
        shadowColor: palette.accentColor,
      };
      commitConfig(
        {
          ...state.config,
          layout: { ...state.config.layout, ...layoutPatch },
          typography: { ...state.config.typography, messageColor: palette.textColor },
          roles: {
            ...state.config.roles,
            regular: {
              ...state.config.roles.regular,
              authorColor: palette.accentColor,
              useCardHighlight: false,
            },
            member: {
              ...state.config.roles.member,
              authorColor: palette.accentColor,
              pillBgColor: palette.borderColor,
              useCardHighlight: false,
            },
          },
          cardComposer: syncComposerWithLayoutPatch(state.config.cardComposer, layoutPatch),
        },
        true
      );
    },
    resetTab: (tab) => {
      const base = state.baselineConfig;
      const cur = state.config;
      switch (tab) {
        case 'layout':
          commitConfig(
            {
              ...cur,
              layout: structuredClone(base.layout),
              cardComposer: clearComposerOverridesForTab(cur.cardComposer, 'layout'),
            },
            true
          );
          break;
        case 'typography':
          commitConfig(
            {
              ...cur,
              typography: structuredClone(base.typography),
              cardComposer: clearComposerOverridesForTab(cur.cardComposer, 'typography'),
            },
            true
          );
          break;
        case 'avatarMeta':
          commitConfig({ ...cur, avatarAndMeta: structuredClone(base.avatarAndMeta) }, true);
          break;
        case 'roles':
          commitConfig({ ...cur, roles: structuredClone(base.roles) }, true);
          break;
        case 'events':
          commitConfig({ ...cur, events: structuredClone(base.events) }, true);
          break;
        case 'animation':
          commitConfig({ ...cur, animation: structuredClone(base.animation) }, true);
          break;
        case 'customCss':
          commitConfig({ ...cur, customCss: base.customCss }, true);
          break;
      }
    },
  };
}
