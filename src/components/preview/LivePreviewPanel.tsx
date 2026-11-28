import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Hand,
  ImagePlus,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Minus,
  Monitor,
  Pause,
  Play,
  Plus,
  Send,
  Trash2,
  Video,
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
  testExitSignal?: number;
  exitDurationMs?: number;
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
  testExitSignal = 0,
  exitDurationMs = 500,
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
  const [stageHeight, setStageHeight] = useState<number>(560);
  const [mockup16x9, setMockup16x9] = useState(false);
  const [webcamPos, setWebcamPos] = useState({ x: 40, y: 800 });
  const [webcamSize, setWebcamSize] = useState({ width: 384, height: 216 });
  const [chatPos, setChatPos] = useState({ x: 1460, y: 240 });
  const [snapGuides, setSnapGuides] = useState<{ x: number | null; y: number | null }>({ x: null, y: null });
  const [isResizing, setIsResizing] = useState(false);
  const mockupDragRef = useRef<{
    target: 'webcam' | 'chat';
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    scale: number;
  } | null>(null);
  const resizeRef = useRef<{
    target: 'chat' | 'webcam';
    edges: 'right' | 'bottom' | 'corner';
    startX: number;
    startY: number;
    originW: number;
    originH: number;
    scale: number;
  } | null>(null);

  const startResize = (
    target: 'chat' | 'webcam',
    edges: 'right' | 'bottom' | 'corner',
    scale: number,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.stopPropagation();
    const originW = target === 'webcam' ? webcamSize.width : viewport.width;
    const originH = target === 'webcam' ? webcamSize.height : viewport.height;
    resizeRef.current = {
      target,
      edges,
      startX: e.clientX,
      startY: e.clientY,
      originW,
      originH,
      scale: Math.max(0.15, scale),
    };
    setIsResizing(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const moveResize = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = resizeRef.current;
    if (!r) return;
    e.stopPropagation();
    const dx = (e.clientX - r.startX) / r.scale;
    const dy = (e.clientY - r.startY) / r.scale;
    const SNAP = 24;

    if (r.target === 'webcam') {
      // Keep strict 16:9 aspect ratio for webcam
      const deltaW = Math.abs(dx) >= Math.abs(dy * (16 / 9)) ? dx : dy * (16 / 9);
      let nextW = Math.max(192, Math.min(960, Math.round(r.originW + deltaW)));
      let nextH = Math.round((nextW * 9) / 16);
      let guideX: number | null = null;
      let guideY: number | null = null;

      if (!e.altKey) {
        const wx = Math.min(webcamPos.x, Math.max(0, 1920 - r.originW));
        const wy = Math.min(webcamPos.y, Math.max(0, 1080 - r.originH));
        const cx = Math.min(chatPos.x, Math.max(0, 1920 - viewport.width));
        const cy = Math.min(chatPos.y, Math.max(0, 1080 - viewport.height));
        const cw = viewport.width;
        const ch = viewport.height;

        const candidates: Array<{ w: number; h: number; gx: number | null; gy: number | null; dist: number }> = [];
        const addWidthCandidate = (targetW: number, gx: number) => {
          if (targetW < 192 || targetW > 960) return;
          const dist = Math.abs(nextW - targetW);
          if (dist <= SNAP) {
            candidates.push({ w: targetW, h: Math.round((targetW * 9) / 16), gx, gy: null, dist });
          }
        };
        const addHeightCandidate = (targetH: number, gy: number) => {
          const targetW = Math.round((targetH * 16) / 9);
          if (targetW < 192 || targetW > 960) return;
          const dist = Math.abs(nextH - targetH);
          if (dist <= SNAP) {
            candidates.push({ w: targetW, h: targetH, gx: null, gy, dist });
          }
        };

        addWidthCandidate(cw, wx + cw); // match chat width
        addWidthCandidate(cx - wx, cx); // right edge flush to chat left
        addWidthCandidate(cx + cw - wx, cx + cw); // right edge aligned to chat right
        addWidthCandidate(1920 - wx, 1920); // right edge flush to canvas
        addHeightCandidate(ch, wy + ch); // match chat height
        addHeightCandidate(cy - wy, cy); // bottom edge flush to chat top
        addHeightCandidate(cy + ch - wy, cy + ch); // bottom edge aligned to chat bottom
        addHeightCandidate(1080 - wy, 1080); // bottom edge flush to canvas

        if (candidates.length > 0) {
          candidates.sort((a, b) => a.dist - b.dist);
          const best = candidates[0];
          nextW = best.w;
          nextH = best.h;
          guideX = best.gx;
          guideY = best.gy;
        }
      }

      setSnapGuides({ x: guideX, y: guideY });
      setWebcamSize({ width: nextW, height: nextH });
      return;
    }

    let nextW = r.edges === 'bottom' ? r.originW : Math.round(r.originW + dx);
    let nextH = r.edges === 'right' ? r.originH : Math.round(r.originH + dy);
    if (r.edges === 'corner' && e.shiftKey && r.originW > 0 && r.originH > 0) {
      const ratio = r.originW / r.originH;
      nextH = Math.round(nextW / ratio);
    }
    nextW = Math.max(260, Math.min(1920, nextW));
    nextH = Math.max(64, Math.min(1080, nextH));

    if (mockup16x9) {
      let guideX: number | null = null;
      let guideY: number | null = null;

      if (!e.altKey) {
        const cx = Math.min(chatPos.x, Math.max(0, 1920 - r.originW));
        const cy = Math.min(chatPos.y, Math.max(0, 1080 - r.originH));
        const wx = Math.min(webcamPos.x, Math.max(0, 1920 - webcamSize.width));
        const wy = Math.min(webcamPos.y, Math.max(0, 1080 - webcamSize.height));
        const ww = webcamSize.width;
        const wh = webcamSize.height;

        if (r.edges !== 'bottom') {
          const wCandidates: Array<{ w: number; guide: number }> = [
            { w: ww, guide: cx + ww },             // match webcam width
            { w: wx - cx, guide: wx },             // right edge flush to webcam left
            { w: wx + ww - cx, guide: wx + ww },   // right edge aligned to webcam right
            { w: 1920 - cx, guide: 1920 },         // right edge flush to canvas
          ];
          let bestWDist = SNAP + 1;
          for (const c of wCandidates) {
            if (c.w < 260 || c.w > 1920) continue;
            const dist = Math.abs(nextW - c.w);
            if (dist < bestWDist) {
              bestWDist = dist;
              nextW = c.w;
              guideX = c.guide;
            }
          }
        }

        if (r.edges !== 'right') {
          const hCandidates: Array<{ h: number; guide: number }> = [
            { h: wh, guide: cy + wh },             // match webcam height
            { h: wy - cy, guide: wy },             // bottom edge flush to webcam top
            { h: wy + wh - cy, guide: wy + wh },   // bottom edge aligned to webcam bottom
            { h: 1080 - cy, guide: 1080 },         // bottom edge flush to canvas
          ];
          let bestHDist = SNAP + 1;
          for (const c of hCandidates) {
            if (c.h < 64 || c.h > 1080) continue;
            const dist = Math.abs(nextH - c.h);
            if (dist < bestHDist) {
              bestHDist = dist;
              nextH = c.h;
              guideY = c.guide;
            }
          }
        }
      }

      setSnapGuides({ x: guideX, y: guideY });
    }

    setViewport({ width: nextW, height: nextH, preset: 'custom' });
  };

  const endResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    e.stopPropagation();
    resizeRef.current = null;
    setIsResizing(false);
    setSnapGuides({ x: null, y: null });
  };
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
      const rect = entries[0]?.contentRect;
      if (rect?.width && rect.width > 0) setStageWidth(rect.width);
      if (rect?.height && rect.height > 0) setStageHeight(rect.height);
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

  const [exitPreviewActive, setExitPreviewActive] = useState(false);
  const exitPreviewTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (testExitSignal <= 0) return;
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
  }, [testExitSignal, exitDurationMs]);

  useEffect(() => {
    return () => {
      if (exitPreviewTimerRef.current !== null) {
        window.clearTimeout(exitPreviewTimerRef.current);
      }
    };
  }, []);

  const previewCss = useMemo(() => {
    if (!exitPreviewActive) return css;
    return `${css}\n/* Live Exit Preview Override */\nyt-live-chat-item-list-renderer #items > *:last-child {\n  animation: chatcraft-out ${exitDurationMs}ms ease-out 0.35s forwards !important;\n}`;
  }, [css, exitPreviewActive, exitDurationMs]);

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
        className="flex h-14 flex-nowrap items-center justify-between gap-2 overflow-x-auto overflow-y-hidden border-b p-3 shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
            className="h-8 max-w-[180px] border px-2 text-[11px] font-medium"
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
          <button
            type="button"
            onClick={() => setMockup16x9((v) => !v)}
            aria-pressed={mockup16x9}
            title={t('preview.mockup16x9')}
            className={`inline-flex h-8 items-center gap-1.5 border px-2 text-[11px] font-semibold transition-colors ${
              mockup16x9
                ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-on-accent)]'
                : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-foreground)] hover:bg-white/10'
            }`}
          >
            <Monitor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden 2xl:inline">16:9</span>
          </button>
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

        {mockup16x9 ? (
          (() => {
            const fitWidthScale = (stageWidth - 36) / 1920;
            const fitHeightScale = (stageHeight - 36) / 1080;
            const fitScale = Math.min(fitWidthScale, fitHeightScale);
            const baseMockupScale = Math.max(
              0.2,
              Math.min(1, fitScale >= 0.5 ? fitScale : Math.min(0.5, fitWidthScale))
            );
            const mockupScale = Math.max(0.2, baseMockupScale * zoom);
            const startMockupDrag = (
              target: 'webcam' | 'chat',
              e: React.PointerEvent<HTMLDivElement>
            ) => {
              e.stopPropagation();
              const origin = target === 'webcam' ? webcamPos : chatPos;
              mockupDragRef.current = {
                target,
                startX: e.clientX,
                startY: e.clientY,
                originX: origin.x,
                originY: origin.y,
                scale: mockupScale,
              };
              e.currentTarget.setPointerCapture(e.pointerId);
            };
            const moveMockupDrag = (e: React.PointerEvent<HTMLDivElement>) => {
              const drag = mockupDragRef.current;
              if (!drag) return;
              const dx = (e.clientX - drag.startX) / drag.scale;
              const dy = (e.clientY - drag.startY) / drag.scale;
              const isWebcam = drag.target === 'webcam';
              const w = isWebcam ? webcamSize.width : viewport.width;
              const h = isWebcam ? webcamSize.height : viewport.height;
              const maxW = Math.max(0, 1920 - w);
              const maxH = Math.max(0, 1080 - h);

              let nextX = Math.max(0, Math.min(maxW, Math.round(drag.originX + dx)));
              let nextY = Math.max(0, Math.min(maxH, Math.round(drag.originY + dy)));
              let guideX: number | null = null;
              let guideY: number | null = null;

              if (!e.altKey) {
                const SNAP = 24;
                const ow = isWebcam ? viewport.width : webcamSize.width;
                const oh = isWebcam ? viewport.height : webcamSize.height;
                const ox = Math.min(isWebcam ? chatPos.x : webcamPos.x, Math.max(0, 1920 - ow));
                const oy = Math.min(isWebcam ? chatPos.y : webcamPos.y, Math.max(0, 1080 - oh));

                const xCandidates: Array<{ pos: number; guide: number }> = [
                  { pos: ox + ow, guide: ox + ow }, // flush right of other
                  { pos: ox - w, guide: ox },       // flush left of other
                  { pos: ox, guide: ox },           // align left edges
                  { pos: ox + ow - w, guide: ox + ow }, // align right edges
                  { pos: 0, guide: 0 },             // canvas left edge
                  { pos: maxW, guide: 1920 },       // canvas right edge
                ];
                let bestXDist = SNAP + 1;
                for (const c of xCandidates) {
                  if (c.pos < 0 || c.pos > maxW) continue;
                  const dist = Math.abs(nextX - c.pos);
                  if (dist < bestXDist) {
                    bestXDist = dist;
                    nextX = c.pos;
                    guideX = c.guide;
                  }
                }

                const yCandidates: Array<{ pos: number; guide: number }> = [
                  { pos: oy + oh, guide: oy + oh }, // flush below other
                  { pos: oy - h, guide: oy },       // flush above other
                  { pos: oy, guide: oy },           // align top edges
                  { pos: oy + oh - h, guide: oy + oh }, // align bottom edges
                  { pos: 0, guide: 0 },             // canvas top edge
                  { pos: maxH, guide: 1080 },       // canvas bottom edge
                ];
                let bestYDist = SNAP + 1;
                for (const c of yCandidates) {
                  if (c.pos < 0 || c.pos > maxH) continue;
                  const dist = Math.abs(nextY - c.pos);
                  if (dist < bestYDist) {
                    bestYDist = dist;
                    nextY = c.pos;
                    guideY = c.guide;
                  }
                }
              }

              setSnapGuides({ x: guideX, y: guideY });
              const next = { x: nextX, y: nextY };
              if (isWebcam) setWebcamPos(next);
              else setChatPos(next);
            };
            const endMockupDrag = () => {
              mockupDragRef.current = null;
              setSnapGuides({ x: null, y: null });
            };
            return (
              <div
                className="relative z-[1] border border-white/20 bg-black/35 shadow-2xl overflow-hidden"
                style={{
                  width: `${Math.round(1920 * mockupScale)}px`,
                  height: `${Math.round(1080 * mockupScale)}px`,
                }}
              >
                <div
                  className="relative origin-top-left"
                  style={{
                    width: '1920px',
                    height: '1080px',
                    transform: `scale(${mockupScale})`,
                  }}
                >
                  <span className="font-mono-code pointer-events-none absolute top-4 left-4 border border-white/15 bg-black/60 px-2.5 py-1 text-lg font-semibold text-white/60">
                    1920 × 1080 (16:9)
                  </span>

                  {/* Magnetic Snap Guide Lines */}
                  {snapGuides.x !== null && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 bottom-0 z-20"
                      style={{
                        left: `${Math.min(1918, Math.max(0, snapGuides.x))}px`,
                        width: '2px',
                        backgroundColor: 'var(--color-accent)',
                        boxShadow: '0 0 8px var(--color-accent)',
                      }}
                    />
                  )}
                  {snapGuides.y !== null && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 right-0 z-20"
                      style={{
                        top: `${Math.min(1078, Math.max(0, snapGuides.y))}px`,
                        height: '2px',
                        backgroundColor: 'var(--color-accent)',
                        boxShadow: '0 0 8px var(--color-accent)',
                      }}
                    />
                  )}

                  {/* Draggable & Resizable (16:9) Webcam Placeholder */}
                  <div
                    onPointerDown={(e) => startMockupDrag('webcam', e)}
                    onPointerMove={moveMockupDrag}
                    onPointerUp={endMockupDrag}
                    onPointerCancel={endMockupDrag}
                    className="group absolute flex cursor-grab active:cursor-grabbing flex-col items-center justify-center gap-2 border-2 border-dashed border-white/35 bg-zinc-900/80 text-white/75 select-none"
                    style={{
                      left: `${Math.min(webcamPos.x, Math.max(0, 1920 - webcamSize.width))}px`,
                      top: `${Math.min(webcamPos.y, Math.max(0, 1080 - webcamSize.height))}px`,
                      width: `${webcamSize.width}px`,
                      height: `${webcamSize.height}px`,
                    }}
                  >
                    <Video className="h-10 w-10" aria-hidden="true" />
                    <span className="font-mono-code text-lg font-semibold">{t('preview.webcamLabel')}</span>
                    <span className="font-mono-code text-sm text-white/50">
                      {webcamSize.width} × {webcamSize.height}
                    </span>
                    <div
                      role="separator"
                      aria-label="Resize webcam"
                      onPointerDown={(e) => startResize('webcam', 'corner', mockupScale, e)}
                      onPointerMove={moveResize}
                      onPointerUp={endResize}
                      onPointerCancel={endResize}
                      className="absolute -right-2 -bottom-2 h-6 w-6 cursor-nwse-resize border-2 border-[var(--color-accent)] bg-[var(--color-background)] opacity-80 transition-opacity hover:opacity-100"
                    />
                  </div>

                  {/* Draggable & Resizable Live Chat Box at Real 1080p Proportion */}
                  <div
                    onPointerDown={(e) => startMockupDrag('chat', e)}
                    onPointerMove={moveMockupDrag}
                    onPointerUp={endMockupDrag}
                    onPointerCancel={endMockupDrag}
                    className="group absolute cursor-grab active:cursor-grabbing"
                    style={{
                      left: `${Math.min(chatPos.x, Math.max(0, 1920 - viewport.width))}px`,
                      top: `${Math.min(chatPos.y, Math.max(0, 1080 - viewport.height))}px`,
                      width: `${viewport.width}px`,
                      height: `${viewport.height}px`,
                    }}
                  >
                    <PreviewFrame
                      css={previewCss}
                      messages={localizedMessages}
                      width={viewport.width}
                      height={viewport.height}
                      scale={1}
                      panX={0}
                      panY={0}
                      isDragging={false}
                      disablePointerEvents={true}
                    />
                    <div
                      role="separator"
                      aria-label="Resize chat width"
                      onPointerDown={(e) => startResize('chat', 'right', mockupScale, e)}
                      onPointerMove={moveResize}
                      onPointerUp={endResize}
                      onPointerCancel={endResize}
                      className="absolute top-0 -right-2 h-full w-4 cursor-ew-resize hover:bg-[var(--color-accent)]/35 transition-colors"
                    />
                    <div
                      role="separator"
                      aria-label="Resize chat height"
                      onPointerDown={(e) => startResize('chat', 'bottom', mockupScale, e)}
                      onPointerMove={moveResize}
                      onPointerUp={endResize}
                      onPointerCancel={endResize}
                      className="absolute -bottom-2 left-0 h-4 w-full cursor-ns-resize hover:bg-[var(--color-accent)]/35 transition-colors"
                    />
                    <div
                      role="separator"
                      aria-label="Resize chat corner"
                      onPointerDown={(e) => startResize('chat', 'corner', mockupScale, e)}
                      onPointerMove={moveResize}
                      onPointerUp={endResize}
                      onPointerCancel={endResize}
                      className="absolute -right-2.5 -bottom-2.5 h-6 w-6 cursor-nwse-resize border-2 border-[var(--color-accent)] bg-[var(--color-background)] opacity-85 transition-opacity hover:opacity-100"
                    />
                  </div>
                </div>
              </div>
            );
          })()
        ) : (
          <div
            className="relative z-[1]"
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${effectiveScale})`,
              transformOrigin: 'center center',
              transition: isDragging || isResizing ? 'none' : 'transform 150ms ease-out',
              willChange: 'transform',
            }}
          >
            <PreviewFrame
              css={previewCss}
              messages={localizedMessages}
              width={viewport.width}
              height={viewport.height}
              scale={1}
              panX={0}
              panY={0}
              isDragging={isDragging || isResizing}
              disablePointerEvents={panMode || isResizing}
            />
            <div
              role="separator"
              aria-label="Resize preview width"
              onPointerDown={(e) => startResize('chat', 'right', effectiveScale, e)}
              onPointerMove={moveResize}
              onPointerUp={endResize}
              onPointerCancel={endResize}
              className="absolute top-0 -right-1.5 h-full w-3 cursor-ew-resize hover:bg-[var(--color-accent)]/30 transition-colors"
            />
            <div
              role="separator"
              aria-label="Resize preview height"
              onPointerDown={(e) => startResize('chat', 'bottom', effectiveScale, e)}
              onPointerMove={moveResize}
              onPointerUp={endResize}
              onPointerCancel={endResize}
              className="absolute -bottom-1.5 left-0 h-3 w-full cursor-ns-resize hover:bg-[var(--color-accent)]/30 transition-colors"
            />
            <div
              role="separator"
              aria-label="Resize preview corner"
              title="Drag to resize (hold Shift for proportional)"
              onPointerDown={(e) => startResize('chat', 'corner', effectiveScale, e)}
              onPointerMove={moveResize}
              onPointerUp={endResize}
              onPointerCancel={endResize}
              className="absolute -right-2 -bottom-2 h-4 w-4 cursor-nwse-resize border border-[var(--color-accent)] bg-[var(--color-background)] opacity-80 transition-opacity hover:opacity-100"
            />
          </div>
        )}

        {/* Bottom-Left OBS Pill Badge */}
        <span
          className="font-mono-code pointer-events-none absolute bottom-3 left-3 z-10 inline-flex h-11 items-center gap-2 border px-2.5 sm:px-3 text-[11px] font-semibold shadow-lg backdrop-blur-md whitespace-nowrap"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--color-card) 90%, transparent)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-foreground)',
          }}
        >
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
