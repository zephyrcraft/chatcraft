import { describe, expect, it } from 'vitest';
import { BUILT_IN_PRESETS, DEFAULT_PRESET_ID, DEFAULT_THEME_CONFIG } from '../presets';
import { buildGoogleFontImportUrl, GOOGLE_FONTS } from '../fonts';
import { createSampleMessage } from '../sampleMessages';
import { evaluateBrightReadability } from '../../lib/contrast';

describe('presets and catalogs', () => {
  it('provides 13 distinct built-in presets starting with YouTube Default and Cozy Talk', () => {
    expect(BUILT_IN_PRESETS).toHaveLength(13);
    const ids = new Set(BUILT_IN_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(13);
    expect([...ids]).toEqual([
      'youtube-default',
      'cozy-talk',
      'risograph-zine',
      'crt-terminal',
      'cyber-ticker',
      'manga-panel',
      'matcha-bento',
      'synth-cassette',
      'receipt-tape',
      'frosted-studio',
      'carbon-apex',
      'gilded-grimoire',
      'y2k-aqua',
    ]);
    const accents = new Set(BUILT_IN_PRESETS.map((p) => p.previewColors.accent.toLowerCase()));
    expect(accents.size).toBe(13);
    for (const preset of BUILT_IN_PRESETS) {
      expect(preset.config.version).toBe(1);
    }
    expect(DEFAULT_PRESET_ID).toBe(BUILT_IN_PRESETS[0].id);
    expect(DEFAULT_THEME_CONFIG).toBe(BUILT_IN_PRESETS[0].config);
    expect(DEFAULT_THEME_CONFIG.version).toBe(1);
  });

  it('builds valid Google Fonts CSS2 import URLs for catalog fonts', () => {
    expect(GOOGLE_FONTS.length).toBeGreaterThanOrEqual(8);
    expect(buildGoogleFontImportUrl('Plus Jakarta Sans')).toBe(
      'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap'
    );
  });

  it('creates sample messages for every supported YouTube chat event kind', () => {
    const kinds = ['regular', 'member', 'moderator', 'owner', 'superchat', 'supersticker', 'membership'] as const;
    for (const kind of kinds) {
      const msg = createSampleMessage(kind);
      expect(msg.id).toBeTruthy();
      expect(msg.kind).toBe(kind);
      expect(msg.authorName).toBeTruthy();
    }
  });

  it('meets WCAG AA (>= 4.5:1) text & role contrast on dark and bright gameplay for all 13 presets', () => {
    const hexToRgb = (hex: string): [number, number, number] => {
      const h = hex.replace('#', '');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    };
    const blend = (fg: [number, number, number], bg: [number, number, number], a: number): [number, number, number] => [
      Math.round(fg[0] * a + bg[0] * (1 - a)),
      Math.round(fg[1] * a + bg[1] * (1 - a)),
      Math.round(fg[2] * a + bg[2] * (1 - a)),
    ];
    const lum = ([r, g, b]: [number, number, number]) => {
      const toLin = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
    };
    const contrast = (hex: string, bgRgb: [number, number, number]) => {
      const l1 = lum(hexToRgb(hex));
      const l2 = lum(bgRgb);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };

    const darkStage: [number, number, number] = [16, 18, 22];
    const lightStage: [number, number, number] = [225, 225, 225];

    for (const preset of BUILT_IN_PRESETS) {
      const { layout, typography, avatarAndMeta, roles } = preset.config;
      const alpha = layout.containerBgOpacity / 100;
      const cardOnDark = blend(hexToRgb(layout.containerBgColor), darkStage, alpha);
      const cardOnLight = blend(hexToRgb(layout.containerBgColor), lightStage, alpha);

      const regMsgBox = preset.config.cardComposer?.regular?.elements?.message?.box;
      const hasMsgSurface = Boolean(regMsgBox?.enabled && (regMsgBox.bgOpacity ?? 100) > 0);
      const msgOnDark = hasMsgSurface
        ? blend(hexToRgb(regMsgBox!.bgColor), cardOnDark, (regMsgBox!.bgOpacity ?? 100) / 100)
        : cardOnDark;
      const msgOnLight = hasMsgSurface
        ? blend(hexToRgb(regMsgBox!.bgColor), cardOnLight, (regMsgBox!.bgOpacity ?? 100) / 100)
        : cardOnLight;

      const regTsBox = preset.config.cardComposer?.regular?.elements?.timestamp?.box;
      const hasTsSurface = Boolean(regTsBox?.enabled && (regTsBox.bgOpacity ?? 100) > 0);
      const tsOnDark = hasTsSurface
        ? blend(hexToRgb(regTsBox!.bgColor), cardOnDark, (regTsBox!.bgOpacity ?? 100) / 100)
        : cardOnDark;
      const tsOnLight = hasTsSurface
        ? blend(hexToRgb(regTsBox!.bgColor), cardOnLight, (regTsBox!.bgOpacity ?? 100) / 100)
        : cardOnLight;

      expect(typography.authorSize).toBeGreaterThanOrEqual(13);
      expect(typography.messageSize).toBeGreaterThanOrEqual(13);
      expect(typography.messageWeight).toBeGreaterThanOrEqual(500);
      expect(contrast(typography.messageColor, msgOnDark)).toBeGreaterThanOrEqual(4.5);
      if (layout.containerBgOpacity > 0 || hasMsgSurface) {
        expect(contrast(typography.messageColor, msgOnLight)).toBeGreaterThanOrEqual(4.5);
      }

      if (avatarAndMeta.showTimestamp) {
        expect(contrast(avatarAndMeta.timestampColor, tsOnDark)).toBeGreaterThanOrEqual(4.5);
        if (layout.containerBgOpacity > 0 || hasTsSurface) {
          expect(contrast(avatarAndMeta.timestampColor, tsOnLight)).toBeGreaterThanOrEqual(4.5);
        }
      }

      for (const role of Object.values(roles)) {
        if (role.usePill) {
          expect(contrast(role.authorColor, hexToRgb(role.pillBgColor))).toBeGreaterThanOrEqual(4.5);
        } else {
          expect(contrast(role.authorColor, cardOnDark)).toBeGreaterThanOrEqual(4.5);
          if (layout.containerBgOpacity > 0) {
            expect(contrast(role.authorColor, cardOnLight)).toBeGreaterThanOrEqual(4.5);
          }
        }
        if (role.tagText && role.tagTextColor && role.tagBgColor) {
          expect(contrast(role.tagTextColor, hexToRgb(role.tagBgColor))).toBeGreaterThanOrEqual(4.5);
        }
      }

      // Every non-default preset must also pass strict WCAG AA on bright scenes & per-element composer boxes
      if (preset.id !== 'youtube-default') {
        expect(evaluateBrightReadability(preset.config).readable).toBe(true);
        const composer = preset.config.cardComposer;
        if (composer) {
          for (const kind of ['regular', 'member', 'moderator', 'owner'] as const) {
            const card = composer[kind];
            if (!card) continue;
            // Verify no anchored element escapes outside its card container bounds
            for (const el of Object.values(card.elements)) {
              if (!el || el.mode !== 'anchored') continue;
              if (el.anchorX === 'left') expect(el.x).toBeGreaterThanOrEqual(0);
              if (el.anchorX === 'right') expect(el.x).toBeLessThanOrEqual(0);
              if (el.anchorY === 'top') expect(el.y).toBeGreaterThanOrEqual(0);
              if (el.anchorY === 'bottom') expect(el.y).toBeLessThanOrEqual(0);
            }
            for (const elId of ['author', 'message', 'timestamp'] as const) {
              const el = card.elements[elId];
              if (!el?.box?.enabled) continue;
              const effectiveTextColor =
                el.textColor ??
                (elId === 'message'
                  ? preset.config.typography.messageColor
                  : elId === 'timestamp'
                    ? preset.config.avatarAndMeta.timestampColor
                    : preset.config.roles[kind].authorColor);
              const boxAlpha = (el.box.bgOpacity ?? 100) / 100;
              const bgDark = blend(hexToRgb(el.box.bgColor), cardOnDark, boxAlpha);
              const bgLight = blend(hexToRgb(el.box.bgColor), cardOnLight, boxAlpha);
              expect(contrast(effectiveTextColor, bgDark)).toBeGreaterThanOrEqual(4.5);
              expect(contrast(effectiveTextColor, bgLight)).toBeGreaterThanOrEqual(4.5);
              if (el.box.useGradient && el.box.gradientColor2) {
                const bg2Dark = blend(hexToRgb(el.box.gradientColor2), cardOnDark, boxAlpha);
                const bg2Light = blend(hexToRgb(el.box.gradientColor2), cardOnLight, boxAlpha);
                expect(contrast(effectiveTextColor, bg2Dark)).toBeGreaterThanOrEqual(4.5);
                expect(contrast(effectiveTextColor, bg2Light)).toBeGreaterThanOrEqual(4.5);
              }
            }
          }
        }
      }
    }
  });
});
