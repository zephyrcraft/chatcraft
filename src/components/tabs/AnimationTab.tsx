import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Ban,
  Cloud,
  Contrast,
  FlipVertical2,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import type { ChatThemeConfig } from '../../types/theme';
import {
  CardSelectControl,
  SectionCard,
  SliderControl,
  ToggleControl,
} from '../controls/ControlPrimitives';

export interface AnimationTabProps {
  animation: ChatThemeConfig['animation'];
  subTab: 'entrance' | 'exit';
  onSubTabChange: (tab: 'entrance' | 'exit') => void;
  onChangeAnimation: (patch: Partial<ChatThemeConfig['animation']>) => void;
  onTestAnimation?: () => void;
  onTestExitAnimation?: () => void;
}

export const AnimationTab: React.FC<AnimationTabProps> = ({
  animation,
  subTab,
  onSubTabChange,
  onChangeAnimation,
  onTestAnimation,
  onTestExitAnimation,
}) => {
  const { t } = useI18n();

  const updateAnimation = <K extends keyof ChatThemeConfig['animation']>(
    key: K,
    value: ChatThemeConfig['animation'][K]
  ) => onChangeAnimation({ [key]: value } as Partial<ChatThemeConfig['animation']>);

  return (
    <>
      <div
        role="tablist"
        aria-label={t('tab.animation')}
        className="grid grid-cols-2 border p-1 gap-1"
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'entrance'}
          onClick={() => onSubTabChange('entrance')}
          className={`inline-flex h-8 items-center justify-center gap-2 text-xs transition-colors duration-150 ${
            subTab === 'entrance'
              ? 'font-semibold'
              : 'font-medium hover:bg-white/[0.06] hover:text-[var(--color-foreground)]'
          }`}
          style={{
            backgroundColor: subTab === 'entrance' ? 'var(--color-secondary-subtle)' : undefined,
            color:
              subTab === 'entrance'
                ? 'var(--color-secondary)'
                : 'var(--color-muted-foreground)',
            borderBottom: subTab === 'entrance' ? '2px solid var(--color-secondary)' : '2px solid transparent',
          }}
        >
          <span>{t('anim.tabEntrance')}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'exit'}
          onClick={() => onSubTabChange('exit')}
          className={`inline-flex h-8 items-center justify-center gap-2 text-xs transition-colors duration-150 ${
            subTab === 'exit'
              ? 'font-semibold'
              : 'font-medium hover:bg-white/[0.06] hover:text-[var(--color-foreground)]'
          }`}
          style={{
            backgroundColor: subTab === 'exit' ? 'var(--color-secondary-subtle)' : undefined,
            color:
              subTab === 'exit'
                ? 'var(--color-secondary)'
                : 'var(--color-muted-foreground)',
            borderBottom: subTab === 'exit' ? '2px solid var(--color-secondary)' : '2px solid transparent',
          }}
        >
          <span>{t('anim.tabExit')}</span>
          {animation.autoHideEnabled && (
            <span
              className="inline-block h-1.5 w-1.5 shrink-0"
              style={{
                borderRadius: '9999px',
                backgroundColor: 'var(--color-accent)',
              }}
              aria-hidden="true"
            />
          )}
        </button>
      </div>

      {subTab === 'entrance' && (
        <SectionCard title={t('anim.entranceTitle')}>
          <SliderControl
            label={t('anim.durationMs')}
            value={animation.durationMs}
            min={100}
            max={1000}
            step={25}
            unit="ms"
            onChange={(v) => updateAnimation('durationMs', v)}
          />
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
              {t('anim.easing')}
            </span>
            <div
              role="radiogroup"
              aria-label={t('anim.easing')}
              className="grid grid-cols-2 gap-1 border p-1"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
              }}
            >
              {(
                [
                  { value: 'auto', label: t('anim.easingAuto'), full: true },
                  { value: 'smooth', label: t('anim.easingSmooth'), full: false },
                  { value: 'snappy', label: t('anim.easingSnappy'), full: false },
                  { value: 'bouncy', label: t('anim.easingBouncy'), full: false },
                  { value: 'linear', label: t('anim.easingLinear'), full: false },
                ] as const
              ).map((opt) => {
                const active = (animation.easing ?? 'auto') === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      updateAnimation('easing', opt.value);
                      if (animation.entrance !== 'none') {
                        onTestAnimation?.();
                      }
                    }}
                    className={`${opt.full ? 'col-span-2 ' : ''}inline-flex h-7 items-center justify-center px-2 text-xs transition-colors duration-150 ${
                      active
                        ? 'font-bold'
                        : 'font-medium hover:bg-white/[0.06] hover:text-[var(--color-foreground)]'
                    }`}
                    style={{
                      backgroundColor: active ? 'var(--color-secondary-subtle)' : undefined,
                      color: active
                        ? 'var(--color-secondary)'
                        : 'var(--color-muted-foreground)',
                      borderBottom: active ? '2px solid var(--color-secondary)' : '2px solid transparent',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
          <CardSelectControl
            label={t('anim.entranceType')}
            value={animation.entrance}
            columns={2}
            options={[
              {
                value: 'none',
                label: t('anim.none'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex">
                      <Ban className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'fade',
                label: t('anim.fade'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-in-fade">
                      <Contrast className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'slide-up',
                label: t('anim.slideUp'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-in-slide-up">
                      <ArrowUp className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'slide-down',
                label: t('anim.slideDown'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-in-slide-down">
                      <ArrowDown className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'slide-left',
                label: t('anim.slideLeft'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-in-slide-left">
                      <ArrowLeft className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'slide-right',
                label: t('anim.slideRight'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-in-slide-right">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'zoom-out',
                label: t('anim.zoomOut'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-in-zoom-out">
                      <ZoomOut className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'zoom-in',
                label: t('anim.zoomIn'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-in-zoom-in">
                      <ZoomIn className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'pop',
                label: t('anim.pop'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-in-pop">
                      <Sparkles className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'blur-in',
                label: t('anim.blurIn'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-in-blur-in">
                      <Cloud className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'flip-x',
                label: t('anim.flipX'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-in-flip-x">
                      <FlipVertical2 className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'wipe-right',
                label: t('anim.wipeRight'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-in-wipe-right">
                      <PanelLeftOpen className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
            ]}
            onChange={(v) => {
              updateAnimation('entrance', v);
              onTestAnimation?.();
            }}
          />
        </SectionCard>
      )}

      {subTab === 'exit' && (
        <SectionCard title={t('anim.autoHideTitle')}>
          <ToggleControl
            label={t('anim.autoHideEnabled')}
            checked={animation.autoHideEnabled}
            onChange={(v) => updateAnimation('autoHideEnabled', v)}
          />
          <SliderControl
            label={t('anim.autoHideDelaySec')}
            value={animation.autoHideDelaySec}
            min={5}
            max={120}
            unit="s"
            onChange={(v) => updateAnimation('autoHideDelaySec', v)}
          />
          <SliderControl
            label={t('anim.autoHideFadeMs')}
            value={animation.autoHideFadeMs}
            min={200}
            max={2000}
            step={50}
            unit="ms"
            onChange={(v) => updateAnimation('autoHideFadeMs', v)}
          />
          <CardSelectControl
            label={t('anim.exitType')}
            value={animation.exitStyle ?? 'fade'}
            columns={2}
            options={[
              {
                value: 'none',
                label: t('anim.exitNone'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-none">
                      <Ban className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'fade',
                label: t('anim.exitFade'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-fade">
                      <Contrast className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'slide-up',
                label: t('anim.exitSlideUp'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-slide-up">
                      <ArrowUp className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'slide-down',
                label: t('anim.exitSlideDown'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-slide-down">
                      <ArrowDown className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'slide-left',
                label: t('anim.exitSlideLeft'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-slide-left">
                      <ArrowLeft className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'slide-right',
                label: t('anim.exitSlideRight'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-slide-right">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'zoom-out',
                label: t('anim.exitZoomOut'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-zoom-out">
                      <ZoomOut className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'zoom-in',
                label: t('anim.exitZoomIn'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-zoom-in">
                      <ZoomIn className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'pop',
                label: t('anim.exitPop'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-pop">
                      <Sparkles className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'blur-out',
                label: t('anim.exitBlurOut'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-blur-out">
                      <Cloud className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'flip-x',
                label: t('anim.exitFlipX'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-flip-x">
                      <FlipVertical2 className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
              {
                value: 'wipe-left',
                label: t('anim.exitWipeLeft'),
                preview: (
                  <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)] group-aria-checked:text-[var(--color-accent)]">
                    <span className="inline-flex anim-preview-out-wipe-left">
                      <PanelLeftClose className="h-4 w-4" />
                    </span>
                  </div>
                ),
              },
            ]}
            onChange={(v) => {
              updateAnimation('exitStyle', v);
              if (animation.autoHideEnabled) {
                onTestExitAnimation?.();
              }
            }}
          />
        </SectionCard>
      )}
    </>
  );
};
