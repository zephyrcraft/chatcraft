import { beforeEach, describe, expect, it } from 'vitest';
import { BUILT_IN_PRESETS, DEFAULT_THEME_CONFIG } from '../../data/presets';
import { buildShareableUrl, decodeConfigFromHash, encodeConfigToHash } from '../urlCodec';
import {
  deleteCustomPreset,
  exportAllPresetsToJson,
  exportConfigToJson,
  importAllPresetsFromJson,
  loadActiveConfig,
  loadSavedPresets,
  mergeWithDefaults,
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

  it('sanitizes untrusted color, enum, numeric, and cardImageUrl fields in imported configs', () => {
    const malicious = JSON.stringify({
      version: 1,
      layout: {
        borderColor: 'red; } body { background: url(https://evil.example/leak) } /*',
        borderStyle: 'solid; } * { display: none }',
        backdropBlur: 999999,
        cardImageEnabled: true,
        cardImageUrl: 'https://evil.example/tracker.png',
      },
      roles: {
        owner: {
          authorColor: '#fff; @import url(https://evil.example/x.css);',
        },
      },
    });
    const parsed = parseImportedJson(malicious);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.config.layout.borderColor).toBe(DEFAULT_THEME_CONFIG.layout.borderColor);
      expect(parsed.config.layout.borderStyle).toBe(DEFAULT_THEME_CONFIG.layout.borderStyle);
      expect(parsed.config.layout.backdropBlur).toBe(32);
      expect(parsed.config.layout.cardImageUrl).toBe('');
      expect(parsed.config.layout.cardImageEnabled).toBe(false);
      expect(parsed.config.roles.owner.authorColor).toBe(DEFAULT_THEME_CONFIG.roles.owner.authorColor);
    }
  });

  it('rejects oversized URL hash payloads before decoding', () => {
    const hugePayload = 'A'.repeat(70_000);
    const res = decodeConfigFromHash(`#config=${hugePayload}`);
    expect(res.ok).toBe(false);
  });

  it('preserves all extended theme fields across localStorage and URL hash round-trips while sanitizing invalid values', () => {
    const extended = {
      ...DEFAULT_THEME_CONFIG,
      layout: {
        ...DEFAULT_THEME_CONFIG.layout,
        chatDirection: 'top-down' as const,
        inlineSeparator: 'arrow' as const,
        borderRadiusStyle: 'custom' as const,
        borderRadiusCorners: { tl: 16, tr: 4, br: 12, bl: 0 },
      },
      typography: {
        ...DEFAULT_THEME_CONFIG.typography,
        authorTransform: 'uppercase' as const,
        authorItalic: true,
        messageItalic: true,
        letterSpacing: 1.5,
        authorOutlineWidth: 3,
        textGlowEnabled: true,
        textGlowBlur: 12,
        textGlowColor: '#38BDF8',
      },
      roles: {
        ...DEFAULT_THEME_CONFIG.roles,
        regular: {
          ...DEFAULT_THEME_CONFIG.roles.regular,
          hideAvatar: true,
          hideBadges: true,
        },
      },
      events: {
        ...DEFAULT_THEME_CONFIG.events,
        superChat: {
          ...DEFAULT_THEME_CONFIG.events.superChat,
          customHeaderBgColor: '#B45309',
        },
      },
      animation: {
        ...DEFAULT_THEME_CONFIG.animation,
        easing: 'bouncy' as const,
      },
    };

    saveActiveConfig(extended);
    const loaded = loadActiveConfig();
    expect(loaded.layout.chatDirection).toBe('top-down');
    expect(loaded.layout.inlineSeparator).toBe('arrow');
    expect(loaded.layout.borderRadiusStyle).toBe('custom');
    expect(loaded.layout.borderRadiusCorners).toEqual({ tl: 16, tr: 4, br: 12, bl: 0 });
    expect(loaded.typography.authorTransform).toBe('uppercase');
    expect(loaded.typography.authorItalic).toBe(true);
    expect(loaded.typography.messageItalic).toBe(true);
    expect(loaded.typography.letterSpacing).toBe(1.5);
    expect(loaded.typography.authorOutlineWidth).toBe(3);
    expect(loaded.typography.textGlowEnabled).toBe(true);
    expect(loaded.typography.textGlowBlur).toBe(12);
    expect(loaded.typography.textGlowColor).toBe('#38BDF8');
    expect(loaded.roles.regular.hideAvatar).toBe(true);
    expect(loaded.roles.regular.hideBadges).toBe(true);
    expect(loaded.events.superChat.customHeaderBgColor).toBe('#B45309');
    expect(loaded.animation.easing).toBe('bouncy');

    const decoded = decodeConfigFromHash(`#${encodeConfigToHash(extended)}`);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.config.layout.borderRadiusCorners).toEqual({ tl: 16, tr: 4, br: 12, bl: 0 });
      expect(decoded.config.typography.textGlowColor).toBe('#38BDF8');
      expect(decoded.config.events.superChat.customHeaderBgColor).toBe('#B45309');
      expect(decoded.config.animation.easing).toBe('bouncy');
    }

    const malicious = parseImportedJson(
      JSON.stringify({
        version: 1,
        layout: {
          borderRadiusStyle: 'custom',
          borderRadiusCorners: { tl: 9999, tr: -5, br: 'bad', bl: 8 },
        },
        typography: {
          authorTransform: 'uppercase; } body { display: none }',
          letterSpacing: 999,
          textGlowColor: 'red; @import url(https://evil.example/x);',
        },
        events: {
          superChat: {
            customHeaderBgColor: 'blue; } * { color: red }',
          },
        },
      })
    );
    expect(malicious.ok).toBe(true);
    if (malicious.ok) {
      expect(malicious.config.layout.borderRadiusCorners?.tl).toBe(64);
      expect(malicious.config.layout.borderRadiusCorners?.tr).toBe(0);
      expect(malicious.config.layout.borderRadiusCorners?.bl).toBe(8);
      expect(malicious.config.typography.authorTransform).toBe('none');
      expect(malicious.config.typography.letterSpacing).toBe(6);
      expect(malicious.config.typography.textGlowColor).toBeUndefined();
      expect(malicious.config.events.superChat.customHeaderBgColor).toBeUndefined();
    }
  });

  it('preserves every key of DEFAULT_THEME_CONFIG and all built-in presets through mergeWithDefaults', () => {
    const mergedDefault = mergeWithDefaults(DEFAULT_THEME_CONFIG);
    for (const section of ['layout', 'typography', 'avatarAndMeta', 'animation'] as const) {
      const mergedKeys = new Set(Object.keys(mergedDefault[section]));
      for (const key of Object.keys(DEFAULT_THEME_CONFIG[section])) {
        expect(mergedKeys.has(key)).toBe(true);
      }
    }

    for (const preset of BUILT_IN_PRESETS) {
      const merged = mergeWithDefaults(preset.config);
      for (const [k, v] of Object.entries(preset.config.layout)) {
        if (v !== undefined) {
          expect(merged.layout[k as keyof typeof merged.layout]).toEqual(v);
        }
      }
      for (const [k, v] of Object.entries(preset.config.typography)) {
        if (v !== undefined) {
          expect(merged.typography[k as keyof typeof merged.typography]).toEqual(v);
        }
      }
      for (const [k, v] of Object.entries(preset.config.animation)) {
        if (v !== undefined) {
          expect(merged.animation[k as keyof typeof merged.animation]).toEqual(v);
        }
      }
    }
  });
});
