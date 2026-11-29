import { DEFAULT_THEME_CONFIG } from '../data/presets';
import { sanitizeCssColor as sanitizeColor, sanitizeOptionalCssColor as sanitizeOptionalColor } from './colorValidation';
import { sanitizeCssImageUrl } from './imageCodec';
import type { ChatThemeConfig, RoleStyleConfig, SavedPreset, SpecialEventConfig } from '../types/theme';

const ACTIVE_CONFIG_KEY = 'chatcraft_active_config_v3';
const SAVED_PRESETS_KEY = 'chatcraft_saved_presets';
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
const BORDER_RADIUS_STYLES = ['uniform', 'bubble-bl', 'bubble-br', 'bubble-tl', 'diagonal', 'custom'] as const;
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
  raw: string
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
    if (!list) {
      return { ok: false, error: 'Backup file does not contain a presets array.' };
    }

    const incoming: SavedPreset[] = list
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
        config: mergeWithDefaults(item.config),
      }));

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
