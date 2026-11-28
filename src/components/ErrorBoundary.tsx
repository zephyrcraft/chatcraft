import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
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

    return (
      <div
        className="flex min-h-screen items-center justify-center p-6"
        style={{
          backgroundColor: 'var(--color-background, #0B0C0E)',
          color: 'var(--color-foreground, #F4F4F5)',
        }}
      >
        <div
          className="w-full max-w-md border p-6 flex flex-col gap-4"
          style={{
            backgroundColor: 'var(--color-card, #111316)',
            borderColor: 'var(--color-border, #23272F)',
          }}
        >
          <h1 className="text-base font-bold tracking-tight">Something went wrong</h1>
          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--color-muted-foreground, #A1A1AA)' }}
          >
            ChatCraft ran into an unexpected error. Try reloading the page, or reset your active
            theme config if the problem keeps happening.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="h-8 px-3 text-xs font-bold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-accent, #D4F92A)',
                color: 'var(--color-on-accent, #0B0C0E)',
              }}
            >
              Reload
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
              Reset &amp; Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
