import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { DEFAULT_THEME_CONFIG } from '../data/presets';
import { TOUR_COMPLETED_KEY } from '../lib/storage';
import { encodeConfigToHash } from '../lib/urlCodec';

describe('ChatCraft App integration', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(TOUR_COMPLETED_KEY, '1');
    window.location.hash = '';
  });

  it('starts with collapsed CSS rail, copies CSS via HeaderBar CTA, and updates expanded CSS on preset switch', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<App />);

    expect(screen.getByText('ChatCraft')).toBeInTheDocument();
    expect(screen.queryByTestId('css-output-code')).not.toBeInTheDocument();

    const copyButtons = screen.getAllByRole('button', { name: /^Copy CSS$|^Salin CSS$/i });
    await user.click(copyButtons[0]);
    expect(writeText).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /^Expand CSS Panel$|^Buka Panel CSS$/i }));
    await user.click(screen.getByRole('button', { name: /Cozy Talk/i }));
    await waitFor(() => {
      expect(screen.getByTestId('css-output-code').textContent).toContain('backdrop-filter: blur(10px)');
    });
  });

  it('toggles language between EN and ID and opens/closes OBS Setup Guide modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    const langBtn = screen.getByRole('button', { name: /Switch language|Ganti bahasa/i });
    const beforeText = langBtn.textContent;
    await user.click(langBtn);
    expect(langBtn.textContent).not.toBe(beforeText);

    await user.click(screen.getByRole('button', { name: /OBS Guide|Panduan OBS/i }));
    expect(await screen.findByRole('dialog', {}, { timeout: 4000 })).toBeInTheDocument();
    const closeButtons = screen.getAllByRole('button', { name: /Close|Tutup/i });
    await user.click(closeButtons[0]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens Command Palette with Ctrl+K, searches bilingually, and jumps to target tab', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.keyboard('{Control>}k{/Control}');
    const searchInput = await screen.findByRole('textbox', { name: /Search settings/i }, { timeout: 4000 });
    expect(searchInput).toBeInTheDocument();

    // Bilingual search: Indonesian word "bayangan" finds "Drop Shadow" (Layout tab)
    await user.type(searchInput, 'bayangan');
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('textbox', { name: /Search settings/i })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Layout/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('requires explicit confirmation before applying a shared theme URL and allows stripping customCss', async () => {
    const user = userEvent.setup();
    const sharedConfig = {
      ...DEFAULT_THEME_CONFIG,
      layout: { ...DEFAULT_THEME_CONFIG.layout, borderRadius: 24 },
      customCss: '/* untrusted */ body { background: red; }',
    };
    window.location.hash = `#${encodeConfigToHash(sharedConfig)}`;

    render(<App />);

    // Banner appears and untrusted CSS is NOT applied or saved yet
    expect(screen.getByTestId('shared-theme-banner')).toBeInTheDocument();
    expect(localStorage.getItem('chatcraft_active_config_v3')).toBeNull();

    await user.click(screen.getByRole('button', { name: /^Expand CSS Panel$|^Buka Panel CSS$/i }));
    expect(screen.getByTestId('css-output-code').textContent).not.toContain('/* untrusted */');

    // Apply without Custom CSS strips untrusted customCss while applying layout changes
    await user.click(screen.getByRole('button', { name: /Apply Without Custom CSS/i }));
    expect(screen.queryByTestId('shared-theme-banner')).not.toBeInTheDocument();
    await waitFor(() => {
      const css = screen.getByTestId('css-output-code').textContent;
      expect(css).toContain('border-radius: 24px !important;');
      expect(css).not.toContain('/* untrusted */');
    });
  });

  it('toggles language with Alt+L and handles Ctrl+Z undo after preset switch without stale closures', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /^Expand CSS Panel$|^Buka Panel CSS$/i }));

    const langBtn = screen.getByRole('button', { name: /Switch language|Ganti bahasa/i });
    const initialLang = langBtn.textContent;
    await user.keyboard('{Alt>}l{/Alt}');
    expect(langBtn.textContent).not.toBe(initialLang);

    await user.click(screen.getByRole('button', { name: /Cozy Talk/i }));
    await waitFor(() => {
      expect(screen.getByTestId('css-output-code').textContent).toContain('backdrop-filter: blur(10px)');
    });
    await user.keyboard('{Control>}z{/Control}');
    await waitFor(() => {
      expect(screen.getByTestId('css-output-code').textContent).not.toContain('backdrop-filter: blur(10px)');
    });
    await user.keyboard('{Control>}y{/Control}');
    await waitFor(() => {
      expect(screen.getByTestId('css-output-code').textContent).toContain('backdrop-filter: blur(10px)');
    });
  });

  it('auto-opens Welcome Tour on first visit, persists dismissal, and replays via HeaderBar', async () => {
    const user = userEvent.setup();
    localStorage.removeItem(TOUR_COMPLETED_KEY);

    render(<App />);

    const tour = await screen.findByTestId('onboarding-tour', {}, { timeout: 2000 });
    expect(tour).toHaveAttribute('data-tour-step', 'welcome');

    await user.click(screen.getByRole('button', { name: /Skip|Lewati/i }));
    expect(screen.queryByTestId('onboarding-tour')).not.toBeInTheDocument();
    expect(localStorage.getItem(TOUR_COMPLETED_KEY)).toBe('1');

    await user.click(screen.getByRole('button', { name: /Quick Tour|Tur Singkat/i }));
    const replayed = await screen.findByTestId('onboarding-tour', {}, { timeout: 2000 });
    expect(replayed).toHaveAttribute('data-tour-step', 'control-panel');
  });

  it('opens LLM.txt modal, bridges to Import modal, routes pasted JSON with customCss through the safety banner, and strips CSS when chosen', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /LLM\.txt/i }));
    expect(await screen.findByRole('dialog', {}, { timeout: 4000 })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Open Import|Buka Impor/i }));
    const pasteBox = await screen.findByLabelText(/^Import$|^Impor$/i, {}, { timeout: 4000 });
    await user.click(pasteBox);
    await user.paste(
      '```json\n{"name":"AI Matcha","config":{"layout":{"borderRadius":22},"customCss":"/* ai-css */ body { color: lime; }"}}\n```'
    );

    await user.click(screen.getByRole('button', { name: /Apply Theme|Terapkan Tema/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('shared-theme-banner')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Expand CSS Panel$|^Buka Panel CSS$/i }));
    expect(screen.getByTestId('css-output-code').textContent).not.toContain('/* ai-css */');

    await user.click(screen.getByRole('button', { name: /Apply Without Custom CSS|Terapkan Tanpa Custom CSS/i }));
    expect(screen.queryByTestId('shared-theme-banner')).not.toBeInTheDocument();
    await waitFor(() => {
      const css = screen.getByTestId('css-output-code').textContent;
      expect(css).toContain('border-radius: 22px !important;');
      expect(css).not.toContain('/* ai-css */');
    });
  });

  it('persists AI preset when Save as Preset with customCss is confirmed via safety banner, and closes active tour when AI modal opens', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open Quick Tour first, then trigger LLM.txt via Alt+A -> tour should close
    await user.click(screen.getByRole('button', { name: /Quick Tour|Tur Singkat/i }));
    expect(await screen.findByTestId('onboarding-tour', {}, { timeout: 2000 })).toBeInTheDocument();

    await user.keyboard('{Alt>}a{/Alt}');
    expect(await screen.findByRole('dialog', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.queryByTestId('onboarding-tour')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Open Import|Buka Impor/i }));
    const pasteBox = await screen.findByLabelText(/^Import$|^Impor$/i, {}, { timeout: 4000 });
    await user.click(pasteBox);
    await user.paste(
      '{"name":"Saved AI Preset","config":{"layout":{"borderRadius":18},"customCss":"/* custom */"}}'
    );
    await user.click(screen.getByRole('button', { name: /Save as Preset|Simpan sebagai Preset/i }));

    expect(screen.getByTestId('shared-theme-banner')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Apply Without Custom CSS|Terapkan Tanpa Custom CSS/i }));
    expect(screen.queryByTestId('shared-theme-banner')).not.toBeInTheDocument();

    // Switch to Saved sub-tab and confirm preset was persisted
    await user.click(screen.getByRole('tab', { name: /Saved|Tersimpan/i }));
    expect(screen.getAllByText('Saved AI Preset').length).toBeGreaterThanOrEqual(1);
  });
});
