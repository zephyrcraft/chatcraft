export type StudioThemePresetId =
  | 'onyx-mint'
  | 'carbon-amber'
  | 'midnight-sky'
  | 'velvet-rose'
  | 'forest-lime'
  | 'warm-paper'
  | 'custom';

export interface StudioThemeConfig {
  presetId: StudioThemePresetId;
  background: string;
  accent: string;
}

export interface StudioThemePreset {
  id: Exclude<StudioThemePresetId, 'custom'>;
  name: string;
  background: string;
  accent: string;
}

export const STUDIO_THEME_STORAGE_KEY = 'chatcraft-studio-theme-v1';

export const STUDIO_THEME_PRESETS: StudioThemePreset[] = [
  { id: 'onyx-mint', name: 'Onyx Mint', background: '#0B0C0E', accent: '#5EEAD4' },
  { id: 'carbon-amber', name: 'Carbon Amber', background: '#0E0C0A', accent: '#F59E0B' },
  { id: 'midnight-sky', name: 'Midnight Sky', background: '#090D16', accent: '#38BDF8' },
  { id: 'velvet-rose', name: 'Velvet Rose', background: '#110C13', accent: '#F472B6' },
  { id: 'forest-lime', name: 'Forest Lime', background: '#0A0E0C', accent: '#A3E635' },
  { id: 'warm-paper', name: 'Warm Paper', background: '#F3F1EC', accent: '#0D9488' },
];

export const DEFAULT_STUDIO_THEME: StudioThemeConfig = {
  presetId: 'onyx-mint',
  background: '#0B0C0E',
  accent: '#5EEAD4',
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function sanitizeHex(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = Number.parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function mixHex(baseHex: string, targetHex: string, ratio: number): string {
  const [r1, g1, b1] = hexToRgb(baseHex);
  const [r2, g2, b2] = hexToRgb(targetHex);
  return rgbToHex(r1 + (r2 - r1) * ratio, g1 + (g2 - g1) * ratio, b1 + (b2 - b1) * ratio);
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function deriveStudioThemeVars(config: StudioThemeConfig): {
  colorScheme: 'dark' | 'light';
  vars: Record<string, string>;
} {
  const bg = sanitizeHex(config.background, DEFAULT_STUDIO_THEME.background);
  const accent = sanitizeHex(config.accent, DEFAULT_STUDIO_THEME.accent);

  // Preserve exact default Onyx Mint studio tokens when unchanged
  if (bg === '#0B0C0E' && accent === '#5EEAD4') {
    return {
      colorScheme: 'dark',
      vars: {
        '--color-primary': '#181A1F',
        '--color-on-primary': '#F3F4F6',
        '--color-secondary': '#EAE7DF',
        '--color-on-secondary': '#0B0C0E',
        '--color-secondary-subtle': 'rgba(234, 231, 223, 0.11)',
        '--color-accent': '#5EEAD4',
        '--color-on-accent': '#0B0C0E',
        '--color-accent-subtle': 'rgba(94, 234, 212, 0.14)',
        '--color-background': '#0B0C0E',
        '--color-foreground': '#F3F4F6',
        '--color-card': '#111316',
        '--color-card-foreground': '#F3F4F6',
        '--color-muted': '#1A1D22',
        '--color-muted-foreground': '#8E95A2',
        '--color-border': '#22262D',
        '--color-ring': '#5EEAD4',
        '--color-input-bg': '#0D0F12',
        '--color-code-bg': '#08090B',
      },
    };
  }

  const bgLum = relativeLuminance(bg);
  const accentLum = relativeLuminance(accent);
  const isLight = bgLum > 0.42;
  const [ar, ag, ab] = hexToRgb(accent);

  const card = isLight ? mixHex(bg, '#FFFFFF', 0.55) : mixHex(bg, '#FFFFFF', 0.045);
  const muted = isLight ? mixHex(bg, '#000000', 0.06) : mixHex(bg, '#FFFFFF', 0.085);
  const inputBg = isLight ? '#FFFFFF' : mixHex(bg, '#000000', 0.22);
  const codeBg = isLight ? mixHex(bg, '#000000', 0.05) : mixHex(bg, '#000000', 0.35);
  const border = isLight ? mixHex(bg, '#000000', 0.16) : mixHex(bg, '#FFFFFF', 0.12);
  const primary = isLight ? mixHex(bg, '#000000', 0.08) : mixHex(bg, '#FFFFFF', 0.07);

  const foreground = isLight ? '#14161A' : '#F3F4F6';
  const mutedForeground = isLight ? '#555C68' : '#949BA8';
  const secondary = isLight ? '#181A1F' : '#EAE7DF';
  const onSecondary = isLight ? '#F8F7F4' : '#0B0C0E';
  const secondarySubtle = isLight ? 'rgba(24, 26, 31, 0.08)' : 'rgba(234, 231, 223, 0.11)';
  const onAccent = accentLum > 0.36 ? '#0B0C0E' : '#FFFFFF';
  const accentSubtle = `rgba(${ar}, ${ag}, ${ab}, ${isLight ? 0.14 : 0.15})`;

  return {
    colorScheme: isLight ? 'light' : 'dark',
    vars: {
      '--color-primary': primary,
      '--color-on-primary': foreground,
      '--color-secondary': secondary,
      '--color-on-secondary': onSecondary,
      '--color-secondary-subtle': secondarySubtle,
      '--color-accent': accent,
      '--color-on-accent': onAccent,
      '--color-accent-subtle': accentSubtle,
      '--color-background': bg,
      '--color-foreground': foreground,
      '--color-card': card,
      '--color-card-foreground': foreground,
      '--color-muted': muted,
      '--color-muted-foreground': mutedForeground,
      '--color-border': border,
      '--color-ring': accent,
      '--color-input-bg': inputBg,
      '--color-code-bg': codeBg,
    },
  };
}

export function applyStudioTheme(config: StudioThemeConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { colorScheme, vars } = deriveStudioThemeVars(config);
  root.style.colorScheme = colorScheme;
  for (const [key, val] of Object.entries(vars)) {
    root.style.setProperty(key, val);
  }
}

export function loadStudioTheme(): StudioThemeConfig {
  if (typeof window === 'undefined') return DEFAULT_STUDIO_THEME;
  try {
    const raw = window.localStorage.getItem(STUDIO_THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_STUDIO_THEME;
    const parsed = JSON.parse(raw) as Partial<StudioThemeConfig>;
    const background = sanitizeHex(parsed.background, DEFAULT_STUDIO_THEME.background);
    const accent = sanitizeHex(parsed.accent, DEFAULT_STUDIO_THEME.accent);
    const validPresetIds = new Set<StudioThemePresetId>([
      ...STUDIO_THEME_PRESETS.map((p) => p.id),
      'custom',
    ]);
    const presetId: StudioThemePresetId =
      parsed.presetId && validPresetIds.has(parsed.presetId) ? parsed.presetId : 'custom';
    return { presetId, background, accent };
  } catch {
    return DEFAULT_STUDIO_THEME;
  }
}

export function saveStudioTheme(config: StudioThemeConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STUDIO_THEME_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}
