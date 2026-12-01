import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';

export interface CustomCssTabProps {
  value: string;
  onChange: (next: string) => void;
}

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

export const CustomCssTab: React.FC<CustomCssTabProps> = ({ value, onChange }) => {
  const { t } = useI18n();
  const trimmed = value.trim();
  const syntaxError = useMemo(() => (trimmed ? validateCssSyntax(trimmed) : null), [trimmed]);

  return (
    <section
      className="flex flex-col flex-1 min-h-[420px] lg:min-h-0 border p-3 gap-3"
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
        {trimmed.length > 0 && (
          <span
            role="status"
            title={syntaxError ?? t('customCss.syntaxOk')}
            className="inline-flex items-center gap-1 border px-1.5 py-0.5 text-[10px] font-semibold"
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
                <span className="truncate max-w-[170px]">{syntaxError}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{t('customCss.syntaxOk')}</span>
              </>
            )}
          </span>
        )}
      </div>
      <p className="text-xs shrink-0" style={{ color: 'var(--color-muted-foreground)' }}>
        {t('customCss.hint')}
      </p>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('customCss.placeholder')}
        spellCheck={false}
        className="font-mono-code w-full flex-1 min-h-0 resize-none border p-3 text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--color-input-bg)',
          borderColor: syntaxError ? '#F59E0B' : 'var(--color-border)',
          color: 'var(--color-foreground)',
        }}
      />
    </section>
  );
};
