import React, { useEffect, useId, useRef } from 'react';
import { Coffee, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface DonationModalProps {
  open: boolean;
  onClose: () => void;
}

export const DonationModal: React.FC<DonationModalProps> = ({ open, onClose }) => {
  const { t } = useI18n();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopBgm = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
  };

  useEffect(() => {
    if (typeof Audio === 'undefined') return;

    if (open) {
      if (!audioRef.current) {
        const audio = new Audio('/audio/donation-bgm.mp3');
        audio.loop = true;
        audio.volume = 0.65;
        audioRef.current = audio;
      }
      const audio = audioRef.current;
      audio.loop = true;
      audio.currentTime = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Ignore autoplay restrictions in headless/test environments
        });
      }
    } else {
      stopBgm();
    }
  }, [open]);

  useEffect(() => {
    return () => {
      stopBgm();
    };
  }, []);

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
      stopBgm();
      onClose();
    };
    dialog.addEventListener('close', handleClose);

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
  }, [open, onClose]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[94vw] max-w-sm border p-0 shadow-2xl overflow-hidden"
      style={{
        backgroundColor: 'var(--color-card)',
        borderColor: 'var(--color-border)',
        color: 'var(--color-foreground)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between gap-3 border-b px-4 py-3"
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            <Coffee className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 id={titleId} className="text-xs font-bold tracking-tight truncate">
              {t('donate.title')}
            </h1>
            <p className="text-[11px] mt-1 truncate" style={{ color: 'var(--color-muted-foreground)' }}>
              {t('donate.subtitle')}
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

      {/* Body */}
      <div className="flex flex-col items-center gap-4 p-5 text-center">
        <p className="whitespace-pre-line text-xs leading-relaxed" style={{ color: 'var(--color-muted-foreground)' }}>
          {t('donate.desc')}
        </p>

        <div
          className="flex h-56 w-56 items-center justify-center border bg-white p-2"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <img
            src="/qr-donation.png"
            alt="Donation QR Code"
            className="h-full w-full object-contain"
          />
        </div>
      </div>

      {/* Footer */}
      <div
        className="flex items-center justify-between border-t px-4 py-3"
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
