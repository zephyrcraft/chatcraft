import React from 'react';
import type { Locale } from '../types/theme';

interface ErrorBoundaryState {
  hasError: boolean;
}

const ERROR_COPY: Record<
  Locale,
  { title: string; body: string; reload: string; resetAndReload: string }
> = {
  en: {
    title: 'Oops, ChatCraft crashed',
    body: 'Something broke on this page. A quick reload usually fixes it, or you can reset your current theme if it keeps happening.',
    reload: 'Reload Page',
    resetAndReload: 'Reset & Reload',
  },
  id: {
    title: 'Waduh, ChatCraft crash',
    body: 'Ada yang sempat macet di halaman ini. Coba muat ulang dulu, atau reset tema yang lagi aktif kalau masih muncul terus.',
    reload: 'Muat Ulang',
    resetAndReload: 'Reset & Muat Ulang',
  },
};

function getSafeLocale(): Locale {
  try {
    const saved = window.localStorage.getItem('chatcraft_locale');
    if (saved === 'id' || saved === 'en') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ChatCraft crashed:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    try {
      window.localStorage.removeItem('chatcraft_active_config_v3');
    } catch {
      // Ignore storage errors
    }
    window.location.hash = '';
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const copy = ERROR_COPY[getSafeLocale()];

    return (
      <div
        className="flex min-h-screen items-center justify-center p-6"
        style={{
          backgroundColor: 'var(--color-background, #0B0C0E)',
          color: 'var(--color-foreground, #F4F4F5)',
        }}
      >
        <div
          className="w-full max-w-md border p-3 flex flex-col gap-3"
          style={{
            backgroundColor: 'var(--color-card, #111316)',
            borderColor: 'var(--color-border, #23272F)',
          }}
        >
          <h1 className="text-base font-bold tracking-tight">{copy.title}</h1>
          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--color-muted-foreground, #A1A1AA)' }}
          >
            {copy.body}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="h-8 px-3 text-xs font-bold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-accent, #5EEAD4)',
                color: 'var(--color-on-accent, #0B0C0E)',
              }}
            >
              {copy.reload}
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="h-8 border px-3 text-xs font-medium transition-colors hover:bg-white/10"
              style={{
                backgroundColor: 'var(--color-background, #0B0C0E)',
                borderColor: 'var(--color-border, #23272F)',
                color: 'var(--color-foreground, #F4F4F5)',
              }}
            >
              {copy.resetAndReload}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
