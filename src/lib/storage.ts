import { DEFAULT_THEME_CONFIG } from '../data/presets';
import { CARD_COMPOSER_CARDS } from '../engine/css/cardComposer';
import { sanitizeCssColor as sanitizeColor, sanitizeOptionalCssColor as sanitizeOptionalColor } from './colorValidation';
import { sanitizeCssImageUrl } from './imageCodec';
import type {
  CardComposerCardConfig,
  CardComposerConfig,
  CardComposerElementConfig,
  CardComposerElementId,
  ChatThemeConfig,
  RoleStyleConfig,
  SavedPreset,
  SpecialEventConfig,
} from '../types/theme';

const ACTIVE_CONFIG_KEY = 'chatcraft_active_config_v3';
const SAVED_PRESETS_KEY = 'chatcraft_saved_presets';
const BUILT_IN_OVERRIDES_KEY = 'chatcraft_builtin_preset_overrides_v1';
export const TOUR_COMPLETED_KEY = 'chatcraft_tour_completed_v1';
const MAX_JSON_IMPORT_CHARS = 2 * 1024 * 1024; // 2 MB cap for JSON imports
const MAX_CUSTOM_CSS_CHARS = 50_000; // 50 KB cap for custom CSS
const MAX_IMPORTED_PRESETS = 100;

const ALIGNMENTS = ['left', 'right'] as const;
const MESSAGE_LAYOUTS = ['inline', 'stacked', 'horizontal'] as const;
const CHAT_DIRECTIONS = ['bottom-up', 'top-down'] as const;
const INLINE_SEPARATORS = ['none', 'colon', 'dash', 'arrow', 'dot'] as const;
const CARD_IMAGE_MODES = ['fill', 'frame'] as const;
const BORDER_STYLES = ['solid', 'dashed', 'dotted'] as const;
const BORDER_RADIUS_STYLES = ['square', 'uniform', 'bubble-bl', 'bubble-br', 'bubble-tl', 'diagonal', 'custom'] as const;
const SHADOW_PRESETS = ['none', 'soft', 'hard', 'neon'] as const;
const FONT_SOURCES = ['google', 'custom'] as const;
const AUTHOR_TRANSFORMS = ['none', 'uppercase', 'lowercase', 'capitalize'] as const;
const AVATAR_SHAPES = ['circle', 'rounded', 'square'] as const;
const ANIMATION_EASINGS = ['auto', 'smooth', 'snappy', 'bouncy', 'linear'] as const;
const ENTRANCE_STYLES = [
  'none',
  'fade',
  'slide-up',
  'slide-down',
  'slide-left',
  'slide-right',
  'pop',
  'zoom-in',
  'zoom-out',
  'blur-in',
  'flip-x',
  'wipe-right',
] as const;
const EXIT_STYLES = [
  'none',
  'fade',
  'slide-up',
  'slide-down',
  'slide-left',
  'slide-right',
  'pop',
  'zoom-in',
  'zoom-out',
  'blur-out',
  'flip-x',
  'wipe-left',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function sanitizeBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function sanitizeEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function sanitizeFontName(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .replace(/[^a-zA-Z0-9 _-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64);
  return cleaned || fallback;
}

function sanitizeTagText(value: unknown, fallback?: string): string | undefined {
  if (value === undefined) return fallback;
  if (typeof value !== 'string') return fallback;
  return value.replace(/["'\\\r\n]/g, '').trim().slice(0, 12);
}

function mergeRole(base: RoleStyleConfig, incoming: unknown): RoleStyleConfig {
  if (!isRecord(incoming)) return { ...base };
  const tagText = sanitizeTagText(incoming.tagText, base.tagText);
  const tagTextColor = sanitizeOptionalColor(incoming.tagTextColor, base.tagTextColor);
  const tagBgColor = sanitizeOptionalColor(incoming.tagBgColor, base.tagBgColor);
  const hideAvatar =
    incoming.hideAvatar !== undefined
      ? sanitizeBool(incoming.hideAvatar, base.hideAvatar ?? false)
      : base.hideAvatar;
  const hideBadges =
    incoming.hideBadges !== undefined
      ? sanitizeBool(incoming.hideBadges, base.hideBadges ?? false)
      : base.hideBadges;
  return {
    authorColor: sanitizeColor(incoming.authorColor, base.authorColor),
    usePill: sanitizeBool(incoming.usePill, base.usePill),
    pillBgColor: sanitizeColor(incoming.pillBgColor, base.pillBgColor),
    useMessageOverride: sanitizeBool(incoming.useMessageOverride, base.useMessageOverride),
    messageColorOverride: sanitizeColor(incoming.messageColorOverride, base.messageColorOverride),
    useCardHighlight: sanitizeBool(incoming.useCardHighlight, base.useCardHighlight ?? false),
    cardBgColor: sanitizeColor(incoming.cardBgColor, base.cardBgColor ?? '#181A1F'),
    cardBorderColor: sanitizeColor(incoming.cardBorderColor, base.cardBorderColor ?? '#34D399'),
    ...(tagText !== undefined ? { tagText } : {}),
    ...(tagTextColor !== undefined ? { tagTextColor } : {}),
    ...(tagBgColor !== undefined ? { tagBgColor } : {}),
    ...(hideAvatar !== undefined ? { hideAvatar } : {}),
    ...(hideBadges !== undefined ? { hideBadges } : {}),
  };
}

function mergeEvent(base: SpecialEventConfig, incoming: unknown): SpecialEventConfig {
  if (!isRecord(incoming)) return { ...base };
  const customHeaderBgColor = sanitizeOptionalColor(
    incoming.customHeaderBgColor,
    base.customHeaderBgColor
  );
  const shimmer =
    incoming.shimmer !== undefined
      ? sanitizeBool(incoming.shimmer, base.shimmer ?? false)
      : base.shimmer;
  return {
    show: sanitizeBool(incoming.show, base.show),
    borderRadius: clampNumber(incoming.borderRadius, 0, 64, base.borderRadius),
    scale: clampNumber(incoming.scale, 0.5, 2, base.scale),
    useCustomBg: sanitizeBool(incoming.useCustomBg, base.useCustomBg),
    customBgColor: sanitizeColor(incoming.customBgColor, base.customBgColor),
    ...(customHeaderBgColor !== undefined ? { customHeaderBgColor } : {}),
    customTextColor: sanitizeColor(incoming.customTextColor, base.customTextColor),
    ...(shimmer !== undefined ? { shimmer } : {}),
  };
}

const COMPOSER_MODES = ['anchored', 'flow'] as const;
const COMPOSER_ANCHOR_X = ['left', 'center', 'right'] as const;
const COMPOSER_ANCHOR_Y = ['top', 'bottom'] as const;
const COMPOSER_TEXT_ALIGNS = ['left', 'center', 'right'] as const;
const COMPOSER_SHADOW_PRESETS = ['none', 'hard', 'soft', 'neon'] as const;
const COMPOSER_CORNER_STYLES = ['square', 'uniform', 'bubble-bl', 'bubble-br', 'bubble-tl', 'diagonal', 'custom'] as const;
const COMPOSER_BORDER_STYLES = ['solid', 'dashed', 'dotted'] as const;
const COMPOSER_MOTIONS = ['none', 'float', 'pulse', 'wiggle', 'glow', 'shimmer'] as const;
const COMPOSER_PATTERNS = ['none', 'dots', 'grid', 'stripes', 'scanline'] as const;
const COMPOSER_MEDIA_SHAPES = ['auto', 'circle', 'rounded', 'square', 'hex'] as const;

function sanitizeComposerAffix(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = value.replace(/["'\\\r\n]/g, '').slice(0, 6);
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeCardComposer(incoming: unknown): CardComposerConfig | undefined {
  if (!isRecord(incoming)) return undefined;
  const result: CardComposerConfig = {};
  let hasAny = false;

  for (const cardMeta of CARD_COMPOSER_CARDS) {
    const rawCard = incoming[cardMeta.kind];
    if (!isRecord(rawCard)) continue;
    const rawElements = isRecord(rawCard.elements) ? rawCard.elements : {};

    const cleanElements: Partial<Record<CardComposerElementId, CardComposerElementConfig>> = {};
    let hasElements = false;

    for (const elMeta of cardMeta.elements) {
      const rawEl = rawElements[elMeta.id];
      if (!isRecord(rawEl)) continue;

      const sanitizedMode = sanitizeEnum(rawEl.mode, COMPOSER_MODES, elMeta.defaultMode);
      const isTwoSectionEvent = cardMeta.kind === 'superchat' || cardMeta.kind === 'membership';
      const minX = sanitizedMode === 'flow' ? 0 : -400;
      const maxX = sanitizedMode === 'flow' ? 600 : 400;
      const minY = sanitizedMode === 'flow' ? (isTwoSectionEvent ? -400 : 0) : -400;
      const maxY = sanitizedMode === 'flow' ? 1080 : 400;

      const cleanEl: CardComposerElementConfig = {
        mode: sanitizedMode,
        anchorX: sanitizeEnum(rawEl.anchorX, COMPOSER_ANCHOR_X, 'left'),
        anchorY: sanitizeEnum(rawEl.anchorY, COMPOSER_ANCHOR_Y, 'top'),
        x: Math.round(clampNumber(rawEl.x, minX, maxX, 0)),
        y: Math.round(clampNumber(rawEl.y, minY, maxY, 0)),
        rotate: Math.round(clampNumber(rawEl.rotate, -180, 180, 0)),
        scale: Math.round(clampNumber(rawEl.scale, 0.25, 3, 1) * 100) / 100,
        skewX: Math.round(clampNumber(rawEl.skewX, -45, 45, 0)),
        skewY: Math.round(clampNumber(rawEl.skewY, -45, 45, 0)),
        zIndex: Math.round(clampNumber(rawEl.zIndex, -10, 50, 0)),
      };

      if (rawEl.opacity !== undefined) {
        const clampedOpacity = Math.round(clampNumber(rawEl.opacity, 0, 100, 100));
        if (clampedOpacity < 100) {
          cleanEl.opacity = clampedOpacity;
        }
      }

      if (rawEl.motion !== undefined) {
        const sanitizedMotion = sanitizeEnum(rawEl.motion, COMPOSER_MOTIONS, 'none');
        if (sanitizedMotion !== 'none') {
          cleanEl.motion = sanitizedMotion;
        }
      }

      if (typeof rawEl.entranceDelayMs === 'number' && Number.isFinite(rawEl.entranceDelayMs) && rawEl.entranceDelayMs > 0) {
        cleanEl.entranceDelayMs = Math.round(clampNumber(rawEl.entranceDelayMs, 0, 400, 0));
      }

      if (elMeta.supportsTextBox) {
        if (rawEl.textAlign !== undefined) {
          cleanEl.textAlign = sanitizeEnum(rawEl.textAlign, COMPOSER_TEXT_ALIGNS, 'left');
        }
        const textColor = sanitizeOptionalColor(rawEl.textColor, undefined);
        if (textColor !== undefined) {
          cleanEl.textColor = textColor;
        }
        if (rawEl.textGradient === true) {
          cleanEl.textGradient = true;
          cleanEl.textGradientColor2 = sanitizeColor(rawEl.textGradientColor2, '#5EEAD4');
          cleanEl.textGradientAngle = Math.round(clampNumber(rawEl.textGradientAngle, 0, 360, 90));
        }
        if (typeof rawEl.textOutlineWidth === 'number' && Number.isFinite(rawEl.textOutlineWidth) && rawEl.textOutlineWidth > 0) {
          cleanEl.textOutlineWidth = Math.round(clampNumber(rawEl.textOutlineWidth, 0, 4, 0));
          cleanEl.textOutlineColor = sanitizeColor(rawEl.textOutlineColor, '#000000');
        }
        if (rawEl.textGlowEnabled === true) {
          cleanEl.textGlowEnabled = true;
          cleanEl.textGlowColor = sanitizeColor(rawEl.textGlowColor, '#5EEAD4');
        }
        if (typeof rawEl.fontFamily === 'string' && rawEl.fontFamily.trim()) {
          const cleanFont = sanitizeFontName(rawEl.fontFamily, '');
          if (cleanFont) {
            cleanEl.fontFamily = cleanFont;
          }
        }
        if (typeof rawEl.fontSize === 'number' && Number.isFinite(rawEl.fontSize) && rawEl.fontSize > 0) {
          cleanEl.fontSize = Math.round(clampNumber(rawEl.fontSize, 10, 42, 14));
        }
        if (typeof rawEl.fontWeight === 'number' && Number.isFinite(rawEl.fontWeight) && rawEl.fontWeight > 0) {
          cleanEl.fontWeight = Math.round(clampNumber(rawEl.fontWeight, 400, 900, 600));
        }
        if (typeof rawEl.lineHeight === 'number' && Number.isFinite(rawEl.lineHeight) && rawEl.lineHeight > 0) {
          cleanEl.lineHeight = Math.round(clampNumber(rawEl.lineHeight, 1, 2.2, 1.4) * 100) / 100;
        }
        if (typeof rawEl.letterSpacing === 'number' && Number.isFinite(rawEl.letterSpacing) && rawEl.letterSpacing !== 0) {
          cleanEl.letterSpacing = Math.round(clampNumber(rawEl.letterSpacing, -2, 8, 0) * 10) / 10;
        }
        if (rawEl.textTransform !== undefined) {
          const tt = sanitizeEnum(rawEl.textTransform, AUTHOR_TRANSFORMS, 'none');
          if (tt !== 'none') {
            cleanEl.textTransform = tt;
          }
        }
        if (rawEl.italic === true) {
          cleanEl.italic = true;
        }
        if (rawEl.uppercase === true) {
          cleanEl.uppercase = true;
        }
        const prefix = sanitizeComposerAffix(rawEl.prefix);
        if (prefix !== undefined) {
          cleanEl.prefix = prefix;
        }
        const suffix = sanitizeComposerAffix(rawEl.suffix);
        if (suffix !== undefined) {
          cleanEl.suffix = suffix;
        }
        if (isRecord(rawEl.box)) {
          const rawCorners = isRecord(rawEl.box.borderRadiusCorners)
            ? rawEl.box.borderRadiusCorners
            : null;
          cleanEl.box = {
            enabled: sanitizeBool(rawEl.box.enabled, false),
            bgColor: sanitizeColor(rawEl.box.bgColor, '#1E2128'),
            bgOpacity: Math.round(clampNumber(rawEl.box.bgOpacity, 0, 100, 95)),
            ...(rawEl.box.useGradient !== undefined
              ? { useGradient: sanitizeBool(rawEl.box.useGradient, false) }
              : {}),
            ...(rawEl.box.gradientColor2 !== undefined
              ? { gradientColor2: sanitizeColor(rawEl.box.gradientColor2, '#5EEAD4') }
              : {}),
            ...(rawEl.box.gradientAngle !== undefined
              ? { gradientAngle: Math.round(clampNumber(rawEl.box.gradientAngle, 0, 360, 135)) }
              : {}),
            ...(rawEl.box.pattern !== undefined
              ? { pattern: sanitizeEnum(rawEl.box.pattern, COMPOSER_PATTERNS, 'none') }
              : {}),
            paddingX: Math.round(clampNumber(rawEl.box.paddingX, 0, 48, 10)),
            paddingY: Math.round(clampNumber(rawEl.box.paddingY, 0, 48, 4)),
            borderWidth: Math.round(clampNumber(rawEl.box.borderWidth, 0, 8, 1)),
            ...(rawEl.box.borderStyle !== undefined
              ? { borderStyle: sanitizeEnum(rawEl.box.borderStyle, COMPOSER_BORDER_STYLES, 'solid') }
              : {}),
            borderColor: sanitizeColor(rawEl.box.borderColor, '#EAE7DF'),
            ...(typeof rawEl.box.accentLeftWidth === 'number' && rawEl.box.accentLeftWidth > 0
              ? {
                  accentLeftWidth: Math.round(clampNumber(rawEl.box.accentLeftWidth, 0, 12, 0)),
                  accentLeftColor: sanitizeColor(rawEl.box.accentLeftColor, '#5EEAD4'),
                }
              : {}),
            ...(typeof rawEl.box.accentRightWidth === 'number' && rawEl.box.accentRightWidth > 0
              ? {
                  accentRightWidth: Math.round(clampNumber(rawEl.box.accentRightWidth, 0, 12, 0)),
                  accentRightColor: sanitizeColor(rawEl.box.accentRightColor, '#5EEAD4'),
                }
              : {}),
            borderRadius: Math.round(clampNumber(rawEl.box.borderRadius, 0, 32, 0)),
            ...(rawEl.box.borderRadiusStyle !== undefined
              ? {
                  borderRadiusStyle: sanitizeEnum(
                    rawEl.box.borderRadiusStyle,
                    COMPOSER_CORNER_STYLES,
                    'uniform'
                  ),
                }
              : {}),
            ...(rawCorners
              ? {
                  borderRadiusCorners: {
                    tl: Math.round(clampNumber(rawCorners.tl, 0, 32, 0)),
                    tr: Math.round(clampNumber(rawCorners.tr, 0, 32, 0)),
                    br: Math.round(clampNumber(rawCorners.br, 0, 32, 0)),
                    bl: Math.round(clampNumber(rawCorners.bl, 0, 32, 0)),
                  },
                }
              : {}),
            ...(rawEl.box.shadowPreset !== undefined
              ? { shadowPreset: sanitizeEnum(rawEl.box.shadowPreset, COMPOSER_SHADOW_PRESETS, 'none') }
              : {}),
            ...(rawEl.box.shadowColor !== undefined
              ? { shadowColor: sanitizeColor(rawEl.box.shadowColor, '#000000') }
              : {}),
            ...(rawEl.box.backdropBlur !== undefined
              ? { backdropBlur: Math.round(clampNumber(rawEl.box.backdropBlur, 0, 24, 0)) }
              : {}),
          };
        }
      } else if (isRecord(rawEl.media)) {
        const shape = sanitizeEnum(rawEl.media.shape, COMPOSER_MEDIA_SHAPES, 'auto');
        const ringWidth = Math.round(clampNumber(rawEl.media.ringWidth, 0, 6, 0));
        const glowEnabled = sanitizeBool(rawEl.media.glowEnabled, false);
        if (shape !== 'auto' || ringWidth > 0 || glowEnabled) {
          cleanEl.media = {
            ...(shape !== 'auto' ? { shape } : {}),
            ...(ringWidth > 0
              ? {
                  ringWidth,
                  ringColor: sanitizeColor(rawEl.media.ringColor, '#5EEAD4'),
                }
              : {}),
            ...(glowEnabled
              ? {
                  glowEnabled: true,
                  glowColor: sanitizeColor(rawEl.media.glowColor, '#5EEAD4'),
                }
              : {}),
          };
        }
      }

      cleanElements[elMeta.id] = cleanEl;
      hasElements = true;
    }

    const cardWidth =
      typeof rawCard.cardWidth === 'number' && Number.isFinite(rawCard.cardWidth)
        ? Math.round(clampNumber(rawCard.cardWidth, 160, 1920, 360))
        : undefined;
    const cardMinHeight =
      typeof rawCard.cardMinHeight === 'number' && Number.isFinite(rawCard.cardMinHeight)
        ? Math.round(clampNumber(rawCard.cardMinHeight, 32, 1080, 64))
        : undefined;
    const headerMinHeight =
      typeof rawCard.headerMinHeight === 'number' && Number.isFinite(rawCard.headerMinHeight)
        ? Math.round(clampNumber(rawCard.headerMinHeight, 24, 400, 48))
        : undefined;

    if (
      hasElements ||
      cardWidth !== undefined ||
      cardMinHeight !== undefined ||
      headerMinHeight !== undefined
    ) {
      const cardConfig: CardComposerCardConfig = {
        elements: cleanElements,
      };
      if (cardWidth !== undefined) cardConfig.cardWidth = cardWidth;
      if (cardMinHeight !== undefined) cardConfig.cardMinHeight = cardMinHeight;
      if (headerMinHeight !== undefined) cardConfig.headerMinHeight = headerMinHeight;
      if (rawCard.allowOverflow !== undefined) {
        cardConfig.allowOverflow = sanitizeBool(rawCard.allowOverflow, false);
      }
      result[cardMeta.kind] = cardConfig;
      hasAny = true;
    }
  }

  return hasAny ? result : undefined;
}

export function isLikelyConfigObject(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value)) return false;
  return (
    value.version === 1 ||
    isRecord(value.layout) ||
    isRecord(value.typography) ||
    isRecord(value.roles)
  );
}

export function mergeWithDefaults(partial: unknown): ChatThemeConfig {
  if (!isRecord(partial)) {
    return structuredClone(DEFAULT_THEME_CONFIG);
  }
  const base = DEFAULT_THEME_CONFIG;
  const layoutIn = isRecord(partial.layout) ? partial.layout : {};
  const typoIn = isRecord(partial.typography) ? partial.typography : {};
  const metaIn = isRecord(partial.avatarAndMeta) ? partial.avatarAndMeta : {};
  const rolesIn = isRecord(partial.roles) ? partial.roles : {};
  const eventsIn = isRecord(partial.events) ? partial.events : {};
  const animIn = isRecord(partial.animation) ? partial.animation : {};

  const safeCardImageUrl = sanitizeCssImageUrl(
    typeof layoutIn.cardImageUrl === 'string' ? layoutIn.cardImageUrl : base.layout.cardImageUrl
  );
  const rawCardImageEnabled = sanitizeBool(
    layoutIn.cardImageEnabled,
    base.layout.cardImageEnabled ?? false
  );

  const borderRadius = clampNumber(layoutIn.borderRadius, 0, 64, base.layout.borderRadius);
  const borderRadiusStyle = sanitizeEnum(
    layoutIn.borderRadiusStyle,
    BORDER_RADIUS_STYLES,
    base.layout.borderRadiusStyle ?? 'uniform'
  );
  const cornersIn = isRecord(layoutIn.borderRadiusCorners) ? layoutIn.borderRadiusCorners : null;
  const borderRadiusCorners = cornersIn
    ? {
        tl: clampNumber(cornersIn.tl, 0, 64, borderRadius),
        tr: clampNumber(cornersIn.tr, 0, 64, borderRadius),
        br: clampNumber(cornersIn.br, 0, 64, borderRadius),
        bl: clampNumber(cornersIn.bl, 0, 64, borderRadius),
      }
    : base.layout.borderRadiusCorners;

  const layout: ChatThemeConfig['layout'] = {
    alignment: sanitizeEnum(layoutIn.alignment, ALIGNMENTS, base.layout.alignment),
    messageLayout: sanitizeEnum(layoutIn.messageLayout, MESSAGE_LAYOUTS, base.layout.messageLayout),
    chatDirection: sanitizeEnum(
      layoutIn.chatDirection,
      CHAT_DIRECTIONS,
      base.layout.chatDirection ?? 'bottom-up'
    ),
    inlineSeparator: sanitizeEnum(
      layoutIn.inlineSeparator,
      INLINE_SEPARATORS,
      base.layout.inlineSeparator ?? 'none'
    ),
    messageGap: clampNumber(layoutIn.messageGap, 0, 64, base.layout.messageGap),
    paddingX: clampNumber(layoutIn.paddingX, 0, 64, base.layout.paddingX),
    paddingY: clampNumber(layoutIn.paddingY, 0, 64, base.layout.paddingY),
    maxWidth: clampNumber(layoutIn.maxWidth, 20, 100, base.layout.maxWidth),
    maxMessageLines: clampNumber(layoutIn.maxMessageLines, 0, 10, base.layout.maxMessageLines ?? 0),
    containerBgColor: sanitizeColor(layoutIn.containerBgColor, base.layout.containerBgColor),
    containerBgOpacity: clampNumber(layoutIn.containerBgOpacity, 0, 100, base.layout.containerBgOpacity),
    useGradientBg: sanitizeBool(layoutIn.useGradientBg, base.layout.useGradientBg ?? false),
    gradientColor2: sanitizeColor(layoutIn.gradientColor2, base.layout.gradientColor2 ?? '#132A27'),
    gradientAngle: clampNumber(layoutIn.gradientAngle, 0, 360, base.layout.gradientAngle ?? 135),
    ...(layoutIn.paletteCycleEnabled !== undefined
      ? { paletteCycleEnabled: sanitizeBool(layoutIn.paletteCycleEnabled, false) }
      : {}),
    ...(Array.isArray(layoutIn.paletteCycleColors)
      ? {
          paletteCycleColors: layoutIn.paletteCycleColors
            .slice(0, 6)
            .map((c, idx) =>
              sanitizeColor(
                c,
                ['#1B1726', '#132022', '#141B2D', '#231624', '#1E293B', '#271E16'][idx] ?? '#1B1726'
              )
            ),
        }
      : {}),
    ...(layoutIn.surfacePattern !== undefined
      ? { surfacePattern: sanitizeEnum(layoutIn.surfacePattern, COMPOSER_PATTERNS, 'none') }
      : {}),
    cardImageEnabled: rawCardImageEnabled && Boolean(safeCardImageUrl),
    cardImageMode: sanitizeEnum(layoutIn.cardImageMode, CARD_IMAGE_MODES, base.layout.cardImageMode ?? 'fill'),
    cardImageUrl: safeCardImageUrl,
    cardImageSlice: clampNumber(layoutIn.cardImageSlice, 4, 96, base.layout.cardImageSlice ?? 24),
    cardImageBorderWidth: clampNumber(layoutIn.cardImageBorderWidth, 4, 48, base.layout.cardImageBorderWidth ?? 14),
    backdropBlur: clampNumber(layoutIn.backdropBlur, 0, 32, base.layout.backdropBlur),
    borderWidth: clampNumber(layoutIn.borderWidth, 0, 16, base.layout.borderWidth),
    borderColor: sanitizeColor(layoutIn.borderColor, base.layout.borderColor),
    borderStyle: sanitizeEnum(layoutIn.borderStyle, BORDER_STYLES, base.layout.borderStyle),
    accentBorderLeftWidth: clampNumber(layoutIn.accentBorderLeftWidth, 0, 24, base.layout.accentBorderLeftWidth),
    accentBorderLeftColor: sanitizeColor(layoutIn.accentBorderLeftColor, base.layout.accentBorderLeftColor),
    accentBorderRightWidth: clampNumber(layoutIn.accentBorderRightWidth, 0, 24, base.layout.accentBorderRightWidth ?? 0),
    accentBorderRightColor: sanitizeColor(
      layoutIn.accentBorderRightColor,
      base.layout.accentBorderRightColor ?? base.layout.accentBorderLeftColor
    ),
    borderRadius,
    borderRadiusStyle,
    ...(borderRadiusCorners !== undefined ? { borderRadiusCorners } : {}),
    shadowPreset: sanitizeEnum(layoutIn.shadowPreset, SHADOW_PRESETS, base.layout.shadowPreset),
    shadowColor: sanitizeColor(layoutIn.shadowColor, base.layout.shadowColor),
    edgeFadeEnabled: sanitizeBool(layoutIn.edgeFadeEnabled, base.layout.edgeFadeEnabled ?? false),
    edgeFadeSize: clampNumber(layoutIn.edgeFadeSize, 0, 45, base.layout.edgeFadeSize ?? 18),
    hideHeader: sanitizeBool(layoutIn.hideHeader, base.layout.hideHeader),
    hideInput: sanitizeBool(layoutIn.hideInput, base.layout.hideInput),
    hideTicker: sanitizeBool(layoutIn.hideTicker, base.layout.hideTicker),
    hidePinned: sanitizeBool(layoutIn.hidePinned, base.layout.hidePinned),
    hideSystemMessages: sanitizeBool(layoutIn.hideSystemMessages, base.layout.hideSystemMessages ?? true),
  };

  const textGlowColor = sanitizeOptionalColor(typoIn.textGlowColor, base.typography.textGlowColor);
  const authorOutlineWidth =
    typoIn.authorOutlineWidth !== undefined
      ? clampNumber(
          typoIn.authorOutlineWidth,
          0,
          8,
          base.typography.authorOutlineWidth ?? base.typography.textOutlineWidth
        )
      : base.typography.authorOutlineWidth;

  const typography: ChatThemeConfig['typography'] = {
    fontSource: sanitizeEnum(typoIn.fontSource, FONT_SOURCES, base.typography.fontSource),
    fontFamily: sanitizeFontName(typoIn.fontFamily, base.typography.fontFamily),
    useSeparateAuthorFont: sanitizeBool(
      typoIn.useSeparateAuthorFont,
      base.typography.useSeparateAuthorFont ?? false
    ),
    authorFontSource: sanitizeEnum(
      typoIn.authorFontSource,
      FONT_SOURCES,
      base.typography.authorFontSource ?? 'google'
    ),
    authorFontFamily: sanitizeFontName(
      typoIn.authorFontFamily,
      base.typography.authorFontFamily ?? base.typography.fontFamily
    ),
    authorSize: clampNumber(typoIn.authorSize, 8, 48, base.typography.authorSize),
    authorWeight: clampNumber(typoIn.authorWeight, 100, 900, base.typography.authorWeight),
    messageSize: clampNumber(typoIn.messageSize, 8, 48, base.typography.messageSize),
    messageWeight: clampNumber(typoIn.messageWeight, 100, 900, base.typography.messageWeight),
    emoteSize: clampNumber(typoIn.emoteSize, 12, 64, base.typography.emoteSize ?? 20),
    lineHeight: clampNumber(typoIn.lineHeight, 1, 3, base.typography.lineHeight),
    messageColor: sanitizeColor(typoIn.messageColor, base.typography.messageColor),
    ...(typoIn.textAlign !== undefined
      ? { textAlign: sanitizeEnum(typoIn.textAlign, COMPOSER_TEXT_ALIGNS, 'left') }
      : {}),
    ...(typoIn.textGradientEnabled !== undefined
      ? {
          textGradientEnabled: sanitizeBool(typoIn.textGradientEnabled, false),
          textGradientColor2: sanitizeColor(typoIn.textGradientColor2, '#5EEAD4'),
          textGradientAngle: Math.round(clampNumber(typoIn.textGradientAngle, 0, 360, 90)),
        }
      : {}),
    authorTransform: sanitizeEnum(
      typoIn.authorTransform,
      AUTHOR_TRANSFORMS,
      base.typography.authorTransform ?? 'none'
    ),
    authorItalic: sanitizeBool(typoIn.authorItalic, base.typography.authorItalic ?? false),
    messageItalic: sanitizeBool(typoIn.messageItalic, base.typography.messageItalic ?? false),
    letterSpacing: clampNumber(typoIn.letterSpacing, -2, 6, base.typography.letterSpacing ?? 0),
    ...(authorOutlineWidth !== undefined ? { authorOutlineWidth } : {}),
    textOutlineWidth: clampNumber(typoIn.textOutlineWidth, 0, 8, base.typography.textOutlineWidth),
    textOutlineColor: sanitizeColor(typoIn.textOutlineColor, base.typography.textOutlineColor),
    textGlowEnabled: sanitizeBool(typoIn.textGlowEnabled, base.typography.textGlowEnabled ?? false),
    textGlowBlur: clampNumber(typoIn.textGlowBlur, 0, 30, base.typography.textGlowBlur ?? 8),
    ...(textGlowColor !== undefined ? { textGlowColor } : {}),
  };

  const avatarAndMeta: ChatThemeConfig['avatarAndMeta'] = {
    showAvatar: sanitizeBool(metaIn.showAvatar, base.avatarAndMeta.showAvatar),
    avatarSize: clampNumber(metaIn.avatarSize, 12, 96, base.avatarAndMeta.avatarSize),
    avatarShape: sanitizeEnum(metaIn.avatarShape, AVATAR_SHAPES, base.avatarAndMeta.avatarShape),
    avatarBorderWidth: clampNumber(metaIn.avatarBorderWidth, 0, 12, base.avatarAndMeta.avatarBorderWidth),
    avatarBorderColor: sanitizeColor(metaIn.avatarBorderColor, base.avatarAndMeta.avatarBorderColor),
    showBadges: sanitizeBool(metaIn.showBadges, base.avatarAndMeta.showBadges),
    badgeSize: clampNumber(metaIn.badgeSize, 10, 48, base.avatarAndMeta.badgeSize),
    showTimestamp: sanitizeBool(metaIn.showTimestamp, base.avatarAndMeta.showTimestamp),
    timestampColor: sanitizeColor(metaIn.timestampColor, base.avatarAndMeta.timestampColor),
    timestampSize: clampNumber(metaIn.timestampSize, 8, 32, base.avatarAndMeta.timestampSize),
  };

  const animation: ChatThemeConfig['animation'] = {
    entrance: sanitizeEnum(animIn.entrance, ENTRANCE_STYLES, base.animation.entrance),
    durationMs: clampNumber(animIn.durationMs, 0, 5000, base.animation.durationMs),
    easing: sanitizeEnum(animIn.easing, ANIMATION_EASINGS, base.animation.easing ?? 'auto'),
    autoHideEnabled: sanitizeBool(animIn.autoHideEnabled, base.animation.autoHideEnabled),
    exitStyle: sanitizeEnum(animIn.exitStyle, EXIT_STYLES, base.animation.exitStyle ?? 'fade'),
    autoHideDelaySec: clampNumber(animIn.autoHideDelaySec, 1, 300, base.animation.autoHideDelaySec),
    autoHideFadeMs: clampNumber(animIn.autoHideFadeMs, 0, 5000, base.animation.autoHideFadeMs),
  };

  const customCss =
    typeof partial.customCss === 'string'
      ? partial.customCss.slice(0, MAX_CUSTOM_CSS_CHARS)
      : base.customCss;

  const cardComposer = sanitizeCardComposer(partial.cardComposer);

  return {
    version: 1,
    layout,
    typography,
    avatarAndMeta,
    roles: {
      regular: mergeRole(base.roles.regular, rolesIn.regular),
      member: mergeRole(base.roles.member, rolesIn.member),
      moderator: mergeRole(base.roles.moderator, rolesIn.moderator),
      owner: mergeRole(base.roles.owner, rolesIn.owner),
    },
    events: {
      superChat: mergeEvent(base.events.superChat, eventsIn.superChat),
      superSticker: mergeEvent(base.events.superSticker, eventsIn.superSticker),
      membership: mergeEvent(base.events.membership, eventsIn.membership),
      gift: mergeEvent(base.events.gift, eventsIn.gift),
    },
    animation,
    ...(cardComposer ? { cardComposer } : {}),
    customCss,
  };
}

export function loadActiveConfig(): ChatThemeConfig {
  try {
    const raw = localStorage.getItem(ACTIVE_CONFIG_KEY);
    if (!raw) return structuredClone(DEFAULT_THEME_CONFIG);
    const parsed: unknown = JSON.parse(raw);
    if (!isLikelyConfigObject(parsed)) {
      return structuredClone(DEFAULT_THEME_CONFIG);
    }
    return mergeWithDefaults(parsed);
  } catch {
    return structuredClone(DEFAULT_THEME_CONFIG);
  }
}

export function saveActiveConfig(config: ChatThemeConfig): void {
  try {
    localStorage.setItem(ACTIVE_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota or private mode errors gracefully
  }
}

export function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(SAVED_PRESETS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => isRecord(item) && typeof item.id === 'string' && typeof item.name === 'string')
      .map((item) => ({
        id: item.id as string,
        name: item.name as string,
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
        ...(item.source === 'imported' ? { source: 'imported' as const } : {}),
        config: mergeWithDefaults(item.config),
      }));
  } catch {
    return [];
  }
}

export function saveCustomPreset(name: string, config: ChatThemeConfig): SavedPreset[] {
  const trimmed = name.trim().slice(0, 80) || 'Untitled Preset';
  const existing = loadSavedPresets();
  const matchIdx = existing.findIndex((p) => p.name.toLowerCase() === trimmed.toLowerCase());
  const entry: SavedPreset = {
    id: matchIdx >= 0 ? existing[matchIdx].id : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed,
    updatedAt: new Date().toISOString(),
    config: mergeWithDefaults(config),
  };

  const next =
    matchIdx >= 0
      ? existing.map((item, idx) => (idx === matchIdx ? entry : item))
      : [entry, ...existing];

  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function deleteCustomPreset(id: string): SavedPreset[] {
  const next = loadSavedPresets().filter((p) => p.id !== id);
  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function exportAllPresetsToJson(presets: SavedPreset[]): string {
  return JSON.stringify(
    {
      app: 'ChatCraft',
      type: 'presets-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      presets,
    },
    null,
    2
  );
}

export function importAllPresetsFromJson(
  raw: string,
  fallbackName?: string
): { ok: true; presets: SavedPreset[]; importedCount: number } | { ok: false; error: string } {
  if (raw.length > MAX_JSON_IMPORT_CHARS) {
    return { ok: false, error: 'Backup file exceeds maximum allowed size.' };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    const list = Array.isArray(parsed)
      ? parsed
      : isRecord(parsed) && Array.isArray(parsed.presets)
        ? parsed.presets
        : null;

    let incoming: SavedPreset[] = [];

    if (list) {
      incoming = list
        .filter(
          (item): item is Record<string, unknown> =>
            isRecord(item) && typeof item.name === 'string' && isLikelyConfigObject(item.config)
        )
        .slice(0, MAX_IMPORTED_PRESETS)
        .map((item) => ({
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.slice(0, 80)
              : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: (item.name as string).trim().slice(0, 80) || 'Imported Preset',
          updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt.slice(0, 40) : new Date().toISOString(),
          source: 'imported' as const,
          config: mergeWithDefaults(item.config),
        }));
    } else if (isRecord(parsed)) {
      const candidate = isRecord(parsed.config) ? parsed.config : parsed;
      if (isLikelyConfigObject(candidate)) {
        const rawName =
          typeof parsed.name === 'string' && parsed.name.trim()
            ? parsed.name.trim()
            : fallbackName?.trim() || 'Imported Preset';
        incoming = [
          {
            id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: rawName.slice(0, 80),
            updatedAt: new Date().toISOString(),
            source: 'imported' as const,
            config: mergeWithDefaults(candidate),
          },
        ];
      } else {
        return { ok: false, error: 'Backup file does not contain valid preset or theme data.' };
      }
    } else {
      return { ok: false, error: 'Backup file does not contain a presets array.' };
    }

    if (incoming.length === 0) {
      return { ok: false, error: 'No valid presets found in backup file.' };
    }

    const existing = loadSavedPresets();
    const byName = new Map<string, SavedPreset>();
    for (const p of existing) {
      byName.set(p.name.toLowerCase(), p);
    }
    for (const p of incoming) {
      byName.set(p.name.toLowerCase(), p);
    }
    const merged = Array.from(byName.values());
    try {
      localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage quota errors
    }
    return { ok: true, presets: merged, importedCount: incoming.length };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }
}

export function exportConfigToJson(config: ChatThemeConfig, name?: string): string {
  const payload = {
    app: 'ChatCraft',
    version: 1,
    name: name?.trim() || 'ChatCraft Theme',
    exportedAt: new Date().toISOString(),
    config,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedJson(
  raw: string
): { ok: true; config: ChatThemeConfig; name?: string } | { ok: false; error: string } {
  if (raw.length > MAX_JSON_IMPORT_CHARS) {
    return { ok: false, error: 'Imported JSON file exceeds maximum allowed size.' };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return { ok: false, error: 'JSON root must be an object.' };
    }

    const candidate = isRecord(parsed.config) ? parsed.config : parsed;
    if (!isLikelyConfigObject(candidate)) {
      return { ok: false, error: 'Missing required ChatCraft theme configuration fields.' };
    }

    return {
      ok: true,
      config: mergeWithDefaults(candidate),
      name: typeof parsed.name === 'string' ? parsed.name : undefined,
    };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }
}

export function hasCompletedTour(): boolean {
  try {
    return localStorage.getItem(TOUR_COMPLETED_KEY) === '1';
  } catch {
    return true;
  }
}

export function markTourCompleted(): void {
  try {
    localStorage.setItem(TOUR_COMPLETED_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

export function resetTourCompleted(): void {
  try {
    localStorage.removeItem(TOUR_COMPLETED_KEY);
  } catch {
    // Ignore storage quota errors
  }
}

export function updateSavedPreset(id: string, config: ChatThemeConfig): SavedPreset[] {
  const existing = loadSavedPresets();
  const next = existing.map((item) =>
    item.id === id ? { ...item, updatedAt: new Date().toISOString(), config: mergeWithDefaults(config) } : item
  );
  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function renameSavedPreset(id: string, newName: string): SavedPreset[] {
  const trimmed = newName.trim().slice(0, 80);
  const existing = loadSavedPresets();
  if (!trimmed) return existing;
  const next = existing.map((item) =>
    item.id === id ? { ...item, name: trimmed, updatedAt: new Date().toISOString() } : item
  );
  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function loadBuiltInOverrides(): Record<string, ChatThemeConfig> {
  try {
    const raw = localStorage.getItem(BUILT_IN_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return {};
    const result: Record<string, ChatThemeConfig> = {};
    for (const [id, cfg] of Object.entries(parsed)) {
      if (id === 'youtube-default') continue;
      if (isLikelyConfigObject(cfg)) {
        result[id] = mergeWithDefaults(cfg);
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveBuiltInOverride(
  presetId: string,
  config: ChatThemeConfig
): Record<string, ChatThemeConfig> {
  const existing = loadBuiltInOverrides();
  if (presetId === 'youtube-default') return existing;
  const next: Record<string, ChatThemeConfig> = {
    ...existing,
    [presetId]: mergeWithDefaults(config),
  };
  try {
    localStorage.setItem(BUILT_IN_OVERRIDES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function restoreBuiltInOverride(presetId: string): Record<string, ChatThemeConfig> {
  const existing = loadBuiltInOverrides();
  if (!(presetId in existing)) return existing;
  const next = { ...existing };
  delete next[presetId];
  try {
    if (Object.keys(next).length === 0) {
      localStorage.removeItem(BUILT_IN_OVERRIDES_KEY);
    } else {
      localStorage.setItem(BUILT_IN_OVERRIDES_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function restoreAllBuiltInOverrides(): Record<string, ChatThemeConfig> {
  try {
    localStorage.removeItem(BUILT_IN_OVERRIDES_KEY);
  } catch {
    // Ignore storage quota errors
  }
  return {};
}

const FAVORITE_PRESETS_KEY = 'chatcraft-favorite-presets-v1';

export function loadFavoritePresets(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITE_PRESETS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
  } catch {
    return [];
  }
}

export function toggleFavoritePreset(presetId: string): string[] {
  const existing = loadFavoritePresets();
  const next = existing.includes(presetId)
    ? existing.filter((id) => id !== presetId)
    : [...existing, presetId];
  try {
    localStorage.setItem(FAVORITE_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
