import { describe, expect, it } from 'vitest';
import { BUILT_IN_PRESETS, DEFAULT_PRESET_ID, DEFAULT_THEME_CONFIG } from '../presets';
import { buildGoogleFontImportUrl, GOOGLE_FONTS } from '../fonts';
import { createSampleMessage } from '../sampleMessages';

describe('presets and catalogs', () => {
  it('provides exactly 16 built-in presets (12 standard + 4 vertical 9:16) with YouTube Default as #1', () => {
    expect(BUILT_IN_PRESETS).toHaveLength(16);
    const ids = new Set(BUILT_IN_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(16);
    expect([...ids]).toEqual([
      'youtube-default',
      'retro-terminal',
      'minimalist-accent',
      'esports-hud',
      'ticker-bar',
      'glassmorphism',
      'clean-transparent',
      'soft-bubble',
      'velvet-dusk',
      'cozy-cafe',
      'paper-sticker',
      'sakura-kawaii',
      'vertical-shorts-pop',
      'vertical-glass-pill',
      'vertical-arcade-neon',
      'vertical-clean-daylight',
    ]);
    const accents = new Set(BUILT_IN_PRESETS.map((p) => p.previewColors.accent.toLowerCase()));
    expect(accents.size).toBe(16);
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

  it('meets WCAG AA (>= 4.5:1) text & role contrast on dark and bright gameplay for all 12 presets', () => {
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

      expect(typography.authorSize).toBeGreaterThanOrEqual(13);
      expect(typography.messageSize).toBeGreaterThanOrEqual(13);
      expect(typography.messageWeight).toBeGreaterThanOrEqual(500);
      expect(contrast(typography.messageColor, cardOnDark)).toBeGreaterThanOrEqual(4.5);
      if (layout.containerBgOpacity > 0) {
        expect(contrast(typography.messageColor, cardOnLight)).toBeGreaterThanOrEqual(4.5);
      }

      if (avatarAndMeta.showTimestamp) {
        expect(contrast(avatarAndMeta.timestampColor, cardOnDark)).toBeGreaterThanOrEqual(4.5);
        if (layout.containerBgOpacity > 0) {
          expect(contrast(avatarAndMeta.timestampColor, cardOnLight)).toBeGreaterThanOrEqual(4.5);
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
      }
    }
  });
});
