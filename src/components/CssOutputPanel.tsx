import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { minifyCss } from '../engine/cssGenerator';
import { useI18n } from '../i18n/I18nContext';

interface CssOutputPanelProps {
  css: string;
  onCopySuccess: () => void;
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
      <span key={index} className="text-zinc-500 italic">
        {displayLine}
        {'\n'}
      </span>
    );
  }
  if (trimmed.startsWith('@import') || trimmed.startsWith('@keyframes')) {
    return (
      <span key={index} className="text-zinc-100 font-semibold">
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
        <span className="text-zinc-200">{prop}</span>
        <span className="text-zinc-500">{sep}</span>
        <span className="text-zinc-400">{rest}</span>
        {'\n'}
      </span>
    );
  }
  if (trimmed.endsWith('{') || trimmed === '}') {
    return (
      <span key={index} className="text-zinc-200 font-medium">
        {displayLine}
        {'\n'}
      </span>
    );
  }
  return (
    <span key={index} className="text-zinc-300">
      {displayLine}
      {'\n'}
    </span>
  );
}

export const CssOutputPanel: React.FC<CssOutputPanelProps> = React.memo(({
  css,
  onCopySuccess,
  onCopyError,
  onDownloadSuccess,
}) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [minified, setMinified] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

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
  const highlightedCode = useMemo(
    () => (collapsed ? null : displayCss.split('\n').map((line, i) => renderHighlightedLine(line, i))),
    [collapsed, displayCss]
  );

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(outputCss);
      } else {
        const ta = document.createElement('textarea');
        ta.value = outputCss;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      onCopySuccess();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onCopyError?.();
    }
  };

  const handleDownload = () => {
    const blob = new Blob([outputCss], { type: 'text/css;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'chatcraft-obs.css';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onDownloadSuccess();
  };

  if (collapsed) {
    return (
      <aside
        className="flex xl:flex-col h-14 xl:h-full w-full xl:w-14 shrink-0 items-center justify-between xl:justify-start border-t xl:border-t-0 xl:border-l overflow-hidden transition-[width] duration-200 ease-out"
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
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
            onClick={handleCopy}
            aria-label={t('output.copy')}
            title={copied ? t('output.copied') : t('output.copy')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 animate-pop-in" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            aria-label={t('output.download')}
            title={t('output.download')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[var(--color-muted-foreground)] transition-colors hover:bg-white/[0.07] hover:text-slate-100"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setMinified((v) => !v)}
            aria-pressed={minified}
            aria-label={minified ? t('output.minified') : t('output.pretty')}
            title={minified ? t('output.minified') : t('output.pretty')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center transition-colors hover:bg-white/[0.07] hover:text-slate-100"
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
            className="hidden xl:block my-1 h-px w-full shrink-0"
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
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)] transition-colors hover:bg-white/10 hover:text-[var(--color-foreground)]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
            </svg>
          </a>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className="flex flex-col h-full w-full xl:w-[412px] shrink-0 border-t xl:border-t-0 xl:border-l overflow-hidden transition-[width] duration-200 ease-out"
      style={{
        backgroundColor: 'var(--color-card)',
        borderColor: 'var(--color-border)',
      }}
    >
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
            className="font-mono-code inline-flex h-8 box-border items-center gap-1.5 border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-medium shrink-0 select-none"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            <Code2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-accent)' }} aria-hidden="true" />
            <span>
              {lineCount} {t('output.lines')}
            </span>
          </span>

          <button
            type="button"
            onClick={() => setMinified((v) => !v)}
            aria-pressed={minified}
            className="inline-flex h-8 box-border items-center gap-1.5 border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-medium transition-colors hover:bg-white/10"
            style={{
              color: minified ? 'var(--color-accent)' : 'var(--color-muted-foreground)',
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
            onClick={handleCopy}
            className="inline-flex h-8 box-border items-center gap-1.5 border border-transparent px-2 text-[11px] font-bold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 animate-pop-in" aria-hidden="true" />
                {t('output.copied')}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                {t('output.copy')}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            aria-label={t('output.download')}
            title={t('output.download')}
            className="inline-flex h-8 box-border items-center gap-1.5 border px-2 text-[11px] font-medium transition-colors hover:brightness-110"
            style={{
              backgroundColor: 'var(--color-background)',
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
        className="flex items-center justify-between gap-2 border-b px-3 py-1.5 text-[11px] shrink-0"
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        <span className="font-mono-code" style={{ color: 'var(--color-muted-foreground)' }}>
          CSS · {sizeKb.toFixed(1)} KB
        </span>
        <span
          className="inline-flex items-center gap-1 font-semibold"
          title={isLargeCss ? t('output.obsLargeHint') : undefined}
          style={{
            color: isLargeCss ? 'var(--color-destructive)' : 'var(--color-accent)',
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

      <pre
        data-testid="css-output-code"
        data-pet-ledge="css-code"
        className="font-mono-code m-0 flex-1 max-h-80 xl:max-h-none overflow-auto p-3 text-[11px] leading-relaxed animate-panel-in"
        style={{ backgroundColor: 'var(--color-code-bg)' }}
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
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-muted-foreground)] transition-colors hover:bg-white/10 hover:text-[var(--color-foreground)]"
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
    </aside>
  );
});
