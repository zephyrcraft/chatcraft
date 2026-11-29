import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CssOutputPanel } from '../CssOutputPanel';
import { LivePreviewPanel } from '../preview/LivePreviewPanel';
import { I18nProvider } from '../../i18n/I18nContext';

describe('LivePreviewPanel and CssOutputPanel', () => {
  it('displays generated CSS and copies to clipboard on Copy CSS click', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const onCopySuccess = vi.fn();

    render(
      <I18nProvider initialLocale="en">
        <CssOutputPanel
          css="body { background: transparent !important; }"
          onCopySuccess={onCopySuccess}
          onDownloadSuccess={vi.fn()}
        />
      </I18nProvider>
    );

    expect(screen.getByText(/background: transparent !important;/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Copy CSS/i }));
    expect(writeText).toHaveBeenCalledWith('body { background: transparent !important; }');
    expect(onCopySuccess).toHaveBeenCalledTimes(1);
  });

  it('collapses CssOutputPanel into a smart icon rail with quick actions and auto-expands on code icon click', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en">
        <CssOutputPanel
          css={'body {\n  background: transparent;\n}'}
          onCopySuccess={vi.fn()}
          onDownloadSuccess={vi.fn()}
        />
      </I18nProvider>
    );

    expect(screen.getByTestId('css-output-code')).toBeInTheDocument();

    // Collapse to smart icon rail
    await user.click(screen.getByRole('button', { name: /Collapse CSS Panel/i }));
    expect(screen.queryByTestId('css-output-code')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Copy CSS$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download \.css/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pretty/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /GitHub Repository/i })).toBeInTheDocument();

    // Toggle minify while collapsed
    await user.click(screen.getByRole('button', { name: /Pretty/i }));
    expect(screen.getByRole('button', { name: /Minified/i })).toHaveAttribute('aria-pressed', 'true');

    // Auto-expand via Code2 icon button (minified output = top watermark + body + bottom watermark = 3 lines)
    await user.click(screen.getByRole('button', { name: /Expand CSS Panel \(3 lines\)/i }));
    expect(screen.getByTestId('css-output-code')).toBeInTheDocument();
  });

  it('renders LivePreviewPanel with backdrop switcher, auto-stream toggle, and manual event trigger buttons', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en">
        <LivePreviewPanel css="yt-live-chat-renderer { color: #fff; }" />
      </I18nProvider>
    );

    expect(screen.getByTitle('ChatCraft OBS Live Preview')).toBeInTheDocument();
    const autoBtn = screen.getByRole('button', { name: /Auto-Stream/i });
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
});
