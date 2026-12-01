import { sanitizeCssColor } from '../../lib/colorValidation';
import type {
  CardComposerCornerStyle,
  CardComposerPatternPreset,
  ChatThemeConfig,
} from '../../types/theme';

export interface CornerSurfaceLike {
  borderRadius: number;
  borderRadiusStyle?: CardComposerCornerStyle;
  borderRadiusCorners?: { tl: number; tr: number; br: number; bl: number };
}

export function buildSurfacePatternLayers(
  pattern?: CardComposerPatternPreset
): { images: string[]; sizes: string[] } {
  const images: string[] = [];
  const sizes: string[] = [];
  if (!pattern || pattern === 'none') {
    return { images, sizes };
  }
  if (pattern === 'dots') {
    images.push('radial-gradient(rgba(255, 255, 255, 0.18) 1px, transparent 1px)');
    sizes.push('8px 8px');
  } else if (pattern === 'grid') {
    images.push(
      'linear-gradient(rgba(255, 255, 255, 0.12) 1px, transparent 1px)',
      'linear-gradient(90deg, rgba(255, 255, 255, 0.12) 1px, transparent 1px)'
    );
    sizes.push('10px 10px', '10px 10px');
  } else if (pattern === 'stripes') {
    images.push(
      'repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.12) 0px, rgba(255, 255, 255, 0.12) 4px, transparent 4px, transparent 8px)'
    );
    sizes.push('auto');
  } else if (pattern === 'scanline') {
    images.push(
      'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.22) 0px, rgba(0, 0, 0, 0.22) 1px, transparent 1px, transparent 3px)'
    );
    sizes.push('auto');
  }
  return { images, sizes };
}

export function hexToRgba(hex: string, opacity: number): string {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(opacity) ? opacity : 100));
  const clean = hex.trim().replace(/^#/, '');
  let r = 0;
  let g = 0;
  let b = 0;

  if (clean.length === 3 && /^[0-9a-fA-F]{3}$/.test(clean)) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (clean.length === 6 && /^[0-9a-fA-F]{6}$/.test(clean)) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  }

  const alpha = Number((clamped / 100).toFixed(3));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function sanitizeFontFamily(raw: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9 _-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'Inter';
}

export function buildTextOutlineShadow(widthPx: number, color: string): string {
  const w = Math.max(0, Math.min(8, Number.isFinite(widthPx) ? widthPx : 0));
  if (w === 0) {
    return 'none';
  }
  const c = sanitizeCssColor(color, '#000000');
  const fmt = (n: number): string => {
    const rounded = Math.round(n * 100) / 100;
    return Object.is(rounded, -0) || rounded === 0 ? '0' : `${rounded}px`;
  };

  // Multi-ring circular sampling prevents gaps and jagged corners at >= 2px
  const rings: Array<{ r: number; steps: number }> =
    w <= 1
      ? [{ r: w, steps: 8 }]
      : w <= 2
        ? [
            { r: w, steps: 16 },
            { r: w * 0.5, steps: 8 },
          ]
        : [
            { r: w, steps: 24 },
            { r: w * 0.5, steps: 12 },
          ];

  const seen = new Set<string>();
  const shadows: string[] = [];
  for (const ring of rings) {
    for (let i = 0; i < ring.steps; i++) {
      const angle = (i * 2 * Math.PI) / ring.steps;
      const x = fmt(Math.cos(angle) * ring.r);
      const y = fmt(Math.sin(angle) * ring.r);
      const key = `${x} ${y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      shadows.push(`${x} ${y} 0 ${c}`);
    }
  }
  return shadows.join(', ');
}

export function buildTextShadow(
  typography: ChatThemeConfig['typography'],
  target: 'author' | 'message' = 'message'
): string {
  const outlineWidth =
    target === 'author'
      ? (typography.authorOutlineWidth ?? typography.textOutlineWidth)
      : typography.textOutlineWidth;
  const outline = buildTextOutlineShadow(outlineWidth, typography.textOutlineColor);
  if (!typography.textGlowEnabled) {
    return outline;
  }
  const blur = Math.max(
    1,
    Math.min(30, Number.isFinite(typography.textGlowBlur) ? (typography.textGlowBlur as number) : 8)
  );
  const glowColor = sanitizeCssColor(typography.textGlowColor, '#38BDF8');
  const glow = `0 0 ${blur}px ${glowColor}`;
  return outline !== 'none' ? `${outline}, ${glow}` : glow;
}

export function buildBoxShadow(
  preset: ChatThemeConfig['layout']['shadowPreset'],
  color: string
): string {
  const safeColor = sanitizeCssColor(color, '#000000');
  switch (preset) {
    case 'soft':
      return `0 6px 18px ${hexToRgba(safeColor, 35)}`;
    case 'hard':
      return `4px 4px 0 ${safeColor}`;
    case 'neon':
      return `0 0 12px ${hexToRgba(safeColor, 55)}, inset 0 0 8px ${hexToRgba(safeColor, 20)}`;
    case 'none':
    default:
      return 'none';
  }
}

export function avatarBorderRadius(
  shape: ChatThemeConfig['avatarAndMeta']['avatarShape']
): string {
  switch (shape) {
    case 'circle':
      return '50%';
    case 'rounded':
      return '6px';
    case 'square':
      return '0px';
  }
}

export function resolveCornerRadii(surface: CornerSurfaceLike): {
  tl: number;
  tr: number;
  br: number;
  bl: number;
} {
  const r = Math.max(0, surface.borderRadius);
  const tail = Math.min(2, r);
  switch (surface.borderRadiusStyle ?? 'uniform') {
    case 'square':
      return { tl: 0, tr: 0, br: 0, bl: 0 };
    case 'bubble-bl':
      return { tl: r, tr: r, br: r, bl: tail };
    case 'bubble-br':
      return { tl: r, tr: r, br: tail, bl: r };
    case 'bubble-tl':
      return { tl: tail, tr: r, br: r, bl: r };
    case 'diagonal':
      return { tl: r, tr: tail, br: r, bl: tail };
    case 'custom': {
      const c = surface.borderRadiusCorners;
      const clampCorner = (v: unknown) =>
        typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(64, v)) : r;
      return {
        tl: clampCorner(c?.tl),
        tr: clampCorner(c?.tr),
        br: clampCorner(c?.br),
        bl: clampCorner(c?.bl),
      };
    }
    case 'uniform':
    default:
      return { tl: r, tr: r, br: r, bl: r };
  }
}

export function buildBorderRadiusCss(surface: CornerSurfaceLike): string {
  const style = surface.borderRadiusStyle ?? 'uniform';
  if (style === 'square') {
    return '0px';
  }
  if (style === 'uniform') {
    return `${surface.borderRadius}px`;
  }
  const { tl, tr, br, bl } = resolveCornerRadii(surface);
  if (tl === tr && tr === br && br === bl) {
    return `${tl}px`;
  }
  return `${tl}px ${tr}px ${br}px ${bl}px`;
}

export function getInlineSeparatorChar(
  sep: ChatThemeConfig['layout']['inlineSeparator']
): string | null {
  switch (sep) {
    case 'colon':
      return ':';
    case 'dash':
      return '—';
    case 'arrow':
      return '›';
    case 'dot':
      return '·';
    case 'none':
    default:
      return null;
  }
}
