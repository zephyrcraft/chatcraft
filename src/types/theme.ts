import type {
  Alignment,
  AnimatedBorder,
  AnimationEasing,
  AvatarShape,
  CardComposerAnchorX,
  CardComposerAnchorY,
  CardComposerAttachAlign,
  CardComposerAttachSide,
  CardComposerBorderStyle,
  CardComposerCornerStyle,
  CardComposerMediaShape,
  CardComposerMode,
  CardComposerMotionPreset,
  CardComposerPatternPreset,
  CardComposerShadowPreset,
  CardComposerTextAlign,
  CardImageMode,
  CardOrnament,
  ChatDirection,
  EmoteAnimation,
  EntranceStyle,
  ExitStyle,
  FontSource,
  InlineSeparator,
  MessageLayout,
  TextTransform,
} from './themeSchema';

export type {
  Alignment,
  AnimatedBorder,
  AnimationEasing,
  AvatarShape,
  CardComposerAnchorX,
  CardComposerAnchorY,
  CardComposerAttachAlign,
  CardComposerAttachSide,
  CardComposerBorderStyle,
  CardComposerCornerStyle,
  CardComposerMediaShape,
  CardComposerMode,
  CardComposerMotionPreset,
  CardComposerPatternPreset,
  CardComposerShadowPreset,
  CardComposerTextAlign,
  CardImageMode,
  CardOrnament,
  ChatDirection,
  EmoteAnimation,
  EntranceStyle,
  ExitStyle,
  FontSource,
  InlineSeparator,
  MessageLayout,
  TextTransform,
};

export type Locale = 'en' | 'id';
export type EditorTheme = 'dark' | 'light';
export type PreviewBackdrop = 'checkerboard' | 'gameplay-dark' | 'custom' | 'image';

export interface ViewportSize {
  width: number;
  height: number;
  preset: 'standard' | 'compact' | 'chatting' | 'custom';
}

export type PreviewMessageKind =
  | 'regular'
  | 'member'
  | 'moderator'
  | 'owner'
  | 'superchat'
  | 'supersticker'
  | 'membership'
  | 'gift';

export interface PreviewMessage {
  id: string;
  kind: PreviewMessageKind;
  authorName: string;
  authorType?: 'owner' | 'moderator' | 'member' | '';
  avatarColor: string;
  avatarInitials: string;
  timestamp: string;
  message: string;
  messageByLocale?: Record<Locale, string>;
  hasEmote?: boolean;
  amountText?: string;
  headerBg?: string;
  bodyBg?: string;
  subtext?: string;
  subtextByLocale?: Record<Locale, string>;
  stickerLabel?: string;
  stickerLabelByLocale?: Record<Locale, string>;
}

export interface RoleStyleConfig {
  authorColor: string;
  usePill: boolean;
  pillBgColor: string;
  useMessageOverride: boolean;
  messageColorOverride: string;
  useCardHighlight?: boolean;
  cardBgColor?: string;
  cardBorderColor?: string;
  tagText?: string;
  tagTextColor?: string;
  tagBgColor?: string;
  hideAvatar?: boolean;
  hideBadges?: boolean;
}

export interface SpecialEventConfig {
  show: boolean;
  borderRadius: number;
  scale: number;
  useCustomBg: boolean;
  customBgColor: string;
  customHeaderBgColor?: string;
  customTextColor: string;
  shimmer?: boolean;
}

export interface ChatLayoutConfig {
  alignment: Alignment;
  messageLayout: MessageLayout;
  chatDirection?: ChatDirection;
  inlineSeparator?: InlineSeparator;
  messageGap: number;
  paddingX: number;
  paddingY: number;
  maxWidth: number;
  maxMessageLines?: number;
  containerBgColor: string;
  containerBgOpacity: number;
  useGradientBg?: boolean;
  gradientColor2?: string;
  gradientAngle?: number;
  paletteCycleEnabled?: boolean;
  paletteCycleColors?: string[];
  surfacePattern?: CardComposerPatternPreset;
  cardImageEnabled?: boolean;
  cardImageMode?: CardImageMode;
  cardImageUrl?: string;
  cardImageSlice?: number;
  cardImageBorderWidth?: number;
  backdropBlur: number;
  borderWidth: number;
  borderColor: string;
  borderStyle: CardComposerBorderStyle;
  accentBorderLeftWidth: number;
  accentBorderLeftColor: string;
  accentBorderRightWidth?: number;
  accentBorderRightColor?: string;
  borderRadius: number;
  borderRadiusStyle?: CardComposerCornerStyle;
  borderRadiusCorners?: { tl: number; tr: number; br: number; bl: number };
  shadowPreset: CardComposerShadowPreset;
  shadowColor: string;
  cardOrnament?: CardOrnament;
  cardOrnamentColor?: string;
  animatedBorder?: AnimatedBorder;
  animatedBorderColor?: string;
  holoSweep?: boolean;
  edgeFadeEnabled?: boolean;
  edgeFadeSize?: number;
  hideHeader: boolean;
  hideInput: boolean;
  hideTicker: boolean;
  hidePinned: boolean;
  hideSystemMessages?: boolean;
}

export interface ChatTypographyConfig {
  fontSource: FontSource;
  fontFamily: string;
  useSeparateAuthorFont?: boolean;
  authorFontSource?: FontSource;
  authorFontFamily?: string;
  authorSize: number;
  authorWeight: number;
  messageSize: number;
  messageWeight: number;
  emoteSize?: number;
  lineHeight: number;
  messageColor: string;
  textAlign?: CardComposerTextAlign;
  textGradientEnabled?: boolean;
  textGradientColor2?: string;
  textGradientAngle?: number;
  authorTransform?: TextTransform;
  authorItalic?: boolean;
  messageItalic?: boolean;
  letterSpacing?: number;
  authorOutlineWidth?: number;
  textOutlineWidth: number;
  textOutlineColor: string;
  textGlowEnabled?: boolean;
  textGlowBlur?: number;
  textGlowColor?: string;
}

export interface ChatAvatarAndMetaConfig {
  showAvatar: boolean;
  avatarSize: number;
  avatarShape: AvatarShape;
  avatarBorderWidth: number;
  avatarBorderColor: string;
  showBadges: boolean;
  badgeSize: number;
  badgeGap?: number;
  badgeGlow?: boolean;
  emoteAnimation?: EmoteAnimation;
  showTimestamp: boolean;
  timestampColor: string;
  timestampSize: number;
}

export interface ChatRolesConfig {
  regular: RoleStyleConfig;
  member: RoleStyleConfig;
  moderator: RoleStyleConfig;
  owner: RoleStyleConfig;
}

export interface ChatEventsConfig {
  superChat: SpecialEventConfig;
  superSticker: SpecialEventConfig;
  membership: SpecialEventConfig;
  gift: SpecialEventConfig;
}

export interface ChatAnimationConfig {
  entrance: EntranceStyle;
  durationMs: number;
  easing?: AnimationEasing;
  autoHideEnabled: boolean;
  exitStyle?: ExitStyle;
  autoHideDelaySec: number;
  autoHideFadeMs: number;
}

export type CardComposerElementId =
  | 'avatar'
  | 'author'
  | 'badges'
  | 'timestamp'
  | 'message'
  | 'amount'
  | 'sticker'
  | 'subtext'
  | 'giftText'
  | 'giftIcon';

export interface CardComposerMediaStyle {
  shape?: CardComposerMediaShape;
  ringWidth?: number;
  ringColor?: string;
  glowEnabled?: boolean;
  glowColor?: string;
}

export interface CardComposerElementBoxStyle {
  enabled: boolean;
  bgColor: string;
  bgOpacity: number;
  useGradient?: boolean;
  gradientColor2?: string;
  gradientAngle?: number;
  pattern?: CardComposerPatternPreset;
  paddingX: number;
  paddingY: number;
  borderWidth: number;
  borderStyle?: CardComposerBorderStyle;
  borderColor: string;
  accentLeftWidth?: number;
  accentLeftColor?: string;
  accentRightWidth?: number;
  accentRightColor?: string;
  borderRadius: number;
  borderRadiusStyle?: CardComposerCornerStyle;
  borderRadiusCorners?: { tl: number; tr: number; br: number; bl: number };
  shadowPreset?: CardComposerShadowPreset;
  shadowColor?: string;
  backdropBlur?: number;
}

export interface CardComposerElementConfig {
  mode: CardComposerMode;
  anchorX: CardComposerAnchorX;
  anchorY: CardComposerAnchorY;
  /** Optional sibling element ID to dynamically attach to via CSS Anchor Positioning (undefined = Card) */
  attachTo?: CardComposerElementId;
  attachSide?: CardComposerAttachSide;
  attachAlign?: CardComposerAttachAlign;
  attachGap?: number;
  x: number;
  y: number;
  rotate: number;
  scale: number;
  skewX: number;
  skewY: number;
  zIndex: number;
  opacity?: number;
  motion?: CardComposerMotionPreset;
  entranceDelayMs?: number;
  textAlign?: CardComposerTextAlign;
  textColor?: string;
  textGradient?: boolean;
  textGradientColor2?: string;
  textGradientAngle?: number;
  textOutlineWidth?: number;
  textOutlineColor?: string;
  textGlowEnabled?: boolean;
  textGlowColor?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  letterSpacing?: number;
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  italic?: boolean;
  uppercase?: boolean;
  prefix?: string;
  suffix?: string;
  box?: CardComposerElementBoxStyle;
  media?: CardComposerMediaStyle;
}

export interface CardComposerCardConfig {
  cardWidth?: number;
  cardMinHeight?: number;
  headerMinHeight?: number;
  allowOverflow?: boolean;
  elements: Partial<Record<CardComposerElementId, CardComposerElementConfig>>;
}

export type CardComposerConfig = Partial<
  Record<PreviewMessageKind, CardComposerCardConfig>
>;

export interface ChatThemeConfig {
  version: 1;
  layout: ChatLayoutConfig;
  typography: ChatTypographyConfig;
  avatarAndMeta: ChatAvatarAndMetaConfig;
  roles: ChatRolesConfig;
  events: ChatEventsConfig;
  animation: ChatAnimationConfig;
  cardComposer?: CardComposerConfig;
  customCss: string;
}

export interface PresetDefinition {
  id:
    | 'youtube-default'
    | 'cozy-talk'
    | 'risograph-zine'
    | 'crt-terminal'
    | 'cyber-ticker'
    | 'manga-panel'
    | 'matcha-bento'
    | 'synth-cassette'
    | 'receipt-tape'
    | 'frosted-studio'
    | 'carbon-apex'
    | 'gilded-grimoire'
    | 'y2k-aqua';
  nameKey: string;
  descriptionKey: string;
  previewColors: {
    bg: string;
    card: string;
    accent: string;
    text: string;
  };
  config: ChatThemeConfig;
}

export interface SavedPreset {
  id: string;
  name: string;
  updatedAt: string;
  source?: 'imported';
  config: ChatThemeConfig;
}
