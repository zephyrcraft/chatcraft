import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME_CONFIG } from '../../data/presets';
import { I18nProvider } from '../../i18n/I18nContext';
import * as browserActions from '../../lib/browserActions';
import { exportAllPresetsToJson } from '../../lib/storage';
import { ImportExportModal } from '../ImportExportModal';

describe('ImportExportModal', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('switches to Export tab, copies current theme JSON, and triggers download callbacks', async () => {
    const copySpy = vi.spyOn(browserActions, 'copyTextToClipboard').mockResolvedValue(true);
    const onExportCurrentJson = vi.fn();
    const onExportAllPresets = vi.fn();

    render(
      <I18nProvider>
        <ImportExportModal
          open
          currentConfig={DEFAULT_THEME_CONFIG}
          currentPresetName="Cozy Talk"
          savedPresets={[
            {
              id: 'p1',
              name: 'My Preset',
              updatedAt: '2026-01-01T00:00:00.000Z',
              config: DEFAULT_THEME_CONFIG,
            },
          ]}
          onClose={vi.fn()}
          onExportCurrentJson={onExportCurrentJson}
          onExportAllPresets={onExportAllPresets}
          onApplyTheme={vi.fn()}
          onSaveAsPreset={vi.fn()}
          onImportPresetsRaw={vi.fn(() => true)}
        />
      </I18nProvider>
    );

    fireEvent.click(screen.getByRole('tab', { name: /export/i }));

    fireEvent.click(screen.getByRole('button', { name: /copy json/i }));
    await waitFor(() => expect(copySpy).toHaveBeenCalledTimes(1));
    expect(copySpy.mock.calls[0][0]).toContain('"Cozy Talk"');

    fireEvent.click(screen.getByRole('button', { name: /download \.json/i }));
    expect(onExportCurrentJson).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /download backup/i }));
    expect(onExportAllPresets).toHaveBeenCalledTimes(1);
  });

  it('auto-detects a single pasted theme, shows unknown-key warnings, and applies it', () => {
    const onApplyTheme = vi.fn();
    const onClose = vi.fn();

    render(
      <I18nProvider>
        <ImportExportModal
          open
          currentConfig={DEFAULT_THEME_CONFIG}
          savedPresets={[]}
          onClose={onClose}
          onExportCurrentJson={vi.fn()}
          onExportAllPresets={vi.fn()}
          onApplyTheme={onApplyTheme}
          onSaveAsPreset={vi.fn()}
          onImportPresetsRaw={vi.fn(() => true)}
        />
      </I18nProvider>
    );

    const textarea = screen.getByLabelText(/^import$/i);
    fireEvent.change(textarea, {
      target: {
        value:
          '```json\n{"name":"Glacier","config":{"layout":{"borderRadius":16},"extraFoo":true}}\n```',
      },
    });

    expect(screen.getByTestId('io-theme-preview-badge').textContent).toContain('Glacier');
    expect(screen.getByText(/Ignored unknown keys: extraFoo/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /apply theme/i }));
    expect(onApplyTheme).toHaveBeenCalledTimes(1);
    expect(onApplyTheme.mock.calls[0][0].layout.borderRadius).toBe(16);
    expect(onApplyTheme.mock.calls[0][1]).toBe('Glacier');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows inline error with Copy Fix Prompt on invalid JSON', async () => {
    const copySpy = vi.spyOn(browserActions, 'copyTextToClipboard').mockResolvedValue(true);
    const onFixPromptCopied = vi.fn();

    render(
      <I18nProvider>
        <ImportExportModal
          open
          currentConfig={DEFAULT_THEME_CONFIG}
          savedPresets={[]}
          onClose={vi.fn()}
          onExportCurrentJson={vi.fn()}
          onExportAllPresets={vi.fn()}
          onFixPromptCopied={onFixPromptCopied}
          onApplyTheme={vi.fn()}
          onSaveAsPreset={vi.fn()}
          onImportPresetsRaw={vi.fn(() => true)}
        />
      </I18nProvider>
    );

    const textarea = screen.getByLabelText(/^import$/i);
    fireEvent.change(textarea, { target: { value: '{"layout": {"borderRadius": 12,}}' } });

    expect(screen.getByRole('alert').textContent).toMatch(/invalid json/i);
    fireEvent.click(screen.getByRole('button', { name: /copy fix prompt/i }));

    await waitFor(() => expect(copySpy).toHaveBeenCalledTimes(1));
    expect(copySpy.mock.calls[0][0]).toContain('Invalid JSON syntax');
    expect(onFixPromptCopied).toHaveBeenCalledTimes(1);
  });

  it('auto-detects a multi-preset backup JSON and imports presets', () => {
    const onImportPresetsRaw = vi.fn(() => true);
    const onClose = vi.fn();
    const backupJson = exportAllPresetsToJson([
      {
        id: 'p1',
        name: 'Alpha',
        updatedAt: '2026-01-01T00:00:00.000Z',
        config: DEFAULT_THEME_CONFIG,
      },
      {
        id: 'p2',
        name: 'Beta',
        updatedAt: '2026-01-01T00:00:00.000Z',
        config: DEFAULT_THEME_CONFIG,
      },
    ]);

    render(
      <I18nProvider>
        <ImportExportModal
          open
          currentConfig={DEFAULT_THEME_CONFIG}
          savedPresets={[]}
          onClose={onClose}
          onExportCurrentJson={vi.fn()}
          onExportAllPresets={vi.fn()}
          onApplyTheme={vi.fn()}
          onSaveAsPreset={vi.fn()}
          onImportPresetsRaw={onImportPresetsRaw}
        />
      </I18nProvider>
    );

    const textarea = screen.getByLabelText(/^import$/i);
    fireEvent.change(textarea, { target: { value: backupJson } });

    expect(screen.getByText(/backup with 2 presets ready/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /import 2 presets/i }));
    expect(onImportPresetsRaw).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
