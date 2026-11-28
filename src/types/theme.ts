export type Locale = 'en' | 'id';
export type EditorTheme = 'dark' | 'light';
export type PreviewBackdrop = 'checkerboard' | 'gameplay-dark' | 'light' | 'custom' | 'image';

export interface ViewportSize {
  width: number;
  height: number;
  preset: 'full-height' | 'half-height' | 'horizontal-half' | 'horizontal-full' | 'custom';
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
}

export interface SpecialEventConfig {
  show: boolean;
  borderRadius: number;
  scale: number;
  useCustomBg: boolean;
  customBgColor: string;
  customTextColor: string;
  shimmer?: boolean;
}

export interface ChatLayoutConfig {
  alignment: 'left' | 'right';
  messageLayout: 'inline' | 'stacked' | 'horizontal';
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
  cardImageEnabled?: boolean;
  cardImageMode?: 'fill' | 'frame';
  cardImageUrl?: string;
  cardImageSlice?: number;
  cardImageBorderWidth?: number;
  backdropBlur: number;
  borderWidth: number;
  borderColor: string;
  borderStyle: 'solid' | 'dashed' | 'dotted';
  accentBorderLeftWidth: number;
  accentBorderLeftColor: string;
  borderRadius: number;
  shadowPreset: 'none' | 'soft' | 'hard' | 'neon';
  shadowColor: string;
  edgeFadeEnabled?: boolean;
  edgeFadeSize?: number;
  hideHeader: boolean;
  hideInput: boolean;
  hideTicker: boolean;
  hidePinned: boolean;
  hideSystemMessages?: boolean;
}

export interface ChatTypographyConfig {
  fontSource: 'google' | 'custom';
  fontFamily: string;
  useSeparateAuthorFont?: boolean;
  authorFontSource?: 'google' | 'custom';
  authorFontFamily?: string;
  authorSize: number;
  authorWeight: number;
  messageSize: number;
  messageWeight: number;
  emoteSize?: number;
  lineHeight: number;
  messageColor: string;
  textOutlineWidth: number;
  textOutlineColor: string;
}

export interface ChatAvatarAndMetaConfig {
  showAvatar: boolean;
  avatarSize: number;
  avatarShape: 'circle' | 'rounded' | 'square';
  avatarBorderWidth: number;
  avatarBorderColor: string;
  showBadges: boolean;
  badgeSize: number;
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
  entrance:
    | 'none'
    | 'fade'
    | 'slide-up'
    | 'slide-down'
    | 'slide-left'
    | 'slide-right'
    | 'pop'
    | 'zoom-in'
    | 'zoom-out'
    | 'blur-in'
    | 'flip-x'
    | 'wipe-right';
  durationMs: number;
  autoHideEnabled: boolean;
  exitStyle?:
    | 'fade'
    | 'slide-up'
    | 'slide-down'
    | 'slide-left'
    | 'slide-right'
    | 'zoom-out'
    | 'blur-out'
    | 'flip-x'
    | 'wipe-left';
  autoHideDelaySec: number;
  autoHideFadeMs: number;
}

export interface ChatThemeConfig {
  version: 1;
  layout: ChatLayoutConfig;
  typography: ChatTypographyConfig;
  avatarAndMeta: ChatAvatarAndMetaConfig;
  roles: ChatRolesConfig;
  events: ChatEventsConfig;
  animation: ChatAnimationConfig;
  customCss: string;
}

export interface PresetDefinition {
  id:
    | 'clean-transparent'
    | 'soft-bubble'
    | 'neon-cyber'
    | 'glassmorphism'
    | 'paper-sticker'
    | 'minimalist-accent'
    | 'retro-terminal'
    | 'sakura-kawaii'
    | 'esports-hud'
    | 'cozy-cafe'
    | 'velvet-dusk'
    | 'ticker-bar';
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
  config: ChatThemeConfig;
}
