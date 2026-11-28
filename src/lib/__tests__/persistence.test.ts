import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_THEME_CONFIG } from '../../data/presets';
import { buildShareableUrl, decodeConfigFromHash, encodeConfigToHash } from '../urlCodec';
import {
  deleteCustomPreset,
  exportAllPresetsToJson,
  exportConfigToJson,
  importAllPresetsFromJson,
  loadActiveConfig,
  loadSavedPresets,
  parseImportedJson,
  saveActiveConfig,
  saveCustomPreset,
} from '../storage';

describe('urlCodec and storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('round-trips UTF-8 and emoji characters in customCss through URL hash safely', () => {
    const config = {
      ...DEFAULT_THEME_CONFIG,
      customCss: '/* Halo Streamer 🎮🔥 */\n#message { color: #ff00ff; }',
    };
    const hash = encodeConfigToHash(config);
    expect(hash.startsWith('config=')).toBe(true);
    const decoded = decodeConfigFromHash(`#${hash}`);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.config.customCss).toBe(config.customCss);
    }
    expect(buildShareableUrl(config, 'https://chatcraft.app/')).toContain('#config=');
  });

  it('returns structured error for malformed or truncated URL hash without throwing', () => {
    const res = decodeConfigFromHash('#config=%%%invalid-base64!!!');
    expect(res.ok).toBe(false);
  });

  it('exports and imports JSON config, merging partial fields safely and rejecting invalid JSON', () => {
    const json = exportConfigToJson(DEFAULT_THEME_CONFIG, 'My Stream');
    const parsed = parseImportedJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.name).toBe('My Stream');
      expect(parsed.config.version).toBe(1);
    }
    expect(parseImportedJson('{bad json').ok).toBe(false);
    expect(parseImportedJson('{"notAConfig": true}').ok).toBe(false);
  });

  it('persists active config and custom presets in localStorage and recovers from corrupted storage', () => {
    saveActiveConfig({ ...DEFAULT_THEME_CONFIG, customCss: '/* saved */' });
    expect(loadActiveConfig().customCss).toBe('/* saved */');

    const afterSave = saveCustomPreset('Valorant Overlay', DEFAULT_THEME_CONFIG);
    expect(afterSave).toHaveLength(1);
    expect(loadSavedPresets()[0].name).toBe('Valorant Overlay');

    const afterDelete = deleteCustomPreset(afterSave[0].id);
    expect(afterDelete).toHaveLength(0);

    localStorage.setItem('chatcraft_active_config_v3', '{corrupt');
    expect(loadActiveConfig()).toEqual(DEFAULT_THEME_CONFIG);
  });

  it('exports and imports all saved presets as a backup bundle', () => {
    saveCustomPreset('Preset A', DEFAULT_THEME_CONFIG);
    const saved = saveCustomPreset('Preset B', { ...DEFAULT_THEME_CONFIG, customCss: '/* B */' });
    const backup = exportAllPresetsToJson(saved);
    localStorage.clear();
    expect(loadSavedPresets()).toHaveLength(0);

    const restored = importAllPresetsFromJson(backup);
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.importedCount).toBe(2);
      expect(restored.presets).toHaveLength(2);
    }
    expect(loadSavedPresets()).toHaveLength(2);
  });
});
