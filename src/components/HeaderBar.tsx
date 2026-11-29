import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Compass,
  Copy,
  Globe,
  MoreVertical,
  Redo2,
  RotateCcw,
  Search,
  Share2,
  Undo2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface HeaderBarProps {
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onReset: () => void;
  onShareUrl: () => void;
  onOpenGuide: () => void;
  onOpenTour?: () => void;
  onOpenCommandPalette?: () => void;
  onCopyCss?: () => void;
  copiedCss?: boolean;
}

export const HeaderBar: React.FC<HeaderBarProps> = React.memo(({
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onReset,
  onShareUrl,
  onOpenGuide,
  onOpenTour,
  onOpenCommandPalette,
  onCopyCss,
  copiedCss = false,
}) => {
  const { locale, setLocale, t } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  return (
    <header
      className="sticky top-0 z-30 shrink-0 border-b"
      style={{
        backgroundColor: 'var(--color-card)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="flex min-h-12 flex-nowrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 p-3 shrink-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center shadow-sm">
            <svg
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-8 w-8"
              aria-hidden="true"
            >
              <rect width="32" height="32" fill="#0B0C0E" />
              <rect x="1.25" y="1.25" width="29.5" height="29.5" stroke="#5EEAD4" strokeWidth="2.5" />
              <path d="M8.5 10.5L14 15.5L8.5 20.5" stroke="#5EEAD4" strokeWidth="2.8" strokeLinecap="square" />
              <rect x="16" y="18.5" width="7.5" height="2.8" fill="#5EEAD4" />
            </svg>
          </div>
          <h1 className="text-base font-bold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
            {t('app.title')}
          </h1>
        </div>

        <div className="flex flex-nowrap items-center gap-1.5 p-2 shrink-0">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label={t('cmd.buttonLabel')}
              title={`${t('cmd.buttonLabel')} (Ctrl+K)`}
              className="inline-flex h-8 w-8 items-center justify-center transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)]"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          {/* Desktop actions (md and up) */}
          <div className="hidden md:inline-flex items-center gap-1.5">
            <div className="inline-flex items-center">
              <button
                type="button"
                aria-label={t('header.undo')}
                title={t('header.undo')}
                disabled={!canUndo}
                onClick={onUndo}
                className="inline-flex h-8 w-8 items-center justify-center transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)] disabled:opacity-35 disabled:hover:bg-transparent"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={t('header.redo')}
                title={t('header.redo')}
                disabled={!canRedo}
                onClick={onRedo}
                className="inline-flex h-8 w-8 items-center justify-center transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)] disabled:opacity-35 disabled:hover:bg-transparent"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              title={t('header.reset')}
              onClick={onReset}
              className="inline-flex h-8 items-center gap-1.5 px-2 text-[11px] font-medium transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)]"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">{t('header.reset')}</span>
            </button>

            <button
              type="button"
              title={t('header.shareUrl')}
              onClick={onShareUrl}
              className="inline-flex h-8 items-center gap-1.5 px-2 text-[11px] font-medium transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)]"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">{t('header.shareUrl')}</span>
            </button>

            <button
              type="button"
              aria-label={t('header.switchLang')}
              title={t('header.switchLang')}
              onClick={() => setLocale(locale === 'en' ? 'id' : 'en')}
              className="inline-flex h-8 items-center gap-1.5 px-2 text-[11px] font-semibold transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)]"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale.toUpperCase()}</span>
            </button>

            {onOpenTour && (
              <button
                type="button"
                aria-label={t('header.tour')}
                title={t('header.tour')}
                onClick={onOpenTour}
                className="inline-flex h-8 w-8 items-center justify-center transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)]"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              data-tour="obs-guide-btn"
              title={t('header.obsGuide')}
              onClick={onOpenGuide}
              className="inline-flex h-8 items-center gap-1.5 border px-2.5 text-[11px] font-medium transition-colors hover:bg-white/[0.08] hover:border-white/25"
              style={{
                backgroundColor: 'var(--color-muted)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('header.obsGuide')}</span>
            </button>
          </div>

          {onCopyCss && (
            <button
              type="button"
              data-tour="copy-css-btn"
              title={`${t('output.copy')} (Ctrl+Shift+C)`}
              onClick={onCopyCss}
              className="inline-flex h-8 w-[100px] shrink-0 items-center justify-center gap-1.5 text-[11px] font-bold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-accent)',
                color: 'var(--color-on-accent)',
              }}
            >
              {copiedCss ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0 animate-pop-in" aria-hidden="true" />
                  <span>{t('output.copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('output.copy')}</span>
                </>
              )}
            </button>
          )}

          {/* Mobile overflow menu (< md) */}
          <div ref={mobileMenuRef} className="relative md:hidden">
            <button
              type="button"
              data-tour="header-mobile-menu"
              aria-label="More actions"
              aria-expanded={mobileMenuOpen}
              aria-haspopup="menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-8 w-8 items-center justify-center border transition-colors hover:bg-white/[0.08] hover:border-white/25"
              style={{
                backgroundColor: mobileMenuOpen ? 'var(--color-secondary-subtle)' : 'var(--color-background)',
                borderColor: mobileMenuOpen ? 'var(--color-secondary)' : 'var(--color-border)',
                color: mobileMenuOpen ? 'var(--color-secondary)' : 'var(--color-foreground)',
              }}
            >
              <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {mobileMenuOpen && (
              <div
                role="menu"
                aria-label="More actions"
                className="absolute right-0 top-full z-40 mt-2 w-48 border p-1.5 shadow-2xl flex flex-col gap-1 animate-panel-in"
                style={{
                  backgroundColor: 'var(--color-card)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    role="menuitem"
                    disabled={!canUndo}
                    onClick={() => {
                      onUndo?.();
                      setMobileMenuOpen(false);
                    }}
                    className="inline-flex h-8 items-center justify-center gap-1.5 border text-[11px] font-medium transition-colors hover:bg-white/[0.07] disabled:opacity-35"
                    style={{
                      backgroundColor: 'var(--color-background)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-foreground)',
                    }}
                  >
                    <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('header.undo')}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={!canRedo}
                    onClick={() => {
                      onRedo?.();
                      setMobileMenuOpen(false);
                    }}
                    className="inline-flex h-8 items-center justify-center gap-1.5 border text-[11px] font-medium transition-colors hover:bg-white/[0.07] disabled:opacity-35"
                    style={{
                      backgroundColor: 'var(--color-background)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-foreground)',
                    }}
                  >
                    <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('header.redo')}</span>
                  </button>
                </div>

                <div className="my-0.5 h-px w-full" style={{ backgroundColor: 'var(--color-border)' }} />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenGuide();
                    setMobileMenuOpen(false);
                  }}
                  className="flex h-8 w-full items-center gap-2 px-2 text-left text-[11px] font-medium transition-colors hover:bg-white/[0.07]"
                  style={{ color: 'var(--color-foreground)' }}
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-muted-foreground)' }} aria-hidden="true" />
                  <span>{t('header.obsGuide')}</span>
                </button>

                {onOpenTour && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onOpenTour();
                      setMobileMenuOpen(false);
                    }}
                    className="flex h-8 w-full items-center gap-2 px-2 text-left text-[11px] font-medium transition-colors hover:bg-white/[0.07]"
                    style={{ color: 'var(--color-foreground)' }}
                  >
                    <Compass className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-muted-foreground)' }} aria-hidden="true" />
                    <span>{t('header.tour')}</span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onShareUrl();
                    setMobileMenuOpen(false);
                  }}
                  className="flex h-8 w-full items-center gap-2 px-2 text-left text-[11px] font-medium transition-colors hover:bg-white/[0.07]"
                  style={{ color: 'var(--color-foreground)' }}
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-muted-foreground)' }} aria-hidden="true" />
                  <span>{t('header.shareUrl')}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setLocale(locale === 'en' ? 'id' : 'en');
                    setMobileMenuOpen(false);
                  }}
                  className="flex h-8 w-full items-center justify-between gap-2 px-2 text-left text-[11px] font-medium transition-colors hover:bg-white/[0.07]"
                  style={{ color: 'var(--color-foreground)' }}
                >
                  <span className="inline-flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-muted-foreground)' }} aria-hidden="true" />
                    <span>{t('header.switchLang')}</span>
                  </span>
                  <span className="font-mono-code text-[10px] font-semibold" style={{ color: 'var(--color-secondary)' }}>
                    {locale.toUpperCase()}
                  </span>
                </button>

                <div className="my-0.5 h-px w-full" style={{ backgroundColor: 'var(--color-border)' }} />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onReset();
                    setMobileMenuOpen(false);
                  }}
                  className="flex h-8 w-full items-center gap-2 px-2 text-left text-[11px] font-medium text-[var(--color-muted-foreground)] transition-colors hover:bg-red-500/12 hover:text-[var(--color-destructive)]"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('header.reset')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
});
