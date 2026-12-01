import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  Flame,
  ImagePlus,
  Monitor,
  Palette,
  Pause,
  Play,
  Smartphone,
  SplitSquareHorizontal,
  Sun,
  Zap,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import type { PreviewBackdrop, ViewportSize } from '../../types/theme';
import { StudioColorPicker } from '../controls/StudioColorPicker';
import type { SceneMode } from './useSceneLayout';

export type StreamMode = 'off' | '1x' | '2x' | 'raid';

export interface PreviewToolbarProps {
  backdrop: PreviewBackdrop;
  onBackdropChange: (backdrop: PreviewBackdrop) => void;
  customBackdropColor: string;
  onCustomBackdropColorChange: (color: string) => void;
  backdropImageUrl: string | null;
  onBgImageUpload: (file: File) => void;
  flashCheck: boolean;
  onToggleFlashCheck: () => void;
  comparingOriginal?: boolean;
  onCompareChange?: (comparing: boolean) => void;
  viewport: ViewportSize;
  onViewportChange: React.Dispatch<React.SetStateAction<ViewportSize>>;
  sceneMode: SceneMode;
  onSceneModeChange: (mode: SceneMode) => void;
  streamMode: StreamMode;
  onStreamModeChange: React.Dispatch<React.SetStateAction<StreamMode>>;
  exportingPng: boolean;
  onExportPng: () => void;
}

export const PreviewToolbar: React.FC<PreviewToolbarProps> = ({
  backdrop,
  onBackdropChange,
  customBackdropColor,
  onCustomBackdropColorChange,
  backdropImageUrl,
  onBgImageUpload,
  flashCheck,
  onToggleFlashCheck,
  comparingOriginal = false,
  onCompareChange,
  viewport,
  onViewportChange,
  sceneMode,
  onSceneModeChange,
  streamMode,
  onStreamModeChange,
  exportingPng,
  onExportPng,
}) => {
  const { t } = useI18n();
  const [openMenu, setOpenMenu] = useState<'backdrop' | 'canvas' | null>(null);
  const [menuLeft, setMenuLeft] = useState(12);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const toolbarScrollRef = useRef<HTMLDivElement | null>(null);
  const backdropBtnRef = useRef<HTMLButtonElement | null>(null);
  const canvasBtnRef = useRef<HTMLButtonElement | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);

  const toggleToolbarMenu = (menu: 'backdrop' | 'canvas', btnEl: HTMLButtonElement | null) => {
    setOpenMenu((prev) => {
      if (prev === menu) return null;
      const toolbarEl = toolbarRef.current;
      if (toolbarEl && btnEl) {
        const tRect = toolbarEl.getBoundingClientRect();
        const bRect = btnEl.getBoundingClientRect();
        const popoverWidth = menu === 'canvas' ? 208 : 144;
        const maxLeft = Math.max(8, tRect.width - popoverWidth - 8);
        const rawLeft =
          menu === 'canvas'
            ? bRect.left - tRect.left + bRect.width / 2 - popoverWidth / 2
            : bRect.left - tRect.left;
        setMenuLeft(Math.max(8, Math.min(maxLeft, Math.round(rawLeft))));
      } else {
        setMenuLeft(12);
      }
      return menu;
    });
  };

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.('[data-color-picker-popover="true"]')) {
        return;
      }
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  return (
    <div
      ref={toolbarRef}
      data-tour="preview-toolbar"
      className="relative z-30 h-14 border-b shrink-0"
      style={{
        backgroundColor: 'var(--color-card)',
        borderColor: 'var(--color-border)',
      }}
    >
      <input
        ref={bgFileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onBgImageUpload(file);
          e.target.value = '';
        }}
        className="hidden"
      />

      <div
        ref={toolbarScrollRef}
        onScroll={() => {
          if (openMenu) setOpenMenu(null);
        }}
        onWheel={(e) => {
          const el = toolbarScrollRef.current;
          if (!el || el.scrollWidth <= el.clientWidth) return;
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            el.scrollLeft += e.deltaY;
          }
        }}
        className="no-scrollbar flex h-full w-full flex-nowrap items-center gap-2 overflow-x-auto overflow-y-hidden p-3"
      >
        {/* Left Group: Backdrop Popover + Flash + Export PNG */}
        <div className="flex flex-1 items-center justify-start gap-2 shrink-0">
          <button
            ref={backdropBtnRef}
            type="button"
            aria-expanded={openMenu === 'backdrop'}
            aria-haspopup="menu"
            onClick={() => toggleToolbarMenu('backdrop', backdropBtnRef.current)}
            className="inline-flex h-8 shrink-0 items-center gap-2 border bg-[var(--color-background)] px-2.5 text-xs font-medium text-[var(--color-foreground)] whitespace-nowrap transition-colors duration-150 hover:bg-white/[0.08] hover:border-white/25"
            style={{
              borderColor: openMenu === 'backdrop' ? 'var(--color-secondary)' : 'var(--color-border)',
            }}
          >
            <Palette
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: openMenu === 'backdrop' ? 'var(--color-secondary)' : 'var(--color-muted-foreground)' }}
              aria-hidden="true"
            />
            <span className="truncate max-w-[92px]">
              {backdrop === 'checkerboard'
                ? t('preview.bgChecker')
                : backdrop === 'gameplay-dark'
                  ? t('preview.bgGameplay')
                  : backdrop === 'custom'
                    ? t('preview.bgCustom')
                    : t('preview.bgImage')}
            </span>
            <ChevronDown
              className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                openMenu === 'backdrop' ? 'rotate-180' : ''
              }`}
              style={{ color: 'var(--color-muted-foreground)' }}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onToggleFlashCheck}
            aria-pressed={flashCheck}
            aria-label={t('preview.flashCheck')}
            title={t('preview.flashCheckHint')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)]"
            style={{
              backgroundColor: flashCheck ? '#FFFFFF' : undefined,
              color: flashCheck ? '#0B0C0E' : 'var(--color-muted-foreground)',
            }}
          >
            <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>

          {onCompareChange && (
            <button
              type="button"
              aria-pressed={comparingOriginal}
              aria-label={t('preview.compareHold')}
              title={t('preview.compareHold')}
              onClick={() => onCompareChange(!comparingOriginal)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center transition-colors duration-150 hover:bg-white/[0.08] hover:text-[var(--color-foreground)] select-none"
              style={{
                backgroundColor: comparingOriginal ? 'var(--color-accent)' : undefined,
                color: comparingOriginal ? 'var(--color-on-accent)' : 'var(--color-muted-foreground)',
              }}
            >
              <SplitSquareHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            disabled={exportingPng}
            onClick={onExportPng}
            title={t('preview.exportPngHint')}
            aria-label={t('preview.exportPng')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center transition-colors hover:bg-white/[0.07] hover:text-[var(--color-foreground)] disabled:opacity-50"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* Center Group: Canvas / Viewport Popover */}
        <div className="flex items-center justify-center shrink-0">
          <button
            ref={canvasBtnRef}
            type="button"
            aria-expanded={openMenu === 'canvas'}
            aria-haspopup="menu"
            aria-label={t('preview.viewport')}
            onClick={() => toggleToolbarMenu('canvas', canvasBtnRef.current)}
            className="inline-flex h-8 shrink-0 items-center gap-2 border bg-[var(--color-background)] px-2.5 text-xs font-medium text-[var(--color-foreground)] whitespace-nowrap transition-colors duration-150 hover:bg-white/[0.08] hover:border-white/25"
            style={{
              borderColor:
                openMenu === 'canvas' || sceneMode !== 'off'
                  ? 'var(--color-secondary)'
                  : 'var(--color-border)',
            }}
          >
            {sceneMode === '9x16' ? (
              <Smartphone className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-secondary)' }} aria-hidden="true" />
            ) : (
              <Monitor
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: sceneMode === '16x9' ? 'var(--color-secondary)' : 'var(--color-muted-foreground)' }}
                aria-hidden="true"
              />
            )}
            <span className="font-mono-code text-[11px]">
              {viewport.width}×{viewport.height}
            </span>
            {sceneMode !== 'off' && (
              <span
                className="font-mono-code px-1 py-0.5 text-[9px] font-bold"
                style={{
                  backgroundColor: 'var(--color-secondary-subtle)',
                  color: 'var(--color-secondary)',
                }}
              >
                {sceneMode === '16x9' ? '16:9' : '9:16'}
              </span>
            )}
            <ChevronDown
              className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                openMenu === 'canvas' ? 'rotate-180' : ''
              }`}
              style={{ color: 'var(--color-muted-foreground)' }}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Right Group: Stream Simulation (1-click) */}
        <div className="flex flex-1 items-center justify-end gap-2 shrink-0">
          <div
            className="inline-flex h-8 items-center border p-1 gap-1"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
            }}
          >
            <button
              type="button"
              onClick={() => onStreamModeChange((m) => (m === '1x' ? 'off' : '1x'))}
              className="inline-flex h-full w-[68px] shrink-0 items-center justify-center gap-1 text-[11px] font-medium transition-colors hover:bg-white/[0.07]"
              style={{
                backgroundColor: streamMode === '1x' ? 'var(--color-secondary-subtle)' : undefined,
                color: streamMode === '1x' ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                fontWeight: streamMode === '1x' ? 600 : 500,
              }}
            >
              {streamMode === '1x' ? (
                <>
                  <Pause className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {t('preview.pause')}
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {t('preview.autoStream')}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onStreamModeChange((m) => (m === '2x' ? 'off' : '2x'))}
              className="inline-flex h-full items-center gap-1 px-2 text-[11px] font-medium transition-colors hover:bg-white/[0.07]"
              style={{
                backgroundColor: streamMode === '2x' ? 'var(--color-secondary-subtle)' : undefined,
                color: streamMode === '2x' ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                fontWeight: streamMode === '2x' ? 600 : 500,
              }}
            >
              <Zap className="h-3 w-3" aria-hidden="true" />
              {t('preview.autoStream2x')}
            </button>

            <button
              type="button"
              onClick={() => onStreamModeChange((m) => (m === 'raid' ? 'off' : 'raid'))}
              className="inline-flex h-full items-center gap-1 px-2 text-[11px] font-medium transition-colors hover:bg-white/[0.07]"
              style={{
                backgroundColor: streamMode === 'raid' ? 'var(--color-destructive)' : undefined,
                color: streamMode === 'raid' ? 'var(--color-on-destructive)' : 'var(--color-muted-foreground)',
                fontWeight: streamMode === 'raid' ? 600 : 500,
              }}
            >
              {streamMode === 'raid' ? (
                <>
                  <Pause className="h-3 w-3" aria-hidden="true" />
                  {t('preview.raid')}
                </>
              ) : (
                <>
                  <Flame className="h-3 w-3" aria-hidden="true" />
                  {t('preview.raid')}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Backdrop Popover Menu */}
      {openMenu === 'backdrop' && (
        <div
          role="menu"
          aria-label={t('preview.backdrop')}
          className="absolute top-full z-40 mt-3 w-36 border p-2 shadow-2xl flex flex-col gap-1 animate-panel-in"
          style={{
            left: `${menuLeft}px`,
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
          }}
        >
          {(
            [
              ['gameplay-dark', t('preview.bgGameplay')],
              ['checkerboard', t('preview.bgChecker')],
              ['custom', t('preview.bgCustom')],
              ['image', t('preview.bgImage')],
            ] as Array<[PreviewBackdrop, string]>
          ).map(([id, label]) => {
            const active = backdrop === id;
            return (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  if (id === 'image' && !backdropImageUrl) {
                    bgFileInputRef.current?.click();
                    setOpenMenu(null);
                    return;
                  }
                  onBackdropChange(id);
                  if (id !== 'custom' && id !== 'image') setOpenMenu(null);
                }}
                className="flex h-8 w-full items-center justify-between gap-2 px-2 text-xs transition-colors hover:bg-white/[0.06]"
                style={{
                  backgroundColor: active ? 'var(--color-muted)' : undefined,
                  color: active ? 'var(--color-accent)' : 'var(--color-foreground)',
                  fontWeight: active ? 600 : 500,
                }}
              >
                <span>{label}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}

          {backdrop === 'custom' && (
            <div
              className="-mx-2 mt-1 flex items-center justify-between gap-2 border-t px-2 pt-2"
              style={{ borderColor: 'var(--color-border)' }}
            >
              <span className="text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>
                {t('preview.bgCustom')}
              </span>
              <StudioColorPicker
                ariaLabel={t('preview.backdrop')}
                value={customBackdropColor}
                onChange={onCustomBackdropColorChange}
              />
            </div>
          )}

          {backdrop === 'image' && (
            <button
              type="button"
              onClick={() => {
                bgFileInputRef.current?.click();
                setOpenMenu(null);
              }}
              className="mt-1 inline-flex h-8 w-full items-center justify-center gap-2 whitespace-nowrap border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-semibold text-[var(--color-foreground)] transition-colors hover:bg-white/10"
            >
              <ImagePlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t('preview.uploadBg')}</span>
            </button>
          )}
        </div>
      )}

      {/* Canvas & Scene Popover Menu */}
      {openMenu === 'canvas' && (
        <div
          role="menu"
          aria-label={t('preview.viewport')}
          className="absolute top-full z-40 mt-3 w-52 border p-2 shadow-2xl flex flex-col gap-2 animate-panel-in"
          style={{
            left: `${menuLeft}px`,
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div
            className="grid grid-cols-3 gap-1 border p-1"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
            }}
          >
            {(
              [
                ['off', 'Chat'],
                ['16x9', '16:9'],
                ['9x16', '9:16'],
              ] as const
            ).map(([mode, label]) => {
              const active = sceneMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSceneModeChange(mode)}
                  className="h-7 text-[11px] font-semibold transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--color-secondary)' : undefined,
                    color: active ? 'var(--color-on-secondary)' : 'var(--color-muted-foreground)',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-1">
            {(
              [
                ['standard', t('preview.viewportStandard'), 400, 600],
                ['compact', t('preview.viewportCompact'), 340, 420],
                ['chatting', t('preview.viewportChatting'), 450, 760],
                ['custom', t('preview.customSize'), viewport.width, viewport.height],
              ] as Array<[ViewportSize['preset'], string, number, number]>
            ).map(([presetId, label, w, h]) => {
              const active = viewport.preset === presetId;
              return (
                <button
                  key={presetId}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    if (presetId === 'custom') {
                      onViewportChange((prev) => ({ ...prev, preset: 'custom' }));
                    } else {
                      onViewportChange({ width: w, height: h, preset: presetId });
                      setOpenMenu(null);
                    }
                  }}
                  className="flex h-8 w-full items-center justify-between gap-2 px-2 text-xs transition-colors hover:bg-white/[0.06]"
                  style={{
                    backgroundColor: active ? 'var(--color-muted)' : undefined,
                    color: active ? 'var(--color-accent)' : 'var(--color-foreground)',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  <span className="truncate">{label}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          {viewport.preset === 'custom' && (
            <div
              className="-mx-2 flex items-center justify-between gap-2 border-t px-2 pt-2 text-[11px]"
              style={{ borderColor: 'var(--color-border)' }}
            >
              <input
                type="number"
                aria-label="Viewport width"
                min={260}
                max={1920}
                value={viewport.width}
                onChange={(e) =>
                  onViewportChange((p) => ({
                    ...p,
                    width: Math.max(260, Math.min(1920, Number(e.target.value) || 420)),
                  }))
                }
                className="h-7 flex-1 border px-2 font-mono-code text-xs"
                style={{
                  backgroundColor: 'var(--color-input-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-foreground)',
                }}
              />
              <span style={{ color: 'var(--color-muted-foreground)' }}>×</span>
              <input
                type="number"
                aria-label="Viewport height"
                min={64}
                max={1080}
                value={viewport.height}
                onChange={(e) =>
                  onViewportChange((p) => ({
                    ...p,
                    height: Math.max(64, Math.min(1080, Number(e.target.value) || 540)),
                  }))
                }
                className="h-7 flex-1 border px-2 font-mono-code text-xs"
                style={{
                  backgroundColor: 'var(--color-input-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-foreground)',
                }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
