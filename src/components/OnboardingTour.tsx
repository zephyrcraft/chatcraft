import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Compass, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { TranslationKey } from '../i18n/translations';

export type TourStepId =
  | 'welcome'
  | 'control-panel'
  | 'component-composer'
  | 'component-panel'
  | 'preview-toolbar'
  | 'preview-message-bar'
  | 'copy-css'
  | 'header-tools';

type Placement = 'right' | 'bottom' | 'top' | 'left';

interface TourStepDefinition {
  id: TourStepId;
  selectors?: readonly string[];
  preferredPlacement?: Placement;
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
}

const TOUR_STEPS: readonly TourStepDefinition[] = [
  {
    id: 'welcome',
    titleKey: 'tour.welcomeTitle',
    bodyKey: 'tour.welcomeBody',
  },
  {
    id: 'control-panel',
    selectors: ['[data-tour="control-panel"]'],
    preferredPlacement: 'right',
    titleKey: 'tour.step1Title',
    bodyKey: 'tour.step1Body',
  },
  {
    id: 'component-composer',
    selectors: ['#tab-component', '[data-tour="control-panel"]'],
    preferredPlacement: 'right',
    titleKey: 'tour.stepComponentTitle',
    bodyKey: 'tour.stepComponentBody',
  },
  {
    id: 'component-panel',
    selectors: ['#panel-component', '[data-tour="control-panel"]'],
    preferredPlacement: 'right',
    titleKey: 'tour.stepComponentPanelTitle',
    bodyKey: 'tour.stepComponentPanelBody',
  },
  {
    id: 'preview-toolbar',
    selectors: ['[data-tour="preview-toolbar"]'],
    preferredPlacement: 'bottom',
    titleKey: 'tour.step2Title',
    bodyKey: 'tour.step2Body',
  },
  {
    id: 'preview-message-bar',
    selectors: ['[data-tour="preview-message-bar"]'],
    preferredPlacement: 'top',
    titleKey: 'tour.step3Title',
    bodyKey: 'tour.step3Body',
  },
  {
    id: 'copy-css',
    selectors: ['[data-tour="copy-css-btn"]'],
    preferredPlacement: 'bottom',
    titleKey: 'tour.step4Title',
    bodyKey: 'tour.step4Body',
  },
  {
    id: 'header-tools',
    selectors: ['[data-tour="obs-guide-btn"]', '[data-tour="header-mobile-menu"]'],
    preferredPlacement: 'bottom',
    titleKey: 'tour.step5Title',
    bodyKey: 'tour.step5Body',
  },
];

const SPOTLIGHT_STEP_COUNT = TOUR_STEPS.length - 1;
const SPOTLIGHT_PAD = 4;
const VIEWPORT_MARGIN = 12;
const TOOLTIP_GAP = 14;

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface TooltipCoords {
  top: number;
  left: number;
  centered: boolean;
}

export interface OnboardingTourProps {
  open: boolean;
  startAtWelcome?: boolean;
  onClose: () => void;
  onBeforeStep?: (stepId: TourStepId) => void;
}

function findVisibleTarget(selectors?: readonly string[]): HTMLElement | null {
  if (!selectors || selectors.length === 0) return null;
  for (const selector of selectors) {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return el;
    }
  }
  return null;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.max(min, Math.min(max, value));
}

function computeTooltipCoords(
  target: SpotlightRect | null,
  tooltipWidth: number,
  tooltipHeight: number,
  preferred: Placement
): TooltipCoords {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  if (!target) {
    return {
      top: Math.max(VIEWPORT_MARGIN, Math.round((vh - tooltipHeight) / 2)),
      left: Math.max(VIEWPORT_MARGIN, Math.round((vw - tooltipWidth) / 2)),
      centered: true,
    };
  }

  const paddedLeft = target.left - SPOTLIGHT_PAD;
  const paddedTop = target.top - SPOTLIGHT_PAD;
  const paddedRight = target.left + target.width + SPOTLIGHT_PAD;
  const paddedBottom = target.top + target.height + SPOTLIGHT_PAD;
  const targetCenterX = target.left + target.width / 2;
  const targetCenterY = target.top + target.height / 2;

  const order: Placement[] = [
    preferred,
    ...(['bottom', 'top', 'right', 'left'] as Placement[]).filter((p) => p !== preferred),
  ];

  for (const placement of order) {
    if (placement === 'right' && paddedRight + TOOLTIP_GAP + tooltipWidth + VIEWPORT_MARGIN <= vw) {
      return {
        top: Math.round(
          clamp(targetCenterY - tooltipHeight / 2, VIEWPORT_MARGIN, vh - tooltipHeight - VIEWPORT_MARGIN)
        ),
        left: Math.round(paddedRight + TOOLTIP_GAP),
        centered: false,
      };
    }
    if (placement === 'left' && paddedLeft - TOOLTIP_GAP - tooltipWidth >= VIEWPORT_MARGIN) {
      return {
        top: Math.round(
          clamp(targetCenterY - tooltipHeight / 2, VIEWPORT_MARGIN, vh - tooltipHeight - VIEWPORT_MARGIN)
        ),
        left: Math.round(paddedLeft - TOOLTIP_GAP - tooltipWidth),
        centered: false,
      };
    }
    if (placement === 'bottom' && paddedBottom + TOOLTIP_GAP + tooltipHeight + VIEWPORT_MARGIN <= vh) {
      return {
        top: Math.round(paddedBottom + TOOLTIP_GAP),
        left: Math.round(
          clamp(targetCenterX - tooltipWidth / 2, VIEWPORT_MARGIN, vw - tooltipWidth - VIEWPORT_MARGIN)
        ),
        centered: false,
      };
    }
    if (placement === 'top' && paddedTop - TOOLTIP_GAP - tooltipHeight >= VIEWPORT_MARGIN) {
      return {
        top: Math.round(paddedTop - TOOLTIP_GAP - tooltipHeight),
        left: Math.round(
          clamp(targetCenterX - tooltipWidth / 2, VIEWPORT_MARGIN, vw - tooltipWidth - VIEWPORT_MARGIN)
        ),
        centered: false,
      };
    }
  }

  // Fallback: place neatly inside the viewport without overflowing
  const preferBottom = vh - paddedBottom >= paddedTop;
  const fallbackTop = preferBottom
    ? clamp(paddedBottom + TOOLTIP_GAP, VIEWPORT_MARGIN, vh - tooltipHeight - VIEWPORT_MARGIN)
    : clamp(paddedTop - TOOLTIP_GAP - tooltipHeight, VIEWPORT_MARGIN, vh - tooltipHeight - VIEWPORT_MARGIN);

  return {
    top: Math.round(fallbackTop),
    left: Math.round(
      clamp(targetCenterX - tooltipWidth / 2, VIEWPORT_MARGIN, vw - tooltipWidth - VIEWPORT_MARGIN)
    ),
    centered: false,
  };
}

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  open,
  startAtWelcome = true,
  onClose,
  onBeforeStep,
}) => {
  const { t } = useI18n();
  const [stepIndex, setStepIndex] = useState(() => (startAtWelcome ? 0 : 1));
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [tooltipCoords, setTooltipCoords] = useState<TooltipCoords>({
    top: 0,
    left: 0,
    centered: true,
  });
  const cardRef = useRef<HTMLDivElement | null>(null);
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) {
      setStepIndex(startAtWelcome ? 0 : 1);
    }
  }, [open, startAtWelcome]);

  const currentStep = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isWelcome = currentStep.id === 'welcome';
  const isFirstSpotlight = stepIndex === 1;
  const isLastStep = stepIndex === TOUR_STEPS.length - 1;

  const handleNext = useCallback(() => {
    if (isLastStep) {
      onClose();
      return;
    }
    setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
  }, [isLastStep, onClose]);

  const handleBack = useCallback(() => {
    setStepIndex((i) => Math.max(1, i - 1));
  }, []);

  // Notify parent before measuring target (e.g., to expand collapsed panels)
  useEffect(() => {
    if (!open) return;
    onBeforeStep?.(currentStep.id);
  }, [open, currentStep.id, onBeforeStep]);

  const measureAndPosition = useCallback(() => {
    if (!open) return;
    const cardEl = cardRef.current;
    const cardWidth = cardEl?.offsetWidth || Math.min(340, window.innerWidth - VIEWPORT_MARGIN * 2);
    const cardHeight = cardEl?.offsetHeight || 200;

    if (isWelcome) {
      setTargetRect(null);
      setTooltipCoords(computeTooltipCoords(null, cardWidth, cardHeight, 'bottom'));
      return;
    }

    const targetEl = findVisibleTarget(currentStep.selectors);
    if (!targetEl) {
      setTargetRect(null);
      setTooltipCoords(computeTooltipCoords(null, cardWidth, cardHeight, 'bottom'));
      return;
    }

    const rect = targetEl.getBoundingClientRect();
    const clampedTop = clamp(rect.top, 0, window.innerHeight);
    const clampedLeft = clamp(rect.left, 0, window.innerWidth);
    const clampedRight = clamp(rect.right, 0, window.innerWidth);
    const clampedBottom = clamp(rect.bottom, 0, window.innerHeight);

    const nextRect: SpotlightRect = {
      top: clampedTop,
      left: clampedLeft,
      width: Math.max(0, clampedRight - clampedLeft),
      height: Math.max(0, clampedBottom - clampedTop),
    };

    const validRect = nextRect.width > 0 && nextRect.height > 0 ? nextRect : null;
    setTargetRect(validRect);
    setTooltipCoords(
      computeTooltipCoords(
        validRect,
        cardWidth,
        cardHeight,
        currentStep.preferredPlacement ?? 'bottom'
      )
    );
  }, [open, isWelcome, currentStep]);

  // Scroll target into view when entering a spotlight step, then measure
  useLayoutEffect(() => {
    if (!open) return;
    if (!isWelcome) {
      const targetEl = findVisibleTarget(currentStep.selectors);
      if (targetEl && typeof targetEl.scrollIntoView === 'function') {
        const rect = targetEl.getBoundingClientRect();
        const outOfView =
          rect.top < 0 ||
          rect.bottom > window.innerHeight ||
          rect.left < 0 ||
          rect.right > window.innerWidth;
        if (outOfView) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
      }
    }

    measureAndPosition();
    const rafId = window.requestAnimationFrame(measureAndPosition);
    // Re-measure after panel expand transitions (~220ms) or smooth scroll settle
    const settleTimer = window.setTimeout(measureAndPosition, 240);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
    };
  }, [open, isWelcome, currentStep, measureAndPosition]);

  useEffect(() => {
    if (!open) return;
    const onViewportChange = () => measureAndPosition();
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    let resizeObserver: ResizeObserver | null = null;
    if (!isWelcome && typeof ResizeObserver !== 'undefined') {
      const targetEl = findVisibleTarget(currentStep.selectors);
      if (targetEl) {
        resizeObserver = new ResizeObserver(() => measureAndPosition());
        resizeObserver.observe(targetEl);
      }
    }

    return () => {
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
      resizeObserver?.disconnect();
    };
  }, [open, isWelcome, currentStep, measureAndPosition]);

  // Focus primary action when opening or switching steps
  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => {
      primaryBtnRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [open, stepIndex]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      // Allow normal cursor navigation when typing inside an interactive highlighted control
      const activeEl = document.activeElement as HTMLElement | null;
      const isTyping = Boolean(
        activeEl &&
          (activeEl.isContentEditable ||
            activeEl.tagName === 'TEXTAREA' ||
            activeEl.tagName === 'SELECT' ||
            (activeEl.tagName === 'INPUT' &&
              ['text', 'number', 'search', 'url'].includes((activeEl as HTMLInputElement).type)))
      );
      if (isTyping) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' && !isWelcome && !isFirstSpotlight) {
        e.preventDefault();
        handleBack();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, isWelcome, isFirstSpotlight, handleNext, handleBack, onClose]);

  if (!open) return null;

  const cutout = targetRect
    ? (() => {
        const left = Math.max(0, targetRect.left - SPOTLIGHT_PAD);
        const top = Math.max(0, targetRect.top - SPOTLIGHT_PAD);
        const right = Math.min(
          window.innerWidth,
          targetRect.left + targetRect.width + SPOTLIGHT_PAD
        );
        const bottom = Math.min(
          window.innerHeight,
          targetRect.top + targetRect.height + SPOTLIGHT_PAD
        );
        return {
          x: left,
          y: top,
          w: Math.max(0, right - left),
          h: Math.max(0, bottom - top),
        };
      })()
    : null;

  const cutoutRight = cutout ? cutout.x + cutout.w : 0;
  const cutoutBottom = cutout ? cutout.y + cutout.h : 0;

  return (
    <div
      className="fixed inset-0 z-[70] pointer-events-none"
      role="dialog"
      aria-modal="true"
      aria-label={t('tour.dialogLabel')}
      data-testid="onboarding-tour"
      data-tour-step={currentStep.id}
    >
      {/* Interactive spotlight: 4 surrounding backdrop panels block outside clicks while leaving the cutout interactive */}
      {cutout ? (
        <>
          <div
            aria-hidden="true"
            className="fixed pointer-events-auto transition-all duration-200 ease-out"
            style={{
              top: 0,
              left: 0,
              right: 0,
              height: cutout.y,
              backgroundColor: 'rgba(8, 9, 12, 0.74)',
            }}
            onClick={(e) => e.stopPropagation()}
          />
          <div
            aria-hidden="true"
            className="fixed pointer-events-auto transition-all duration-200 ease-out"
            style={{
              top: cutoutBottom,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(8, 9, 12, 0.74)',
            }}
            onClick={(e) => e.stopPropagation()}
          />
          <div
            aria-hidden="true"
            className="fixed pointer-events-auto transition-all duration-200 ease-out"
            style={{
              top: cutout.y,
              left: 0,
              width: cutout.x,
              height: cutout.h,
              backgroundColor: 'rgba(8, 9, 12, 0.74)',
            }}
            onClick={(e) => e.stopPropagation()}
          />
          <div
            aria-hidden="true"
            className="fixed pointer-events-auto transition-all duration-200 ease-out"
            style={{
              top: cutout.y,
              left: cutoutRight,
              right: 0,
              height: cutout.h,
              backgroundColor: 'rgba(8, 9, 12, 0.74)',
            }}
            onClick={(e) => e.stopPropagation()}
          />
        </>
      ) : (
        <div
          className="animate-backdrop-in fixed inset-0 pointer-events-auto backdrop-blur-[4px]"
          style={{ backgroundColor: 'rgba(8, 9, 12, 0.74)' }}
          aria-hidden="true"
        />
      )}

      {/* Mint Ice sharp highlight border around the active target */}
      {cutout && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none transition-all duration-200 ease-out"
          style={{
            top: cutout.y,
            left: cutout.x,
            width: cutout.w,
            height: cutout.h,
            border: '2px solid var(--color-accent)',
            boxShadow: '0 0 0 1px rgba(94, 234, 212, 0.25), 0 0 24px rgba(94, 234, 212, 0.16)',
          }}
        />
      )}

      {/* Tour Card */}
      <div
        className={
          tooltipCoords.centered
            ? 'fixed inset-0 z-10 flex items-center justify-center p-3 pointer-events-none'
            : 'fixed inset-0 z-10 pointer-events-none'
        }
      >
        <div
          ref={cardRef}
          className={`pointer-events-auto border shadow-2xl animate-panel-in ${
            tooltipCoords.centered
              ? 'w-[min(380px,calc(100vw-24px))]'
              : 'fixed w-[min(340px,calc(100vw-24px))]'
          }`}
          style={{
            top: tooltipCoords.centered ? undefined : tooltipCoords.top,
            left: tooltipCoords.centered ? undefined : tooltipCoords.left,
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-foreground)',
          }}
        >
        {/* Top bar */}
        <div
          className="flex items-center justify-between gap-2 border-b p-3"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Compass
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--color-accent)' }}
              aria-hidden="true"
            />
            {isWelcome ? (
              <span
                className="font-mono-code text-[10px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--color-accent)' }}
              >
                {t('tour.welcomeBadge')}
              </span>
            ) : (
              <span
                className="font-mono-code text-[11px] font-medium"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                {t('tour.stepCounter')}{' '}
                <span style={{ color: 'var(--color-foreground)' }}>
                  {stepIndex} / {SPOTLIGHT_STEP_COUNT}
                </span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('tour.close')}
            title={t('tour.close')}
            className="inline-flex h-6 w-6 items-center justify-center text-[var(--color-muted-foreground)] transition-colors hover:bg-white/[0.08] hover:text-[var(--color-foreground)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3 flex flex-col gap-2">
          <h2 className="text-sm font-bold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
            {t(currentStep.titleKey)}
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--color-muted-foreground)' }}>
            {t(currentStep.bodyKey)}
          </p>

          {!isWelcome && (
            <div className="mt-1.5 flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: SPOTLIGHT_STEP_COUNT }, (_, idx) => {
                const active = idx + 1 <= stepIndex;
                return (
                  <span
                    key={idx}
                    className="h-1 flex-1 transition-colors duration-150"
                    style={{
                      backgroundColor: active ? 'var(--color-accent)' : 'var(--color-border)',
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div
          className="flex items-center justify-between gap-2 border-t p-3"
          style={{
            backgroundColor: 'var(--color-background)',
            borderColor: 'var(--color-border)',
          }}
        >
          {isWelcome ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 items-center justify-center border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-[11px] font-medium text-[var(--color-muted-foreground)] transition-colors hover:bg-white/[0.08] hover:border-white/25 hover:text-[var(--color-foreground)]"
              >
                {t('tour.skip')}
              </button>
              <button
                ref={primaryBtnRef}
                type="button"
                onClick={handleNext}
                className="inline-flex h-8 items-center justify-center gap-2 px-3.5 text-[11px] font-bold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--color-accent)',
                  color: 'var(--color-on-accent)',
                }}
              >
                <span>{t('tour.start')}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 items-center justify-center px-2 text-[11px] font-medium text-[var(--color-muted-foreground)] transition-colors hover:bg-white/[0.08] hover:text-[var(--color-foreground)]"
              >
                {t('tour.skip')}
              </button>

              <div className="flex items-center gap-1">
                {!isFirstSpotlight && (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex h-8 items-center justify-center gap-1 border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 text-[11px] font-medium text-[var(--color-foreground)] transition-colors hover:bg-white/[0.08] hover:border-white/25"
                  >
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                    <span>{t('tour.back')}</span>
                  </button>
                )}
                <button
                  ref={primaryBtnRef}
                  type="button"
                  onClick={handleNext}
                  className="inline-flex h-8 items-center justify-center gap-2 px-3 text-[11px] font-bold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--color-accent)',
                    color: 'var(--color-on-accent)',
                  }}
                >
                  {isLastStep ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('tour.done')}</span>
                    </>
                  ) : (
                    <>
                      <span>{t('tour.next')}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
        </div>
      </div>
    </div>
  );
};
