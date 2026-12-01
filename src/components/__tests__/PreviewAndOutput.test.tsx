import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME_CONFIG } from '../../data/presets';
import { generateYouTubeChatCss } from '../../engine/cssGenerator';
import { ControlPanel, type ControlTabId } from '../ControlPanel';
import { CssOutputPanel } from '../CssOutputPanel';
import { LivePreviewPanel } from '../preview/LivePreviewPanel';
import { I18nProvider } from '../../i18n/I18nContext';
import type { CardComposerElementId, PreviewMessageKind } from '../../types/theme';

describe('LivePreviewPanel and CssOutputPanel', () => {
  it('starts collapsed as a smart icon rail and expands to display generated CSS', async () => {
    const user = userEvent.setup();

    render(
      <I18nProvider initialLocale="en">
        <CssOutputPanel
          css="body { background: transparent !important; }"
          onDownloadSuccess={vi.fn()}
        />
      </I18nProvider>
    );

    expect(screen.queryByTestId('css-output-code')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Expand CSS Panel$/i }));
    expect(screen.getByText(/background: transparent !important;/i)).toBeInTheDocument();
  });

  it('supports quick actions while collapsed, auto-expands on code icon click, and collapses back', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en">
        <CssOutputPanel
          css={'body {\n  background: transparent;\n}'}
          onDownloadSuccess={vi.fn()}
        />
      </I18nProvider>
    );

    expect(screen.queryByTestId('css-output-code')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download \.css/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pretty/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /GitHub Repository/i })).toBeInTheDocument();

    // Toggle minify while collapsed
    await user.click(screen.getByRole('button', { name: /Pretty/i }));
    expect(screen.getByRole('button', { name: /Minified/i })).toHaveAttribute('aria-pressed', 'true');

    // Auto-expand via Code2 icon button (minified output = top watermark + body + bottom watermark = 3 lines)
    await user.click(screen.getByRole('button', { name: /Expand CSS Panel \(3 lines\)/i }));
    expect(screen.getByTestId('css-output-code')).toBeInTheDocument();

    // Collapse back to rail
    await user.click(screen.getByRole('button', { name: /Collapse CSS Panel/i }));
    expect(screen.queryByTestId('css-output-code')).not.toBeInTheDocument();
  });

  it('renders LivePreviewPanel with backdrop switcher, auto-stream toggle, and manual event trigger buttons', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en">
        <LivePreviewPanel css="yt-live-chat-renderer { color: #fff; }" />
      </I18nProvider>
    );

    expect(screen.getByTitle('ChatCraft OBS Live Preview')).toBeInTheDocument();
    const autoBtn = screen.getByRole('button', { name: /^Auto$/i });
    await user.click(autoBtn);
    expect(screen.getByRole('button', { name: /2x/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Raid$/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Canvas Navigation Controls')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '100%' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Zoom in/i }));
    expect(screen.getByRole('button', { name: '110%' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Zoom out/i }));
    expect(screen.getByRole('button', { name: '100%' })).toBeInTheDocument();

    const panBtn = screen.getByRole('button', { name: /Toggle pan mode/i });
    expect(panBtn).toHaveAttribute('aria-pressed', 'false');
    await user.click(panBtn);
    expect(panBtn).toHaveAttribute('aria-pressed', 'true');
    await user.click(panBtn);
    expect(panBtn).toHaveAttribute('aria-pressed', 'false');

    expect(screen.getByRole('button', { name: /Super Chat/i })).toBeInTheDocument();
  });

  it('opens Split View automatically on Component tab, edits 8 cards in sidebar inspector, copies layout, and exits on tab switch', async () => {
    const user = userEvent.setup();
    let latestConfig = structuredClone(DEFAULT_THEME_CONFIG);

    const Harness: React.FC = () => {
      const [cfg, setCfg] = React.useState(latestConfig);
      const [activeTab, setActiveTab] = React.useState<ControlTabId>('presets');
      const [activeCard, setActiveCard] = React.useState<PreviewMessageKind>('regular');
      const [selectedEl, setSelectedEl] = React.useState<CardComposerElementId | null>(null);
      latestConfig = cfg;
      const css = React.useMemo(() => generateYouTubeChatCss(cfg), [cfg]);
      return (
        <I18nProvider initialLocale="en">
          <ControlPanel
            config={cfg}
            activePresetId={null}
            savedPresets={[]}
            onChange={setCfg}
            onSelectPreset={(_id, next) => setCfg(next)}
            onSaveCustomPreset={vi.fn()}
            onDeleteCustomPreset={vi.fn()}
            composerActiveCard={activeCard}
            composerSelectedEl={selectedEl}
            onComposerSelectCard={setActiveCard}
            onComposerSelectEl={setSelectedEl}
            onActiveTabChange={setActiveTab}
          />
          <LivePreviewPanel
            css={css}
            config={cfg}
            splitComposer={activeTab === 'component'}
            composerActiveCard={activeCard}
            composerSelectedEl={selectedEl}
            onComposerSelectEl={setSelectedEl}
            onCardComposerChange={(next) =>
              setCfg((prev) => ({
                ...prev,
                cardComposer: next,
              }))
            }
          />
        </I18nProvider>
      );
    };

    render(<Harness />);

    // Initially only Live Preview is shown (not Split View)
    expect(screen.queryByLabelText('Freeform Card Composer')).not.toBeInTheDocument();
    expect(screen.getByTitle('ChatCraft OBS Live Preview')).toBeInTheDocument();

    // Switch to Component tab -> Split View opens automatically (both Composer + Live Preview visible)
    await user.click(screen.getByRole('tab', { name: /^Component$/i }));
    expect(await screen.findByLabelText('Freeform Card Composer')).toBeInTheDocument();
    expect(screen.getByTitle('ChatCraft OBS Live Preview')).toBeInTheDocument();

    // All 8 card buttons should be visible in ComponentTab (await first lazy-loaded tab button)
    expect((await screen.findAllByRole('button', { name: /^Regular$/i })).length).toBeGreaterThanOrEqual(1);
    for (const label of ['Regular', 'Member', 'Mod', 'Owner', 'Super Chat', 'Sticker', 'Membership', 'Gift']) {
      expect(screen.getAllByRole('button', { name: new RegExp(`^${label}$`, 'i') }).length).toBeGreaterThanOrEqual(1);
    }

    // Select Author element in Layers (await lazy ComponentTab) and adjust Anchor + Rotate
    await user.click(await screen.findByRole('button', { name: /^Author$/i }));
    await user.click(screen.getByRole('button', { name: 'Anchor top-center' }));
    const rotInput = screen.getByLabelText(/Author Rot°/i);
    await user.clear(rotInput);
    await user.type(rotInput, '-8');

    expect(latestConfig.cardComposer?.regular?.elements.author?.anchorX).toBe('center');
    expect(latestConfig.cardComposer?.regular?.elements.author?.rotate).toBe(-8);

    // Copy layout to all text roles
    await user.click(screen.getByRole('button', { name: /Copy layout/i }));
    await user.click(screen.getByRole('menuitem', { name: /Apply to all/i }));
    expect(latestConfig.cardComposer?.owner?.elements.author?.rotate).toBe(-8);
    expect(latestConfig.cardComposer?.moderator?.elements.author?.anchorX).toBe('center');

    // Switch to Gift card and verify independent elements
    await user.click(screen.getAllByRole('button', { name: /^Gift$/i })[0]);
    expect(screen.getByRole('button', { name: /^Gift Icon$/i })).toBeInTheDocument();

    // Switch back to Regular and Reset Card
    await user.click(screen.getAllByRole('button', { name: /^Regular$/i })[0]);
    await user.click(screen.getByTitle(/Reset Card/i));
    expect(latestConfig.cardComposer?.regular).toBeUndefined();
    // Owner still keeps its independent layout
    expect(latestConfig.cardComposer?.owner?.elements.author?.rotate).toBe(-8);

    // Switching back to Presets tab automatically closes Split View
    await user.click(screen.getByRole('tab', { name: /^Presets$/i }));
    expect(screen.queryByLabelText('Freeform Card Composer')).not.toBeInTheDocument();
  });

  it('renders custom username and message when sent via Custom Chat composer', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en">
        <LivePreviewPanel css="yt-live-chat-renderer { color: #fff; }" />
      </I18nProvider>
    );

    const iframe = screen.getByTitle('ChatCraft OBS Live Preview') as HTMLIFrameElement;
    // jsdom does not parse iframe srcDoc automatically; seed #items container and fire load
    if (iframe.contentDocument && !iframe.contentDocument.getElementById('items')) {
      const items = iframe.contentDocument.createElement('div');
      items.id = 'items';
      iframe.contentDocument.body.appendChild(items);
    }
    fireEvent.load(iframe);

    await user.click(screen.getByRole('button', { name: /^Custom$/i }));
    await user.type(screen.getByLabelText(/Name \(optional\)/i), 'QA Tester');
    await user.type(screen.getByPlaceholderText(/Type a long message or emojis to test/i), 'Hello custom user!');
    await user.click(screen.getByRole('button', { name: /^Send$/i }));

    const iframeText = iframe.contentDocument?.body?.textContent ?? '';
    expect(iframeText).toContain('QA Tester');
    expect(iframeText).toContain('Hello custom user!');
  });

  it('toggles side-by-side comparison showing both YOUR THEME and ORIGINAL previews', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en">
        <LivePreviewPanel css="yt-live-chat-renderer { color: #fff; }" />
      </I18nProvider>
    );

    const compareBtn = screen.getByRole('button', { name: /Compare side-by-side with YouTube Default/i });
    expect(compareBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByTestId('compare-original-badge')).not.toBeInTheDocument();

    await user.click(compareBtn);
    expect(compareBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('compare-custom-badge')).toBeInTheDocument();
    expect(screen.getByTestId('compare-original-badge')).toBeInTheDocument();
    expect(screen.getAllByTitle('ChatCraft OBS Live Preview')).toHaveLength(2);

    await user.click(compareBtn);
    expect(compareBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByTestId('compare-original-badge')).not.toBeInTheDocument();
    expect(screen.getAllByTitle('ChatCraft OBS Live Preview')).toHaveLength(1);
  });

  it('renders section jump chips in CssOutputPanel when multiple CSS sections exist', async () => {
    const user = userEvent.setup();
    const multiSectionCss = [
      'yt-live-chat-text-message-renderer { color: #fff; }',
      'yt-live-chat-text-message-renderer[author-type="member"] { color: #0f0; }',
      'yt-live-chat-paid-message-renderer { border-radius: 12px; }',
    ].join('\n');

    render(
      <I18nProvider initialLocale="en">
        <CssOutputPanel css={multiSectionCss} onDownloadSuccess={vi.fn()} />
      </I18nProvider>
    );

    await user.click(screen.getByRole('button', { name: /^Expand CSS Panel$/i }));
    expect(screen.getByRole('button', { name: /^Global$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Roles$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Events$/i })).toBeInTheDocument();
  });
});
