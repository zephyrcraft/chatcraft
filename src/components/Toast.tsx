import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

export interface ToastState {
  message: string;
  tone: 'success' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}

export const Toast: React.FC<{ toast: ToastState | null; onDismiss?: () => void }> = ({
  toast,
  onDismiss,
}) => {
  const { t } = useI18n();
  if (!toast) return null;
  const isError = toast.tone === 'error';

  return (
    <div
      key={`${toast.tone}:${toast.message}`}
      role="status"
      aria-live="polite"
      className="animate-toast-in fixed bottom-4 right-4 z-50 overflow-hidden flex items-center gap-2 border border-l-4 px-3.5 py-2.5 text-xs font-medium shadow-2xl backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--color-card) 95%, transparent)',
        borderColor: 'var(--color-border)',
        borderLeftColor: isError ? 'var(--color-destructive)' : 'var(--color-success)',
        color: 'var(--color-foreground)',
      }}
    >
      {isError ? (
        <AlertCircle className="h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--color-success)' }} aria-hidden="true" />
      )}
      <span>{toast.message}</span>
      {toast.actionLabel && toast.onAction && (
        <button
          type="button"
          onClick={() => {
            toast.onAction?.();
            onDismiss?.();
          }}
          className="ml-1 inline-flex h-5 items-center border px-1.5 text-[10px] font-semibold transition-colors hover:bg-white/10"
          style={{
            borderColor: 'var(--color-secondary)',
            color: 'var(--color-secondary)',
            backgroundColor: 'var(--color-secondary-subtle)',
          }}
        >
          {toast.actionLabel}
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('toast.dismiss')}
          className="ml-1 inline-flex h-5 w-5 items-center justify-center transition-colors hover:bg-white/10"
          style={{ color: 'var(--color-muted-foreground)' }}
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
      <span
        aria-hidden="true"
        className="animate-toast-countdown pointer-events-none absolute bottom-0 left-0 right-0 h-[2px]"
        style={{
          backgroundColor: isError ? 'var(--color-destructive)' : 'var(--color-success)',
          opacity: 0.75,
        }}
      />
    </div>
  );
};
