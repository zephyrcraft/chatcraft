import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { ChatThemeConfig, ViewportSize } from '../../types/theme';

export const VERTICAL_SAFE_ZONE_TOP = 160;
export const VERTICAL_SAFE_ZONE_BOTTOM = 300;
const VERTICAL_SAFE_BOTTOM_Y = 1920 - VERTICAL_SAFE_ZONE_BOTTOM;

export type SceneMode = 'off' | '16x9' | '9x16';

export interface UseSceneLayoutOptions {
  messageLayout: ChatThemeConfig['layout']['messageLayout'];
  onViewportChange?: (viewport: ViewportSize) => void;
}

export function useSceneLayout({
  messageLayout,
  onViewportChange,
}: UseSceneLayoutOptions) {
  const [viewport, setViewport] = useState<ViewportSize>(() =>
    messageLayout === 'horizontal'
      ? { width: 960, height: 120, preset: 'custom' }
      : { width: 400, height: 600, preset: 'standard' }
  );
  const prevLayoutRef = useRef<ChatThemeConfig['layout']['messageLayout']>(messageLayout);

  useEffect(() => {
    const prev = prevLayoutRef.current;
    prevLayoutRef.current = messageLayout;
    if (prev === messageLayout) return;

    if (messageLayout === 'horizontal') {
      setViewport((cur) =>
        cur.preset === 'standard' || cur.preset === 'compact' || cur.preset === 'chatting'
          ? { width: 960, height: 120, preset: 'custom' }
          : cur
      );
    } else if (prev === 'horizontal') {
      setViewport((cur) =>
        cur.preset === 'custom' && cur.width === 960 && cur.height === 120
          ? { width: 400, height: 600, preset: 'standard' }
          : cur
      );
    }
  }, [messageLayout]);

  useEffect(() => {
    onViewportChange?.(viewport);
  }, [viewport, onViewportChange]);

  const [zoom, setZoom] = useState<number>(1);
  const [stageWidth, setStageWidth] = useState<number>(800);
  const [stageHeight, setStageHeight] = useState<number>(560);
  const [sceneMode, setSceneMode] = useState<SceneMode>('off');
  const [webcamPos, setWebcamPos] = useState({ x: 40, y: 800 });
  const [webcamSize, setWebcamSize] = useState({ width: 384, height: 216 });
  const [chatPos, setChatPos] = useState({ x: 1460, y: 240 });
  const [snapGuides, setSnapGuides] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });
  const [isResizing, setIsResizing] = useState(false);
  const [panMode, setPanMode] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement | null>(null);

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

  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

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

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === stageRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const responsiveFitCap =
    stageWidth < viewport.width + 24 ? Math.max(0.25, (stageWidth - 24) / viewport.width) : 1;
  const effectiveScale = zoom * responsiveFitCap;

  const selectSceneMode = (mode: SceneMode) => {
    setSceneMode(mode);
    if (mode === '9x16') {
      setChatPos({ x: 48, y: Math.max(VERTICAL_SAFE_ZONE_TOP, VERTICAL_SAFE_BOTTOM_Y - viewport.height) });
      setWebcamPos({ x: 640, y: VERTICAL_SAFE_ZONE_TOP });
    }
  };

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

  const startResize = (
    target: 'chat' | 'webcam',
    edges: 'right' | 'bottom' | 'corner',
    scale: number,
    e: ReactPointerEvent<HTMLDivElement>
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

  const moveResize = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = resizeRef.current;
    if (!r) return;
    e.stopPropagation();
    const dx = (e.clientX - r.startX) / r.scale;
    const dy = (e.clientY - r.startY) / r.scale;
    const SNAP = 24;

    if (r.target === 'webcam') {
      const deltaW = Math.abs(dx) >= Math.abs(dy * (16 / 9)) ? dx : dy * (16 / 9);
      let nextW = Math.max(192, Math.min(960, Math.round(r.originW + deltaW)));
      let nextH = Math.round((nextW * 9) / 16);
      let guideX: number | null = null;
      let guideY: number | null = null;

      if (!e.altKey) {
        const canvasW = sceneMode === '9x16' ? 1080 : 1920;
        const canvasH = sceneMode === '9x16' ? 1920 : 1080;
        const wx = Math.min(webcamPos.x, Math.max(0, canvasW - r.originW));
        const wy = Math.min(webcamPos.y, Math.max(0, canvasH - r.originH));
        const cx = Math.min(chatPos.x, Math.max(0, canvasW - viewport.width));
        const cy = Math.min(chatPos.y, Math.max(0, canvasH - viewport.height));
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

        addWidthCandidate(cw, wx + cw);
        addWidthCandidate(cx - wx, cx);
        addWidthCandidate(cx + cw - wx, cx + cw);
        addWidthCandidate(canvasW - wx, canvasW);
        addHeightCandidate(ch, wy + ch);
        addHeightCandidate(cy - wy, cy);
        addHeightCandidate(cy + ch - wy, cy + ch);
        addHeightCandidate(canvasH - wy, canvasH);
        if (sceneMode === '9x16') {
          addHeightCandidate(VERTICAL_SAFE_ZONE_TOP - wy, VERTICAL_SAFE_ZONE_TOP);
          addHeightCandidate(VERTICAL_SAFE_BOTTOM_Y - wy, VERTICAL_SAFE_BOTTOM_Y);
        }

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

    if (sceneMode !== 'off') {
      const canvasW = sceneMode === '9x16' ? 1080 : 1920;
      const canvasH = sceneMode === '9x16' ? 1920 : 1080;
      let guideX: number | null = null;
      let guideY: number | null = null;

      if (!e.altKey) {
        const cx = Math.min(chatPos.x, Math.max(0, canvasW - r.originW));
        const cy = Math.min(chatPos.y, Math.max(0, canvasH - r.originH));
        const wx = Math.min(webcamPos.x, Math.max(0, canvasW - webcamSize.width));
        const wy = Math.min(webcamPos.y, Math.max(0, canvasH - webcamSize.height));
        const ww = webcamSize.width;
        const wh = webcamSize.height;

        if (r.edges !== 'bottom') {
          const wCandidates: Array<{ w: number; guide: number }> = [
            { w: ww, guide: cx + ww },
            { w: wx - cx, guide: wx },
            { w: wx + ww - cx, guide: wx + ww },
            { w: canvasW - cx, guide: canvasW },
          ];
          let bestWDist = SNAP + 1;
          for (const c of wCandidates) {
            if (c.w < 260 || c.w > canvasW) continue;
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
            { h: wh, guide: cy + wh },
            { h: wy - cy, guide: wy },
            { h: wy + wh - cy, guide: wy + wh },
            { h: canvasH - cy, guide: canvasH },
            ...(sceneMode === '9x16'
              ? [
                  { h: VERTICAL_SAFE_ZONE_TOP - cy, guide: VERTICAL_SAFE_ZONE_TOP },
                  { h: VERTICAL_SAFE_BOTTOM_Y - cy, guide: VERTICAL_SAFE_BOTTOM_Y },
                ]
              : []),
          ];
          let bestHDist = SNAP + 1;
          for (const c of hCandidates) {
            if (c.h < 64 || c.h > canvasH) continue;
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

  const endResize = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    e.stopPropagation();
    resizeRef.current = null;
    setIsResizing(false);
    setSnapGuides({ x: null, y: null });
  };

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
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

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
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

  const isVerticalScene = sceneMode === '9x16';
  const sceneCanvasW = isVerticalScene ? 1080 : 1920;
  const sceneCanvasH = isVerticalScene ? 1920 : 1080;
  const fitScale = Math.min(
    (stageWidth - 36) / sceneCanvasW,
    (stageHeight - 36) / sceneCanvasH
  );
  const baseMockupScale = Math.max(
    0.16,
    Math.min(1, fitScale >= 0.35 ? fitScale : Math.min(0.5, fitScale))
  );
  const mockupScale = Math.max(0.16, baseMockupScale * zoom);

  const startMockupDrag = (
    target: 'webcam' | 'chat',
    e: ReactPointerEvent<HTMLDivElement>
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

  const moveMockupDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = mockupDragRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startX) / drag.scale;
    const dy = (e.clientY - drag.startY) / drag.scale;
    const isWebcam = drag.target === 'webcam';
    const w = isWebcam ? webcamSize.width : viewport.width;
    const h = isWebcam ? webcamSize.height : viewport.height;
    const maxW = Math.max(0, sceneCanvasW - w);
    const maxH = Math.max(0, sceneCanvasH - h);

    let nextX = Math.max(0, Math.min(maxW, Math.round(drag.originX + dx)));
    let nextY = Math.max(0, Math.min(maxH, Math.round(drag.originY + dy)));
    let guideX: number | null = null;
    let guideY: number | null = null;

    if (!e.altKey) {
      const SNAP = 24;
      const ow = isWebcam ? viewport.width : webcamSize.width;
      const oh = isWebcam ? viewport.height : webcamSize.height;
      const ox = Math.min(isWebcam ? chatPos.x : webcamPos.x, Math.max(0, sceneCanvasW - ow));
      const oy = Math.min(isWebcam ? chatPos.y : webcamPos.y, Math.max(0, sceneCanvasH - oh));

      const xCandidates: Array<{ pos: number; guide: number }> = [
        { pos: ox + ow, guide: ox + ow },
        { pos: ox - w, guide: ox },
        { pos: ox, guide: ox },
        { pos: ox + ow - w, guide: ox + ow },
        { pos: 0, guide: 0 },
        { pos: maxW, guide: sceneCanvasW },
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
        { pos: oy + oh, guide: oy + oh },
        { pos: oy - h, guide: oy },
        { pos: oy, guide: oy },
        { pos: oy + oh - h, guide: oy + oh },
        { pos: 0, guide: 0 },
        { pos: maxH, guide: sceneCanvasH },
        ...(isVerticalScene
          ? [
              { pos: VERTICAL_SAFE_ZONE_TOP, guide: VERTICAL_SAFE_ZONE_TOP },
              { pos: VERTICAL_SAFE_ZONE_TOP - h, guide: VERTICAL_SAFE_ZONE_TOP },
              { pos: VERTICAL_SAFE_BOTTOM_Y - h, guide: VERTICAL_SAFE_BOTTOM_Y },
              { pos: VERTICAL_SAFE_BOTTOM_Y, guide: VERTICAL_SAFE_BOTTOM_Y },
            ]
          : []),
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

  return {
    viewport,
    setViewport,
    zoom,
    setZoom,
    handleZoomStep,
    sceneMode,
    selectSceneMode,
    isVerticalScene,
    sceneCanvasW,
    sceneCanvasH,
    mockupScale,
    effectiveScale,
    stageWidth,
    stageHeight,
    webcamPos,
    webcamSize,
    chatPos,
    snapGuides,
    isResizing,
    panMode,
    setPanMode,
    isDragging,
    isFullscreen,
    handleToggleFullscreen,
    pan,
    setPan,
    stageRef,
    startResize,
    moveResize,
    endResize,
    handleStagePointerDown,
    handleStagePointerMove,
    handleStagePointerUp,
    startMockupDrag,
    moveMockupDrag,
    endMockupDrag,
  };
}
