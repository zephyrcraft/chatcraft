import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME_CONFIG } from '../../data/presets';
import { alphaBlend, contrastRatio, evaluateBrightReadability, parseHexRgb } from '../contrast';

describe('WCAG 2.1 contrast and bright-screen readability', () => {
  it('computes expected contrast ratios for black/white and alpha-blended backgrounds', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 1);
    expect(contrastRatio([255, 255, 255], [255, 255, 255])).toBeCloseTo(1, 2);
    expect(parseHexRgb('#fff')).toEqual([255, 255, 255]);
    expect(alphaBlend([0, 0, 0], [255, 255, 255], 0.5)).toEqual([128, 128, 128]);
  });

  it('flags white text on transparent background without outline as unreadable on bright screens', () => {
    const res = evaluateBrightReadability({
      ...DEFAULT_THEME_CONFIG,
      layout: { ...DEFAULT_THEME_CONFIG.layout, containerBgOpacity: 0 },
      typography: { ...DEFAULT_THEME_CONFIG.typography, messageColor: '#FFFFFF', textOutlineWidth: 0 },
    });
    expect(res.readable).toBe(false);
    expect(res.ratio).toBe(1);
  });

  it('marks black text on transparent background as readable on bright screens', () => {
    const res = evaluateBrightReadability({
      ...DEFAULT_THEME_CONFIG,
      layout: { ...DEFAULT_THEME_CONFIG.layout, containerBgOpacity: 0 },
      typography: { ...DEFAULT_THEME_CONFIG.typography, messageColor: '#111111', textOutlineWidth: 0 },
    });
    expect(res.readable).toBe(true);
    expect(res.ratio).toBeGreaterThan(15);
  });

  it('marks white text with dark text outline as readable via outline protection', () => {
    const res = evaluateBrightReadability({
      ...DEFAULT_THEME_CONFIG,
      layout: { ...DEFAULT_THEME_CONFIG.layout, containerBgOpacity: 0 },
      typography: {
        ...DEFAULT_THEME_CONFIG.typography,
        messageColor: '#FFFFFF',
        textOutlineWidth: 2,
        textOutlineColor: '#000000',
      },
    });
    expect(res.readable).toBe(true);
    expect(res.protectedByOutline).toBe(true);
  });
});
