import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_STUDIO_THEME,
  STUDIO_THEME_PRESETS,
  STUDIO_THEME_STORAGE_KEY,
  deriveStudioThemeVars,
  loadStudioTheme,
  saveStudioTheme,
} from '../studioTheme';

describe('studioTheme', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('preserves exact Onyx Mint studio tokens for the default preset', () => {
    const derived = deriveStudioThemeVars(DEFAULT_STUDIO_THEME);
    expect(derived.colorScheme).toBe('dark');
    expect(derived.vars['--color-background']).toBe('#0B0C0E');
    expect(derived.vars['--color-accent']).toBe('#5EEAD4');
    expect(derived.vars['--color-on-accent']).toBe('#0B0C0E');
  });

  it('derives light colorScheme and readable foregrounds for light backgrounds like Warm Paper', () => {
    const warmPaper = STUDIO_THEME_PRESETS.find((p) => p.id === 'warm-paper')!;
    const derived = deriveStudioThemeVars({
      presetId: warmPaper.id,
      background: warmPaper.background,
      accent: warmPaper.accent,
    });
    expect(derived.colorScheme).toBe('light');
    expect(derived.vars['--color-background']).toBe('#F3F1EC');
    expect(derived.vars['--color-foreground']).toBe('#14161A');
    expect(derived.vars['--color-on-accent']).toBe('#FFFFFF');
  });

  it('falls back safely when invalid hex values are supplied', () => {
    const derived = deriveStudioThemeVars({
      presetId: 'custom',
      background: 'not-a-hex',
      accent: 'javascript:alert(1)',
    });
    expect(derived.colorScheme).toBe('dark');
    expect(derived.vars['--color-background']).toBe(DEFAULT_STUDIO_THEME.background);
    expect(derived.vars['--color-accent']).toBe(DEFAULT_STUDIO_THEME.accent);
  });

  it('persists and loads custom studio theme from localStorage', () => {
    expect(loadStudioTheme()).toEqual(DEFAULT_STUDIO_THEME);

    saveStudioTheme({
      presetId: 'carbon-amber',
      background: '#0E0C0A',
      accent: '#F59E0B',
    });
    const loaded = loadStudioTheme();
    expect(loaded.presetId).toBe('carbon-amber');
    expect(loaded.background).toBe('#0E0C0A');
    expect(loaded.accent).toBe('#F59E0B');

    localStorage.setItem(STUDIO_THEME_STORAGE_KEY, '{corrupt json');
    expect(loadStudioTheme()).toEqual(DEFAULT_STUDIO_THEME);
  });
});
