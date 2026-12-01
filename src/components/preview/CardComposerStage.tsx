import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EyeOff,
  Hand,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import {
  CARD_COMPOSER_CARD_MAP,
  computeAutoAnchor,
  createDefaultElementConfig,
} from '../../engine/css/cardComposer';
import { generateYouTubeChatCss } from '../../engine/cssGenerator';
import { useI18n } from '../../i18n/I18nContext';
import type { TranslationKey } from '../../i18n/translations';
import type {
  CardComposerConfig,
  CardComposerElementConfig,
  CardComposerElementId,
  ChatThemeConfig,
  PreviewBackdrop,
  PreviewMessage,
  PreviewMessageKind,
} from '../../types/theme';
import { BASE_IFRAME_CSS, buildMessageNode } from './PreviewFrame';

type SampleMode = 'short' | 'long' | 'emoji';

interface MeasuredRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface SnapGuide {
  axis: 'x' | 'y';
  pos: number;
}

interface CardComposerStageProps {
  config: ChatThemeConfig;
  activeCard?: PreviewMessageKind;
  selectedEl?: CardComposerElementId | null;
  onSelectEl?: (el: CardComposerElementId | null) => void;
  viewportWidth?: number;
  viewportHeight?: number;
  backdrop?: PreviewBackdrop;
  flashCheck?: boolean;
  customBackdropColor?: string;
  backdropImageUrl?: string | null;
  onCardComposerChange: (next: CardComposerConfig | undefined) => void;
  onExit?: () => void;
}

const SNAP_THRESHOLD = 6;

const ALLOWED_FONT_IMPORT_RE =
  /^@import\s+url\(\s*['"]?https:\/\/fonts\.googleapis\.com\/[^)'"]+['"]?\s*\)\s*;?$/i;

function buildStageOverrideCss(
  stageWidth: number,
  stageHeight: number,
  maxCardWidth: number,
  maxCardHeight: number,
  explicitCardWidth?: number
): string {
  const textWidthRule =
    explicitCardWidth !== undefined
      ? `width: ${clamp(explicitCardWidth, 180, maxCardWidth)}px !important;`
      : 'width: fit-content !important;';
  const eventWidthRule =
    explicitCardWidth !== undefined
      ? `width: ${clamp(explicitCardWidth, 180, maxCardWidth)}px !important;`
      : `width: ${maxCardWidth}px !important;`;
  return `
  html, body {
    overflow: hidden !important;
    width: ${stageWidth}px !important;
    height: ${stageHeight}px !important;
    background: transparent !important;
  }
  yt-live-chat-renderer {
    width: 100% !important;
    height: 100% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    overflow: visible !important;
  }
  yt-live-chat-item-list-renderer,
  yt-live-chat-item-list-renderer #contents,
  yt-live-chat-item-list-renderer #item-scroller,
  yt-live-chat-item-list-renderer #item-offset,
  yt-live-chat-item-list-renderer #items {
    overflow: visible !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 100% !important;
    height: 100% !important;
    padding: 0 !important;
  }
  yt-live-chat-text-message-renderer,
  yt-gift-message-view-model {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    overflow: hidden !important;
    min-width: 180px;
    max-width: ${maxCardWidth}px !important;
    max-height: ${maxCardHeight}px !important;
    ${textWidthRule}
  }
  yt-live-chat-paid-message-renderer,
  yt-live-chat-paid-sticker-renderer,
  yt-live-chat-membership-item-renderer {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    overflow: hidden !important;
    min-width: 180px;
    max-width: ${maxCardWidth}px !important;
    max-height: ${maxCardHeight}px !important;
    ${eventWidthRule}
  }
`;
}

const COMPOSER_IFRAME_SRCDOC = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="color-scheme" content="dark light" />
    <style id="chatcraft-base">${BASE_IFRAME_CSS}</style>
    <style id="chatcraft-font-imports"></style>
    <style id="chatcraft-generated-css"></style>
    <style id="chatcraft-composer-override"></style>
  </head>
  <body>
    <yt-live-chat-renderer>
      <yt-live-chat-item-list-renderer>
        <div id="contents">
          <div id="item-scroller">
            <div id="item-offset">
              <div id="items"></div>
            </div>
          </div>
        </div>
      </yt-live-chat-item-list-renderer>
    </yt-live-chat-renderer>
  </body>
</html>`;

function buildSampleMessageForCard(
  kind: PreviewMessageKind,
  sampleMode: SampleMode,
  locale: 'en' | 'id'
): PreviewMessage {
  const shortText =
    locale === 'id' ? 'GG banget clutch-nya!' : 'Clean clutch right there!';
  const longText =
    locale === 'id'
      ? 'Ini pesan uji multi-baris untuk memastikan tinggi kartu tetap aman saat penonton menulis komentar panjang di live stream!'
      : 'This is a multi-line stress message to verify card height expands cleanly when viewers type longer chat messages live!';
  const emojiText =
    locale === 'id' ? 'HYPE!! mantap banget ini' : 'HYPE!! absolute cinema';

  const message =
    sampleMode === 'short' ? shortText : sampleMode === 'long' ? longText : emojiText;
  const hasEmote = sampleMode === 'emoji';

  switch (kind) {
    case 'member':
      return {
        id: 'composer-member',
        kind: 'member',
        authorName: sampleMode === 'long' ? 'SuperLongMemberName_2026' : 'RinaKawaii',
        authorType: 'member',
        avatarColor: '#10B981',
        avatarInitials: 'RK',
        timestamp: '12:04',
        message,
        hasEmote,
      };
    case 'moderator':
      return {
        id: 'composer-mod',
        kind: 'moderator',
        authorName: sampleMode === 'long' ? 'HeadModerator_Studio' : 'ModBima',
        authorType: 'moderator',
        avatarColor: '#3B82F6',
        avatarInitials: 'MB',
        timestamp: '12:05',
        message,
        hasEmote,
      };
    case 'owner':
      return {
        id: 'composer-owner',
        kind: 'owner',
        authorName: sampleMode === 'long' ? 'ChannelOwnerOfficial' : 'StreamerID',
        authorType: 'owner',
        avatarColor: '#F59E0B',
        avatarInitials: 'ST',
        timestamp: '12:06',
        message,
        hasEmote,
      };
    case 'superchat':
      return {
        id: 'composer-superchat',
        kind: 'superchat',
        authorName: 'DonoKing',
        avatarColor: '#F59E0B',
        avatarInitials: 'DK',
        timestamp: '12:07',
        amountText: 'Rp 50.000',
        headerBg: '#D97706',
        bodyBg: '#F59E0B',
        message,
        hasEmote,
      };
    case 'supersticker':
      return {
        id: 'composer-supersticker',
        kind: 'supersticker',
        authorName: 'StickerFan',
        avatarColor: '#A855F7',
        avatarInitials: 'SF',
        timestamp: '12:08',
        amountText: 'Rp 20.000',
        bodyBg: '#9333EA',
        stickerLabel: 'HYPE!',
        message: '',
      };
    case 'membership':
      return {
        id: 'composer-membership',
        kind: 'membership',
        authorName: 'NadiaPlayz',
        avatarColor: '#22C55E',
        avatarInitials: 'NP',
        timestamp: '12:09',
        headerBg: '#15803D',
        bodyBg: '#16A34A',
        subtext: locale === 'id' ? 'Member Baru · 6 Bulan' : 'New Member · 6 Months',
        message,
      };
    case 'gift':
      return {
        id: 'composer-gift',
        kind: 'gift',
        authorName: 'SultanChat',
        avatarColor: '#EC4899',
        avatarInitials: 'SC',
        timestamp: '12:10',
        message:
          locale === 'id'
            ? 'mengirim 5 Gift Membership!'
            : 'gifted 5 Channel Memberships!',
      };
    default:
      return {
        id: 'composer-regular',
        kind: 'regular',
        authorName: sampleMode === 'long' ? 'VeryLongViewerUsername99' : 'AlexGG',
        authorType: '',
        avatarColor: '#6366F1',
        avatarInitials: 'AG',
        timestamp: '12:03',
        message,
        hasEmote,
      };
  }
}

function isCardHiddenByConfig(kind: PreviewMessageKind, cfg: ChatThemeConfig): boolean {
  switch (kind) {
    case 'superchat':
      return !cfg.events.superChat.show;
    case 'supersticker':
      return !cfg.events.superSticker.show;
    case 'membership':
      return !cfg.events.membership.show;
    case 'gift':
      return !cfg.events.gift.show;
    default:
      return false;
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function pruneComposerConfig(next: CardComposerConfig): CardComposerConfig | undefined {
  const cleaned: CardComposerConfig = {};
  let hasAny = false;
  for (const [kindKey, cardCfg] of Object.entries(next) as Array<
    [PreviewMessageKind, CardComposerConfig[PreviewMessageKind]]
  >) {
    if (!cardCfg) continue;
    const entries = Object.entries(cardCfg.elements ?? {}).filter(([, v]) => Boolean(v));
    if (
      entries.length > 0 ||
      cardCfg.cardWidth !== undefined ||
      cardCfg.cardMinHeight !== undefined ||
      cardCfg.headerMinHeight !== undefined
    ) {
      cleaned[kindKey] = {
        ...(cardCfg.cardWidth !== undefined ? { cardWidth: cardCfg.cardWidth } : {}),
        ...(cardCfg.cardMinHeight !== undefined ? { cardMinHeight: cardCfg.cardMinHeight } : {}),
        ...(cardCfg.headerMinHeight !== undefined ? { headerMinHeight: cardCfg.headerMinHeight } : {}),
        ...(cardCfg.allowOverflow !== undefined ? { allowOverflow: cardCfg.allowOverflow } : {}),
        elements: Object.fromEntries(entries),
      };
      hasAny = true;
    }
  }
  return hasAny ? cleaned : undefined;
}

export const CardComposerStage: React.FC<CardComposerStageProps> = ({
  config,
  activeCard: controlledActiveCard,
  selectedEl: controlledSelectedEl,
  onSelectEl,
  viewportWidth = 420,
  viewportHeight = 540,
  backdrop = 'gameplay-dark',
  flashCheck = false,
  customBackdropColor = '#1E1E1E',
  backdropImageUrl = null,
  onCardComposerChange,
  onExit,
}) => {
  const { locale, t } = useI18n();
  const maxCardWidth = clamp(viewportWidth, 180, 1920);
  const maxCardHeight = clamp(viewportHeight, 36, 1080);
  const stageWidth = Math.max(540, maxCardWidth + 120);
  const stageHeight = Math.max(360, maxCardHeight + 80);
  const activeCard: PreviewMessageKind = controlledActiveCard ?? 'regular';
  const [internalSelectedEl, setInternalSelectedEl] = useState<CardComposerElementId | null>(null);
  const selectedEl =
    controlledSelectedEl !== undefined ? controlledSelectedEl : internalSelectedEl;
  const setSelectedEl = useCallback(
    (next: CardComposerElementId | null) => {
      setInternalSelectedEl(next);
      onSelectEl?.(next);
    },
    [onSelectEl]
  );
  const [sampleMode, setSampleMode] = useState<SampleMode>('short');
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const canvasAreaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === canvasAreaRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const el = canvasAreaRef.current;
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
  }, []);

  // Local 60fps draft during pointer drag/rotate/scale; null when idle
  const [draftComposer, setDraftComposer] = useState<CardComposerConfig | undefined | null>(null);
  const [cardRect, setCardRect] = useState<MeasuredRect | null>(null);
  const [headerHeight, setHeaderHeight] = useState<number | null>(null);
  const [elRects, setElRects] = useState<Partial<Record<CardComposerElementId, MeasuredRect>>>({});
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageFocusRef = useRef<HTMLDivElement | null>(null);
  const draftRef = useRef<CardComposerConfig | undefined>(config.cardComposer);

  const effectiveComposer = draftComposer !== null ? draftComposer : config.cardComposer;
  draftRef.current = effectiveComposer;

  const cardMeta = CARD_COMPOSER_CARD_MAP[activeCard];
  const activeCardCfg = effectiveComposer?.[activeCard];

  const effectiveConfig = useMemo<ChatThemeConfig>(
    () => ({
      ...config,
      cardComposer: effectiveComposer,
    }),
    [config, effectiveComposer]
  );

  const liveCss = useMemo(() => generateYouTubeChatCss(effectiveConfig), [effectiveConfig]);

  const sampleMessage = useMemo(
    () => buildSampleMessageForCard(activeCard, sampleMode, locale),
    [activeCard, sampleMode, locale]
  );

  // Clear selection when switching to a card that doesn't have the selected element
  useEffect(() => {
    if (selectedEl && !cardMeta.elements.some((el) => el.id === selectedEl)) {
      setSelectedEl(null);
    }
  }, [activeCard, cardMeta, selectedEl, setSelectedEl]);

  const measureDom = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const items = doc.getElementById('items');
    const cardNode = items?.firstElementChild as HTMLElement | null;
    if (!cardNode) {
      setCardRect(null);
      setElRects({});
      return;
    }

    const cRect = cardNode.getBoundingClientRect();
    setCardRect({
      left: cRect.left,
      top: cRect.top,
      width: cRect.width,
      height: cRect.height,
    });

    if (activeCard === 'superchat' || activeCard === 'membership') {
      const hdrNode = cardNode.querySelector('#header') as HTMLElement | null;
      if (hdrNode) {
        setHeaderHeight(hdrNode.getBoundingClientRect().height);
      } else {
        setHeaderHeight(null);
      }
    } else {
      setHeaderHeight(null);
    }

    const nextRects: Partial<Record<CardComposerElementId, MeasuredRect>> = {};
    for (const elMeta of cardMeta.elements) {
      const node = cardNode.querySelector(elMeta.domSelector) as HTMLElement | null;
      if (!node) continue;
      const r = node.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        nextRects[elMeta.id] = {
          left: r.left,
          top: r.top,
          width: r.width,
          height: r.height,
        };
      }
    }
    setElRects(nextRects);
  }, [cardMeta]);

  // Sync generated CSS into the composer iframe
  useEffect(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const importLines: string[] = [];
    const ruleLines: string[] = [];
    for (const line of liveCss.split('\n')) {
      const trimmed = line.trim();
      if (/^@import\b/i.test(trimmed)) {
        if (ALLOWED_FONT_IMPORT_RE.test(trimmed)) {
          importLines.push(trimmed);
        }
      } else {
        ruleLines.push(line);
      }
    }
    const fontEl = doc.getElementById('chatcraft-font-imports');
    const nextImports = importLines.join('\n');
    if (fontEl && fontEl.textContent !== nextImports) {
      fontEl.textContent = nextImports;
    }
    const overrideEl = doc.getElementById('chatcraft-composer-override');
    if (overrideEl) {
      overrideEl.textContent = buildStageOverrideCss(
        stageWidth,
        stageHeight,
        maxCardWidth,
        maxCardHeight,
        activeCardCfg?.cardWidth
      );
    }
    const styleEl = doc.getElementById('chatcraft-generated-css');
    if (styleEl) {
      styleEl.textContent = ruleLines.join('\n');
    }
    const raf = window.requestAnimationFrame(measureDom);
    return () => window.cancelAnimationFrame(raf);
  }, [liveCss, iframeLoaded, measureDom, stageWidth, stageHeight, maxCardWidth, maxCardHeight, activeCardCfg?.cardWidth]);

  // Sync single sample card DOM inside composer iframe
  useEffect(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const items = doc.getElementById('items');
    if (!items) return;
    items.innerHTML = '';
    items.appendChild(buildMessageNode(doc, sampleMessage));
    const raf = window.requestAnimationFrame(measureDom);
    return () => window.cancelAnimationFrame(raf);
  }, [sampleMessage, iframeLoaded, measureDom]);

  const getElementConfig = useCallback(
    (elId: CardComposerElementId): CardComposerElementConfig => {
      const existing = activeCardCfg?.elements?.[elId];
      if (existing) return existing;
      const meta = cardMeta.elements.find((e) => e.id === elId);
      const base = createDefaultElementConfig(meta?.defaultMode ?? 'anchored');
      if (base.mode === 'anchored' && cardRect && elRects[elId]) {
        const auto = computeAutoAnchor(elRects[elId]!, cardRect);
        return { ...base, ...auto };
      }
      return base;
    },
    [activeCardCfg, cardMeta.elements, cardRect, elRects]
  );

  const buildUpdatedComposer = useCallback(
    (
      base: CardComposerConfig | undefined,
      elId: CardComposerElementId,
      patch: Partial<CardComposerElementConfig>
    ): CardComposerConfig | undefined => {
      const currentCard = base?.[activeCard];
      const existing = currentCard?.elements?.[elId];
      const meta = cardMeta.elements.find((e) => e.id === elId);
      const fallback = existing ?? getElementConfig(elId);
      const merged: CardComposerElementConfig = {
        ...fallback,
        ...patch,
        mode: patch.mode ?? fallback.mode ?? meta?.defaultMode ?? 'anchored',
      };
      return pruneComposerConfig({
        ...(base ?? {}),
        [activeCard]: {
          ...(currentCard ?? { elements: {} }),
          allowOverflow: currentCard?.allowOverflow ?? false,
          elements: {
            ...(currentCard?.elements ?? {}),
            [elId]: merged,
          },
        },
      });
    },
    [activeCard, cardMeta.elements, getElementConfig]
  );

  const commitElementPatch = useCallback(
    (elId: CardComposerElementId, patch: Partial<CardComposerElementConfig>) => {
      const next = buildUpdatedComposer(config.cardComposer, elId, patch);
      onCardComposerChange(next);
    },
    [buildUpdatedComposer, config.cardComposer, onCardComposerChange]
  );

  // Header-to-Body divider resize handler for 2-section cards (Super Chat & Membership)
  const startHeaderResize = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startY = e.clientY;
    const baseHeaderH = activeCardCfg?.headerMinHeight ?? Math.round(headerHeight ?? 48);
    const maxHeaderH = Math.max(48, Math.min(400, maxCardHeight - 28));

    let latestComposer = config.cardComposer;

    const onMove = (ev: PointerEvent) => {
      const dy = (ev.clientY - startY) / zoom;
      const nextHeaderH = Math.round(clamp(baseHeaderH + dy, 24, maxHeaderH));
      const currentCard = config.cardComposer?.[activeCard];
      latestComposer = pruneComposerConfig({
        ...(config.cardComposer ?? {}),
        [activeCard]: {
          ...(currentCard ?? { elements: {} }),
          allowOverflow: currentCard?.allowOverflow ?? false,
          headerMinHeight: nextHeaderH,
          elements: currentCard?.elements ?? {},
        },
      });
      setDraftComposer(latestComposer);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setDraftComposer(null);
      if (latestComposer !== config.cardComposer) {
        onCardComposerChange(latestComposer);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Card Frame resize handler (only the display frame itself is resizable: width & min-height)
  const startCardResize = (
    axis: 'right' | 'bottom' | 'corner',
    e: React.PointerEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const baseW = activeCardCfg?.cardWidth ?? Math.round(cardRect?.width ?? Math.min(360, maxCardWidth));
    const baseH = activeCardCfg?.cardMinHeight ?? Math.round(cardRect?.height ?? 64);

    let latestComposer = config.cardComposer;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      const currentCard = config.cardComposer?.[activeCard];
      const nextCardW =
        axis === 'right' || axis === 'corner'
          ? Math.round(clamp(baseW + dx * 2, 180, maxCardWidth))
          : currentCard?.cardWidth;
      const nextCardH =
        axis === 'bottom' || axis === 'corner'
          ? Math.round(clamp(baseH + dy * 2, 36, maxCardHeight))
          : currentCard?.cardMinHeight;

      latestComposer = pruneComposerConfig({
        ...(config.cardComposer ?? {}),
        [activeCard]: {
          ...(currentCard ?? { elements: {} }),
          allowOverflow: currentCard?.allowOverflow ?? false,
          ...(nextCardW !== undefined ? { cardWidth: nextCardW } : {}),
          ...(nextCardH !== undefined ? { cardMinHeight: nextCardH } : {}),
          elements: currentCard?.elements ?? {},
        },
      });
      setDraftComposer(latestComposer);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setDraftComposer(null);
      if (latestComposer !== config.cardComposer) {
        onCardComposerChange(latestComposer);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Pointer drag / rotate / scale handler
  const startGesture = (
    gesture: 'move' | 'rotate' | 'scale',
    elId: CardComposerElementId,
    e: React.PointerEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedEl(elId);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startCfg = getElementConfig(elId);
    const startElRect = elRects[elId];
    const currentCardRect = cardRect;
    const startCenterX = startElRect ? startElRect.left + startElRect.width / 2 : 0;
    const startCenterY = startElRect ? startElRect.top + startElRect.height / 2 : 0;
    const iframeBox = iframeRef.current?.getBoundingClientRect();

    let latestComposer = config.cardComposer;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startClientX) / zoom;
      const dy = (ev.clientY - startClientY) / zoom;

      if (gesture === 'move') {
        if (startCfg.mode === 'anchored' && startElRect && currentCardRect) {
          let nextLeft = startElRect.left + dx;
          let nextTop = startElRect.top + dy;
          const guides: SnapGuide[] = [];

          if (!ev.altKey) {
            const snapDist = SNAP_THRESHOLD + 1;
            const w = startElRect.width;
            const h = startElRect.height;
            const cardLeft = currentCardRect.left;
            const cardRight = currentCardRect.left + currentCardRect.width;
            const cardCenterX = currentCardRect.left + currentCardRect.width / 2;
            const cardTop = currentCardRect.top;
            const cardBottom = currentCardRect.top + currentCardRect.height;
            const cardCenterY = currentCardRect.top + currentCardRect.height / 2;

            // Collect all X snap candidates (card edges/center + sibling edges/center + magnetic edge-to-edge)
            const xCandidates: Array<{ targetLeft: number; guidePos: number }> = [
              { targetLeft: cardLeft, guidePos: cardLeft },
              { targetLeft: cardCenterX - w / 2, guidePos: cardCenterX },
              { targetLeft: cardRight - w, guidePos: cardRight },
            ];
            const yCandidates: Array<{ targetTop: number; guidePos: number }> = [
              { targetTop: cardTop, guidePos: cardTop },
              { targetTop: cardCenterY - h / 2, guidePos: cardCenterY },
              { targetTop: cardBottom - h, guidePos: cardBottom },
            ];

            for (const [otherId, otherRect] of Object.entries(elRects) as Array<
              [CardComposerElementId, MeasuredRect]
            >) {
              if (otherId === elId || !otherRect) continue;
              const oLeft = otherRect.left;
              const oRight = otherRect.left + otherRect.width;
              const oCenterX = otherRect.left + otherRect.width / 2;
              const oTop = otherRect.top;
              const oBottom = otherRect.top + otherRect.height;
              const oCenterY = otherRect.top + otherRect.height / 2;

              // Horizontal sticky targets between components
              xCandidates.push(
                { targetLeft: oLeft, guidePos: oLeft }, // left-to-left
                { targetLeft: oRight - w, guidePos: oRight }, // right-to-right
                { targetLeft: oCenterX - w / 2, guidePos: oCenterX }, // center-to-center
                { targetLeft: oRight, guidePos: oRight }, // magnetic dock: my left -> sibling right
                { targetLeft: oLeft - w, guidePos: oLeft } // magnetic dock: my right -> sibling left
              );

              // Vertical sticky targets between components
              yCandidates.push(
                { targetTop: oTop, guidePos: oTop }, // top-to-top
                { targetTop: oBottom - h, guidePos: oBottom }, // bottom-to-bottom
                { targetTop: oCenterY - h / 2, guidePos: oCenterY }, // center-to-center
                { targetTop: oBottom, guidePos: oBottom }, // magnetic dock: my top -> sibling bottom
                { targetTop: oTop - h, guidePos: oTop } // magnetic dock: my bottom -> sibling top
              );
            }

            let bestXDist = snapDist + 1;
            let bestX: { targetLeft: number; guidePos: number } | null = null;
            for (const cand of xCandidates) {
              const dist = Math.abs(nextLeft - cand.targetLeft);
              if (dist <= snapDist && dist < bestXDist) {
                bestXDist = dist;
                bestX = cand;
              }
            }
            if (bestX) {
              nextLeft = bestX.targetLeft;
              guides.push({ axis: 'x', pos: bestX.guidePos });
            }

            let bestYDist = snapDist + 1;
            let bestY: { targetTop: number; guidePos: number } | null = null;
            for (const cand of yCandidates) {
              const dist = Math.abs(nextTop - cand.targetTop);
              if (dist <= snapDist && dist < bestYDist) {
                bestYDist = dist;
                bestY = cand;
              }
            }
            if (bestY) {
              nextTop = bestY.targetTop;
              guides.push({ axis: 'y', pos: bestY.guidePos });
            }
          }

          setSnapGuides(guides);
          // Keep anchored meta elements inside the visible stage bounds so they never vanish off-screen
          const safeLeft = clamp(nextLeft, 8, Math.max(8, stageWidth - startElRect.width - 8));
          const safeTop = clamp(nextTop, 8, Math.max(8, stageHeight - startElRect.height - 8));
          const auto = computeAutoAnchor(
            { left: safeLeft, top: safeTop, width: startElRect.width, height: startElRect.height },
            currentCardRect
          );
          latestComposer = buildUpdatedComposer(config.cardComposer, elId, {
            mode: 'anchored',
            anchorX: auto.anchorX,
            anchorY: auto.anchorY,
            x: clamp(auto.x, -400, 400),
            y: clamp(auto.y, -400, 400),
          });
        } else {
          // Flow-safe mode (message): moves freely inside card frame with full sticky magnetic snapping
          const maxFlowX = currentCardRect ? Math.max(0, Math.round(currentCardRect.width - 48)) : 360;
          const minFlowY =
            activeCard === 'superchat' || activeCard === 'membership'
              ? -Math.round(headerHeight ?? 0)
              : 0;
          const maxFlowY = Math.max(240, maxCardHeight - 24);
          let nextX = clamp(Math.round(startCfg.x + dx), 0, maxFlowX);
          let nextY = clamp(Math.round(startCfg.y + dy), minFlowY, maxFlowY);
          const guides: SnapGuide[] = [];

          if (!ev.altKey && startElRect && currentCardRect) {
            const snapDist = SNAP_THRESHOLD + 1;
            const curLeft = startElRect.left + (nextX - startCfg.x);
            const curTop = startElRect.top + (nextY - startCfg.y);
            const w = startElRect.width;
            const h = startElRect.height;

            const xCands: Array<{ targetLeft: number; guidePos: number }> = [
              { targetLeft: currentCardRect.left, guidePos: currentCardRect.left },
              {
                targetLeft: currentCardRect.left + currentCardRect.width / 2 - w / 2,
                guidePos: currentCardRect.left + currentCardRect.width / 2,
              },
              {
                targetLeft: currentCardRect.left + currentCardRect.width - w,
                guidePos: currentCardRect.left + currentCardRect.width,
              },
            ];
            const yCands: Array<{ targetTop: number; guidePos: number }> = [
              { targetTop: currentCardRect.top, guidePos: currentCardRect.top },
              {
                targetTop: currentCardRect.top + currentCardRect.height / 2 - h / 2,
                guidePos: currentCardRect.top + currentCardRect.height / 2,
              },
              {
                targetTop: currentCardRect.top + currentCardRect.height - h,
                guidePos: currentCardRect.top + currentCardRect.height,
              },
            ];

            for (const [otherId, otherRect] of Object.entries(elRects) as Array<
              [CardComposerElementId, MeasuredRect]
            >) {
              if (otherId === elId || !otherRect) continue;
              xCands.push(
                { targetLeft: otherRect.left, guidePos: otherRect.left },
                { targetLeft: otherRect.left + otherRect.width, guidePos: otherRect.left + otherRect.width },
                { targetLeft: otherRect.left + otherRect.width - w, guidePos: otherRect.left + otherRect.width }
              );
              yCands.push(
                { targetTop: otherRect.top, guidePos: otherRect.top },
                { targetTop: otherRect.top + otherRect.height, guidePos: otherRect.top + otherRect.height },
                { targetTop: otherRect.top + otherRect.height - h, guidePos: otherRect.top + otherRect.height }
              );
            }

            let bestXDist = snapDist + 1;
            let bestX: { targetLeft: number; guidePos: number } | null = null;
            for (const c of xCands) {
              const dist = Math.abs(curLeft - c.targetLeft);
              if (dist <= snapDist && dist < bestXDist) {
                bestXDist = dist;
                bestX = c;
              }
            }
            if (bestX) {
              nextX = clamp(Math.round(startCfg.x + (bestX.targetLeft - startElRect.left)), 0, maxFlowX);
              guides.push({ axis: 'x', pos: bestX.guidePos });
            }

            let bestYDist = snapDist + 1;
            let bestY: { targetTop: number; guidePos: number } | null = null;
            for (const c of yCands) {
              const dist = Math.abs(curTop - c.targetTop);
              if (dist <= snapDist && dist < bestYDist) {
                bestYDist = dist;
                bestY = c;
              }
            }
            if (bestY) {
              nextY = clamp(Math.round(startCfg.y + (bestY.targetTop - startElRect.top)), minFlowY, maxFlowY);
              guides.push({ axis: 'y', pos: bestY.guidePos });
            }
          }

          setSnapGuides(guides);
          latestComposer = buildUpdatedComposer(config.cardComposer, elId, {
            mode: 'flow',
            x: nextX,
            y: nextY,
          });
        }
      } else if (gesture === 'rotate' && iframeBox) {
        const cx = iframeBox.left + startCenterX;
        const cy = iframeBox.top + startCenterY;
        const startAngle = Math.atan2(startClientY - cy, startClientX - cx);
        const curAngle = Math.atan2(ev.clientY - cy, ev.clientX - cx);
        let deg = startCfg.rotate + ((curAngle - startAngle) * 180) / Math.PI;
        if (ev.shiftKey) {
          deg = Math.round(deg / 15) * 15;
        } else {
          deg = Math.round(deg);
        }
        // Normalize to [-180, 180]
        while (deg > 180) deg -= 360;
        while (deg < -180) deg += 360;
        latestComposer = buildUpdatedComposer(config.cardComposer, elId, {
          rotate: clamp(deg, -180, 180),
        });
      } else if (gesture === 'scale') {
        const delta = (dx + dy) * 0.008;
        const nextScale = Math.round(clamp(startCfg.scale + delta, 0.25, 3) * 100) / 100;
        latestComposer = buildUpdatedComposer(config.cardComposer, elId, {
          scale: nextScale,
        });
      }

      setDraftComposer(latestComposer);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setSnapGuides([]);
      setDraftComposer(null);
      if (latestComposer !== config.cardComposer) {
        onCardComposerChange(latestComposer);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Keyboard nudge & Escape handling
  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (selectedEl) {
        setSelectedEl(null);
      } else {
        onExit?.();
      }
      return;
    }
    if (!selectedEl) return;
    const step = e.shiftKey ? 8 : 1;
    const cur = getElementConfig(selectedEl);
    const minFlowY =
      activeCard === 'superchat' || activeCard === 'membership'
        ? -Math.round(headerHeight ?? 0)
        : 0;
    const minX = cur.mode === 'flow' ? 0 : -400;
    const maxX = cur.mode === 'flow' ? 240 : 400;
    const minY = cur.mode === 'flow' ? minFlowY : -400;
    const maxY = cur.mode === 'flow' ? 240 : 400;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      commitElementPatch(selectedEl, { x: clamp(cur.x - step, minX, maxX) });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitElementPatch(selectedEl, { x: clamp(cur.x + step, minX, maxX) });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      commitElementPatch(selectedEl, { y: clamp(cur.y - step, minY, maxY) });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      commitElementPatch(selectedEl, { y: clamp(cur.y + step, minY, maxY) });
    }
  };

  return (
    <div
      ref={stageFocusRef}
      tabIndex={-1}
      onKeyDown={handleStageKeyDown}
      aria-label="Freeform Card Composer"
      className="flex flex-1 min-h-0 flex-col overflow-hidden outline-none"
    >
      {/* Compact Top Bar: Active Card Badge + Sample Stress Switcher */}
      <div
        className="flex items-center justify-between gap-2 border-b p-3 shrink-0"
        style={{
          backgroundColor: 'var(--color-card)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="inline-flex items-center gap-2 min-w-0">
          <span
            className="font-mono-code text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            {t('tab.component')}
          </span>
          <span
            className="inline-flex h-6 items-center border px-2 text-[10px] font-semibold truncate"
            style={{
              backgroundColor: 'var(--color-secondary-subtle)',
              borderColor: 'var(--color-secondary)',
              color: 'var(--color-secondary)',
            }}
          >
            {t(cardMeta.labelKey as TranslationKey)}
          </span>
          {(activeCardCfg?.cardWidth !== undefined ||
            activeCardCfg?.cardMinHeight !== undefined ||
            activeCardCfg?.headerMinHeight !== undefined) && (
            <button
              type="button"
              title={t('composer.autoSizeCardHint')}
              onClick={() => {
                const cur = config.cardComposer?.[activeCard];
                if (!cur) return;
                const { cardWidth: _w, cardMinHeight: _h, headerMinHeight: _hh, ...rest } = cur;
                onCardComposerChange(
                  pruneComposerConfig({
                    ...(config.cardComposer ?? {}),
                    [activeCard]: rest,
                  })
                );
              }}
              className="inline-flex h-6 items-center gap-1 border px-2 text-[10px] font-medium transition-colors hover:bg-white/[0.08]"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-muted-foreground)',
              }}
            >
              <RotateCcw className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              <span>{t('composer.autoSizeCard')}</span>
            </button>
          )}
        </div>

        <div
          className="inline-flex h-8 items-center border p-1 gap-1 shrink-0"
          style={{
            backgroundColor: 'var(--color-background)',
            borderColor: 'var(--color-border)',
          }}
        >
          {(
            [
              ['short', t('composer.sampleShort')],
              ['long', t('composer.sampleLong')],
              ['emoji', t('composer.sampleEmoji')],
            ] as Array<[SampleMode, string]>
          ).map(([mode, label]) => {
            const active = sampleMode === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => setSampleMode(mode)}
                className="inline-flex h-full items-center px-2 text-[10px] font-medium transition-colors hover:bg-white/[0.07]"
                style={{
                  backgroundColor: active ? 'var(--color-secondary-subtle)' : undefined,
                  color: active ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                  fontWeight: active ? 600 : 500,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Center Interactive 1-Card Canvas */}
      <div
        ref={canvasAreaRef}
        onPointerDown={(e) => {
          if (panMode || e.button === 1) {
            e.preventDefault();
            setIsPanning(true);
            const startX = e.clientX;
            const startY = e.clientY;
            const originX = pan.x;
            const originY = pan.y;
            const onMove = (ev: PointerEvent) => {
              setPan({
                x: Math.round(originX + ev.clientX - startX),
                y: Math.round(originY + ev.clientY - startY),
              });
            };
            const onUp = () => {
              setIsPanning(false);
              window.removeEventListener('pointermove', onMove);
              window.removeEventListener('pointerup', onUp);
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
            return;
          }
          if (e.target === e.currentTarget) {
            setSelectedEl(null);
          }
        }}
        onWheel={(e) => {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const dir = e.deltaY < 0 ? 1 : -1;
            setZoom((z) => Math.round(clamp(z + dir * 0.1, 0.3, 2) * 100) / 100);
          }
        }}
        className={`relative flex flex-1 min-h-[280px] items-center justify-center overflow-hidden p-3 select-none transition-colors duration-200 ${
          !flashCheck && backdrop === 'checkerboard'
            ? 'checkerboard-bg'
            : !flashCheck && backdrop === 'gameplay-dark'
              ? 'gameplay-bg'
              : ''
        } ${
          isFullscreen ? 'fixed inset-0 z-50 h-screen w-screen' : ''
        } ${panMode ? 'cursor-grab active:cursor-grabbing' : ''}`}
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
                    backgroundColor: '#0B0C0E',
                    backgroundImage: `url("${backdropImageUrl}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                : undefined
        }
      >
        <div
          className="relative shrink-0"
          style={{
            width: `${stageWidth}px`,
            height: `${stageHeight}px`,
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isPanning ? 'none' : 'transform 150ms ease-out',
            willChange: 'transform',
            pointerEvents: panMode ? 'none' : undefined,
          }}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedEl(null);
            }
          }}
        >
          <iframe
            ref={iframeRef}
            title="Freeform Card Composer Preview"
            srcDoc={COMPOSER_IFRAME_SRCDOC}
            sandbox="allow-same-origin"
            onLoad={() => {
              setIframeLoaded(true);
              window.requestAnimationFrame(measureDom);
            }}
            className="pointer-events-none block bg-transparent"
            style={{
              width: `${stageWidth}px`,
              height: `${stageHeight}px`,
              colorScheme: 'normal',
            }}
          />

          {/* Interactive Bounding Box & Snap Guide Overlay */}
          <div
            className="absolute inset-0"
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedEl(null);
              }
            }}
          >
            {/* Event hidden notice if card is turned off in Events tab */}
            {isCardHiddenByConfig(activeCard, config) && (
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div
                  className="inline-flex items-center gap-2 border px-3 py-2 text-xs font-medium shadow-lg"
                  style={{
                    backgroundColor: 'var(--color-card)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-muted-foreground)',
                  }}
                >
                  <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('composer.cardHiddenInEvents')}</span>
                </div>
              </div>
            )}

            {/* Resizable Card Display Frame (Clip Content — mirrors OBS bounds) */}
            {cardRect && !isCardHiddenByConfig(activeCard, config) && (
              <div
                className="pointer-events-none absolute border border-dashed"
                style={{
                  left: `${cardRect.left}px`,
                  top: `${cardRect.top}px`,
                  width: `${cardRect.width}px`,
                  height: `${cardRect.height}px`,
                  borderColor: flashCheck
                    ? 'rgba(15, 23, 42, 0.45)'
                    : 'rgba(234, 231, 223, 0.42)',
                }}
              >
                <span
                  className="pointer-events-none absolute -top-5 right-0 font-mono-code text-[10px] whitespace-nowrap"
                  style={{
                    backgroundColor: 'rgba(17, 19, 22, 0.85)',
                    color: 'var(--color-muted-foreground)',
                  }}
                >
                  CARD · {Math.round(cardRect.width)}×{Math.round(cardRect.height)}px (max {maxCardWidth}×{maxCardHeight}px)
                </span>

                {/* Header/Body split divider handle for Super Chat & Membership */}
                {(activeCard === 'superchat' || activeCard === 'membership') &&
                  headerHeight !== null && (
                    <div
                      role="separator"
                      aria-label="Resize header height"
                      title="Drag to resize header height"
                      onPointerDown={startHeaderResize}
                      className="pointer-events-auto absolute left-0 right-0 z-20 h-2.5 -translate-y-1/2 cursor-ns-resize border-y border-dashed border-transparent transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent)]/25"
                      style={{ top: `${headerHeight}px` }}
                    />
                  )}

                {/* Right edge handle: resize card width (up to OBS Viewport width) */}
                <div
                  role="separator"
                  aria-label="Resize card width"
                  title="Drag to resize card width"
                  onPointerDown={(e) => startCardResize('right', e)}
                  className="pointer-events-auto absolute top-0 -right-1.5 z-20 h-full w-3 cursor-ew-resize hover:bg-[var(--color-accent)]/30 transition-colors"
                />
                {/* Bottom edge handle: resize card min-height (opens space below Message) */}
                <div
                  role="separator"
                  aria-label="Resize card height"
                  title="Drag to resize card min-height"
                  onPointerDown={(e) => startCardResize('bottom', e)}
                  className="pointer-events-auto absolute -bottom-1.5 left-0 z-20 h-3 w-full cursor-ns-resize hover:bg-[var(--color-accent)]/30 transition-colors"
                />
                {/* Bottom-right corner handle: resize card width & min-height together */}
                <div
                  role="separator"
                  aria-label="Resize card corner"
                  title="Drag to resize card area"
                  onPointerDown={(e) => startCardResize('corner', e)}
                  className="pointer-events-auto absolute -right-2 -bottom-2 z-20 h-4 w-4 cursor-nwse-resize border border-[var(--color-accent)] bg-[var(--color-background)] opacity-80 transition-opacity hover:opacity-100"
                />
              </div>
            )}

            {/* Live Snap Guides */}
            {snapGuides.map((guide, i) =>
              guide.axis === 'x' ? (
                <div
                  key={`gx-${i}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 w-px"
                  style={{
                    left: `${guide.pos}px`,
                    backgroundColor: 'var(--color-accent)',
                  }}
                />
              ) : (
                <div
                  key={`gy-${i}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 h-px"
                  style={{
                    top: `${guide.pos}px`,
                    backgroundColor: 'var(--color-accent)',
                  }}
                />
              )
            )}

            {/* Element Hitboxes + Active Manipulation Handles */}
            {cardMeta.elements.map((elMeta) => {
              const rect = elRects[elMeta.id];
              if (!rect) return null;
              const isSelected = selectedEl === elMeta.id;
              const label = t(elMeta.labelKey as TranslationKey);
              const configuredZ = activeCardCfg?.elements?.[elMeta.id]?.zIndex ?? 0;
              const baseHitboxZ = elMeta.defaultMode === 'anchored' ? 20 : 10;
              const hitboxZ = isSelected ? 100 : Math.max(1, baseHitboxZ + configuredZ);

              return (
                <div
                  key={elMeta.id}
                  role="button"
                  tabIndex={0}
                  aria-label={label}
                  aria-pressed={isSelected}
                  onPointerDown={(e) => startGesture('move', elMeta.id, e)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedEl(elMeta.id);
                    stageFocusRef.current?.focus();
                  }}
                  className={`group absolute cursor-move transition-colors ${
                    isSelected
                      ? 'border border-[var(--color-accent)]'
                      : 'border border-transparent hover:border-[var(--color-secondary)]/60 hover:bg-[var(--color-secondary)]/[0.06]'
                  }`}
                  style={{
                    left: `${rect.left}px`,
                    top: `${rect.top}px`,
                    width: `${Math.max(18, rect.width)}px`,
                    height: `${Math.max(18, rect.height)}px`,
                    zIndex: hitboxZ,
                  }}
                >
                  {/* Element name badge on hover/selection (bottom-left when selected so it never collides with top Rotate handle) */}
                  <span
                    className={`pointer-events-none absolute left-0 px-1 py-0.5 font-mono-code text-[9px] font-semibold uppercase whitespace-nowrap ${
                      isSelected ? '-bottom-5 opacity-100' : '-top-5 opacity-0 group-hover:opacity-100'
                    }`}
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--color-accent)'
                        : 'var(--color-secondary)',
                      color: isSelected
                        ? 'var(--color-on-accent)'
                        : 'var(--color-on-secondary)',
                    }}
                  >
                    {label}
                  </span>

                  {/* Active Rotation & Scale Handles */}
                  {isSelected && (
                    <>
                      {/* Top Rotate Handle */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 -top-4 h-4 w-px -translate-x-1/2"
                        style={{ backgroundColor: 'var(--color-accent)' }}
                      />
                      <button
                        type="button"
                        aria-label={`Rotate ${label}`}
                        title="Drag to rotate (Shift snaps 15°)"
                        onPointerDown={(e) => startGesture('rotate', elMeta.id, e)}
                        className="absolute left-1/2 -top-7 flex h-4 w-4 -translate-x-1/2 cursor-grab items-center justify-center border active:cursor-grabbing"
                        style={{
                          backgroundColor: 'var(--color-background)',
                          borderColor: 'var(--color-accent)',
                          color: 'var(--color-accent)',
                        }}
                      >
                        <RotateCw className="h-2.5 w-2.5" aria-hidden="true" />
                      </button>

                      {/* 4 Corner Scale Handles (only for anchored elements) */}
                      {elMeta.defaultMode === 'anchored' &&
                        (
                          [
                            '-top-1 -left-1 cursor-nwse-resize',
                            '-top-1 -right-1 cursor-nesw-resize',
                            '-bottom-1 -left-1 cursor-nesw-resize',
                            '-bottom-1 -right-1 cursor-nwse-resize',
                          ] as const
                        ).map((posClass, idx) => (
                          <span
                            key={idx}
                            role="separator"
                            aria-label={`Scale ${label}`}
                            onPointerDown={(e) => startGesture('scale', elMeta.id, e)}
                            className={`absolute h-2.5 w-2.5 border ${posClass}`}
                            style={{
                              backgroundColor: 'var(--color-background)',
                              borderColor: 'var(--color-accent)',
                            }}
                          />
                        ))}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom-Right Canvas Navigation Controls (matches LivePreviewPanel 1:1) */}
        <div
          data-canvas-controls="true"
          aria-label="Canvas Navigation Controls"
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-3 right-3 z-40 inline-flex h-11 items-center gap-1 border p-1 shadow-lg backdrop-blur-md"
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

          <div className="h-4 w-px mx-0.5" style={{ backgroundColor: 'var(--color-border)' }} />

          <button
            type="button"
            aria-label={t('preview.zoomOut')}
            title={t('preview.zoomOut')}
            onClick={() => setZoom((z) => Math.round(clamp(z - 0.1, 0.3, 2) * 100) / 100)}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors hover:bg-white/10"
            style={{ color: 'var(--color-foreground)' }}
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label={t('preview.resetZoom')}
            title={t('preview.resetZoom')}
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="font-mono-code inline-flex h-8 min-w-[46px] cursor-pointer items-center justify-center px-1.5 text-[11px] font-semibold transition-colors hover:bg-white/10"
            style={{ color: 'var(--color-foreground)' }}
          >
            {Math.round(zoom * 100)}%
          </button>

          <button
            type="button"
            aria-label={t('preview.zoomIn')}
            title={t('preview.zoomIn')}
            onClick={() => setZoom((z) => Math.round(clamp(z + 0.1, 0.3, 2) * 100) / 100)}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors hover:bg-white/10"
            style={{ color: 'var(--color-foreground)' }}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div className="h-4 w-px mx-0.5" style={{ backgroundColor: 'var(--color-border)' }} />

          <button
            type="button"
            aria-label={isFullscreen ? t('preview.exitFullscreen') : t('preview.fullscreen')}
            title={isFullscreen ? t('preview.exitFullscreen') : t('preview.fullscreen')}
            aria-pressed={isFullscreen}
            onClick={() => void handleToggleFullscreen()}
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
    </div>
  );
};
