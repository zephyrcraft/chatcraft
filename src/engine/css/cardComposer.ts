import { sanitizeCssColor } from '../../lib/colorValidation';
import type {
  CardComposerAnchorX,
  CardComposerAnchorY,
  CardComposerCardConfig,
  CardComposerConfig,
  CardComposerElementBoxStyle,
  CardComposerElementConfig,
  CardComposerElementId,
  ChatAvatarAndMetaConfig,
  ChatEventsConfig,
  ChatLayoutConfig,
  ChatRolesConfig,
  ChatTypographyConfig,
  PreviewMessageKind,
  RoleStyleConfig,
  SpecialEventConfig,
} from '../../types/theme';
import { hexToRgba, sanitizeFontFamily } from './layoutAndTypography';

export interface CardComposerElementMeta {
  id: CardComposerElementId;
  /** CSS selector scoped beneath the card root (comma-separated allowed) */
  selector: string;
  /** Selector used to locate the element inside the preview iframe DOM */
  domSelector: string;
  defaultMode: 'anchored' | 'flow';
  labelKey: string;
  /** Whether this element supports per-element background box & text color styling */
  supportsTextBox: boolean;
}

export interface CardComposerCardMeta {
  kind: PreviewMessageKind;
  group: 'text' | 'event';
  /** Root YouTube Live Chat renderer selector(s) */
  rootSelectors: string[];
  labelKey: string;
  elements: CardComposerElementMeta[];
}

const TEXT_CARD_ELEMENTS: CardComposerElementMeta[] = [
  {
    id: 'avatar',
    selector: '#author-photo',
    domSelector: '#author-photo',
    defaultMode: 'anchored',
    labelKey: 'composer.el.avatar',
    supportsTextBox: false,
  },
  {
    id: 'author',
    selector: 'yt-live-chat-author-chip #author-name',
    domSelector: '#author-name',
    defaultMode: 'anchored',
    labelKey: 'composer.el.author',
    supportsTextBox: true,
  },
  {
    id: 'badges',
    selector: 'yt-live-chat-author-chip #chat-badges',
    domSelector: '#chat-badges',
    defaultMode: 'anchored',
    labelKey: 'composer.el.badges',
    supportsTextBox: true,
  },
  {
    id: 'timestamp',
    selector: '#timestamp',
    domSelector: '#timestamp',
    defaultMode: 'anchored',
    labelKey: 'composer.el.timestamp',
    supportsTextBox: true,
  },
  {
    id: 'message',
    selector: '#message',
    domSelector: '#message',
    defaultMode: 'flow',
    labelKey: 'composer.el.message',
    supportsTextBox: true,
  },
];

const REGULAR_CARD_ELEMENTS: CardComposerElementMeta[] = TEXT_CARD_ELEMENTS.filter(
  (el) => el.id !== 'badges'
);

export const CARD_COMPOSER_CARDS: CardComposerCardMeta[] = [
  {
    kind: 'regular',
    group: 'text',
    rootSelectors: [
      'yt-live-chat-text-message-renderer:not([author-type])',
      'yt-live-chat-text-message-renderer[author-type=""]',
    ],
    labelKey: 'preview.triggerRegular',
    elements: REGULAR_CARD_ELEMENTS,
  },
  {
    kind: 'member',
    group: 'text',
    rootSelectors: ['yt-live-chat-text-message-renderer[author-type="member"]'],
    labelKey: 'preview.triggerMember',
    elements: TEXT_CARD_ELEMENTS,
  },
  {
    kind: 'moderator',
    group: 'text',
    rootSelectors: ['yt-live-chat-text-message-renderer[author-type="moderator"]'],
    labelKey: 'preview.triggerMod',
    elements: TEXT_CARD_ELEMENTS,
  },
  {
    kind: 'owner',
    group: 'text',
    rootSelectors: ['yt-live-chat-text-message-renderer[author-type="owner"]'],
    labelKey: 'preview.triggerOwner',
    elements: TEXT_CARD_ELEMENTS,
  },
  {
    kind: 'superchat',
    group: 'event',
    rootSelectors: ['yt-live-chat-paid-message-renderer'],
    labelKey: 'preview.triggerSuperChat',
    elements: [
      {
        id: 'avatar',
        selector: '#author-photo',
        domSelector: '#author-photo',
        defaultMode: 'anchored',
        labelKey: 'composer.el.avatar',
        supportsTextBox: false,
      },
      {
        id: 'author',
        selector: '#author-name',
        domSelector: '#author-name',
        defaultMode: 'anchored',
        labelKey: 'composer.el.author',
        supportsTextBox: true,
      },
      {
        id: 'amount',
        selector: '#purchase-amount',
        domSelector: '#purchase-amount',
        defaultMode: 'anchored',
        labelKey: 'composer.el.amount',
        supportsTextBox: true,
      },
      {
        id: 'message',
        selector: '#message',
        domSelector: '#message',
        defaultMode: 'flow',
        labelKey: 'composer.el.message',
        supportsTextBox: true,
      },
    ],
  },
  {
    kind: 'supersticker',
    group: 'event',
    rootSelectors: ['yt-live-chat-paid-sticker-renderer'],
    labelKey: 'preview.triggerSticker',
    elements: [
      {
        id: 'author',
        selector: '#author-name',
        domSelector: '#author-name',
        defaultMode: 'anchored',
        labelKey: 'composer.el.author',
        supportsTextBox: true,
      },
      {
        id: 'amount',
        selector: '#purchase-amount-chip',
        domSelector: '#purchase-amount-chip',
        defaultMode: 'anchored',
        labelKey: 'composer.el.amount',
        supportsTextBox: true,
      },
      {
        id: 'sticker',
        selector: '#sticker',
        domSelector: '#sticker',
        defaultMode: 'anchored',
        labelKey: 'composer.el.sticker',
        supportsTextBox: false,
      },
    ],
  },
  {
    kind: 'membership',
    group: 'event',
    rootSelectors: ['yt-live-chat-membership-item-renderer'],
    labelKey: 'preview.triggerMembership',
    elements: [
      {
        id: 'avatar',
        selector: '#author-photo',
        domSelector: '#author-photo',
        defaultMode: 'anchored',
        labelKey: 'composer.el.avatar',
        supportsTextBox: false,
      },
      {
        id: 'author',
        selector: '#author-name',
        domSelector: '#author-name',
        defaultMode: 'anchored',
        labelKey: 'composer.el.author',
        supportsTextBox: true,
      },
      {
        id: 'subtext',
        selector: '#header-subtext',
        domSelector: '#header-subtext',
        defaultMode: 'anchored',
        labelKey: 'composer.el.subtext',
        supportsTextBox: true,
      },
      {
        id: 'message',
        selector: '#message',
        domSelector: '#message',
        defaultMode: 'flow',
        labelKey: 'composer.el.message',
        supportsTextBox: true,
      },
    ],
  },
  {
    kind: 'gift',
    group: 'event',
    rootSelectors: [
      'yt-gift-message-view-model',
      'yt-live-chat-sponsorships-gift-purchase-announcement-renderer',
    ],
    labelKey: 'preview.triggerGift',
    elements: [
      {
        id: 'avatar',
        selector: '#gift-message-v2 .cc-gift-avatar, yt-img-shadow',
        domSelector: '.cc-gift-avatar, yt-img-shadow',
        defaultMode: 'anchored',
        labelKey: 'composer.el.avatar',
        supportsTextBox: false,
      },
      {
        id: 'giftText',
        selector: '#gift-message-v2 .cc-gift-text, #author-name',
        domSelector: '.cc-gift-text, #author-name',
        defaultMode: 'flow',
        labelKey: 'composer.el.giftText',
        supportsTextBox: true,
      },
      {
        id: 'giftIcon',
        selector: '#gift-message-v2 .cc-gift-icon, #image',
        domSelector: '.cc-gift-icon, #image',
        defaultMode: 'anchored',
        labelKey: 'composer.el.giftIcon',
        supportsTextBox: false,
      },
    ],
  },
];

export const CARD_COMPOSER_CARD_MAP: Record<PreviewMessageKind, CardComposerCardMeta> =
  CARD_COMPOSER_CARDS.reduce(
    (acc, card) => {
      acc[card.kind] = card;
      return acc;
    },
    {} as Record<PreviewMessageKind, CardComposerCardMeta>
  );

export function createDefaultElementBoxStyle(): CardComposerElementBoxStyle {
  return {
    enabled: false,
    bgColor: '#1E2128',
    bgOpacity: 95,
    useGradient: false,
    gradientColor2: '#5EEAD4',
    gradientAngle: 135,
    paddingX: 10,
    paddingY: 4,
    borderWidth: 1,
    borderColor: '#EAE7DF',
    borderRadius: 0,
    borderRadiusStyle: 'uniform',
    shadowPreset: 'none',
    shadowColor: '#000000',
    backdropBlur: 0,
  };
}

export function createDefaultElementConfig(
  mode: 'anchored' | 'flow'
): CardComposerElementConfig {
  return {
    mode,
    anchorX: 'left',
    anchorY: 'top',
    x: 0,
    y: 0,
    rotate: 0,
    scale: 1,
    skewX: 0,
    skewY: 0,
    zIndex: 0,
  };
}

export function hasCardOverrides(cardConfig?: CardComposerCardConfig): boolean {
  if (!cardConfig) return false;
  if (
    cardConfig.cardWidth !== undefined ||
    cardConfig.cardMinHeight !== undefined ||
    cardConfig.headerMinHeight !== undefined
  ) {
    return true;
  }
  return Boolean(cardConfig.elements && Object.keys(cardConfig.elements).length > 0);
}

export function hasAnyCardComposerOverrides(composer?: CardComposerConfig): boolean {
  if (!composer) return false;
  return Object.values(composer).some((card) => hasCardOverrides(card));
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Smart Auto-Anchor: chooses the nearest horizontal (left/center/right) and
 * vertical (top/bottom) anchor inside `cardRect` for `elemRect` and returns
 * integer pixel offsets relative to that anchor.
 */
export function computeAutoAnchor(
  elemRect: RectLike,
  cardRect: RectLike
): {
  anchorX: CardComposerAnchorX;
  anchorY: CardComposerAnchorY;
  x: number;
  y: number;
} {
  const relLeft = elemRect.left - cardRect.left;
  const relRight = cardRect.left + cardRect.width - (elemRect.left + elemRect.width);
  const elemCenterX = relLeft + elemRect.width / 2;
  const cardCenterX = cardRect.width / 2;
  const distCenter = Math.abs(elemCenterX - cardCenterX);

  let anchorX: CardComposerAnchorX = 'left';
  let x = Math.round(relLeft);

  if (distCenter <= Math.min(Math.abs(relLeft), Math.abs(relRight)) && distCenter <= cardRect.width * 0.22) {
    anchorX = 'center';
    x = Math.round(elemCenterX - cardCenterX);
  } else if (Math.abs(relRight) < Math.abs(relLeft)) {
    anchorX = 'right';
    x = Math.round(-relRight);
  }

  const relTop = elemRect.top - cardRect.top;
  const relBottom = cardRect.top + cardRect.height - (elemRect.top + elemRect.height);

  let anchorY: CardComposerAnchorY = 'top';
  let y = Math.round(relTop);
  if (Math.abs(relBottom) < Math.abs(relTop)) {
    anchorY = 'bottom';
    y = Math.round(-relBottom);
  }

  return { anchorX, anchorY, x, y };
}

function scopeSelectors(rootSelectors: string[], childSelector: string): string {
  const childParts = childSelector
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const combined: string[] = [];
  for (const root of rootSelectors) {
    for (const child of childParts) {
      combined.push(`${root} ${child}`);
    }
  }
  return combined.join(',\n');
}

function formatNumber(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function sanitizeAffixText(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/["'\\\r\n]/g, '').slice(0, 6);
}

function appendPseudoSelector(scopedSelector: string, pseudo: '::before' | '::after'): string {
  return scopedSelector
    .split(',')
    .map((part) => `${part.trim()}${pseudo}`)
    .join(',\n');
}

export function wouldCreateAttachCycle(
  elements: Partial<Record<CardComposerElementId, CardComposerElementConfig>> | undefined,
  elId: CardComposerElementId,
  targetId: CardComposerElementId
): boolean {
  if (elId === targetId) return true;
  if (!elements) return false;
  const visited = new Set<CardComposerElementId>([elId]);
  let cursor: CardComposerElementId | undefined = targetId;
  while (cursor) {
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    cursor = elements[cursor]?.attachTo;
  }
  return false;
}

function formatAnchorExpr(edge: 'left' | 'right' | 'top' | 'bottom' | 'center', offsetPx: number): string {
  const rounded = Math.round(offsetPx * 100) / 100;
  if (rounded === 0 || Object.is(rounded, -0)) {
    return `anchor(${edge})`;
  }
  if (rounded > 0) {
    return `calc(anchor(${edge}) + ${formatNumber(rounded)}px)`;
  }
  return `calc(anchor(${edge}) - ${formatNumber(Math.abs(rounded))}px)`;
}

function buildElementDeclarations(
  el: CardComposerElementConfig,
  options?: { anchorName?: string; validAttachTo?: CardComposerElementId }
): string[] {
  const decls: string[] = [];
  const transforms: string[] = [];

  if (options?.anchorName) {
    decls.push(`anchor-name: ${options.anchorName} !important;`);
  }

  const attachTarget = el.mode === 'anchored' ? options?.validAttachTo : undefined;

  if (el.mode === 'anchored' && attachTarget) {
    const side = el.attachSide ?? 'right';
    const align = el.attachAlign ?? 'center';
    const gap = el.attachGap ?? 6;

    decls.push('position: absolute !important;');
    decls.push(`position-anchor: --cc-${attachTarget} !important;`);
    decls.push('margin: 0 !important;');

    if (side === 'right') {
      decls.push(`left: ${formatAnchorExpr('right', gap + el.x)} !important;`);
      decls.push('right: auto !important;');
      if (align === 'start') {
        decls.push(`top: ${formatAnchorExpr('top', el.y)} !important;`);
        decls.push('bottom: auto !important;');
      } else if (align === 'end') {
        decls.push(`bottom: ${formatAnchorExpr('bottom', -el.y)} !important;`);
        decls.push('top: auto !important;');
      } else {
        decls.push(`top: ${formatAnchorExpr('center', el.y)} !important;`);
        decls.push('bottom: auto !important;');
        transforms.push('translateY(-50%)');
      }
    } else if (side === 'left') {
      decls.push(`right: ${formatAnchorExpr('left', gap - el.x)} !important;`);
      decls.push('left: auto !important;');
      if (align === 'start') {
        decls.push(`top: ${formatAnchorExpr('top', el.y)} !important;`);
        decls.push('bottom: auto !important;');
      } else if (align === 'end') {
        decls.push(`bottom: ${formatAnchorExpr('bottom', -el.y)} !important;`);
        decls.push('top: auto !important;');
      } else {
        decls.push(`top: ${formatAnchorExpr('center', el.y)} !important;`);
        decls.push('bottom: auto !important;');
        transforms.push('translateY(-50%)');
      }
    } else if (side === 'bottom') {
      decls.push(`top: ${formatAnchorExpr('bottom', gap + el.y)} !important;`);
      decls.push('bottom: auto !important;');
      if (align === 'start') {
        decls.push(`left: ${formatAnchorExpr('left', el.x)} !important;`);
        decls.push('right: auto !important;');
      } else if (align === 'end') {
        decls.push(`right: ${formatAnchorExpr('right', -el.x)} !important;`);
        decls.push('left: auto !important;');
      } else {
        decls.push(`left: ${formatAnchorExpr('center', el.x)} !important;`);
        decls.push('right: auto !important;');
        transforms.push('translateX(-50%)');
      }
    } else {
      // side === 'top'
      decls.push(`bottom: ${formatAnchorExpr('top', gap - el.y)} !important;`);
      decls.push('top: auto !important;');
      if (align === 'start') {
        decls.push(`left: ${formatAnchorExpr('left', el.x)} !important;`);
        decls.push('right: auto !important;');
      } else if (align === 'end') {
        decls.push(`right: ${formatAnchorExpr('right', -el.x)} !important;`);
        decls.push('left: auto !important;');
      } else {
        decls.push(`left: ${formatAnchorExpr('center', el.x)} !important;`);
        decls.push('right: auto !important;');
        transforms.push('translateX(-50%)');
      }
    }
  } else if (el.mode === 'anchored') {
    decls.push('position: absolute !important;');
    decls.push('margin: 0 !important;');

    if (el.anchorX === 'left') {
      decls.push(`left: ${formatNumber(el.x)}px !important;`);
      decls.push('right: auto !important;');
    } else if (el.anchorX === 'right') {
      decls.push(`right: ${formatNumber(-el.x)}px !important;`);
      decls.push('left: auto !important;');
    } else {
      decls.push('left: 50% !important;');
      decls.push('right: auto !important;');
      transforms.push(`translateX(calc(-50% + ${formatNumber(el.x)}px))`);
    }

    if (el.anchorY === 'top') {
      decls.push(`top: ${formatNumber(el.y)}px !important;`);
      decls.push('bottom: auto !important;');
    } else {
      decls.push(`bottom: ${formatNumber(-el.y)}px !important;`);
      decls.push('top: auto !important;');
    }
  } else {
    // Flow-safe mode for message bodies: display: block so all lines move together & height auto-expands
    decls.push('display: block !important;');
    decls.push('position: relative !important;');
    if (el.x !== 0) {
      decls.push(`margin-left: ${formatNumber(el.x)}px !important;`);
    }
    if (el.y > 0) {
      decls.push(`margin-top: ${formatNumber(el.y)}px !important;`);
    } else if (el.y < 0) {
      // Negative Y moves message up over #header on Super Chat / Membership without collapsing #content's background
      decls.push(`top: ${formatNumber(el.y)}px !important;`);
      if (el.zIndex === 0) {
        decls.push('z-index: 5 !important;');
      }
    }
  }

  if (el.rotate !== 0) {
    transforms.push(`rotate(${formatNumber(el.rotate)}deg)`);
  }
  if (el.skewX !== 0 || el.skewY !== 0) {
    transforms.push(`skew(${formatNumber(el.skewX)}deg, ${formatNumber(el.skewY)}deg)`);
  }
  if (el.scale !== 1) {
    transforms.push(`scale(${formatNumber(el.scale)})`);
  }

  if (transforms.length > 0) {
    const originX = attachTarget ? 'center' : el.mode === 'anchored' ? el.anchorX : 'left';
    const originY = attachTarget ? 'center' : el.mode === 'anchored' ? el.anchorY : 'top';
    decls.push(`transform: ${transforms.join(' ')} !important;`);
    decls.push(`transform-origin: ${originX} ${originY} !important;`);
  }

  if (el.zIndex !== 0) {
    decls.push(`z-index: ${Math.round(el.zIndex)} !important;`);
  } else if (el.mode === 'anchored') {
    decls.push('z-index: 2 !important;');
  }

  if (el.opacity !== undefined && el.opacity < 100) {
    const clampedOp = Math.max(0, Math.min(100, el.opacity));
    decls.push(`opacity: ${formatNumber(clampedOp / 100)} !important;`);
  }

  if (el.textAlign) {
    decls.push(`text-align: ${el.textAlign} !important;`);
  }

  if (el.textColor) {
    decls.push(`color: ${sanitizeCssColor(el.textColor, '#FFFFFF')} !important;`);
  }

  if (el.fontFamily) {
    const safeElFont = sanitizeFontFamily(el.fontFamily);
    if (safeElFont) {
      decls.push(`font-family: '${safeElFont}', 'Inter', system-ui, sans-serif !important;`);
    }
  }

  if (el.fontSize !== undefined && el.fontSize > 0) {
    decls.push(`font-size: ${formatNumber(el.fontSize)}px !important;`);
  }

  if (el.fontWeight !== undefined && el.fontWeight > 0) {
    decls.push(`font-weight: ${Math.round(el.fontWeight)} !important;`);
  }

  if (el.lineHeight !== undefined && el.lineHeight > 0) {
    decls.push(`line-height: ${formatNumber(el.lineHeight)} !important;`);
  }

  if (el.letterSpacing !== undefined && el.letterSpacing !== 0) {
    decls.push(`letter-spacing: ${formatNumber(el.letterSpacing)}px !important;`);
  }

  if (el.italic) {
    decls.push('font-style: italic !important;');
  }

  const resolvedTransform =
    el.textTransform && el.textTransform !== 'none'
      ? el.textTransform
      : el.uppercase
        ? 'uppercase'
        : undefined;
  if (resolvedTransform) {
    decls.push(`text-transform: ${resolvedTransform} !important;`);
  }

  // Text Gradient (applies cleanly when Element Box Fill is OFF so background-clip: text doesn't clip box bg)
  if (el.textGradient && !el.box?.enabled) {
    const c1 = sanitizeCssColor(el.textColor, '#FFFFFF');
    const c2 = sanitizeCssColor(el.textGradientColor2, '#5EEAD4');
    const ang = Math.round(Math.max(0, Math.min(360, el.textGradientAngle ?? 90)));
    decls.push(`background-image: linear-gradient(${ang}deg, ${c1}, ${c2}) !important;`);
    decls.push('-webkit-background-clip: text !important;');
    decls.push('background-clip: text !important;');
    decls.push('-webkit-text-fill-color: transparent !important;');
    decls.push('color: transparent !important;');
  }

  // Text FX: Outline + Glow
  const textShadows: string[] = [];
  if (el.textOutlineWidth && el.textOutlineWidth > 0) {
    const w = formatNumber(Math.min(4, el.textOutlineWidth));
    const oc = sanitizeCssColor(el.textOutlineColor, '#000000');
    textShadows.push(
      `-${w}px -${w}px 0 ${oc}`,
      `${w}px -${w}px 0 ${oc}`,
      `-${w}px ${w}px 0 ${oc}`,
      `${w}px ${w}px 0 ${oc}`,
      `0 -${w}px 0 ${oc}`,
      `0 ${w}px 0 ${oc}`,
      `-${w}px 0 0 ${oc}`,
      `${w}px 0 0 ${oc}`
    );
  }
  if (el.textGlowEnabled) {
    const gc = sanitizeCssColor(el.textGlowColor, '#5EEAD4');
    textShadows.push(`0 0 8px ${gc}`, `0 0 16px ${hexToRgba(gc, 65)}`);
  }
  if (textShadows.length > 0) {
    decls.push(`text-shadow: ${textShadows.join(', ')} !important;`);
  }

  // Media FX (for Avatar / Sticker / Gift Icon)
  if (el.media) {
    if (el.media.shape && el.media.shape !== 'auto') {
      if (el.media.shape === 'circle') {
        decls.push('border-radius: 9999px !important;');
      } else if (el.media.shape === 'rounded') {
        decls.push('border-radius: 8px !important;');
      } else if (el.media.shape === 'square') {
        decls.push('border-radius: 0px !important;');
      } else if (el.media.shape === 'hex') {
        decls.push('border-radius: 0px !important;');
        decls.push('clip-path: polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%) !important;');
      }
    }
    if (el.media.ringWidth && el.media.ringWidth > 0) {
      const rw = formatNumber(Math.min(6, el.media.ringWidth));
      const rc = sanitizeCssColor(el.media.ringColor, '#5EEAD4');
      decls.push(`border: ${rw}px solid ${rc} !important;`);
      decls.push('box-sizing: border-box !important;');
    }
    if (el.media.glowEnabled) {
      const gc = sanitizeCssColor(el.media.glowColor, '#5EEAD4');
      decls.push(`filter: drop-shadow(0 0 6px ${gc}) !important;`);
    }
  }

  // Per-Element Motion + Entrance Stagger Delay (composes with transform via individual translate/scale/rotate)
  const anims: string[] = [];
  if (el.entranceDelayMs && el.entranceDelayMs > 0) {
    const d = Math.round(Math.min(400, el.entranceDelayMs));
    anims.push(`chatcraft-el-in 260ms ease-out ${d}ms both`);
  }
  if (el.motion && el.motion !== 'none') {
    const motionDurations: Record<string, string> = {
      float: 'chatcraft-motion-float 2.6s ease-in-out infinite',
      pulse: 'chatcraft-motion-pulse 2s ease-in-out infinite',
      wiggle: 'chatcraft-motion-wiggle 2.2s ease-in-out infinite',
      glow: 'chatcraft-motion-glow 2.4s ease-in-out infinite',
      shimmer: 'chatcraft-motion-shimmer 2.4s ease-in-out infinite',
    };
    const mRule = motionDurations[el.motion];
    if (mRule) anims.push(mRule);
  }
  if (anims.length > 0) {
    decls.push(`animation: ${anims.join(', ')} !important;`);
  }

  if (el.box?.enabled) {
    const safeOpacity = Math.max(0, Math.min(100, el.box.bgOpacity));
    const safeBg1 = sanitizeCssColor(el.box.bgColor, '#1E2128');
    const bgRgba = hexToRgba(safeBg1, safeOpacity);
    decls.push(`background-color: ${bgRgba} !important;`);

    const bgImages: string[] = [];
    const bgSizes: string[] = [];
    if (el.box.pattern && el.box.pattern !== 'none') {
      if (el.box.pattern === 'dots') {
        bgImages.push('radial-gradient(rgba(255, 255, 255, 0.18) 1px, transparent 1px)');
        bgSizes.push('8px 8px');
      } else if (el.box.pattern === 'grid') {
        bgImages.push(
          'linear-gradient(rgba(255, 255, 255, 0.12) 1px, transparent 1px)',
          'linear-gradient(90deg, rgba(255, 255, 255, 0.12) 1px, transparent 1px)'
        );
        bgSizes.push('10px 10px', '10px 10px');
      } else if (el.box.pattern === 'stripes') {
        bgImages.push(
          'repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.12) 0px, rgba(255, 255, 255, 0.12) 4px, transparent 4px, transparent 8px)'
        );
        bgSizes.push('auto');
      } else if (el.box.pattern === 'scanline') {
        bgImages.push(
          'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.22) 0px, rgba(0, 0, 0, 0.22) 1px, transparent 1px, transparent 3px)'
        );
        bgSizes.push('auto');
      }
    }
    if (el.box.useGradient) {
      const safeBg2 = sanitizeCssColor(el.box.gradientColor2, '#5EEAD4');
      const angle = Math.round(Math.max(0, Math.min(360, el.box.gradientAngle ?? 135)));
      const bg2Rgba = hexToRgba(safeBg2, safeOpacity);
      bgImages.push(`linear-gradient(${angle}deg, ${bgRgba}, ${bg2Rgba})`);
      bgSizes.push('100% 100%');
    }
    if (bgImages.length > 0) {
      decls.push(`background-image: ${bgImages.join(', ')} !important;`);
      if (bgSizes.some((s) => s !== 'auto' && s !== '100% 100%')) {
        decls.push(`background-size: ${bgSizes.join(', ')} !important;`);
      }
    }
    decls.push(
      `padding: ${formatNumber(el.box.paddingY)}px ${formatNumber(el.box.paddingX)}px !important;`
    );
    if (el.box.borderWidth > 0) {
      const bStyle = el.box.borderStyle ?? 'solid';
      decls.push(
        `border: ${formatNumber(el.box.borderWidth)}px ${bStyle} ${sanitizeCssColor(
          el.box.borderColor,
          '#000000'
        )} !important;`
      );
    } else {
      decls.push('border: none !important;');
    }
    if (el.box.accentLeftWidth && el.box.accentLeftWidth > 0) {
      decls.push(
        `border-left: ${formatNumber(el.box.accentLeftWidth)}px solid ${sanitizeCssColor(
          el.box.accentLeftColor,
          '#5EEAD4'
        )} !important;`
      );
    }
    if (el.box.accentRightWidth && el.box.accentRightWidth > 0) {
      decls.push(
        `border-right: ${formatNumber(el.box.accentRightWidth)}px solid ${sanitizeCssColor(
          el.box.accentRightColor,
          '#5EEAD4'
        )} !important;`
      );
    }
    const r = formatNumber(el.box.borderRadius);
    const sharp = el.box.borderRadius > 0 ? '2' : '0';
    const cornerStyle = el.box.borderRadiusStyle ?? 'uniform';
    if (cornerStyle === 'square') {
      decls.push('border-radius: 0px !important;');
    } else if (cornerStyle === 'custom' && el.box.borderRadiusCorners) {
      const c = el.box.borderRadiusCorners;
      decls.push(
        `border-radius: ${formatNumber(c.tl)}px ${formatNumber(c.tr)}px ${formatNumber(c.br)}px ${formatNumber(c.bl)}px !important;`
      );
    } else if (cornerStyle === 'bubble-bl') {
      decls.push(`border-radius: ${r}px ${r}px ${r}px ${sharp}px !important;`);
    } else if (cornerStyle === 'bubble-br') {
      decls.push(`border-radius: ${r}px ${r}px ${sharp}px ${r}px !important;`);
    } else if (cornerStyle === 'bubble-tl') {
      decls.push(`border-radius: ${sharp}px ${r}px ${r}px ${r}px !important;`);
    } else if (cornerStyle === 'diagonal') {
      decls.push(`border-radius: ${r}px ${sharp}px ${r}px ${sharp}px !important;`);
    } else {
      decls.push(`border-radius: ${r}px !important;`);
    }
    if (el.box.shadowPreset && el.box.shadowPreset !== 'none') {
      const shColor = sanitizeCssColor(el.box.shadowColor, '#000000');
      if (el.box.shadowPreset === 'hard') {
        decls.push(`box-shadow: 3px 3px 0px ${shColor} !important;`);
      } else if (el.box.shadowPreset === 'soft') {
        decls.push(`box-shadow: 0 6px 18px ${hexToRgba(shColor, 42)} !important;`);
      } else if (el.box.shadowPreset === 'neon') {
        decls.push(
          `box-shadow: 0 0 10px ${hexToRgba(shColor, 85)}, 0 0 22px ${hexToRgba(shColor, 45)} !important;`
        );
      }
    }
    if (el.box.backdropBlur && el.box.backdropBlur > 0) {
      const blurPx = formatNumber(Math.min(24, el.box.backdropBlur));
      decls.push(`backdrop-filter: blur(${blurPx}px) !important;`);
      decls.push(`-webkit-backdrop-filter: blur(${blurPx}px) !important;`);
    }
    decls.push('box-sizing: border-box !important;');
    if (el.mode === 'anchored') {
      decls.push('display: inline-flex !important;');
      decls.push('align-items: center !important;');
    }
  }

  return decls;
}

export function collectComposerFontFamilies(cardComposer?: CardComposerConfig): string[] {
  if (!cardComposer) return [];
  const seen = new Set<string>();
  const fonts: string[] = [];
  for (const card of Object.values(cardComposer)) {
    if (!card?.elements) continue;
    for (const el of Object.values(card.elements)) {
      if (!el?.fontFamily) continue;
      const safe = sanitizeFontFamily(el.fontFamily);
      const key = safe.toLowerCase();
      if (safe && !seen.has(key)) {
        seen.add(key);
        fonts.push(safe);
      }
    }
  }
  return fonts;
}

export function buildCardComposerCss(cardComposer?: CardComposerConfig): string {
  if (!hasAnyCardComposerOverrides(cardComposer) || !cardComposer) {
    return '';
  }

  const blocks: string[] = ['/* Freeform Card Composer Overrides */'];
  const usedMotions = new Set<string>();
  let usedEntranceDelay = false;

  for (const cardMeta of CARD_COMPOSER_CARDS) {
    const cardCfg = cardComposer[cardMeta.kind];
    if (!hasCardOverrides(cardCfg) || !cardCfg) continue;

    const rootSelectorList = cardMeta.rootSelectors.join(',\n');

    // Resolve valid relative element anchors for this card (rejecting unknown IDs and cycles)
    const validElementIds = new Set(cardMeta.elements.map((e) => e.id));
    const resolvedAttachTo = new Map<CardComposerElementId, CardComposerElementId>();
    const anchorTargets = new Set<CardComposerElementId>();
    for (const elMeta of cardMeta.elements) {
      const elCfg = cardCfg.elements[elMeta.id];
      if (!elCfg || elCfg.mode !== 'anchored' || !elCfg.attachTo) continue;
      if (
        validElementIds.has(elCfg.attachTo) &&
        !wouldCreateAttachCycle(cardCfg.elements, elMeta.id, elCfg.attachTo)
      ) {
        resolvedAttachTo.set(elMeta.id, elCfg.attachTo);
        anchorTargets.add(elCfg.attachTo);
      }
    }

    const rootDecls: string[] = [
      'position: relative !important;',
      'overflow: hidden !important;',
    ];
    if (anchorTargets.size > 0) {
      rootDecls.push('anchor-scope: all !important;');
    }
    if (cardMeta.group === 'text') {
      rootDecls.push('align-items: flex-start !important;');
    }
    if (cardCfg.cardWidth !== undefined && cardCfg.cardWidth > 0) {
      rootDecls.push(`width: ${formatNumber(cardCfg.cardWidth)}px !important;`);
      rootDecls.push('max-width: 100% !important;');
    }
    if (cardCfg.cardMinHeight !== undefined && cardCfg.cardMinHeight > 0) {
      rootDecls.push(`min-height: ${formatNumber(cardCfg.cardMinHeight)}px !important;`);
    }

    blocks.push(`${rootSelectorList} {\n  ${rootDecls.join('\n  ')}\n}`);

    // For event cards with inner #card / #gift-message-v2 wrapper, match root clip & stretch colored background to cardMinHeight
    if (cardMeta.group === 'event') {
      const innerCardSel = scopeSelectors(cardMeta.rootSelectors, '#card, #gift-message-v2');
      const innerDecls = [
        'position: relative !important;',
        'overflow: hidden !important;',
        'width: 100% !important;',
      ];
      if (anchorTargets.size > 0) {
        innerDecls.push('anchor-scope: all !important;');
      }
      if (cardCfg.cardMinHeight !== undefined && cardCfg.cardMinHeight > 0) {
        innerDecls.push(`min-height: ${formatNumber(cardCfg.cardMinHeight)}px !important;`);
        if (cardMeta.kind === 'superchat' || cardMeta.kind === 'membership') {
          innerDecls.push('display: flex !important;');
          innerDecls.push('flex-direction: column !important;');
        }
      }
      blocks.push(`${innerCardSel} {\n  ${innerDecls.join('\n  ')}\n}`);

      if (cardMeta.kind === 'superchat' || cardMeta.kind === 'membership') {
        // Keep #header and #content as position: static so all child elements position relative to #card
        // and always paint cleanly ABOVE both the header and body backgrounds.
        const headerSel = scopeSelectors(cardMeta.rootSelectors, '#header');
        const headerDecls = ['position: static !important;', 'overflow: visible !important;'];
        if (cardCfg.headerMinHeight !== undefined && cardCfg.headerMinHeight > 0) {
          headerDecls.push(`min-height: ${formatNumber(cardCfg.headerMinHeight)}px !important;`);
        }
        blocks.push(`${headerSel} {\n  ${headerDecls.join('\n  ')}\n}`);

        const bodySel = scopeSelectors(cardMeta.rootSelectors, '#content');
        const bodyDecls = ['position: static !important;', 'overflow: visible !important;'];
        if (cardCfg.cardMinHeight !== undefined && cardCfg.cardMinHeight > 0) {
          bodyDecls.push('flex: 1 !important;');
        }
        blocks.push(`${bodySel} {\n  ${bodyDecls.join('\n  ')}\n}`);
      } else if (cardMeta.kind === 'supersticker') {
        const infoSel = scopeSelectors(cardMeta.rootSelectors, '#author-info');
        blocks.push(`${infoSel} {\n  position: static !important;\n  overflow: visible !important;\n}`);
      } else if (cardMeta.kind === 'gift') {
        const giftBodySel = scopeSelectors(cardMeta.rootSelectors, '#gift-message-v2');
        blocks.push(`${giftBodySel} {\n  align-items: flex-start !important;\n}`);
      }
    }

    // For text chat cards, keep #content static so all anchored elements position freely across the full card,
    // and flatten author-chip when author/badges are independently anchored.
    if (cardMeta.group === 'text') {
      const contentSel = scopeSelectors(cardMeta.rootSelectors, '#content');
      blocks.push(`${contentSel} {\n  position: static !important;\n  overflow: visible !important;\n}`);
      const authorEl = cardCfg.elements.author;
      const badgesEl = cardCfg.elements.badges;
      if (authorEl?.mode === 'anchored' || badgesEl?.mode === 'anchored') {
        const chipSel = scopeSelectors(cardMeta.rootSelectors, 'yt-live-chat-author-chip');
        blocks.push(`${chipSel} {\n  display: contents !important;\n}`);
      }
    }

    for (const elMeta of cardMeta.elements) {
      const elCfg = cardCfg.elements[elMeta.id];
      const anchorName = anchorTargets.has(elMeta.id) ? `--cc-${elMeta.id}` : undefined;
      if (!elCfg) {
        if (anchorName) {
          const scoped = scopeSelectors(cardMeta.rootSelectors, elMeta.selector);
          blocks.push(`${scoped} {\n  anchor-name: ${anchorName} !important;\n}`);
        }
        continue;
      }
      if (elCfg.motion && elCfg.motion !== 'none') usedMotions.add(elCfg.motion);
      if (elCfg.entranceDelayMs && elCfg.entranceDelayMs > 0) usedEntranceDelay = true;
      const decls = buildElementDeclarations(elCfg, {
        anchorName,
        validAttachTo: resolvedAttachTo.get(elMeta.id),
      });
      if (decls.length === 0) continue;
      const scoped = scopeSelectors(cardMeta.rootSelectors, elMeta.selector);
      blocks.push(`${scoped} {\n  ${decls.join('\n  ')}\n}`);
      if (elMeta.id === 'giftText' && elCfg.textColor) {
        const giftChildSel = scopeSelectors(cardMeta.rootSelectors, '#gift-message-v2 .cc-gift-text *');
        blocks.push(
          `${giftChildSel} {\n  color: ${sanitizeCssColor(elCfg.textColor, '#FFFFFF')} !important;\n}`
        );
      }

      const safePrefix = sanitizeAffixText(elCfg.prefix);
      if (safePrefix) {
        blocks.push(
          `${appendPseudoSelector(scoped, '::before')} {\n  content: "${safePrefix}" !important;\n  margin-right: 4px !important;\n}`
        );
      }

      const safeSuffix = sanitizeAffixText(elCfg.suffix);
      if (safeSuffix) {
        blocks.push(
          `${appendPseudoSelector(scoped, '::after')} {\n  content: "${safeSuffix}" !important;\n  margin-left: 4px !important;\n}`
        );
      }
    }
  }

  if (usedEntranceDelay) {
    blocks.push(
      `@keyframes chatcraft-el-in {\n  0% { opacity: 0; translate: 0 6px; }\n  100% { opacity: 1; translate: 0 0; }\n}`
    );
  }
  if (usedMotions.has('float')) {
    blocks.push(
      `@keyframes chatcraft-motion-float {\n  0%, 100% { translate: 0 0; }\n  50% { translate: 0 -4px; }\n}`
    );
  }
  if (usedMotions.has('pulse')) {
    blocks.push(
      `@keyframes chatcraft-motion-pulse {\n  0%, 100% { scale: 1; }\n  50% { scale: 1.06; }\n}`
    );
  }
  if (usedMotions.has('wiggle')) {
    blocks.push(
      `@keyframes chatcraft-motion-wiggle {\n  0%, 100% { rotate: 0deg; }\n  25% { rotate: -4deg; }\n  75% { rotate: 4deg; }\n}`
    );
  }
  if (usedMotions.has('glow')) {
    blocks.push(
      `@keyframes chatcraft-motion-glow {\n  0%, 100% { filter: drop-shadow(0 0 2px currentColor); }\n  50% { filter: drop-shadow(0 0 8px currentColor); }\n}`
    );
  }
  if (usedMotions.has('shimmer')) {
    blocks.push(
      `@keyframes chatcraft-motion-shimmer {\n  0%, 100% { filter: brightness(1); }\n  50% { filter: brightness(1.35) saturate(1.25); }\n}`
    );
  }

  return blocks.length > 1 ? blocks.join('\n\n') : '';
}

const TEXT_CARD_KINDS: PreviewMessageKind[] = ['regular', 'member', 'moderator', 'owner'];
const EVENT_KEY_TO_CARD_KIND: Record<keyof ChatEventsConfig, PreviewMessageKind> = {
  superChat: 'superchat',
  superSticker: 'supersticker',
  membership: 'membership',
  gift: 'gift',
};

function pruneCardComposer(next: CardComposerConfig): CardComposerConfig | undefined {
  const cleaned: CardComposerConfig = {};
  let hasAny = false;
  for (const [kind, cardCfg] of Object.entries(next) as Array<
    [PreviewMessageKind, CardComposerCardConfig | undefined]
  >) {
    if (!cardCfg) continue;
    const elements = cardCfg.elements ?? {};
    const hasEls = Object.keys(elements).length > 0;
    if (
      hasEls ||
      cardCfg.cardWidth !== undefined ||
      cardCfg.cardMinHeight !== undefined ||
      cardCfg.headerMinHeight !== undefined
    ) {
      cleaned[kind] = {
        ...(cardCfg.cardWidth !== undefined ? { cardWidth: cardCfg.cardWidth } : {}),
        ...(cardCfg.cardMinHeight !== undefined ? { cardMinHeight: cardCfg.cardMinHeight } : {}),
        ...(cardCfg.headerMinHeight !== undefined ? { headerMinHeight: cardCfg.headerMinHeight } : {}),
        ...(cardCfg.allowOverflow !== undefined ? { allowOverflow: cardCfg.allowOverflow } : {}),
        elements,
      };
      hasAny = true;
    }
  }
  return hasAny ? cleaned : undefined;
}

function mapCardElement(
  composer: CardComposerConfig | undefined,
  kinds: PreviewMessageKind[],
  elId: CardComposerElementId,
  updater: (el: CardComposerElementConfig) => CardComposerElementConfig
): CardComposerConfig | undefined {
  if (!composer) return composer;
  let changed = false;
  const next: CardComposerConfig = { ...composer };
  for (const kind of kinds) {
    const card = next[kind];
    const el = card?.elements?.[elId];
    if (!card || !el) continue;
    const updated = updater(el);
    if (updated !== el) {
      changed = true;
      next[kind] = {
        ...card,
        elements: {
          ...card.elements,
          [elId]: updated,
        },
      };
    }
  }
  return changed ? pruneCardComposer(next) : composer;
}

export function syncComposerWithLayoutPatch(
  composer: CardComposerConfig | undefined,
  patch: Partial<ChatLayoutConfig>
): CardComposerConfig | undefined {
  if (!composer || patch.messageLayout !== 'horizontal') return composer;
  let changed = false;
  const next: CardComposerConfig = { ...composer };
  for (const kind of TEXT_CARD_KINDS) {
    const card = next[kind];
    if (!card) continue;
    if (card.cardWidth !== undefined || card.cardMinHeight !== undefined) {
      changed = true;
      const { cardWidth: _w, cardMinHeight: _h, ...rest } = card;
      next[kind] = rest;
    }
  }
  return changed ? pruneCardComposer(next) : composer;
}

export function syncComposerWithTypographyPatch(
  composer: CardComposerConfig | undefined,
  patch: Partial<ChatTypographyConfig>
): CardComposerConfig | undefined {
  if (!composer || patch.messageColor === undefined) return composer;
  return mapCardElement(composer, TEXT_CARD_KINDS, 'message', (el) => {
    if (el.textColor === undefined) return el;
    const { textColor: _c, ...rest } = el;
    return rest;
  });
}

export function syncComposerWithAvatarMetaPatch(
  composer: CardComposerConfig | undefined,
  patch: Partial<ChatAvatarAndMetaConfig>
): CardComposerConfig | undefined {
  if (!composer || patch.timestampColor === undefined) return composer;
  return mapCardElement(composer, TEXT_CARD_KINDS, 'timestamp', (el) => {
    if (el.textColor === undefined) return el;
    const { textColor: _c, ...rest } = el;
    return rest;
  });
}

export function syncComposerWithRolePatch(
  composer: CardComposerConfig | undefined,
  roleKey: keyof ChatRolesConfig,
  patch: Partial<RoleStyleConfig>
): CardComposerConfig | undefined {
  if (!composer) return composer;
  let next: CardComposerConfig | undefined = composer;
  if (patch.authorColor !== undefined) {
    next = mapCardElement(next, [roleKey], 'author', (el) => {
      if (el.textColor === undefined) return el;
      const { textColor: _c, ...rest } = el;
      return rest;
    });
  }
  if (patch.usePill !== undefined || patch.pillBgColor !== undefined) {
    next = mapCardElement(next, [roleKey], 'author', (el) => {
      if (!el.box?.enabled) return el;
      const { box: _b, ...rest } = el;
      return rest;
    });
  }
  if (patch.tagText !== undefined) {
    next = mapCardElement(next, [roleKey], 'author', (el) => {
      if (el.prefix === undefined) return el;
      const { prefix: _p, ...rest } = el;
      return rest;
    });
  }
  if (patch.useMessageOverride !== undefined || patch.messageColorOverride !== undefined) {
    next = mapCardElement(next, [roleKey], 'message', (el) => {
      if (el.textColor === undefined) return el;
      const { textColor: _c, ...rest } = el;
      return rest;
    });
  }
  return next;
}

export function syncComposerWithEventPatch(
  composer: CardComposerConfig | undefined,
  eventKey: keyof ChatEventsConfig,
  patch: Partial<SpecialEventConfig>
): CardComposerConfig | undefined {
  if (!composer || patch.customTextColor === undefined) return composer;
  const kind = EVENT_KEY_TO_CARD_KIND[eventKey];
  const card = composer[kind];
  if (!card) return composer;
  let changed = false;
  const nextElements = { ...card.elements };
  for (const [id, el] of Object.entries(nextElements) as Array<
    [CardComposerElementId, CardComposerElementConfig | undefined]
  >) {
    if (el?.textColor !== undefined) {
      changed = true;
      const { textColor: _c, ...rest } = el;
      nextElements[id] = rest;
    }
  }
  if (!changed) return composer;
  return pruneCardComposer({
    ...composer,
    [kind]: { ...card, elements: nextElements },
  });
}

export type ComposerSyncTabId = 'layout' | 'typography' | 'avatarMeta' | 'roles' | 'events';

export function hasComposerOverridesForTab(
  composer: CardComposerConfig | undefined,
  tabId: ComposerSyncTabId
): boolean {
  if (!composer) return false;
  if (tabId === 'layout') {
    return TEXT_CARD_KINDS.some(
      (k) =>
        composer[k]?.cardWidth !== undefined ||
        composer[k]?.cardMinHeight !== undefined
    );
  }
  if (tabId === 'typography') {
    return TEXT_CARD_KINDS.some(
      (k) => composer[k]?.elements.message?.textColor !== undefined
    );
  }
  if (tabId === 'avatarMeta') {
    return TEXT_CARD_KINDS.some(
      (k) => composer[k]?.elements.timestamp?.textColor !== undefined
    );
  }
  if (tabId === 'roles') {
    return TEXT_CARD_KINDS.some((k) => {
      const author = composer[k]?.elements.author;
      const message = composer[k]?.elements.message;
      return Boolean(
        author?.textColor !== undefined ||
          author?.box?.enabled ||
          author?.prefix !== undefined ||
          message?.textColor !== undefined
      );
    });
  }
  if (tabId === 'events') {
    const eventKinds: PreviewMessageKind[] = ['superchat', 'supersticker', 'membership', 'gift'];
    return eventKinds.some((k) => hasCardOverrides(composer[k]));
  }
  return false;
}

export function clearComposerOverridesForTab(
  composer: CardComposerConfig | undefined,
  tabId: ComposerSyncTabId
): CardComposerConfig | undefined {
  if (!composer) return composer;
  if (tabId === 'layout') {
    const next: CardComposerConfig = { ...composer };
    for (const k of TEXT_CARD_KINDS) {
      const card = next[k];
      if (!card) continue;
      const { cardWidth: _w, cardMinHeight: _h, ...rest } = card;
      next[k] = rest;
    }
    return pruneCardComposer(next);
  }
  if (tabId === 'typography') {
    return mapCardElement(composer, TEXT_CARD_KINDS, 'message', (el) => {
      const { textColor: _c, ...rest } = el;
      return rest;
    });
  }
  if (tabId === 'avatarMeta') {
    return mapCardElement(composer, TEXT_CARD_KINDS, 'timestamp', (el) => {
      const { textColor: _c, ...rest } = el;
      return rest;
    });
  }
  if (tabId === 'roles') {
    let next: CardComposerConfig | undefined = composer;
    next = mapCardElement(next, TEXT_CARD_KINDS, 'author', (el) => {
      const { textColor: _c, box: _b, prefix: _p, ...rest } = el;
      return rest;
    });
    next = mapCardElement(next, TEXT_CARD_KINDS, 'message', (el) => {
      const { textColor: _c, ...rest } = el;
      return rest;
    });
    return next;
  }
  if (tabId === 'events') {
    const next: CardComposerConfig = { ...composer };
    delete next.superchat;
    delete next.supersticker;
    delete next.membership;
    delete next.gift;
    return pruneCardComposer(next);
  }
  return composer;
}
