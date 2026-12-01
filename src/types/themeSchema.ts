/**
 * Single source of truth for ChatCraft theme enum tuples, derived union types,
 * and shared numeric clamp bounds across sanitizer, CSS emitters, and UI controls.
 */

export const ALIGNMENTS = ['left', 'right'] as const;
export const MESSAGE_LAYOUTS = ['inline', 'stacked', 'horizontal'] as const;
export const CHAT_DIRECTIONS = ['bottom-up', 'top-down'] as const;
export const INLINE_SEPARATORS = ['none', 'colon', 'dash', 'arrow', 'dot'] as const;
export const CARD_IMAGE_MODES = ['fill', 'frame'] as const;
export const BORDER_STYLES = ['solid', 'dashed', 'dotted'] as const;
export const BORDER_RADIUS_STYLES = [
  'square',
  'uniform',
  'bubble-bl',
  'bubble-br',
  'bubble-tl',
  'diagonal',
  'custom',
] as const;
export const SHADOW_PRESETS = ['none', 'soft', 'hard', 'neon'] as const;
export const CARD_ORNAMENTS = [
  'none',
  'sparkles',
  'hud-brackets',
  'washi-tape',
  'pixel-heart',
  'crown',
] as const;
export const ANIMATED_BORDERS = ['none', 'rainbow', 'neon-pulse', 'gold-shimmer'] as const;
export const FONT_SOURCES = ['google', 'custom'] as const;
export const TEXT_TRANSFORMS = ['none', 'uppercase', 'lowercase', 'capitalize'] as const;
export const TEXT_ALIGNS = ['left', 'center', 'right'] as const;
export const AVATAR_SHAPES = ['circle', 'rounded', 'square'] as const;
export const EMOTE_ANIMATIONS = ['none', 'pop', 'wiggle', 'float'] as const;
export const ANIMATION_EASINGS = ['auto', 'smooth', 'snappy', 'bouncy', 'linear'] as const;
export const ENTRANCE_STYLES = [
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
export const EXIT_STYLES = [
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

export const SURFACE_PATTERNS = ['none', 'dots', 'grid', 'stripes', 'scanline'] as const;
export const COMPOSER_MODES = ['anchored', 'flow'] as const;
export const COMPOSER_ANCHOR_X = ['left', 'center', 'right'] as const;
export const COMPOSER_ANCHOR_Y = ['top', 'bottom'] as const;
export const COMPOSER_ATTACH_SIDES = ['right', 'left', 'top', 'bottom'] as const;
export const COMPOSER_ATTACH_ALIGNS = ['start', 'center', 'end'] as const;
export const COMPOSER_MOTIONS = ['none', 'float', 'pulse', 'wiggle', 'glow', 'shimmer'] as const;
export const COMPOSER_MEDIA_SHAPES = ['auto', 'circle', 'rounded', 'square', 'hex'] as const;

export const THEME_BOUNDS = {
  backdropBlur: { min: 0, max: 32 },
  borderRadius: { min: 0, max: 64 },
  elementBorderRadius: { min: 0, max: 32 },
  borderWidth: { min: 0, max: 16 },
  elementBorderWidth: { min: 0, max: 8 },
  accentBorderWidth: { min: 0, max: 24 },
  elementAccentWidth: { min: 0, max: 12 },
  badgeGap: { min: 0, max: 16 },
  badgeSize: { min: 10, max: 48 },
  attachGap: { min: -40, max: 120 },
  edgeFadeSize: { min: 0, max: 45 },
  cardImageSlice: { min: 4, max: 96 },
  cardImageBorderWidth: { min: 4, max: 48 },
  textOutlineWidth: { min: 0, max: 8 },
  elementTextOutlineWidth: { min: 0, max: 4 },
  entranceDelayMs: { min: 0, max: 400 },
  mediaRingWidth: { min: 0, max: 6 },
} as const;

export type Alignment = (typeof ALIGNMENTS)[number];
export type MessageLayout = (typeof MESSAGE_LAYOUTS)[number];
export type ChatDirection = (typeof CHAT_DIRECTIONS)[number];
export type InlineSeparator = (typeof INLINE_SEPARATORS)[number];
export type CardImageMode = (typeof CARD_IMAGE_MODES)[number];
export type CardComposerBorderStyle = (typeof BORDER_STYLES)[number];
export type CardComposerCornerStyle = (typeof BORDER_RADIUS_STYLES)[number];
export type CardComposerShadowPreset = (typeof SHADOW_PRESETS)[number];
export type CardOrnament = (typeof CARD_ORNAMENTS)[number];
export type AnimatedBorder = (typeof ANIMATED_BORDERS)[number];
export type FontSource = (typeof FONT_SOURCES)[number];
export type TextTransform = (typeof TEXT_TRANSFORMS)[number];
export type CardComposerTextAlign = (typeof TEXT_ALIGNS)[number];
export type AvatarShape = (typeof AVATAR_SHAPES)[number];
export type EmoteAnimation = (typeof EMOTE_ANIMATIONS)[number];
export type AnimationEasing = (typeof ANIMATION_EASINGS)[number];
export type EntranceStyle = (typeof ENTRANCE_STYLES)[number];
export type ExitStyle = (typeof EXIT_STYLES)[number];
export type CardComposerPatternPreset = (typeof SURFACE_PATTERNS)[number];
export type CardComposerMode = (typeof COMPOSER_MODES)[number];
export type CardComposerAnchorX = (typeof COMPOSER_ANCHOR_X)[number];
export type CardComposerAnchorY = (typeof COMPOSER_ANCHOR_Y)[number];
export type CardComposerAttachSide = (typeof COMPOSER_ATTACH_SIDES)[number];
export type CardComposerAttachAlign = (typeof COMPOSER_ATTACH_ALIGNS)[number];
export type CardComposerMotionPreset = (typeof COMPOSER_MOTIONS)[number];
export type CardComposerMediaShape = (typeof COMPOSER_MEDIA_SHAPES)[number];
