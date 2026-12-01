import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, Sparkles, Wand2 } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';

export interface CustomCssTabProps {
  value: string;
  onChange: (next: string) => void;
}

const YOUTUBE_SELECTORS: Array<{ label: string; selector: string }> = [
  { label: 'Card', selector: 'yt-live-chat-text-message-renderer' },
  { label: 'Author', selector: 'yt-live-chat-author-chip #author-name' },
  { label: 'Badges', selector: 'yt-live-chat-author-chip #chat-badges' },
  { label: 'Message', selector: 'yt-live-chat-text-message-renderer #message' },
  { label: 'Avatar', selector: 'yt-live-chat-text-message-renderer #author-photo' },
  { label: 'Super Chat', selector: 'yt-live-chat-paid-message-renderer' },
];

const CSS_SNIPPETS: Array<{ label: string; code: string }> = [
  {
    label: 'Glow on Owner',
    code: `yt-live-chat-text-message-renderer[author-type="owner"] {\n  box-shadow: 0 0 14px rgba(251, 191, 36, 0.5) !important;\n}`,
  },
  {
    label: 'Italic Member Msg',
    code: `yt-live-chat-text-message-renderer[author-type="member"] #message {\n  font-style: italic !important;\n}`,
  },
  {
    label: 'Transparent Super Chat Body',
    code: `yt-live-chat-paid-message-renderer #content {\n  background: rgba(15, 17, 21, 0.72) !important;\n}`,
  },
  {
    label: 'Larger Emotes (32px)',
    code: `yt-live-chat-text-message-renderer #message img.emoji {\n  width: 32px !important;\n  height: 32px !important;\n}`,
  },
  {
    label: 'Hide Bot / Command (!)',
    code: `/* Example: hide all regular avatars only */\nyt-live-chat-text-message-renderer:not([author-type]) #author-photo {\n  display: none !important;\n}`,
  },
  {
    label: 'Bottom Padding Buffer',
    code: `yt-live-chat-item-list-renderer #items {\n  padding-bottom: 24px !important;\n}`,
  },
];

/**
 * Lightweight client-side CSS syntax checker: detects unclosed comments,
 * unclosed string quotes, and unbalanced curly braces.
 */
export function validateCssSyntax(css: string): string | null {
  let depth = 0;
  let inComment = false;
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i];
    const next = css[i + 1];

    if (inComment) {
      if (ch === '*' && next === '/') {
        inComment = false;
        i += 1;
      }
      continue;
    }

    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      inComment = true;
      i += 1;
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }

    if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth < 0) {
        return 'Unexpected closing brace "}"';
      }
    }
  }

  if (inComment) return 'Unclosed comment "/*"';
  if (quote) return `Unclosed string (${quote})`;
  if (depth > 0) return `Missing ${depth} closing brace${depth > 1 ? 's' : ''} "}"`;
  return null;
}

/**
 * Lightweight deterministic CSS formatter: normalizes indentation by brace depth.
 */
export function formatSimpleCss(raw: string): string {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let depth = 0;
  const out: string[] = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (out.length > 0 && out[out.length - 1] !== '') out.push('');
      continue;
    }
    if (line.startsWith('}')) {
      depth = Math.max(0, depth - 1);
    }
    out.push(`${'  '.repeat(depth)}${line}`);
    if (line.endsWith('{')) {
      depth += 1;
    } else if (line.endsWith('}') && !line.startsWith('}')) {
      depth = Math.max(0, depth - 1);
    }
  }
  return out.join('\n').trim();
}

export const CustomCssTab: React.FC<CustomCssTabProps> = ({ value, onChange }) => {
  const { t } = useI18n();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [snippetsOpen, setSnippetsOpen] = useState(false);
  const trimmed = value.trim();
  const syntaxError = useMemo(() => (trimmed ? validateCssSyntax(trimmed) : null), [trimmed]);

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    const prefix = value.trim().length > 0 ? '\n\n' : '';
    const nextVal = `${value.trimEnd()}${prefix}${snippet}\n`;
    onChange(nextVal);
    setSnippetsOpen(false);
    window.requestAnimationFrame(() => {
      if (el) {
        el.focus();
        el.selectionStart = el.selectionEnd = nextVal.length;
      }
    });
  };

  const insertSelectorBlock = (selector: string) => {
    insertSnippet(`${selector} {\n  \n}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${value.slice(0, start)}  ${value.slice(end)}`;
      onChange(next);
      window.requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  return (
    <section
      className="flex flex-col flex-1 min-h-[420px] lg:min-h-0 border p-3 gap-2.5"
      style={{
        backgroundColor: 'var(--color-card)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="flex items-center justify-between gap-2 shrink-0">
        <h3
          className="text-xs font-semibold tracking-tight"
          style={{ color: 'var(--color-muted-foreground)' }}
        >
          {t('customCss.title')}
        </h3>
        <div className="inline-flex items-center gap-1.5">
          {trimmed.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => onChange(formatSimpleCss(value))}
                className="inline-flex h-7 items-center gap-1 border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-medium text-[var(--color-foreground)] transition-colors duration-150 hover:bg-white/[0.08] hover:border-white/25"
              >
                <Wand2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{t('customCss.format')}</span>
              </button>
              <span
                role="status"
                title={syntaxError ?? t('customCss.syntaxOk')}
                className="inline-flex h-6 items-center gap-1 border px-1.5 text-[10px] font-semibold"
                style={
                  syntaxError
                    ? {
                        backgroundColor: 'rgba(245, 158, 11, 0.14)',
                        borderColor: '#F59E0B',
                        color: '#FBBF24',
                      }
                    : {
                        backgroundColor: 'rgba(52, 211, 153, 0.12)',
                        borderColor: 'rgba(52, 211, 153, 0.4)',
                        color: '#34D399',
                      }
                }
              >
                {syntaxError ? (
                  <>
                    <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-[120px]">{syntaxError}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{t('customCss.syntaxOk')}</span>
                  </>
                )}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Quick Selector Chips + Snippet Picker */}
      <div className="flex flex-col gap-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span
            className="font-mono-code text-[10px] uppercase tracking-wider"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            {t('customCss.selectorsLabel')}
          </span>
          <div className="relative">
            <button
              type="button"
              aria-expanded={snippetsOpen}
              onClick={() => setSnippetsOpen((v) => !v)}
              className="inline-flex h-7 items-center gap-1 border bg-[var(--color-background)] px-2 text-[11px] font-medium transition-colors duration-150 hover:bg-white/[0.08] hover:border-white/25"
              style={{
                borderColor: snippetsOpen ? 'var(--color-secondary)' : 'var(--color-border)',
                color: 'var(--color-secondary)',
              }}
            >
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{t('customCss.snippetsLabel')}</span>
              <ChevronDown className="h-3 w-3 shrink-0" aria-hidden="true" />
            </button>
            {snippetsOpen && (
              <div
                className="absolute right-0 top-full z-40 mt-2 w-52 border p-2 shadow-2xl flex flex-col gap-1"
                style={{
                  backgroundColor: 'var(--color-card)',
                  borderColor: 'var(--color-border)',
                }}
              >
                {CSS_SNIPPETS.map((snip) => (
                  <button
                    key={snip.label}
                    type="button"
                    onClick={() => insertSnippet(snip.code)}
                    className="flex h-7 w-full items-center px-2 text-left text-[11px] transition-colors duration-150 hover:bg-white/[0.07]"
                    style={{ color: 'var(--color-foreground)' }}
                  >
                    {snip.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {YOUTUBE_SELECTORS.map((item) => (
            <button
              key={item.label}
              type="button"
              title={item.selector}
              onClick={() => insertSelectorBlock(item.selector)}
              className="font-mono-code inline-flex h-7 items-center justify-center truncate border border-[var(--color-border)] bg-[var(--color-background)] px-1.5 text-[11px] text-[var(--color-muted-foreground)] transition-colors duration-150 hover:bg-white/[0.07] hover:border-[var(--color-secondary)] hover:text-[var(--color-secondary)]"
            >
              +{item.label}
            </button>
          ))}
        </div>
      </div>

      <textarea
        ref={textareaRef}
        aria-label={t('customCss.title')}
        aria-invalid={Boolean(syntaxError)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t('customCss.placeholder')}
        spellCheck={false}
        className="font-mono-code flex-1 min-h-[260px] w-full resize-none border p-3 text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--color-input-bg)',
          borderColor: syntaxError ? '#F59E0B' : 'var(--color-border)',
          color: 'var(--color-foreground)',
        }}
      />
    </section>
  );
};
