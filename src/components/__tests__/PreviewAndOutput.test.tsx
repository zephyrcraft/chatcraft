import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CssOutputPanel } from '../CssOutputPanel';
import { LivePreviewPanel } from '../preview/LivePreviewPanel';
import { I18nProvider } from '../../i18n/I18nContext';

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
});
