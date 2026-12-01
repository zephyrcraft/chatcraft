import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Hand,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Video,
} from 'lucide-react';
import {
  createAllSuperChatTiers,
  createSampleMessage,
  createStressTestBatch,
  localizePreviewMessage,
  SAMPLE_MESSAGES,
} from '../../data/sampleMessages';
import { DEFAULT_THEME_CONFIG } from '../../data/presets';
import { generateYouTubeChatCss } from '../../engine/cssGenerator';
import { exportIframePreviewToPng } from '../../lib/exportPreviewPng';
import type { ReadabilityResult } from '../../lib/contrast';
import { useI18n } from '../../i18n/I18nContext';
import type {
  CardComposerConfig,
  CardComposerElementId,
  ChatThemeConfig,
  PreviewBackdrop,
  PreviewMessage,
  PreviewMessageKind,
  ViewportSize,
} from '../../types/theme';
import { PreviewFrame } from './PreviewFrame';
import { PreviewMessageBar } from './PreviewMessageBar';
import { PreviewToolbar, type StreamMode } from './PreviewToolbar';
import { useSceneLayout } from './useSceneLayout';

const CardComposerStage = React.lazy(() =>
  import('./CardComposerStage').then((m) => ({ default: m.CardComposerStage }))
);

export type PreviewCommandType =
  | 'test-message'
  | 'test-exit'
  | 'toggle-stream'
  | 'toggle-raid'
  | 'test-all-tiers'
  | 'toggle-flash'
  | 'cycle-scene'
  | 'export-png'
  | 'clear-messages';

export interface PreviewCommand {
  type: PreviewCommandType;
  nonce: number;
}

interface LivePreviewPanelProps {
  css: string;
  config?: ChatThemeConfig;
  splitComposer?: boolean;
  composerActiveCard?: PreviewMessageKind;
  composerSelectedEl?: CardComposerElementId | null;
  onComposerSelectEl?: (el: CardComposerElementId | null) => void;
  onCardComposerChange?: (next: CardComposerConfig | undefined) => void;
  messageLayout?: ChatThemeConfig['layout']['messageLayout'];
  chatDirection?: ChatThemeConfig['layout']['chatDirection'];
  previewCommand?: PreviewCommand | null;
  readability?: ReadabilityResult;
  exitDurationMs?: number;
  onViewportChange?: (viewport: ViewportSize) => void;
  onExportPng?: (ok: boolean) => void;
}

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

export const LivePreviewPanel: React.FC<LivePreviewPanelProps> = ({
  css,
  config,
  splitComposer = false,
  composerActiveCard = 'regular',
  composerSelectedEl = null,
  onComposerSelectEl,
  onCardComposerChange,
  messageLayout = 'stacked',
  chatDirection = 'bottom-up',
  previewCommand = null,
  readability,
  exitDurationMs = 500,
  onViewportChange,
  onExportPng,
}) => {
  const { locale, t } = useI18n();
  const [splitRatio, setSplitRatio] = useState(50);
  const [isResizingSplit, setIsResizingSplit] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const [messages, setMessages] = useState<PreviewMessage[]>(() => [...SAMPLE_MESSAGES]);
  const localizedMessages = useMemo(
    () => messages.map((msg) => localizePreviewMessage(msg, locale)),
    [messages, locale]
  );
  const [backdrop, setBackdrop] = useState<PreviewBackdrop>('gameplay-dark');
  const [flashCheck, setFlashCheck] = useState(false);
  const [comparingOriginal, setComparingOriginal] = useState(false);
  const defaultThemeCssRef = useRef<string | null>(null);

  useEffect(() => {
    if (splitComposer) {
      setComparingOriginal(false);
    }
  }, [splitComposer]);
  const [customBackdropColor, setCustomBackdropColor] = useState('#1E1E1E');
  const [backdropImageUrl, setBackdropImageUrl] = useState<string | null>(null);
  const [streamMode, setStreamMode] = useState<StreamMode>('off');
  const [exportingPng, setExportingPng] = useState(false);
  const [exitPreviewActive, setExitPreviewActive] = useState(false);
  const exitPreviewTimerRef = useRef<number | null>(null);
  const hypeTimersRef = useRef<number[]>([]);

  const layout = useSceneLayout({ messageLayout, onViewportChange });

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

  const handleBgImageUpload = (file: File) => {
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
      return;
    }
    if (backdropImageUrl) {
      URL.revokeObjectURL(backdropImageUrl);
    }
    const url = URL.createObjectURL(file);
    setBackdropImageUrl(url);
    setBackdrop('image');
  };

  const handleSendCustomMessage = (
    role: 'regular' | 'member' | 'moderator' | 'owner',
    text: string,
    author?: string
  ) => {
    const base = createSampleMessage(role);
    const customName = author?.trim();
    const initials = customName
      ? customName
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() ?? '')
          .join('') || base.avatarInitials
      : base.avatarInitials;
    setMessages((prev) => [
      ...prev.slice(-49),
      {
        ...base,
        ...(customName ? { authorName: customName, avatarInitials: initials } : {}),
        message: text,
        messageByLocale: undefined,
      },
    ]);
  };

  useEffect(() => {
    if (!previewCommand) return;
    switch (previewCommand.type) {
      case 'test-exit': {
        const rafId = window.requestAnimationFrame(() => {
          const kind = RANDOM_TEST_KINDS[Math.floor(Math.random() * RANDOM_TEST_KINDS.length)];
          const tempMsg = createSampleMessage(kind);
          setMessages((prev) => [...prev.slice(-49), tempMsg]);
          setExitPreviewActive(true);
          if (exitPreviewTimerRef.current !== null) {
            window.clearTimeout(exitPreviewTimerRef.current);
          }
          exitPreviewTimerRef.current = window.setTimeout(() => {
            setExitPreviewActive(false);
            setMessages((prev) => prev.filter((m) => m.id !== tempMsg.id));
          }, Math.max(400, exitDurationMs) + 750);
        });
        return () => window.cancelAnimationFrame(rafId);
      }
      case 'test-message': {
        const id = window.requestAnimationFrame(() => {
          const kind = RANDOM_TEST_KINDS[Math.floor(Math.random() * RANDOM_TEST_KINDS.length)];
          setMessages((prev) => [...prev.slice(-49), createSampleMessage(kind)]);
        });
        return () => window.cancelAnimationFrame(id);
      }
      case 'toggle-stream':
        setStreamMode((m) => (m === 'off' ? '1x' : 'off'));
        return;
      case 'toggle-raid':
        setStreamMode((m) => (m === 'raid' ? 'off' : 'raid'));
        return;
      case 'test-all-tiers':
        setMessages((prev) => [...prev.slice(-44), ...createAllSuperChatTiers()]);
        return;
      case 'toggle-flash':
        setFlashCheck((v) => !v);
        return;
      case 'cycle-scene': {
        const order: Array<'off' | '16x9' | '9x16'> = ['off', '16x9', '9x16'];
        const nextIdx = (order.indexOf(layout.sceneMode) + 1) % order.length;
        layout.selectSceneMode(order[nextIdx]);
        return;
      }
      case 'export-png':
        void handleExportPng();
        return;
      case 'clear-messages':
        setMessages([]);
        return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewCommand, exitDurationMs]);

  useEffect(() => {
    return () => {
      if (exitPreviewTimerRef.current !== null) {
        window.clearTimeout(exitPreviewTimerRef.current);
      }
      for (const timer of hypeTimersRef.current) {
        window.clearTimeout(timer);
      }
      hypeTimersRef.current = [];
    };
  }, []);

  const handleHypeBurst = () => {
    const burstKinds: PreviewMessageKind[] = [
      'regular',
      'member',
      'moderator',
      'superchat',
      'owner',
      'gift',
    ];
    burstKinds.forEach((kind, idx) => {
      const timer = window.setTimeout(() => {
        setMessages((prev) => [
          ...prev.slice(-49),
          createSampleMessage(kind, { raid: idx % 2 === 0 }),
        ]);
      }, idx * 140);
      hypeTimersRef.current.push(timer);
    });
  };

  const previewCss = useMemo(() => {
    if (!exitPreviewActive) return css;
    return `${css}\n/* Live Exit Preview Override */\nyt-live-chat-item-list-renderer #items > *:last-child {\n  animation: chatcraft-out ${exitDurationMs}ms ease-out 0.35s forwards !important;\n}`;
  }, [css, exitPreviewActive, exitDurationMs]);
  const deferredPreviewCss = useDeferredValue(previewCss);

  const defaultThemeCss = useMemo(() => {
    if (!comparingOriginal) return '';
    if (defaultThemeCssRef.current === null) {
      defaultThemeCssRef.current = generateYouTubeChatCss(DEFAULT_THEME_CONFIG);
    }
    return defaultThemeCssRef.current;
  }, [comparingOriginal]);

  const compareScale = useMemo(() => {
    const totalW = layout.viewport.width * 2 + 24;
    const totalH = layout.viewport.height + 36;
    const fit = Math.min(
      1,
      Math.max(0.25, Math.min((layout.stageWidth - 40) / totalW, (layout.stageHeight - 88) / totalH))
    );
    return fit * layout.zoom;
  }, [layout.stageWidth, layout.stageHeight, layout.viewport.width, layout.viewport.height, layout.zoom]);

  const handleCompareChange = (next: boolean) => {
    if (next && layout.sceneMode !== 'off') {
      layout.selectSceneMode('off');
    }
    setComparingOriginal(next);
  };

  useEffect(() => {
    if (streamMode === 'off') return;
    const intervalMs = streamMode === 'raid' ? 220 : streamMode === '2x' ? 900 : 2200;
    const timer = window.setInterval(() => {
      const kind = STREAM_SEQUENCE[Math.floor(Math.random() * STREAM_SEQUENCE.length)];
      setMessages((prev) => [
        ...prev.slice(-49),
        createSampleMessage(kind, { raid: streamMode === 'raid' }),
      ]);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [streamMode]);

  const handleExportPng = async () => {
    setExportingPng(true);
    const iframe = layout.stageRef.current?.querySelector('iframe') ?? null;
    const ok = await exportIframePreviewToPng(iframe, {
      width: layout.viewport.width,
      height: layout.viewport.height,
      darkBackdrop: backdrop !== 'checkerboard',
    });
    setExportingPng(false);
    onExportPng?.(ok);
  };

  const stageClass =
    backdrop === 'checkerboard'
      ? 'checkerboard-bg'
      : backdrop === 'gameplay-dark'
        ? 'gameplay-bg'
        : '';

  return (
    <section
      className="flex flex-col h-full min-h-[560px] lg:min-h-0 overflow-hidden"
      style={{ backgroundColor: 'var(--color-background)' }}
    >
      <PreviewToolbar
        backdrop={backdrop}
        onBackdropChange={setBackdrop}
        customBackdropColor={customBackdropColor}
        onCustomBackdropColorChange={setCustomBackdropColor}
        backdropImageUrl={backdropImageUrl}
        onBgImageUpload={handleBgImageUpload}
        flashCheck={flashCheck}
        onToggleFlashCheck={() => setFlashCheck((v) => !v)}
        comparingOriginal={comparingOriginal}
        onCompareChange={handleCompareChange}
        viewport={layout.viewport}
        onViewportChange={layout.setViewport}
        sceneMode={layout.sceneMode}
        onSceneModeChange={layout.selectSceneMode}
        streamMode={streamMode}
        onStreamModeChange={setStreamMode}
        exportingPng={exportingPng}
        onExportPng={() => void handleExportPng()}
      />

      <div
        ref={splitContainerRef}
        className="flex flex-1 min-h-0 flex-col xl:flex-row overflow-hidden"
        style={{ '--split-ratio': `${splitRatio}%` } as React.CSSProperties}
      >
        {splitComposer && config && onCardComposerChange && (
          <>
            <div
              className={`flex flex-1 xl:flex-none xl:w-[var(--split-ratio)] xl:min-w-[280px] min-h-[340px] xl:min-h-0 flex-col border-b xl:border-b-0 overflow-hidden ${
                isResizingSplit ? 'select-none' : ''
              }`}
              style={{ borderColor: 'var(--color-border)' }}
            >
              <React.Suspense
                fallback={
                  <div
                    className="flex h-full items-center justify-center font-mono-code text-[11px] font-medium tracking-tight animate-pulse"
                    style={{ color: 'var(--color-muted-foreground)' }}
                  >
                    {t('loading.composer')}
                  </div>
                }
              >
                <CardComposerStage
                  config={config}
                  activeCard={composerActiveCard}
                  selectedEl={composerSelectedEl}
                  onSelectEl={onComposerSelectEl}
                  viewportWidth={layout.viewport.width}
                  viewportHeight={layout.viewport.height}
                  backdrop={backdrop}
                  flashCheck={flashCheck}
                  customBackdropColor={customBackdropColor}
                  backdropImageUrl={backdropImageUrl}
                  onCardComposerChange={onCardComposerChange}
                />
              </React.Suspense>
            </div>

            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize component and preview panels"
              aria-valuenow={Math.round(splitRatio)}
              aria-valuemin={30}
              aria-valuemax={70}
              title="Drag to resize · Double-click to reset"
              onDoubleClick={() => setSplitRatio(50)}
              onPointerDown={(e) => {
                e.preventDefault();
                setIsResizingSplit(true);
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!isResizingSplit || !splitContainerRef.current) return;
                const rect = splitContainerRef.current.getBoundingClientRect();
                if (rect.width <= 0) return;
                const minPct = Math.max(30, (280 / rect.width) * 100);
                const maxPct = Math.min(70, 100 - (280 / rect.width) * 100);
                const rawPct = ((e.clientX - rect.left) / rect.width) * 100;
                setSplitRatio(Math.max(minPct, Math.min(maxPct, rawPct)));
              }}
              onPointerUp={(e) => {
                setIsResizingSplit(false);
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              onPointerCancel={() => setIsResizingSplit(false)}
              className="group relative hidden xl:flex w-1.5 shrink-0 cursor-col-resize items-center justify-center border-x transition-colors"
              style={{
                backgroundColor: isResizingSplit ? 'var(--color-accent-subtle)' : 'var(--color-background)',
                borderColor: isResizingSplit ? 'var(--color-accent)' : 'var(--color-border)',
              }}
            >
              <span
                className="h-8 w-0.5 transition-colors group-hover:bg-[var(--color-accent)]"
                style={{
                  backgroundColor: isResizingSplit ? 'var(--color-accent)' : 'var(--color-border)',
                }}
              />
            </div>
          </>
        )}

        <div
          className={`flex flex-1 min-w-0 xl:min-w-[280px] min-h-0 flex-col overflow-hidden ${
            isResizingSplit ? 'pointer-events-none select-none' : ''
          }`}
        >
          {/* Main Canvas Stage */}
      <div
        ref={layout.stageRef}
        onPointerDown={layout.handleStagePointerDown}
        onPointerMove={layout.handleStagePointerMove}
        onPointerUp={layout.handleStagePointerUp}
        onPointerCancel={layout.handleStagePointerUp}
        className={`@container relative flex-1 flex items-center justify-center p-3 overflow-hidden transition-colors duration-200 ${flashCheck ? '' : stageClass} ${
          layout.isFullscreen ? 'fixed inset-0 z-50 h-screen w-screen' : 'min-h-[460px] lg:min-h-0'
        } ${layout.panMode ? 'cursor-grab active:cursor-grabbing' : ''}`}
        style={
          flashCheck
            ? {
                backgroundColor: '#FFFFFF',
                backgroundImage:
                  'repeating-linear-gradient(45deg, rgba(0,0,0,0.035) 0px, rgba(0,0,0,0.035) 12px, transparent 12px, transparent 24px), repeating-linear-gradient(-45deg, rgba(0,0,0,0.035) 0px, rgba(0,0,0,0.035) 12px, transparent 12px, transparent 24px)',
              }
            : backdrop === 'custom'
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
        {readability && !readability.readable && (
          <div
            role="status"
            className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1 border px-2.5 py-1 text-[11px] font-medium shadow-md"
            style={{
              backgroundColor: 'rgba(17, 19, 22, 0.92)',
              borderColor: '#F59E0B',
              color: '#FDE68A',
            }}
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
            <span className="font-mono-code shrink-0 font-bold text-amber-300">
              {readability.ratio.toFixed(1)}:1
            </span>
            <span className="truncate">{t('preview.lowReadability')}</span>
          </div>
        )}

        {flashCheck && readability?.readable && (
          <div
            role="status"
            className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1 border px-2.5 py-1 text-[11px] font-semibold shadow-md"
            style={{
              backgroundColor: 'rgba(17, 19, 22, 0.92)',
              borderColor: 'var(--color-success)',
              color: 'var(--color-success)',
            }}
          >
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="font-mono-code">
              WCAG AA · {readability.ratio.toFixed(1)}:1
            </span>
          </div>
        )}

        {layout.sceneMode !== 'off' ? (
          <div
            className="relative z-[1] border border-white/20 bg-black/35 shadow-2xl overflow-hidden"
            style={{
              width: `${Math.round(layout.sceneCanvasW * layout.mockupScale)}px`,
              height: `${Math.round(layout.sceneCanvasH * layout.mockupScale)}px`,
            }}
          >
            <div
              className="relative origin-top-left"
              style={{
                width: `${layout.sceneCanvasW}px`,
                height: `${layout.sceneCanvasH}px`,
                transform: `scale(${layout.mockupScale})`,
              }}
            >
              <span className="font-mono-code pointer-events-none absolute top-4 left-4 z-10 border border-white/15 bg-black/60 px-2.5 py-1 text-lg font-semibold text-white/60">
                {layout.isVerticalScene ? '1080 × 1920 (9:16 Vertical Live)' : '1920 × 1080 (16:9)'}
              </span>

              {layout.isVerticalScene && (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 right-0 flex items-end justify-center border-b-2 border-dashed border-amber-400/50 bg-amber-500/10 pb-3"
                    style={{ height: '160px' }}
                  >
                    <span className="font-mono-code text-base font-semibold uppercase tracking-wider text-amber-300/80">
                      {t('preview.safeZoneTop')}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-0 right-0 flex items-start justify-center border-t-2 border-dashed border-amber-400/50 bg-amber-500/10 pt-3"
                    style={{ height: '300px' }}
                  >
                    <span className="font-mono-code text-base font-semibold uppercase tracking-wider text-amber-300/80">
                      {t('preview.safeZoneBottom')}
                    </span>
                  </div>
                </>
              )}

              {layout.snapGuides.x !== null && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 z-20"
                  style={{
                    left: `${Math.min(layout.sceneCanvasW - 2, Math.max(0, layout.snapGuides.x))}px`,
                    width: '2px',
                    backgroundColor: 'var(--color-accent)',
                    boxShadow: '0 0 8px var(--color-accent)',
                  }}
                />
              )}
              {layout.snapGuides.y !== null && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 z-20"
                  style={{
                    top: `${Math.min(layout.sceneCanvasH - 2, Math.max(0, layout.snapGuides.y))}px`,
                    height: '2px',
                    backgroundColor: 'var(--color-accent)',
                    boxShadow: '0 0 8px var(--color-accent)',
                  }}
                />
              )}

              {/* Draggable & Resizable (16:9) Webcam Placeholder */}
              <div
                onPointerDown={(e) => layout.startMockupDrag('webcam', e)}
                onPointerMove={layout.moveMockupDrag}
                onPointerUp={layout.endMockupDrag}
                onPointerCancel={layout.endMockupDrag}
                className="group absolute flex cursor-grab active:cursor-grabbing flex-col items-center justify-center gap-2 border-2 border-dashed border-white/35 bg-black/75 text-white/75 select-none"
                style={{
                  left: `${Math.min(layout.webcamPos.x, Math.max(0, layout.sceneCanvasW - layout.webcamSize.width))}px`,
                  top: `${Math.min(layout.webcamPos.y, Math.max(0, layout.sceneCanvasH - layout.webcamSize.height))}px`,
                  width: `${layout.webcamSize.width}px`,
                  height: `${layout.webcamSize.height}px`,
                }}
              >
                <Video className="h-10 w-10" aria-hidden="true" />
                <span className="font-mono-code text-lg font-semibold">{t('preview.webcamLabel')}</span>
                <span className="font-mono-code text-sm text-white/50">
                  {layout.webcamSize.width} × {layout.webcamSize.height}
                </span>
                <div
                  role="separator"
                  aria-label="Resize webcam"
                  onPointerDown={(e) => layout.startResize('webcam', 'corner', layout.mockupScale, e)}
                  onPointerMove={layout.moveResize}
                  onPointerUp={layout.endResize}
                  onPointerCancel={layout.endResize}
                  className="absolute -right-2 -bottom-2 h-6 w-6 cursor-nwse-resize border-2 border-[var(--color-accent)] bg-[var(--color-background)] opacity-80 transition-opacity hover:opacity-100"
                />
              </div>

              {/* Draggable & Resizable Live Chat Box */}
              <div
                data-pet-ledge="preview-chat"
                onPointerDown={(e) => layout.startMockupDrag('chat', e)}
                onPointerMove={layout.moveMockupDrag}
                onPointerUp={layout.endMockupDrag}
                onPointerCancel={layout.endMockupDrag}
                className="group absolute cursor-grab active:cursor-grabbing"
                style={{
                  left: `${Math.min(layout.chatPos.x, Math.max(0, layout.sceneCanvasW - layout.viewport.width))}px`,
                  top: `${Math.min(layout.chatPos.y, Math.max(0, layout.sceneCanvasH - layout.viewport.height))}px`,
                  width: `${layout.viewport.width}px`,
                  height: `${layout.viewport.height}px`,
                }}
              >
                <PreviewFrame
                  css={deferredPreviewCss}
                  messages={localizedMessages}
                  chatDirection={chatDirection}
                  width={layout.viewport.width}
                  height={layout.viewport.height}
                  scale={1}
                  panX={0}
                  panY={0}
                  isDragging={false}
                  disablePointerEvents={true}
                />
                <div
                  role="separator"
                  aria-label="Resize chat width"
                  onPointerDown={(e) => layout.startResize('chat', 'right', layout.mockupScale, e)}
                  onPointerMove={layout.moveResize}
                  onPointerUp={layout.endResize}
                  onPointerCancel={layout.endResize}
                  className="absolute top-0 -right-2 h-full w-4 cursor-ew-resize hover:bg-[var(--color-accent)]/35 transition-colors"
                />
                <div
                  role="separator"
                  aria-label="Resize chat height"
                  onPointerDown={(e) => layout.startResize('chat', 'bottom', layout.mockupScale, e)}
                  onPointerMove={layout.moveResize}
                  onPointerUp={layout.endResize}
                  onPointerCancel={layout.endResize}
                  className="absolute -bottom-2 left-0 h-4 w-full cursor-ns-resize hover:bg-[var(--color-accent)]/35 transition-colors"
                />
                <div
                  role="separator"
                  aria-label="Resize chat corner"
                  onPointerDown={(e) => layout.startResize('chat', 'corner', layout.mockupScale, e)}
                  onPointerMove={layout.moveResize}
                  onPointerUp={layout.endResize}
                  onPointerCancel={layout.endResize}
                  className="absolute -right-2.5 -bottom-2.5 h-6 w-6 cursor-nwse-resize border-2 border-[var(--color-accent)] bg-[var(--color-background)] opacity-85 transition-opacity hover:opacity-100"
                />
              </div>
            </div>
          </div>
        ) : comparingOriginal ? (
          <div
            className="relative z-[1] flex items-start justify-center gap-6"
            style={{
              transform: `translate3d(${layout.pan.x}px, ${layout.pan.y}px, 0) scale(${compareScale})`,
              transformOrigin: 'center center',
              transition: layout.isDragging ? 'none' : 'transform 150ms ease-out',
              willChange: 'transform',
            }}
          >
            <div className="flex flex-col items-center gap-2">
              <span
                data-testid="compare-custom-badge"
                className="inline-flex h-6 items-center border px-2.5 font-mono-code text-[10px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--color-accent)',
                  borderColor: 'var(--color-accent)',
                  color: 'var(--color-on-accent)',
                }}
              >
                {t('preview.compareCustom')}
              </span>
              <PreviewFrame
                css={deferredPreviewCss}
                messages={localizedMessages}
                chatDirection={chatDirection}
                width={layout.viewport.width}
                height={layout.viewport.height}
                scale={1}
                panX={0}
                panY={0}
                isDragging={layout.isDragging}
                disablePointerEvents={layout.panMode}
              />
            </div>

            <div className="flex flex-col items-center gap-2">
              <span
                data-testid="compare-original-badge"
                className="inline-flex h-6 items-center border px-2.5 font-mono-code text-[10px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--color-card)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-muted-foreground)',
                }}
              >
                {t('preview.compareOriginal')}
              </span>
              <PreviewFrame
                css={defaultThemeCss}
                messages={localizedMessages}
                chatDirection={chatDirection}
                width={layout.viewport.width}
                height={layout.viewport.height}
                scale={1}
                panX={0}
                panY={0}
                isDragging={layout.isDragging}
                disablePointerEvents={layout.panMode}
              />
            </div>
          </div>
        ) : (
          <div
            data-pet-ledge="preview-chat"
            className="relative z-[1]"
            style={{
              transform: `translate3d(${layout.pan.x}px, ${layout.pan.y}px, 0) scale(${layout.effectiveScale})`,
              transformOrigin: 'center center',
              transition: layout.isDragging || layout.isResizing ? 'none' : 'transform 150ms ease-out',
              willChange: 'transform',
            }}
          >
            <PreviewFrame
              css={deferredPreviewCss}
              messages={localizedMessages}
              chatDirection={chatDirection}
              width={layout.viewport.width}
              height={layout.viewport.height}
              scale={1}
              panX={0}
              panY={0}
              isDragging={layout.isDragging || layout.isResizing}
              disablePointerEvents={layout.panMode || layout.isResizing}
            />
            <div
              role="separator"
              aria-label="Resize preview width"
              onPointerDown={(e) => layout.startResize('chat', 'right', layout.effectiveScale, e)}
              onPointerMove={layout.moveResize}
              onPointerUp={layout.endResize}
              onPointerCancel={layout.endResize}
              className="absolute top-0 -right-1.5 h-full w-3 cursor-ew-resize hover:bg-[var(--color-accent)]/30 transition-colors"
            />
            <div
              role="separator"
              aria-label="Resize preview height"
              onPointerDown={(e) => layout.startResize('chat', 'bottom', layout.effectiveScale, e)}
              onPointerMove={layout.moveResize}
              onPointerUp={layout.endResize}
              onPointerCancel={layout.endResize}
              className="absolute -bottom-1.5 left-0 h-3 w-full cursor-ns-resize hover:bg-[var(--color-accent)]/30 transition-colors"
            />
            <div
              role="separator"
              aria-label="Resize preview corner"
              title="Drag to resize (hold Shift for proportional)"
              onPointerDown={(e) => layout.startResize('chat', 'corner', layout.effectiveScale, e)}
              onPointerMove={layout.moveResize}
              onPointerUp={layout.endResize}
              onPointerCancel={layout.endResize}
              className="absolute -right-2 -bottom-2 h-4 w-4 cursor-nwse-resize border border-[var(--color-accent)] bg-[var(--color-background)] opacity-80 transition-opacity hover:opacity-100"
            />
          </div>
        )}

        {/* Bottom HUD Bar: OBS Badge + Canvas Navigation Controls (container-aware, never overlaps) */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-end justify-between gap-2">
          <span
            data-pet-ledge="obs-badge"
            data-pet-bowl="true"
            className="font-mono-code pointer-events-none inline-flex h-11 shrink-0 items-center gap-2 border px-2.5 @[480px]:px-3 text-[11px] font-semibold shadow-lg backdrop-blur-md whitespace-nowrap"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--color-card) 90%, transparent)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          >
            <span className="hidden @[480px]:inline">OBS Browser Source · </span>
            {layout.viewport.width} × {layout.viewport.height} px
          </span>

          <div
            data-canvas-controls="true"
            data-pet-ledge="canvas-nav"
            aria-label="Canvas Navigation Controls"
            onPointerDown={(e) => e.stopPropagation()}
            className="pointer-events-auto ml-auto inline-flex h-11 shrink-0 items-center gap-1 border p-1 shadow-lg backdrop-blur-md"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--color-card) 90%, transparent)',
              borderColor: 'var(--color-border)',
            }}
          >
          <button
            type="button"
            aria-label={t('preview.panMode')}
            title={t('preview.panMode')}
            aria-pressed={layout.panMode}
            onClick={() => layout.setPanMode((v) => !v)}
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors ${
              layout.panMode ? 'hover:brightness-110' : 'hover:bg-white/10'
            }`}
            style={{
              backgroundColor: layout.panMode ? 'var(--color-accent)' : undefined,
              color: layout.panMode ? 'var(--color-on-accent)' : 'var(--color-foreground)',
            }}
          >
            <Hand className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div className="mx-0.5 h-4 w-px" style={{ backgroundColor: 'var(--color-border)' }} />

          <button
            type="button"
            aria-label={t('preview.zoomOut')}
            title={t('preview.zoomOut')}
            onClick={() => layout.handleZoomStep(-0.1)}
            className="inline-flex h-8 w-8 items-center justify-center transition-colors hover:bg-white/10"
            style={{ color: 'var(--color-foreground)' }}
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              layout.setZoom(1);
              layout.setPan({ x: 0, y: 0 });
            }}
            title={t('preview.resetZoom')}
            className="font-mono-code inline-flex h-8 min-w-[44px] items-center justify-center px-1.5 text-[11px] font-semibold transition-colors hover:bg-white/10"
            style={{ color: 'var(--color-foreground)' }}
          >
            {Math.round(layout.zoom * 100)}%
          </button>

          <button
            type="button"
            aria-label={t('preview.zoomIn')}
            title={t('preview.zoomIn')}
            onClick={() => layout.handleZoomStep(0.1)}
            className="inline-flex h-8 w-8 items-center justify-center transition-colors hover:bg-white/10"
            style={{ color: 'var(--color-foreground)' }}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div className="mx-0.5 h-4 w-px" style={{ backgroundColor: 'var(--color-border)' }} />

          <button
            type="button"
            aria-label={layout.isFullscreen ? t('preview.exitFullscreen') : t('preview.fullscreen')}
            title={layout.isFullscreen ? t('preview.exitFullscreen') : t('preview.fullscreen')}
            aria-pressed={layout.isFullscreen}
            onClick={layout.handleToggleFullscreen}
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors ${
              layout.isFullscreen ? 'hover:brightness-110' : 'hover:bg-white/10'
            }`}
            style={{
              backgroundColor: layout.isFullscreen ? 'var(--color-accent)' : undefined,
              color: layout.isFullscreen ? 'var(--color-on-accent)' : 'var(--color-foreground)',
            }}
          >
            {layout.isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          </div>
        </div>
      </div>

      <PreviewMessageBar
        onAppendMessage={appendMessage}
        onStressTest={() =>
          setMessages((prev) => [...prev.slice(-46), ...createStressTestBatch()])
        }
        onHypeBurst={handleHypeBurst}
        onSendCustomMessage={handleSendCustomMessage}
        onClearMessages={() => setMessages([])}
      />
        </div>
      </div>
    </section>
  );
};
