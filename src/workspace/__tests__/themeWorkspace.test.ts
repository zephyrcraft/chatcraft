import { describe, expect, it } from 'vitest';
import { BUILT_IN_PRESETS } from '../../data/presets';
import {
  createInMemoryWorkspaceStorageAdapter,
  createThemeWorkspaceStore,
} from '../themeWorkspace';

describe('Theme Workspace headless store', () => {
  it('hydrates active preset, persists changes, and supports undo/redo via in-memory adapter', () => {
    const adapter = createInMemoryWorkspaceStorageAdapter();
    const store = createThemeWorkspaceStore(adapter);

    const cozy = BUILT_IN_PRESETS.find((p) => p.id === 'cozy-talk')!;
    store.selectPreset(cozy.id, cozy.config);

    expect(store.getState().activePresetId).toBe('cozy-talk');
    expect(adapter.loadActivePresetId(null)).toBe('cozy-talk');
    expect(store.getState().past.length).toBe(1);

    store.patchLayout({ borderRadius: 22 });
    expect(store.getState().config.layout.borderRadius).toBe(22);

    store.undo();
    expect(store.getState().config.layout.borderRadius).toBe(cozy.config.layout.borderRadius);

    store.redo();
    expect(store.getState().config.layout.borderRadius).toBe(22);
  });

  it('manages custom presets, built-in overrides, favorites, and extracted palettes headlessly', () => {
    const adapter = createInMemoryWorkspaceStorageAdapter();
    const store = createThemeWorkspaceStore(adapter);

    store.applyExtractedPalette({
      cardBg: '#161B26',
      borderColor: '#3B82F6',
      accentColor: '#60A5FA',
      textColor: '#F4F4F5',
    });
    expect(store.getState().config.layout.containerBgColor).toBe('#161B26');
    expect(store.getState().config.layout.containerBgOpacity).toBeGreaterThanOrEqual(88);

    store.saveCustomPreset('Night Stream');
    expect(store.getState().savedPresets).toHaveLength(1);
    const savedId = store.getState().savedPresets[0].id;
    expect(store.getState().activePresetId).toBe(savedId);

    store.renameSavedPreset(savedId, 'Neon Night');
    expect(store.getState().savedPresets[0].name).toBe('Neon Night');

    store.toggleFavorite('cozy-talk');
    expect(store.getState().favoriteIds).toContain('cozy-talk');

    store.deleteCustomPreset(savedId);
    expect(store.getState().savedPresets).toHaveLength(0);
    expect(store.getState().activePresetId).toBeNull();
  });
});
