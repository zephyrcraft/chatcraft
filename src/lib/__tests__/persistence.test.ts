import { beforeEach, describe, expect, it } from 'vitest';
import { BUILT_IN_PRESETS, DEFAULT_THEME_CONFIG } from '../../data/presets';
import { buildShareableUrl, decodeConfigFromHash, encodeConfigToHash } from '../urlCodec';
import {
  deleteCustomPreset,
  exportAllPresetsToJson,
  exportConfigToJson,
  importAllPresetsFromJson,
  loadActiveConfig,
  loadBuiltInOverrides,
  loadSavedPresets,
  mergeWithDefaults,
  parseImportedJson,
  renameSavedPreset,
  restoreAllBuiltInOverrides,
  restoreBuiltInOverride,
  saveActiveConfig,
  saveBuiltInOverride,
  saveCustomPreset,
  updateSavedPreset,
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
    expect(loadActiveConfig()).toEqual(mergeWithDefaults(DEFAULT_THEME_CONFIG));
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

  it('persists, shares, and sanitizes cardComposer overrides across all 8 cards', () => {
    const withComposer = {
      ...DEFAULT_THEME_CONFIG,
      cardComposer: {
        regular: {
          allowOverflow: true,
          elements: {
            author: {
              mode: 'anchored' as const,
              anchorX: 'center' as const,
              anchorY: 'top' as const,
              x: 12,
              y: -8,
              rotate: -10,
              scale: 1.25,
              skewX: -6,
              skewY: 2,
              zIndex: 5,
            },
          },
        },
        gift: {
          allowOverflow: true,
          elements: {
            giftIcon: {
              mode: 'anchored' as const,
              anchorX: 'right' as const,
              anchorY: 'bottom' as const,
              x: -4,
              y: -4,
              rotate: 15,
              scale: 1.5,
              skewX: 0,
              skewY: 0,
              zIndex: 3,
            },
          },
        },
      },
    };

    saveActiveConfig(withComposer);
    const loaded = loadActiveConfig();
    expect(loaded.cardComposer?.regular?.elements.author?.anchorX).toBe('center');
    expect(loaded.cardComposer?.regular?.elements.author?.rotate).toBe(-10);
    expect(loaded.cardComposer?.gift?.elements.giftIcon?.scale).toBe(1.5);

    const decoded = decodeConfigFromHash(`#${encodeConfigToHash(withComposer)}`);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.config.cardComposer?.regular?.elements.author?.skewX).toBe(-6);
      expect(decoded.config.cardComposer?.gift?.elements.giftIcon?.zIndex).toBe(3);
    }

    // Clamps out-of-range values and drops unknown card/element keys
    const sanitized = mergeWithDefaults({
      ...DEFAULT_THEME_CONFIG,
      cardComposer: {
        regular: {
          elements: {
            author: {
              mode: 'anchored',
              anchorX: 'invalid-anchor',
              anchorY: 'top',
              x: 9999,
              y: -9999,
              rotate: 999,
              scale: 99,
              skewX: -120,
              skewY: 120,
              zIndex: 500,
            },
            unknownElement: { x: 10 },
          },
        },
        unknownCard: { elements: { author: { x: 5 } } },
      },
    });
    const author = sanitized.cardComposer?.regular?.elements.author;
    expect(author).toEqual({
      mode: 'anchored',
      anchorX: 'left',
      anchorY: 'top',
      x: 400,
      y: -400,
      rotate: 180,
      scale: 3,
      skewX: -45,
      skewY: 45,
      zIndex: 50,
    });
    expect(sanitized.cardComposer && 'unknownCard' in sanitized.cardComposer).toBe(false);

    // Sanitizes per-element box & textColor on text elements and strips them from avatar
    const boxSanitized = mergeWithDefaults({
      ...DEFAULT_THEME_CONFIG,
      cardComposer: {
        regular: {
          elements: {
            author: {
              mode: 'anchored',
              anchorX: 'left',
              anchorY: 'top',
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              skewX: 0,
              skewY: 0,
              zIndex: 2,
              textColor: '#111111',
              box: {
                enabled: true,
                bgColor: '#FFF0A8',
                bgOpacity: 250,
                paddingX: 99,
                paddingY: -5,
                borderWidth: 20,
                borderColor: '#000000',
                borderRadius: 120,
              },
            },
            avatar: {
              mode: 'anchored',
              anchorX: 'left',
              anchorY: 'top',
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              skewX: 0,
              skewY: 0,
              zIndex: 1,
              textColor: '#FF0000',
              box: {
                enabled: true,
                bgColor: '#000000',
                bgOpacity: 100,
                paddingX: 10,
                paddingY: 10,
                borderWidth: 2,
                borderColor: '#FFFFFF',
                borderRadius: 4,
              },
            },
          },
        },
      },
    });
    expect(boxSanitized.cardComposer?.regular?.elements.author?.textColor).toBe('#111111');
    expect(boxSanitized.cardComposer?.regular?.elements.author?.box).toEqual({
      enabled: true,
      bgColor: '#FFF0A8',
      bgOpacity: 100,
      paddingX: 48,
      paddingY: 0,
      borderWidth: 8,
      borderColor: '#000000',
      borderRadius: 32,
    });
    expect(boxSanitized.cardComposer?.regular?.elements.avatar?.textColor).toBeUndefined();
    expect(boxSanitized.cardComposer?.regular?.elements.avatar?.box).toBeUndefined();

    // Sanitizes opacity, textAlign, prefix/suffix, gradient, shadow, blur, and tail
    const creativeSanitized = mergeWithDefaults({
      ...DEFAULT_THEME_CONFIG,
      cardComposer: {
        regular: {
          elements: {
            message: {
              mode: 'flow',
              anchorX: 'left',
              anchorY: 'top',
              x: 0,
              y: 10,
              rotate: 0,
              scale: 1,
              skewX: 0,
              skewY: 0,
              zIndex: 2,
              opacity: 75,
              textAlign: 'center',
              prefix: '["hello-world"]',
              suffix: 'ok',
              box: {
                enabled: true,
                bgColor: '#FFFBEB',
                bgOpacity: 90,
                useGradient: true,
                gradientColor2: '#5EEAD4',
                gradientAngle: 999,
                paddingX: 12,
                paddingY: 8,
                borderWidth: 2,
                borderColor: '#000000',
                borderRadius: 12,
                borderRadiusStyle: 'diagonal',
                shadowPreset: 'hard',
                shadowColor: '#000000',
                backdropBlur: 99,
              },
            },
          },
        },
      },
    });
    const msgEl = creativeSanitized.cardComposer?.regular?.elements.message;
    expect(msgEl?.opacity).toBe(75);
    expect(msgEl?.textAlign).toBe('center');
    expect(msgEl?.prefix).toBe('[hello');
    expect(msgEl?.suffix).toBe('ok');
    expect(msgEl?.box?.gradientAngle).toBe(360);
    expect(msgEl?.box?.backdropBlur).toBe(24);
    expect(msgEl?.box?.shadowPreset).toBe('hard');
    expect(msgEl?.box?.borderRadiusStyle).toBe('diagonal');
  });

  it('updates saved presets and manages local built-in preset overrides while protecting youtube-default', () => {
    const savedList = saveCustomPreset('Late Night', DEFAULT_THEME_CONFIG);
    const created = savedList[0];
    const updatedConfig = {
      ...DEFAULT_THEME_CONFIG,
      layout: { ...DEFAULT_THEME_CONFIG.layout, borderRadiusStyle: 'square' as const, borderRadius: 0 },
    };
    const afterUpdate = updateSavedPreset(created.id, updatedConfig);
    const found = afterUpdate.find((p) => p.id === created.id);
    expect(found?.config.layout.borderRadiusStyle).toBe('square');

    const afterRename = renameSavedPreset(created.id, 'Midnight Chill');
    expect(afterRename.find((p) => p.id === created.id)?.name).toBe('Midnight Chill');

    // Protect youtube-default from local override
    const protectedOverrides = saveBuiltInOverride('youtube-default', updatedConfig);
    expect(protectedOverrides['youtube-default']).toBeUndefined();

    // Allow overriding cozy-talk locally, then restore
    const withCozyOverride = saveBuiltInOverride('cozy-talk', updatedConfig);
    expect(withCozyOverride['cozy-talk']?.layout.borderRadiusStyle).toBe('square');
    expect(loadBuiltInOverrides()['cozy-talk']?.layout.borderRadiusStyle).toBe('square');

    const afterSingleRestore = restoreBuiltInOverride('cozy-talk');
    expect(afterSingleRestore['cozy-talk']).toBeUndefined();

    saveBuiltInOverride('cozy-talk', updatedConfig);
    const afterRestoreAll = restoreAllBuiltInOverrides();
    expect(Object.keys(afterRestoreAll)).toHaveLength(0);
    expect(Object.keys(loadBuiltInOverrides())).toHaveLength(0);

    // Imported presets backup tags items with source: 'imported' and persists across reloads
    const backupJson = exportAllPresetsToJson([
      {
        id: 'imported-1',
        name: 'Shared Cozy',
        updatedAt: new Date().toISOString(),
        config: DEFAULT_THEME_CONFIG,
      },
    ]);
    const importedResult = importAllPresetsFromJson(backupJson);
    expect(importedResult.ok).toBe(true);
    if (importedResult.ok) {
      const importedItem = importedResult.presets.find((p) => p.name === 'Shared Cozy');
      expect(importedItem?.source).toBe('imported');
    }
    const reloadedSaved = loadSavedPresets();
    expect(reloadedSaved.find((p) => p.name === 'Shared Cozy')?.source).toBe('imported');

    // Also supports importing a single exported theme JSON directly into Saved Presets
    const singleJson = exportConfigToJson(DEFAULT_THEME_CONFIG, 'Solo Night Theme');
    const singleImported = importAllPresetsFromJson(singleJson, 'fallback-file');
    expect(singleImported.ok).toBe(true);
    if (singleImported.ok) {
      expect(singleImported.importedCount).toBe(1);
      const solo = singleImported.presets.find((p) => p.name === 'Solo Night Theme');
      expect(solo?.source).toBe('imported');
    }
  });

  it('keeps canonical config identical across empty-storage load, save, and reload (no false modified tabs)', () => {
    localStorage.clear();
    const firstLoad = loadActiveConfig();
    const baseline = mergeWithDefaults(DEFAULT_THEME_CONFIG);
    expect(JSON.stringify(firstLoad)).toBe(JSON.stringify(baseline));

    saveActiveConfig(firstLoad);
    const secondLoad = loadActiveConfig();
    expect(JSON.stringify(secondLoad.layout)).toBe(JSON.stringify(baseline.layout));
    expect(JSON.stringify(secondLoad.typography)).toBe(JSON.stringify(baseline.typography));
    expect(JSON.stringify(secondLoad.animation)).toBe(JSON.stringify(baseline.animation));
    expect(JSON.stringify(secondLoad)).toBe(JSON.stringify(baseline));
  });

  it('preserves valid relative attachTo fields and strips cyclic or invalid attachTo chains', () => {
    const valid = mergeWithDefaults({
      ...DEFAULT_THEME_CONFIG,
      cardComposer: {
        member: {
          elements: {
            badges: {
              mode: 'anchored',
              anchorX: 'left',
              anchorY: 'top',
              attachTo: 'author',
              attachSide: 'right',
              attachAlign: 'center',
              attachGap: 8,
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              skewX: 0,
              skewY: 0,
              zIndex: 2,
            },
          },
        },
      },
    });

    expect(valid.cardComposer?.member?.elements.badges?.attachTo).toBe('author');
    expect(valid.cardComposer?.member?.elements.badges?.attachSide).toBe('right');
    expect(valid.cardComposer?.member?.elements.badges?.attachAlign).toBe('center');
    expect(valid.cardComposer?.member?.elements.badges?.attachGap).toBe(8);

    const cyclic = mergeWithDefaults({
      ...DEFAULT_THEME_CONFIG,
      cardComposer: {
        member: {
          elements: {
            author: {
              mode: 'anchored',
              anchorX: 'left',
              anchorY: 'top',
              attachTo: 'badges',
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              skewX: 0,
              skewY: 0,
              zIndex: 1,
            },
            badges: {
              mode: 'anchored',
              anchorX: 'left',
              anchorY: 'top',
              attachTo: 'author',
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              skewX: 0,
              skewY: 0,
              zIndex: 2,
            },
          },
        },
      },
    });

    expect(cyclic.cardComposer?.member?.elements.author?.attachTo).toBeUndefined();
    expect(cyclic.cardComposer?.member?.elements.badges?.attachTo).toBeUndefined();
  });
});
