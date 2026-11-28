import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Hand,
  ImagePlus,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  Send,
  Trash2,
  Zap,
} from 'lucide-react';
import { createSampleMessage, localizePreviewMessage, SAMPLE_MESSAGES } from '../../data/sampleMessages';
import { useI18n } from '../../i18n/I18nContext';
import type {
  ChatThemeConfig,
  PreviewBackdrop,
  PreviewMessage,
  PreviewMessageKind,
  ViewportSize,
} from '../../types/theme';
import { PreviewFrame } from './PreviewFrame';

interface LivePreviewPanelProps {
  css: string;
  messageLayout?: ChatThemeConfig['layout']['messageLayout'];
  testMessageSignal?: number;
}

type StreamMode = 'off' | '1x' | '2x' | 'raid';

const RANDOM_TEST_KINDS: PreviewMessageKind[] = [
  'regular',
  'member',
  'moderator',
  'owner',
  'superchat',
  'supersticker',
  'membership',
  'gift',
];

const STREAM_SEQUENCE: PreviewMessageKind[] = [
  'regular',
  'member',
  'regular',
  'moderator',
  'superchat',
  'regular',
  'owner',
  'membership',
  'supersticker',
];

const TRIGGER_STYLES: Record<PreviewMessageKind, string> = {
  regular: 'text-slate-200',
  member: 'text-emerald-400',
  moderator: 'text-sky-400',
  owner: 'text-amber-300',
  superchat: 'text-rose-400',
  supersticker: 'text-violet-400',
  membership: 'text-green-400',
  gift: 'text-pink-400',
};

export const LivePreviewPanel: React.FC<LivePreviewPanelProps> = ({
  css,
  messageLayout = 'stacked',
  testMessageSignal = 0,
}) => {
  const { locale, t } = useI18n();
  const [messages, setMessages] = useState<PreviewMessage[]>(() => [...SAMPLE_MESSAGES]);
  const localizedMessages = useMemo(
    () => messages.map((msg) => localizePreviewMessage(msg, locale)),
    [messages, locale]
  );
  const [backdrop, setBackdrop] = useState<PreviewBackdrop>('gameplay-dark');
  const [customBackdropColor, setCustomBackdropColor] = useState('#1E1E1E');
  const [backdropImageUrl, setBackdropImageUrl] = useState<string | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);
  const [customComposerOpen, setCustomComposerOpen] = useState(false);
  const [customMsgRole, setCustomMsgRole] = useState<'regular' | 'member' | 'moderator' | 'owner'>('regular');
  const [customMsgText, setCustomMsgText] = useState('');
  const [streamMode, setStreamMode] = useState<StreamMode>('off');
  const [viewport, setViewport] = useState<ViewportSize>(() =>
    messageLayout === 'horizontal'
      ? { width: 960, height: 120, preset: 'horizontal-half' }
      : { width: 420, height: 540, preset: 'half-height' }
  );
  const prevLayoutRef = useRef<ChatThemeConfig['layout']['messageLayout']>(messageLayout);

  useEffect(() => {
    const prev = prevLayoutRef.current;
    prevLayoutRef.current = messageLayout;
    if (prev === messageLayout) return;

    if (messageLayout === 'horizontal') {
      setViewport((cur) =>
        cur.preset === 'half-height' || cur.preset === 'full-height'
          ? { width: 960, height: 120, preset: 'horizontal-half' }
          : cur
      );
    } else if (prev === 'horizontal') {
      setViewport((cur) =>
        cur.preset === 'horizontal-half' || cur.preset === 'horizontal-full'
          ? { width: 420, height: 540, preset: 'half-height' }
          : cur
      );
    }
  }, [messageLayout]);
  const [zoom, setZoom] = useState<number>(1);
  const [stageWidth, setStageWidth] = useState<number>(800);
  const [panMode, setPanMode] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setStageWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const responsiveFitCap = stageWidth < viewport.width + 24 ? Math.max(0.25, (stageWidth - 24) / viewport.width) : 1;
  const effectiveScale = zoom * responsiveFitCap;

  const appendMessage = (kind: PreviewMessageKind) => {
    setMessages((prev) => [...prev.slice(-49), createSampleMessage(kind)]);
  };

  useEffect(() => {
    return () => {
      if (backdropImageUrl) {
        URL.revokeObjectURL(backdropImageUrl);
      }
    };
  }, [backdropImageUrl]);

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (backdropImageUrl) {
      URL.revokeObjectURL(backdropImageUrl);
    }
    const url = URL.createObjectURL(file);
    setBackdropImageUrl(url);
    setBackdrop('image');
    e.target.value = '';
  };

  const handleSendCustomMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = customMsgText.trim();
    if (!text) return;
    const base = createSampleMessage(customMsgRole);
    setMessages((prev) => [
      ...prev.slice(-49),
      {
        ...base,
        message: text,
        messageByLocale: undefined,
      },
    ]);
    setCustomMsgText('');
  };

  useEffect(() => {
    if (testMessageSignal <= 0) return;
    const id = window.requestAnimationFrame(() => {
      const kind = RANDOM_TEST_KINDS[Math.floor(Math.random() * RANDOM_TEST_KINDS.length)];
      setMessages((prev) => [...prev.slice(-49), createSampleMessage(kind)]);
    });
    return () => window.cancelAnimationFrame(id);
  }, [testMessageSignal]);

  useEffect(() => {
    if (streamMode === 'off') return;
    let step = 0;
    const intervalMs = streamMode === 'raid' ? 220 : streamMode === '2x' ? 900 : 2200;
    const timer = window.setInterval(() => {
      const kind = STREAM_SEQUENCE[step % STREAM_SEQUENCE.length];
      step += 1;
      setMessages((prev) => [...prev.slice(-49), createSampleMessage(kind)]);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [streamMode]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === stageRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleZoomStep = (delta: number) => {
    setZoom((prev) => {
      const next = Math.round((prev + delta) * 100) / 100;
      return Math.max(0.3, Math.min(2.0, next));
    });
  };

  const handleToggleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;

    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      } else if (typeof el.requestFullscreen === 'function') {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        setIsFullscreen((v) => !v);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!panMode) return;
    if ((e.target as HTMLElement).closest('[data-canvas-controls]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!panMode || !dragRef.current) return;
    setPan({
      x: dragRef.current.originX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.originY + (e.clientY - dragRef.current.startY),
    });
  };

  const handleStagePointerUp = () => {
    setIsDragging(false);
    dragRef.current = null;
  };

  const stageClass =
    backdrop === 'checkerboard'
      ? 'checkerboard-bg'
      : backdrop === 'gameplay-dark'
        ? 'gameplay-bg'
        : backdrop === 'light'
          ? 'bg-[#E3DAC8]'
          : '';

  return (
    <section
      className="flex flex-col h-full min-h-[560px] lg:min-h-0 overflow-hidden"
      style={{ backgroundColor: 'var(--color-background)' }}
    >
      {/* Top Canvas Toolbar */}
      <div
        className="flex h-14 flex-nowrap items-center justify-between gap-2 overflow-x-auto overflow-y-hidden border-b p-3 shrink-0"
        style={{
          backgroundColor: 'var(--color-card)',
          borderColor: 'var(--color-border)',
        }}
      >
        {/* Backdrop Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="inline-flex h-8 items-center gap-1 border p-1 text-[11px]"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
            }}
          >
            {(
              [
                ['checkerboard', t('preview.bgChecker')],
                ['gameplay-dark', t('preview.bgGameplay')],
                ['light', t('preview.bgLight')],
                ['custom', t('preview.bgCustom')],
                ['image', t('preview.bgImage')],
              ] as Array<[PreviewBackdrop, string]>
            ).map(([id, label]) => {
              const active = backdrop === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    if (id === 'image' && !backdropImageUrl) {
                      bgFileInputRef.current?.click();
                      return;
                    }
                    setBackdrop(id);
                  }}
                  className="h-full px-1.5 font-medium transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--color-muted)' : 'transparent',
                    color: active ? 'var(--color-accent)' : 'var(--color-muted-foreground)',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <input
            ref={bgFileInputRef}
            type="file"
            accept="image/*"
            onChange={handleBgImageUpload}
            className="hidden"
          />

          {backdrop === 'custom' && (
            <input
              type="color"
              aria-label={t('preview.backdrop')}
              value={customBackdropColor}
              onChange={(e) => setCustomBackdropColor(e.target.value)}
              className="h-8 w-8 border bg-transparent p-0.5"
              style={{ borderColor: 'var(--color-border)' }}
            />
          )}

          {backdrop === 'image' && (
            <button
              type="button"
              onClick={() => bgFileInputRef.current?.click()}
              aria-label={t('preview.uploadBg')}
              title={t('preview.uploadBg')}
              className="inline-flex h-8 w-8 items-center justify-center border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-foreground)] transition-colors hover:bg-white/10"
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Viewport Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label={t('preview.viewport')}
            value={viewport.preset}
            onChange={(e) => {
              const v = e.target.value as ViewportSize['preset'];
              if (v === 'full-height') setViewport({ width: 420, height: 1080, preset: 'full-height' });
              else if (v === 'half-height') setViewport({ width: 420, height: 540, preset: 'half-height' });
              else if (v === 'horizontal-half') setViewport({ width: 960, height: 120, preset: 'horizontal-half' });
              else if (v === 'horizontal-full') setViewport({ width: 1920, height: 120, preset: 'horizontal-full' });
              else setViewport((prev) => ({ ...prev, preset: 'custom' }));
            }}
            className="h-8 border px-2 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          >
            <option value="half-height">{t('preview.viewportHalfHeight')}</option>
            <option value="full-height">{t('preview.viewportFullHeight')}</option>
            <option value="horizontal-half">{t('preview.viewportHorizontalHalf')}</option>
            <option value="horizontal-full">{t('preview.viewportHorizontalFull')}</option>
            <option value="custom">{t('preview.customSize')}</option>
          </select>

          {viewport.preset === 'custom' && (
            <div className="flex items-center gap-1 text-[11px]">
              <input
                type="number"
                aria-label="Viewport width"
                min={260}
                max={1920}
                value={viewport.width}
                onChange={(e) =>
                  setViewport((p) => ({ ...p, width: Math.max(260, Math.min(1920, Number(e.target.value) || 420)) }))
                }
                className="h-8 w-14 border px-1.5 font-mono-code"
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
                  setViewport((p) => ({ ...p, height: Math.max(64, Math.min(1080, Number(e.target.value) || 540)) }))
                }
                className="h-8 w-14 border px-1.5 font-mono-code"
                style={{
                  backgroundColor: 'var(--color-input-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-foreground)',
                }}
              />
            </div>
          )}
        </div>

        {/* Stream Mode Controls */}
        <div className="inline-flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setStreamMode((m) => (m === '1x' ? 'off' : '1x'))}
            className="inline-flex h-8 items-center gap-1 border px-2 text-[11px] font-semibold transition-colors"
            style={{
              backgroundColor: streamMode === '1x' ? 'var(--color-accent)' : 'var(--color-background)',
              borderColor: streamMode === '1x' ? 'var(--color-accent)' : 'var(--color-border)',
              color: streamMode === '1x' ? 'var(--color-on-accent)' : 'var(--color-foreground)',
            }}
          >
            {streamMode === '1x' ? (
              <>
                <Pause className="h-3 w-3" aria-hidden="true" />
                {t('preview.pause')}
              </>
            ) : (
              <>
                <Play className="h-3 w-3" aria-hidden="true" />
                {t('preview.autoStream')}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setStreamMode((m) => (m === '2x' ? 'off' : '2x'))}
            className="inline-flex h-8 items-center gap-1 border px-2 text-[11px] font-semibold transition-colors"
            style={{
              backgroundColor: streamMode === '2x' ? 'var(--color-accent)' : 'var(--color-background)',
              borderColor: streamMode === '2x' ? 'var(--color-accent)' : 'var(--color-border)',
              color: streamMode === '2x' ? 'var(--color-on-accent)' : 'var(--color-foreground)',
            }}
          >
            <Zap className="h-3 w-3" aria-hidden="true" />
            {t('preview.autoStream2x')}
          </button>

          <button
            type="button"
            onClick={() => setStreamMode((m) => (m === 'raid' ? 'off' : 'raid'))}
            className="inline-flex h-8 items-center gap-1 border px-2 text-[11px] font-semibold transition-colors"
            style={{
              backgroundColor: streamMode === 'raid' ? 'var(--color-destructive)' : 'var(--color-background)',
              borderColor: streamMode === 'raid' ? 'var(--color-destructive)' : 'var(--color-border)',
              color: streamMode === 'raid' ? 'var(--color-on-destructive)' : 'var(--color-accent)',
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

      {/* Main Canvas Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerUp}
        className={`relative flex-1 flex items-center justify-center p-3 overflow-hidden transition-colors duration-200 ${stageClass} ${
          isFullscreen ? 'fixed inset-0 z-50 h-screen w-screen' : 'min-h-[460px] lg:min-h-0'
        } ${panMode ? 'cursor-grab active:cursor-grabbing' : ''}`}
        style={
          backdrop === 'custom'
            ? { backgroundColor: customBackdropColor }
            : backdrop === 'image' && backdropImageUrl
              ? {
                  backgroundImage: `url(${backdropImageUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : undefined
        }
      >
        {backdrop === 'gameplay-dark' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <span className="gameplay-blob gameplay-blob-1" />
            <span className="gameplay-blob gameplay-blob-2" />
            <span className="gameplay-blob gameplay-blob-3" />
            <span className="gameplay-blob gameplay-blob-4" />
          </div>
        )}

        <div className="relative z-[1]">
          <PreviewFrame
            css={css}
            messages={localizedMessages}
            width={viewport.width}
            height={viewport.height}
            scale={effectiveScale}
            panX={pan.x}
            panY={pan.y}
            isDragging={isDragging}
            disablePointerEvents={panMode}
          />
        </div>

        {/* Bottom-Left OBS Pill Badge */}
        <span
          className="font-mono-code pointer-events-none absolute bottom-3 left-3 z-10 inline-flex h-11 items-center gap-2 border px-2.5 sm:px-3 text-[11px] font-semibold shadow-lg backdrop-blur-md whitespace-nowrap"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--color-card) 90%, transparent)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-foreground)',
          }}
        >
          <span
            className="h-1.5 w-1.5"
            style={{ backgroundColor: 'var(--color-accent)' }}
          />
          <span className="hidden sm:inline">OBS Browser Source · </span>
          {viewport.width} × {viewport.height} px
        </span>

        {/* Bottom-Right Canvas Navigation Controls (Preserved) */}
        <div
          data-canvas-controls="true"
          aria-label="Canvas Navigation Controls"
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-3 right-3 z-10 inline-flex h-11 items-center gap-0.5 border p-1 shadow-lg backdrop-blur-md"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--color-card) 90%, transparent)',
            borderColor: 'var(--color-border)',
          }}
        >
          <button
            type="button"
            aria-label={t('preview.panMode')}
            title={t('preview.panMode')}
            aria-pressed={panMode}
            onClick={() => setPanMode((v) => !v)}
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors ${
              panMode ? 'hover:brightness-110' : 'hover:bg-white/10'
            }`}
            style={{
              backgroundColor: panMode ? 'var(--color-accent)' : undefined,
              color: panMode ? 'var(--color-on-accent)' : 'var(--color-foreground)',
            }}
          >
            <Hand className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div className="mx-0.5 h-4 w-px" style={{ backgroundColor: 'var(--color-border)' }} />

          <button
            type="button"
            aria-label={t('preview.zoomOut')}
            title={t('preview.zoomOut')}
            onClick={() => handleZoomStep(-0.1)}
            className="inline-flex h-8 w-8 items-center justify-center transition-colors hover:bg-white/10"
            style={{ color: 'var(--color-foreground)' }}
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            title={t('preview.resetZoom')}
            className="font-mono-code inline-flex h-8 min-w-[44px] items-center justify-center px-1.5 text-[11px] font-semibold transition-colors hover:bg-white/10"
            style={{ color: 'var(--color-foreground)' }}
          >
            {Math.round(zoom * 100)}%
          </button>

          <button
            type="button"
            aria-label={t('preview.zoomIn')}
            title={t('preview.zoomIn')}
            onClick={() => handleZoomStep(0.1)}
            className="inline-flex h-8 w-8 items-center justify-center transition-colors hover:bg-white/10"
            style={{ color: 'var(--color-foreground)' }}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div className="mx-0.5 h-4 w-px" style={{ backgroundColor: 'var(--color-border)' }} />

          <button
            type="button"
            aria-label={isFullscreen ? t('preview.exitFullscreen') : t('preview.fullscreen')}
            title={isFullscreen ? t('preview.exitFullscreen') : t('preview.fullscreen')}
            aria-pressed={isFullscreen}
            onClick={handleToggleFullscreen}
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors ${
              isFullscreen ? 'hover:brightness-110' : 'hover:bg-white/10'
            }`}
            style={{
              backgroundColor: isFullscreen ? 'var(--color-accent)' : undefined,
              color: isFullscreen ? 'var(--color-on-accent)' : 'var(--color-foreground)',
            }}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Optional Custom Test Message Composer */}
      {customComposerOpen && (
        <form
          onSubmit={handleSendCustomMessage}
          className="flex items-center gap-2 border-t px-3 py-2 shrink-0 animate-panel-in"
          style={{
            backgroundColor: 'var(--color-background)',
            borderColor: 'var(--color-border)',
          }}
        >
          <select
            aria-label={t('preview.customMsgRole')}
            value={customMsgRole}
            onChange={(e) =>
              setCustomMsgRole(e.target.value as 'regular' | 'member' | 'moderator' | 'owner')
            }
            className="h-8 shrink-0 border px-2 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          >
            <option value="regular">{t('preview.triggerRegular')}</option>
            <option value="member">{t('preview.triggerMember')}</option>
            <option value="moderator">{t('preview.triggerMod')}</option>
            <option value="owner">{t('preview.triggerOwner')}</option>
          </select>
          <input
            type="text"
            value={customMsgText}
            onChange={(e) => setCustomMsgText(e.target.value)}
            placeholder={t('preview.customMsgPlaceholder')}
            className="h-8 min-w-0 flex-1 border px-2.5 text-xs"
            style={{
              backgroundColor: 'var(--color-input-bg)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          />
          <button
            type="submit"
            disabled={!customMsgText.trim()}
            className="inline-flex h-8 shrink-0 items-center gap-1 px-3 text-[11px] font-bold transition-opacity hover:opacity-90 disabled:opacity-40"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            <Send className="h-3 w-3" aria-hidden="true" />
            {t('preview.customMsgSend')}
          </button>
        </form>
      )}

      {/* Bottom Message Inject Bar */}
      <div
        className="flex h-14 flex-nowrap items-center gap-2 overflow-x-auto overflow-y-hidden border-t p-3 shrink-0"
        style={{
          backgroundColor: 'var(--color-card)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="flex flex-1 min-w-max items-center gap-2">
          <span className="text-[11px] font-medium shrink-0 hidden 2xl:inline" style={{ color: 'var(--color-muted-foreground)' }}>
            {t('preview.triggersLabel')}
          </span>
          {(
            [
              ['regular', t('preview.triggerRegular')],
              ['member', t('preview.triggerMember')],
              ['moderator', t('preview.triggerMod')],
              ['owner', t('preview.triggerOwner')],
              ['superchat', t('preview.triggerSuperChat')],
              ['supersticker', t('preview.triggerSticker')],
              ['membership', t('preview.triggerMembership')],
              ['gift', t('preview.triggerGift')],
            ] as Array<[PreviewMessageKind, string]>
          ).map(([kind, label]) => (
            <button
              key={kind}
              type="button"
              onClick={() => appendMessage(kind)}
              className={`inline-flex h-8 shrink-0 items-center whitespace-nowrap border px-2 text-[11px] font-medium transition-colors hover:brightness-125 ${TRIGGER_STYLES[kind]}`}
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
              }}
            >
              + {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setCustomComposerOpen((v) => !v)}
          aria-pressed={customComposerOpen}
          title={t('preview.customMsgPlaceholder')}
          className={`shrink-0 inline-flex h-8 items-center gap-1 border px-2.5 text-[11px] font-medium transition-colors duration-150 ${
            customComposerOpen
              ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-on-accent)] font-bold'
              : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-foreground)] hover:bg-white/10'
          }`}
        >
          <MessageSquarePlus className="h-3 w-3" aria-hidden="true" />
          {t('preview.customMsgToggle')}
        </button>

        <button
          type="button"
          onClick={() => setMessages([])}
          className="shrink-0 inline-flex h-8 items-center gap-1 border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 text-[11px] font-medium text-[var(--color-muted-foreground)] transition-colors duration-150 hover:border-[var(--color-destructive)] hover:bg-red-500/15 hover:text-[var(--color-destructive)]"
        >
          <Trash2 className="h-3 w-3" aria-hidden="true" />
          {t('preview.clear')}
        </button>
      </div>
    </section>
  );
};
