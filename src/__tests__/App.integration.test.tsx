import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { DEFAULT_THEME_CONFIG } from '../data/presets';
import { encodeConfigToHash } from '../lib/urlCodec';

describe('ChatCraft App integration', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
  });

  it('switches presets and updates generated CSS output live', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('ChatCraft')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Frosted Smoke/i }));
    await waitFor(() => {
      expect(screen.getByTestId('css-output-code').textContent).toContain('backdrop-filter: blur(12px)');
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
    expect(screen.getByTestId('css-output-code').textContent).not.toContain('/* untrusted */');
    expect(localStorage.getItem('chatcraft_active_config_v3')).toBeNull();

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

    const langBtn = screen.getByRole('button', { name: /Switch language|Ganti bahasa/i });
    const initialLang = langBtn.textContent;
    await user.keyboard('{Alt>}l{/Alt}');
    expect(langBtn.textContent).not.toBe(initialLang);

    await user.click(screen.getByRole('button', { name: /Frosted Smoke/i }));
    await waitFor(() => {
      expect(screen.getByTestId('css-output-code').textContent).toContain('backdrop-filter: blur(12px)');
    });
    await user.keyboard('{Control>}z{/Control}');
    await waitFor(() => {
      expect(screen.getByTestId('css-output-code').textContent).not.toContain('backdrop-filter: blur(12px)');
    });
    await user.keyboard('{Control>}y{/Control}');
    await waitFor(() => {
      expect(screen.getByTestId('css-output-code').textContent).toContain('backdrop-filter: blur(12px)');
    });
  });
});
