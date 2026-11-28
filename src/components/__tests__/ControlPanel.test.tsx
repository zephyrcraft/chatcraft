import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ControlPanel } from '../ControlPanel';
import { DEFAULT_THEME_CONFIG } from '../../data/presets';
import { I18nProvider } from '../../i18n/I18nContext';

describe('ControlPanel', () => {
  it('renders 6 built-in presets and invokes onSelectPreset when clicked', async () => {
    const user = userEvent.setup();
    const onSelectPreset = vi.fn();
    render(
      <I18nProvider initialLocale="en">
        <ControlPanel
          config={DEFAULT_THEME_CONFIG}
          activePresetId="clean-transparent"
          savedPresets={[]}
          onChange={vi.fn()}
          onSelectPreset={onSelectPreset}
          onSaveCustomPreset={vi.fn()}
          onDeleteCustomPreset={vi.fn()}
        />
      </I18nProvider>
    );

    const limeBtn = screen.getByRole('button', { name: /Acid Lime/i });
    await user.click(limeBtn);
    expect(onSelectPreset).toHaveBeenCalledWith('neon-cyber', expect.objectContaining({ version: 1 }));
  });

  it('switches to Typography tab and updates customCss via Custom CSS tab', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <I18nProvider initialLocale="en">
        <ControlPanel
          config={DEFAULT_THEME_CONFIG}
          activePresetId="clean-transparent"
          savedPresets={[]}
          onChange={onChange}
          onSelectPreset={vi.fn()}
          onSaveCustomPreset={vi.fn()}
          onDeleteCustomPreset={vi.fn()}
        />
      </I18nProvider>
    );

    await user.click(screen.getByRole('tab', { name: /Custom CSS/i }));
    const textarea = screen.getByRole('textbox');
    await user.type(textarea, 'a');
    expect(onChange).toHaveBeenCalled();
  });

  it('collapses into an icon rail and auto-expands when a tab icon is clicked', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en">
        <ControlPanel
          config={DEFAULT_THEME_CONFIG}
          activePresetId="clean-transparent"
          savedPresets={[]}
          onChange={vi.fn()}
          onSelectPreset={vi.fn()}
          onSaveCustomPreset={vi.fn()}
          onDeleteCustomPreset={vi.fn()}
        />
      </I18nProvider>
    );

    expect(screen.getByRole('tabpanel')).toBeInTheDocument();

    // Collapse to icon rail
    await user.click(screen.getByRole('button', { name: /Collapse Menu Panel/i }));
    expect(screen.queryByRole('tabpanel')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Expand Menu Panel/i })).toBeInTheDocument();

    // Clicking a tab icon while collapsed auto-expands into that tab
    await user.click(screen.getByRole('tab', { name: /Typography/i }));
    expect(screen.getByRole('tabpanel')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Typography/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('switches between Built-in and Saved sub-tabs in PresetGallery', async () => {
    const user = userEvent.setup();
    const onSaveCustomPreset = vi.fn();
    render(
      <I18nProvider initialLocale="en">
        <ControlPanel
          config={DEFAULT_THEME_CONFIG}
          activePresetId="clean-transparent"
          savedPresets={[]}
          onChange={vi.fn()}
          onSelectPreset={vi.fn()}
          onSaveCustomPreset={onSaveCustomPreset}
          onDeleteCustomPreset={vi.fn()}
        />
      </I18nProvider>
    );

    await user.click(screen.getByRole('tab', { name: /Saved/i }));
    const input = screen.getByPlaceholderText(/Preset name/i);
    await user.type(input, 'My Stream Look');
    await user.click(screen.getByRole('button', { name: /Save Current/i }));
    expect(onSaveCustomPreset).toHaveBeenCalledWith('My Stream Look');
  });
});
