import { describe, expect, it } from 'vitest';
import { splitSanitizedPreviewCss, syncPreviewIframeCss } from '../previewIframeEngine';

describe('Preview Iframe Engine', () => {
  it('allows only Google Fonts @import statements and strips untrusted @import URLs', () => {
    const css = [
      "@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap');",
      "@import url('https://evil.example/steal.css');",
      '@import "https://evil.example/other.css";',
      'yt-live-chat-text-message-renderer { color: #fff; }',
    ].join('\n');

    const { imports, rules } = splitSanitizedPreviewCss(css);
    expect(imports).toContain('fonts.googleapis.com');
    expect(imports).not.toContain('evil.example');
    expect(rules).toContain('yt-live-chat-text-message-renderer');
    expect(rules).not.toContain('@import');
  });

  it('syncs font imports, generated CSS, and optional composer override into iframe style nodes', () => {
    const doc = document.implementation.createHTMLDocument('preview');
    const fontEl = doc.createElement('style');
    fontEl.id = 'chatcraft-font-imports';
    const overrideEl = doc.createElement('style');
    overrideEl.id = 'chatcraft-composer-override';
    const genEl = doc.createElement('style');
    genEl.id = 'chatcraft-generated-css';
    doc.head.append(fontEl, overrideEl, genEl);

    syncPreviewIframeCss(
      doc,
      "@import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400&display=swap');\nbody { color: red; }",
      'body { padding: 8px; }'
    );

    expect(fontEl.textContent).toContain('Roboto');
    expect(genEl.textContent).toBe('body { color: red; }');
    expect(overrideEl.textContent).toBe('body { padding: 8px; }');
  });
});
