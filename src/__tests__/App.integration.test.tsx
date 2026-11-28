import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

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
    expect(screen.getByTestId('css-output-code').textContent).toContain('backdrop-filter');
  });

  it('toggles language between EN and ID and opens/closes OBS Setup Guide modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    const langBtn = screen.getByRole('button', { name: /Switch language|Ganti bahasa/i });
    const beforeText = langBtn.textContent;
    await user.click(langBtn);
    expect(langBtn.textContent).not.toBe(beforeText);

    await user.click(screen.getByRole('button', { name: /OBS Guide|Panduan OBS/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const closeButtons = screen.getAllByRole('button', { name: /Close|Tutup/i });
    await user.click(closeButtons[0]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
