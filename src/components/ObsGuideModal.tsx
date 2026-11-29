import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, Copy, MonitorPlay, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { ViewportSize } from '../types/theme';

interface ObsGuideModalProps {
  open: boolean;
  viewport?: ViewportSize;
  onClose: () => void;
  onCopyTemplate: () => void;
}

const YOUTUBE_POPOUT_TEMPLATE = 'https://www.youtube.com/live_chat?is_popout=1&v=VIDEO_ID';

export const ObsGuideModal: React.FC<ObsGuideModalProps> = ({
  open,
  viewport,
  onClose,
  onCopyTemplate,
}) => {
  const { t } = useI18n();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    // Fallback for browsers without native closedby="any" light dismiss
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        if (typeof dialog.close === 'function') dialog.close();
        else onClose();
      }
    };

    const supportsClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;
    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      }
    };
  }, [onClose]);

  const handleCopyTemplate = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(YOUTUBE_POPOUT_TEMPLATE);
      }
      setCopiedUrl(true);
      onCopyTemplate();
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (!open) return null;

  const steps = [
    {
      num: '01',
      title: t('guide.step1Title').replace(/^1\.\s*/, ''),
      desc: t('guide.step1Desc'),
      extra: (
        <div
          className="mt-3 flex items-stretch border overflow-hidden"
          style={{
            backgroundColor: 'var(--color-code-bg)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div className="flex-1 min-w-0 h-8 overflow-x-auto px-3 py-2 flex items-center">
            <code className="font-mono-code text-[11px] text-slate-200 whitespace-nowrap select-all">
              {YOUTUBE_POPOUT_TEMPLATE}
            </code>
          </div>
          <button
            type="button"
            onClick={handleCopyTemplate}
            aria-label={t('guide.copyUrlTemplate')}
            className="inline-flex items-center h-8 gap-2 border-l px-3 text-[11px] font-semibold transition-colors shrink-0 hover:bg-white/[0.08]"
            style={{
              borderColor: 'var(--color-border)',
              backgroundColor: copiedUrl ? 'var(--color-accent)' : 'var(--color-muted)',
              color: copiedUrl ? 'var(--color-on-accent)' : 'var(--color-foreground)',
            }}
          >
            {copiedUrl ? (
              <>
                <Check className="h-3.5 w-3.5 animate-pop-in" aria-hidden="true" />
                <span>{t('output.copied')}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('guide.copyShort')}</span>
              </>
            )}
          </button>
        </div>
      ),
    },
    {
      num: '02',
      title: t('guide.step2Title').replace(/^2\.\s*/, ''),
      desc: t('guide.step2Desc'),
      extra: (
        <div className="mt-3 flex flex-col gap-2">
          {viewport?.preset === 'custom' && (
            <div
              className="flex items-center justify-between border px-2.5 py-1.5 text-[11px]"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-accent)',
                boxShadow: '0 0 0 1px var(--color-accent)',
              }}
            >
              <span className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--color-foreground)' }}>
                <span>{t('guide.currentPreviewSize')}</span>
                <span
                  className="px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: 'var(--color-accent)',
                    color: 'var(--color-on-accent)',
                  }}
                >
                  {t('presets.active')}
                </span>
              </span>
              <span className="font-mono-code font-semibold" style={{ color: 'var(--color-accent)' }}>
                {viewport.width} × {viewport.height}
              </span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'half-height', label: t('guide.halfHeight'), dims: '420 × 540' },
                { id: 'full-height', label: t('guide.fullHeight'), dims: '420 × 1080' },
                { id: 'horizontal-half', label: t('guide.halfBar'), dims: '960 × 120' },
                { id: 'horizontal-full', label: t('guide.fullBar'), dims: '1920 × 120' },
              ] as const
            ).map((item) => {
              const isActive = viewport?.preset === item.id;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 border px-2.5 py-1.5 text-[11px]"
                  style={{
                    backgroundColor: 'var(--color-background)',
                    borderColor: isActive ? 'var(--color-accent)' : 'var(--color-border)',
                    boxShadow: isActive ? '0 0 0 1px var(--color-accent)' : undefined,
                  }}
                >
                  <span
                    className="flex items-center gap-1.5 min-w-0 truncate"
                    style={{ color: isActive ? 'var(--color-foreground)' : 'var(--color-muted-foreground)' }}
                  >
                    <span className="truncate">{item.label}</span>
                    {isActive && (
                      <span
                        className="shrink-0 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                        style={{
                          backgroundColor: 'var(--color-accent)',
                          color: 'var(--color-on-accent)',
                        }}
                      >
                        {t('presets.active')}
                      </span>
                    )}
                  </span>
                  <span className="font-mono-code shrink-0 font-semibold" style={{ color: 'var(--color-accent)' }}>
                    {item.dims}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ),
    },
    {
      num: '03',
      title: t('guide.step3Title').replace(/^3\.\s*/, ''),
      desc: t('guide.step3Desc'),
      extra: null,
    },
    {
      num: '04',
      title: t('guide.step4Title').replace(/^4\.\s*/, ''),
      desc: t('guide.step4Desc'),
      extra: null,
    },
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[94vw] max-w-xl border p-0 shadow-2xl overflow-hidden"
      style={{
        backgroundColor: 'var(--color-card)',
        borderColor: 'var(--color-border)',
        color: 'var(--color-foreground)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between gap-3 border-b p-3"
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            <MonitorPlay className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h1 id={titleId} className="text-sm font-bold tracking-tight">
              {t('guide.title')}
            </h1>
            <p className="text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>
              {t('guide.subtitle')}
            </p>
          </div>
        </div>
        <form method="dialog">
          <button
            type="submit"
            aria-label={t('guide.close')}
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)] transition-colors hover:bg-white/10 hover:text-[var(--color-foreground)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>

      {/* Full-Width Step Cards (No Empty Left Gutter) */}
      <ol className="divide-y max-h-[70vh] overflow-y-auto" style={{ borderColor: 'var(--color-border)' }}>
        {steps.map((step) => (
          <li
            key={step.num}
            className="p-3"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="font-mono-code inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold tracking-wider"
                style={{
                  backgroundColor: 'var(--color-accent)',
                  color: 'var(--color-on-accent)',
                }}
              >
                {t('guide.stepBadge')} {step.num}
              </span>
              <h2 className="text-xs font-bold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
                {step.title}
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--color-muted-foreground)' }}>
              {step.desc}
            </p>
            {step.extra}
          </li>
        ))}
      </ol>

      {/* Footer */}
      <div
        className="flex items-center justify-between border-t p-3"
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        <span className="font-mono-code text-[10px] uppercase tracking-wider" style={{ color: 'var(--color-muted-foreground)' }}>
          {t('modal.escToClose')}
        </span>
        <form method="dialog">
            <button
            type="submit"
            autoFocus
            onClick={onClose}
            className="h-8 px-4 text-xs font-bold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            {t('guide.close')}
          </button>
        </form>
      </div>
    </dialog>
  );
};
