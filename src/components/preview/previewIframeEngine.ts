/**
 * Shared Preview Iframe CSS sanitization and style-injection seam.
 * Single source of truth for Google Fonts @import allowlisting across
 * LivePreviewPanel (PreviewFrame) and CardComposerStage.
 */

export const ALLOWED_PREVIEW_IMPORT_RE =
  /^@import\s+url\(\s*['"]?https:\/\/fonts\.googleapis\.com\/[^)'"]+['"]?\s*\)\s*;?$/i;

export function splitSanitizedPreviewCss(css: string): {
  imports: string;
  rules: string;
} {
  const importLines: string[] = [];
  const ruleLines: string[] = [];
  for (const line of css.split('\n')) {
    const trimmed = line.trim();
    if (/^@import\b/i.test(trimmed)) {
      if (ALLOWED_PREVIEW_IMPORT_RE.test(trimmed)) {
        importLines.push(trimmed);
      }
    } else {
      ruleLines.push(line);
    }
  }
  return {
    imports: importLines.join('\n'),
    rules: ruleLines.join('\n'),
  };
}

export function syncPreviewIframeCss(
  doc: Document | null | undefined,
  css: string,
  overrideCss?: string
): void {
  if (!doc) return;
  const { imports, rules } = splitSanitizedPreviewCss(css);

  const fontStyleEl = doc.getElementById('chatcraft-font-imports');
  if (fontStyleEl && fontStyleEl.textContent !== imports) {
    fontStyleEl.textContent = imports;
  }

  if (overrideCss !== undefined) {
    const overrideEl = doc.getElementById('chatcraft-composer-override');
    if (overrideEl && overrideEl.textContent !== overrideCss) {
      overrideEl.textContent = overrideCss;
    }
  }

  const styleEl = doc.getElementById('chatcraft-generated-css');
  if (styleEl && styleEl.textContent !== rules) {
    styleEl.textContent = rules;
  }
}
