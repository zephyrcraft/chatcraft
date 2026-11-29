import React from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  Globe,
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
  onOpenCommandPalette?: () => void;
  petHidden?: boolean;
  onTogglePet?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = React.memo(({
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onReset,
  onShareUrl,
  onOpenGuide,
  onOpenCommandPalette,
  petHidden = false,
  onTogglePet,
}) => {
  const { locale, setLocale, t } = useI18n();

  return (
    <header
      className="sticky top-0 z-30 shrink-0 border-b"
      style={{
        backgroundColor: 'var(--color-card)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 p-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center shadow-sm">
            <svg
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-8 w-8"
              aria-hidden="true"
            >
              <rect width="32" height="32" fill="#0B0C0E" />
              <rect x="1.25" y="1.25" width="29.5" height="29.5" stroke="#D4F92A" strokeWidth="2.5" />
              <path d="M8.5 10.5L14 15.5L8.5 20.5" stroke="#D4F92A" strokeWidth="2.8" strokeLinecap="square" />
              <rect x="16" y="18.5" width="7.5" height="2.8" fill="#D4F92A" />
            </svg>
          </div>
          {onTogglePet && (
            <button
              type="button"
              onClick={onTogglePet}
              aria-pressed={!petHidden}
              aria-label={
                petHidden
                  ? locale === 'id'
                    ? 'Panggil Onyx'
                    : 'Summon Onyx'
                  : locale === 'id'
                    ? 'Sembunyikan Onyx'
                    : 'Hide Onyx'
              }
              title={
                petHidden
                  ? locale === 'id'
                    ? 'Panggil Onyx'
                    : 'Summon Onyx'
                  : locale === 'id'
                    ? 'Sembunyikan Onyx'
                    : 'Hide Onyx'
              }
              className="inline-flex h-8 items-center gap-1.5 border px-2 font-mono-code text-[11px] font-medium transition-colors hover:brightness-110"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: petHidden ? 'var(--color-border)' : 'color-mix(in srgb, var(--color-accent) 45%, var(--color-border))',
                color: petHidden ? 'var(--color-muted-foreground)' : 'var(--color-foreground)',
              }}
            >
              {petHidden ? (
                <Eye className="h-3 w-3" style={{ color: 'var(--color-accent)' }} aria-hidden="true" />
              ) : (
                <EyeOff className="h-3 w-3" style={{ color: 'var(--color-accent)' }} aria-hidden="true" />
              )}
              <span>Onyx</span>
            </button>
          )}
          <h1 className="text-base font-bold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
            {t('app.title')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label={t('cmd.buttonLabel')}
              title={`${t('cmd.buttonLabel')} (Ctrl+K)`}
              className="flex w-[180px] h-8 justify-between items-center gap-2 border px-2.5 text-[11px] font-medium transition-colors hover:brightness-110"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-muted-foreground)',
              }}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-accent)' }} aria-hidden="true" />
                <span className="hidden lg:inline truncate">{t('cmd.buttonLabel')}</span>
              </span>
              <kbd
                className="font-mono-code hidden sm:inline border px-1 py-0.5 text-[9px]"
                style={{
                  borderColor: 'var(--color-border)',
                  backgroundColor: 'var(--color-card)',
                  color: 'var(--color-muted-foreground)',
                }}
              >
                Ctrl+K
              </kbd>
            </button>
          )}

          <div className="inline-flex items-center">
            <button
              type="button"
              aria-label={t('header.undo')}
              title={t('header.undo')}
              disabled={!canUndo}
              onClick={onUndo}
              className="inline-flex h-8 w-8 items-center justify-center border border-r-0 transition-colors hover:brightness-110 disabled:opacity-35"
              style={{
                backgroundColor: 'var(--color-muted)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={t('header.redo')}
              title={t('header.redo')}
              disabled={!canRedo}
              onClick={onRedo}
              className="inline-flex h-8 w-8 items-center justify-center border transition-colors hover:brightness-110 disabled:opacity-35"
              style={{
                backgroundColor: 'var(--color-muted)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            >
              <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            title={t('header.reset')}
            onClick={onReset}
            className="inline-flex h-8 items-center gap-1.5 border px-2.5 text-[11px] font-medium transition-colors hover:brightness-110"
            style={{
              backgroundColor: 'var(--color-muted)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">{t('header.reset')}</span>
          </button>

          <button
            type="button"
            title={t('header.shareUrl')}
            onClick={onShareUrl}
            className="inline-flex h-8 items-center gap-1.5 border px-2.5 text-[11px] font-medium transition-colors hover:brightness-110"
            style={{
              backgroundColor: 'var(--color-muted)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('header.shareUrl')}</span>
          </button>

          <button
            type="button"
            aria-label={t('header.switchLang')}
            title={t('header.switchLang')}
            onClick={() => setLocale(locale === 'en' ? 'id' : 'en')}
            className="inline-flex h-8 items-center gap-1.5 border px-2.5 text-[11px] font-semibold transition-colors hover:brightness-110"
            style={{
              backgroundColor: 'var(--color-muted)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{locale.toUpperCase()}</span>
          </button>

          <button
            type="button"
            title={t('header.obsGuide')}
            onClick={onOpenGuide}
            className="inline-flex h-8 items-center gap-1.5 px-2.5 text-[11px] font-bold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('header.obsGuide')}</span>
          </button>
        </div>
      </div>
    </header>
  );
});
