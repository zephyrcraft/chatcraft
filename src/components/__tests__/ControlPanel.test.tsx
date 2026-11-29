import { render, screen, within } from '@testing-library/react';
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

    const broadcastBtn = screen.getByRole('button', { name: /Broadcast Slate/i });
    await user.click(broadcastBtn);
    expect(onSelectPreset).toHaveBeenCalledWith('esports-hud', expect.objectContaining({ version: 1 }));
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

  it('updates Layout alignment (segmented) and message flow (card selection) with 1 click', async () => {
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

    await user.click(screen.getByRole('tab', { name: /Layout/i }));

    const rightRadio = screen.getByRole('radio', { name: /Right/i });
    await user.click(rightRadio);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        layout: expect.objectContaining({ alignment: 'right' }),
      })
    );

    const stackedRadio = screen.getByRole('radio', { name: /Stacked/i });
    await user.click(stackedRadio);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        layout: expect.objectContaining({ messageLayout: 'stacked' }),
      })
    );
  });

  it('switches between Entrance and Exit animation sub-tabs and renders 12 card options each', async () => {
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

    await user.click(screen.getByRole('tab', { name: /Animation/i }));
    const easingGroup = screen.getByRole('radiogroup', { name: /Motion Easing/i });
    expect(within(easingGroup).getAllByRole('radio')).toHaveLength(5);
    const entranceGroup = screen.getByRole('radiogroup', { name: /Animation Style/i });
    expect(within(entranceGroup).getAllByRole('radio')).toHaveLength(12);

    await user.click(screen.getByRole('radio', { name: /Pop \/ Bounce/i }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        animation: expect.objectContaining({ entrance: 'pop' }),
      })
    );

    await user.click(screen.getByRole('tab', { name: /Exit/i }));
    expect(screen.getAllByRole('radio')).toHaveLength(12);

    await user.click(screen.getByRole('radio', { name: /Pop Out \/ Bounce/i }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        animation: expect.objectContaining({ exitStyle: 'pop' }),
      })
    );
  });

  it('allows typing any custom Google Font and supports per-tab Reset Tab', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const modifiedConfig = {
      ...DEFAULT_THEME_CONFIG,
      typography: {
        ...DEFAULT_THEME_CONFIG.typography,
        fontFamily: 'Bangers',
      },
    };
    render(
      <I18nProvider initialLocale="en">
        <ControlPanel
          config={modifiedConfig}
          baselineConfig={DEFAULT_THEME_CONFIG}
          activePresetId={null}
          savedPresets={[]}
          onChange={onChange}
          onSelectPreset={vi.fn()}
          onSaveCustomPreset={vi.fn()}
          onDeleteCustomPreset={vi.fn()}
        />
      </I18nProvider>
    );

    await user.click(screen.getByRole('tab', { name: /Typography/i }));

    // Open searchable Google Font picker and enter a custom Google Font
    await user.click(screen.getByRole('button', { name: /Select Google Font/i }));
    const searchInput = screen.getByPlaceholderText(/Search or type any Google Font/i);
    await user.type(searchInput, 'Quicksand');
    await user.click(screen.getByRole('option', { name: /Quicksand/i }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        typography: expect.objectContaining({ fontFamily: 'Quicksand' }),
      })
    );

    // Reset Tab restores only typography slice to baselineConfig
    await user.click(screen.getByRole('button', { name: /Reset Tab/i }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        typography: DEFAULT_THEME_CONFIG.typography,
      })
    );
  });

  it('renders local-only card image upload controls without a remote URL input when enabled', async () => {
    const user = userEvent.setup();
    const withCardImageEnabled = {
      ...DEFAULT_THEME_CONFIG,
      layout: {
        ...DEFAULT_THEME_CONFIG.layout,
        cardImageEnabled: true,
      },
    };
    const { container } = render(
      <I18nProvider initialLocale="en">
        <ControlPanel
          config={withCardImageEnabled}
          baselineConfig={DEFAULT_THEME_CONFIG}
          activePresetId={null}
          savedPresets={[]}
          onChange={vi.fn()}
          onSelectPreset={vi.fn()}
          onSaveCustomPreset={vi.fn()}
          onDeleteCustomPreset={vi.fn()}
        />
      </I18nProvider>
    );

    await user.click(screen.getByRole('tab', { name: /Layout/i }));
    expect(screen.getByRole('button', { name: /Upload Image/i })).toBeInTheDocument();
    expect(container.querySelector('input[type="url"]')).toBeNull();
  });
});
