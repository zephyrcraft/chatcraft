import type { ChatThemeConfig } from '../types/theme';

export type RgbTuple = [number, number, number];

export function parseHexRgb(hex: string): RgbTuple | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

export function alphaBlend(fg: RgbTuple, bg: RgbTuple, alpha: number): RgbTuple {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(fg[0] * a + bg[0] * (1 - a)),
    Math.round(fg[1] * a + bg[1] * (1 - a)),
    Math.round(fg[2] * a + bg[2] * (1 - a)),
  ];
}

export function relativeLuminance([r, g, b]: RgbTuple): number {
  const toLinear = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(a: RgbTuple, b: RgbTuple): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export interface ReadabilityResult {
  readable: boolean;
  ratio: number;
  threshold: number;
  protectedByOutline: boolean;
}

const BRIGHT_SCREEN_RGB: RgbTuple = [255, 255, 255];

/**
 * Evaluates whether chat message text remains readable over a bright (#FFFFFF) scene
 * using WCAG 2.1 contrast ratio with alpha compositing and text-outline protection.
 */
export function evaluateBrightReadability(config: ChatThemeConfig): ReadabilityResult {
  const msgEl = config.cardComposer?.regular?.elements.message;
  const effectiveSize = msgEl?.fontSize ?? config.typography.messageSize;
  const effectiveWeight = msgEl?.fontWeight ?? config.typography.messageWeight;
  const threshold = effectiveSize >= 18 && effectiveWeight >= 700 ? 3.0 : 4.5;

  const cardRgb = parseHexRgb(config.layout.containerBgColor) ?? [15, 15, 15];
  const msgRgb =
    parseHexRgb(msgEl?.textColor ?? config.typography.messageColor) ?? [255, 255, 255];
  const cardAlpha = (config.layout.containerBgOpacity ?? 0) / 100;

  let effectiveBg = alphaBlend(cardRgb, BRIGHT_SCREEN_RGB, cardAlpha);
  if (msgEl?.box?.enabled) {
    const boxRgb = parseHexRgb(msgEl.box.bgColor) ?? [15, 15, 15];
    const boxAlpha = (msgEl.box.bgOpacity ?? 100) / 100;
    effectiveBg = alphaBlend(boxRgb, effectiveBg, boxAlpha);
  }

  const directRatio = contrastRatio(msgRgb, effectiveBg);

  if (directRatio >= threshold) {
    return {
      readable: true,
      ratio: Math.round(directRatio * 10) / 10,
      threshold,
      protectedByOutline: false,
    };
  }

  // If a text outline/stroke is enabled, check whether it separates text from the bright scene
  const outlineWidth = msgEl?.textOutlineWidth ?? config.typography.textOutlineWidth;
  if (outlineWidth >= 1) {
    const outlineRgb =
      parseHexRgb(msgEl?.textOutlineColor ?? config.typography.textOutlineColor) ?? [0, 0, 0];
    const textVsOutline = contrastRatio(msgRgb, outlineRgb);
    const outlineVsBg = contrastRatio(outlineRgb, effectiveBg);
    if (textVsOutline >= 3.0 && outlineVsBg >= 3.0) {
      return {
        readable: true,
        ratio: Math.round(Math.min(textVsOutline, outlineVsBg) * 10) / 10,
        threshold,
        protectedByOutline: true,
      };
    }
  }

  return {
    readable: false,
    ratio: Math.round(directRatio * 10) / 10,
    threshold,
    protectedByOutline: false,
  };
}
