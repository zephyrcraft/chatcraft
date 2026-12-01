import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Download,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { minifyCss } from '../engine/cssGenerator';
import { useI18n } from '../i18n/I18nContext';
import { downloadBlob } from '../lib/browserActions';

interface CssOutputPanelProps {
  css: string;
  onCopySuccess?: () => void;
  onCopyError?: () => void;
  onDownloadSuccess: () => void;
}

function abbreviateDataUriForDisplay(line: string): string {
  return line.replace(
    /(data:image\/[a-zA-Z0-9.+-]+;base64,)([a-zA-Z0-9+/=]{32,})/g,
    (_m, prefix: string, b64: string) => {
      const kb = Math.max(1, Math.round((b64.length * 3) / 4 / 1024));
      return `${prefix}${b64.slice(0, 18)}...[${kb}KB]`;
    }
  );
}

function renderHighlightedLine(line: string, index: number): React.ReactNode {
  const displayLine = abbreviateDataUriForDisplay(line);
  const trimmed = displayLine.trim();
  if (trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('*/')) {
    return (
      <span key={index} className="italic opacity-65" style={{ color: 'var(--color-muted-foreground)' }}>
        {displayLine}
        {'\n'}
      </span>
    );
  }
  if (trimmed.startsWith('@import') || trimmed.startsWith('@keyframes')) {
    return (
      <span key={index} className="font-semibold" style={{ color: 'var(--color-foreground)' }}>
        {displayLine}
        {'\n'}
      </span>
    );
  }
  const propMatch = displayLine.match(/^(\s*)([a-zA-Z-]+)(\s*:\s*)(.+)$/);
  if (propMatch) {
    const [, indent, prop, sep, rest] = propMatch;
    return (
      <span key={index}>
        {indent}
        <span style={{ color: 'var(--color-foreground)' }}>{prop}</span>
        <span className="opacity-65" style={{ color: 'var(--color-muted-foreground)' }}>{sep}</span>
        <span style={{ color: 'var(--color-muted-foreground)' }}>{rest}</span>
        {'\n'}
      </span>
    );
  }
  if (trimmed.endsWith('{') || trimmed === '}') {
    return (
      <span key={index} className="font-medium" style={{ color: 'var(--color-foreground)' }}>
        {displayLine}
        {'\n'}
      </span>
    );
  }
  return (
    <span key={index} className="opacity-90" style={{ color: 'var(--color-foreground)' }}>
      {displayLine}
      {'\n'}
    </span>
  );
}

export const CssOutputPanel: React.FC<CssOutputPanelProps> = React.memo(({
  css,
  onDownloadSuccess,
}) => {
  const { t } = useI18n();
  const [minified, setMinified] = useState(false);
  const [collapsed, setCollapsed] = useState(true);

  const outputCss = useMemo(() => (minified ? minifyCss(css) : css), [css, minified]);
  const [displayCss, setDisplayCss] = useState(outputCss);
  const lastDisplaySyncRef = useRef<number>(0);

  useEffect(() => {
    const now = performance.now();
    const elapsed = now - lastDisplaySyncRef.current;
    if (elapsed >= 120) {
      lastDisplaySyncRef.current = now;
      setDisplayCss(outputCss);
      return;
    }
    const timer = window.setTimeout(() => {
      lastDisplaySyncRef.current = performance.now();
      setDisplayCss(outputCss);
    }, 120 - elapsed);
    return () => window.clearTimeout(timer);
  }, [outputCss]);

  const lineCount = useMemo(() => {
    let count = 1;
    for (let i = 0; i < displayCss.length; i += 1) {
      if (displayCss.charCodeAt(i) === 10) count += 1;
    }
    return count;
  }, [displayCss]);
  const sizeKb = useMemo(() => {
    const bytes = new TextEncoder().encode(displayCss).length;
    return Math.round((bytes / 1024) * 10) / 10;
  }, [displayCss]);
  const isLargeCss = sizeKb > 80;
  const obsDiagnostics = useMemo(() => {
    const usesAnchorPositioning = /position-anchor\s*:/i.test(displayCss);
    const fontImports = (displayCss.match(/@import\s+url\([^)]*fonts\.googleapis\.com/gi) ?? []).length;
    const blurMatches = [...displayCss.matchAll(/backdrop-filter\s*:\s*blur\((\d+(?:\.\d+)?)px\)/gi)];
    const maxBlur = blurMatches.reduce((max, m) => Math.max(max, Number(m[1]) || 0), 0);
    return {
      usesAnchorPositioning,
      fontImports,
      highBlur: maxBlur >= 12,
    };
  }, [displayCss]);
  const highlightedCode = useMemo(() => {
    if (collapsed) return null;
    // Above 280 lines, avoid mounting thousands of syntax <span> nodes so panel expansion stays instant
    if (lineCount > 280) {
      return abbreviateDataUriForDisplay(displayCss);
    }
    return displayCss.split('\n').map((line, i) => renderHighlightedLine(line, i));
  }, [collapsed, displayCss, lineCount]);

  const handleDownload = () => {
    downloadBlob(outputCss, 'chatcraft-obs.css', 'text/css;charset=utf-8');
    onDownloadSuccess();
  };

  return (
    <aside
      className={`flex shrink-0 border-t xl:border-t-0 xl:border-l overflow-hidden transition-[width,background-color] duration-200 ease-out ${
        collapsed
          ? 'xl:flex-col h-14 xl:h-full w-full xl:w-14 items-center justify-between xl:justify-start'
          : 'flex-col h-full w-full xl:w-[340px]'
      }`}
      style={{
        backgroundColor: collapsed ? 'var(--color-background)' : 'var(--color-card)',
        borderColor: 'var(--color-border)',
      }}
    >
      {collapsed ? (
        <>
          <div
            className="flex items-center justify-center p-3 xl:h-14 xl:w-full xl:border-b shrink-0"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label={t('output.expand')}
              title={t('output.expand')}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)] transition-colors hover:bg-white/10 hover:text-[var(--color-foreground)]"
            >
              <PanelRightOpen className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex xl:flex-col xl:flex-1 items-center gap-2 p-3 xl:overflow-y-auto">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label={`${t('output.expand')} (${lineCount} ${t('output.lines')})`}
              title={`${t('output.expand')} (${lineCount} ${t('output.lines')})`}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center transition-colors hover:bg-white/[0.07]"
              style={{ color: 'var(--color-accent)' }}
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleDownload}
              aria-label={t('output.download')}
              title={t('output.download')}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[var(--color-muted-foreground)] transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMinified((v) => !v)}
              aria-pressed={minified}
              aria-label={minified ? t('output.minified') : t('output.pretty')}
              title={minified ? t('output.minified') : t('output.pretty')}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)]"
              style={{
                color: minified ? 'var(--color-accent)' : 'var(--color-muted-foreground)',
              }}
            >
              {minified ? (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <div
              className="hidden xl:block -mx-3 my-1 h-px w-[calc(100%+1.5rem)] self-stretch shrink-0"
              style={{ backgroundColor: 'var(--color-border)' }}
            />

            <span
              className="font-mono-code hidden xl:block text-[10px] font-bold uppercase tracking-widest select-none"
              style={{
                color: 'var(--color-muted-foreground)',
                writingMode: 'vertical-rl',
              }}
            >
              CSS · {lineCount}
            </span>
          </div>

          <div
            className="flex items-center justify-center p-3 xl:h-14 xl:w-full xl:border-t shrink-0"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <a
              href="https://github.com/zephyrcraft/chatcraft"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub Repository"
              title="GitHub — zephyrcraft/chatcraft"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--color-accent)] bg-[var(--color-card)] text-[var(--color-accent)] transition-colors hover:bg-[var(--color-accent-subtle)]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
            </a>
          </div>
        </>
      ) : (
        <div className="flex flex-col h-full w-full xl:w-[340px] min-h-0 animate-panel-in">
          <div
            className="flex h-14 flex-nowrap items-center justify-between gap-2 p-3 border-b shrink-0"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label={t('output.collapse')}
              title={t('output.collapse')}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-muted-foreground)] transition-colors hover:bg-white/10 hover:text-[var(--color-foreground)]"
            >
              <PanelRightClose className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className="font-mono-code inline-flex h-8 items-center gap-2 px-1 text-[11px] font-medium shrink-0 select-none"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {lineCount} {t('output.lines')}
                </span>
              </span>

              <button
                type="button"
                onClick={() => setMinified((v) => !v)}
                aria-pressed={minified}
                className="inline-flex h-8 items-center gap-2 px-2.5 text-[11px] font-medium transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)]"
                style={{
                  backgroundColor: minified ? 'var(--color-secondary-subtle)' : undefined,
                  color: minified ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                }}
              >
                {minified ? (
                  <Maximize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Minimize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{minified ? t('output.minified') : t('output.pretty')}</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                aria-label={t('output.download')}
                title={t('output.download')}
                className="inline-flex h-8 box-border items-center gap-2 border px-2.5 text-[11px] font-medium transition-colors hover:bg-white/[0.08] hover:border-white/25"
                style={{
                  backgroundColor: 'var(--color-muted)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-foreground)',
                }}
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>.CSS</span>
              </button>
            </div>
          </div>

          <div
            className="flex flex-col gap-1.5 border-b px-3 py-2 text-[11px] shrink-0"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-mono-code whitespace-nowrap truncate"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                CSS · {sizeKb.toFixed(1)} KB
                {obsDiagnostics.fontImports > 0
                  ? ` · ${obsDiagnostics.fontImports} ${t('output.obsFontsLabel')}`
                  : ''}
              </span>
              <span
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-semibold"
                title={isLargeCss ? t('output.obsLargeHint') : undefined}
                style={{
                  color: isLargeCss ? 'var(--color-destructive)' : 'var(--color-success)',
                }}
              >
                {isLargeCss ? (
                  <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                <span>{isLargeCss ? t('output.obsLarge') : t('output.obsReady')}</span>
              </span>
            </div>

            {(obsDiagnostics.usesAnchorPositioning || obsDiagnostics.highBlur) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {obsDiagnostics.usesAnchorPositioning && (
                  <span
                    title={t('output.obsAnchorHint')}
                    className="font-mono-code inline-flex h-5 items-center whitespace-nowrap border px-1.5 text-[10px] font-medium"
                    style={{
                      backgroundColor: 'var(--color-secondary-subtle)',
                      borderColor: 'var(--color-secondary)',
                      color: 'var(--color-secondary)',
                    }}
                  >
                    OBS 31+ · Anchor
                  </span>
                )}
                {obsDiagnostics.highBlur && (
                  <span
                    title={t('output.obsBlurHint')}
                    className="font-mono-code inline-flex h-5 items-center whitespace-nowrap border border-amber-400/50 bg-amber-400/10 px-1.5 text-[10px] font-medium text-amber-400"
                  >
                    GPU Blur
                  </span>
                )}
              </div>
            )}
          </div>

          <pre
            data-testid="css-output-code"
            data-pet-ledge="css-code"
            className="font-mono-code m-0 flex-1 max-h-80 xl:max-h-none overflow-auto p-3 text-[11px] leading-relaxed"
            style={{
              backgroundColor: 'var(--color-code-bg)',
              color: 'var(--color-foreground)',
              contain: 'content',
            }}
          >
            <code>{highlightedCode}</code>
          </pre>

          <div
            data-pet-ledge="css-footer"
            className="flex h-14 items-center justify-center gap-2 border-t p-3 text-xs shrink-0"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-muted-foreground)',
            }}
          >
            <span>{t('output.githubText')}</span>
            <a
              href="https://github.com/zephyrcraft/chatcraft"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub Repository"
              title="GitHub — zephyrcraft/chatcraft"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--color-accent)] bg-[var(--color-background)] text-[var(--color-accent)] transition-colors hover:bg-[var(--color-accent-subtle)]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 fill-current"
                aria-hidden="true"
              >
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
            </a>
          </div>
        </div>
      )}
    </aside>
  );
});
