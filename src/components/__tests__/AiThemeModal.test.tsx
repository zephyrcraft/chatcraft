import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME_CONFIG } from '../../data/presets';
import { I18nProvider } from '../../i18n/I18nContext';
import * as browserActions from '../../lib/browserActions';
import { AiThemeModal } from '../AiThemeModal';

describe('AiThemeModal', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('copies prompt with optional brief and current theme when toggled, and links to /llms.txt', async () => {
    const copySpy = vi.spyOn(browserActions, 'copyTextToClipboard').mockResolvedValue(true);
    const onPromptCopied = vi.fn();

    render(
      <I18nProvider>
        <AiThemeModal
          open
          currentConfig={DEFAULT_THEME_CONFIG}
          currentPresetName="YouTube Default"
          onClose={vi.fn()}
          onPromptCopied={onPromptCopied}
        />
      </I18nProvider>
    );

    const link = screen.getByRole('link', { name: /llms\.txt/i });
    expect(link).toHaveAttribute('href', '/llms.txt');
    expect(link).toHaveAttribute('target', '_blank');

    const briefInput = screen.getByLabelText(/describe your theme/i);
    fireEvent.change(briefInput, { target: { value: 'Pastel matcha VTuber chat' } });

    const includeCheckbox = screen.getByRole('checkbox');
    fireEvent.click(includeCheckbox);

    fireEvent.click(screen.getByRole('button', { name: /copy ai prompt/i }));

    await waitFor(() => {
      expect(copySpy).toHaveBeenCalledTimes(1);
    });
    const copiedText = copySpy.mock.calls[0][0];
    expect(copiedText).toContain('# ChatCraft');
    expect(copiedText).toContain('Pastel matcha VTuber chat');
    expect(copiedText).toContain('"YouTube Default"');
    expect(onPromptCopied).toHaveBeenCalledTimes(1);
  });

  it('sets closedby="any", fills brief from starter chip, renders AI quick links, and bridges to Import', () => {
    const onClose = vi.fn();
    const onOpenImport = vi.fn();

    const { container } = render(
      <I18nProvider>
        <AiThemeModal
          open
          currentConfig={DEFAULT_THEME_CONFIG}
          onClose={onClose}
          onOpenImport={onOpenImport}
        />
      </I18nProvider>
    );

    expect(container.querySelector('dialog')).toHaveAttribute('closedby', 'any');

    fireEvent.click(screen.getByRole('button', { name: /Cozy Lo-Fi/i }));
    const briefInput = screen.getByLabelText(/describe your theme/i) as HTMLTextAreaElement;
    expect(briefInput.value).toMatch(/lo-fi/i);

    expect(screen.getByRole('link', { name: /ChatGPT/i })).toHaveAttribute('href', 'https://chatgpt.com/');
    expect(screen.getByRole('link', { name: /Claude/i })).toHaveAttribute('href', 'https://claude.ai/');
    expect(screen.getByRole('link', { name: /Gemini/i })).toHaveAttribute('href', 'https://gemini.google.com/');

    fireEvent.click(screen.getByRole('button', { name: /open import/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOpenImport).toHaveBeenCalledTimes(1);
  });
});
