import { buildGoogleFontImportUrl } from '../data/fonts';
import { sanitizeCssImageUrl } from '../lib/imageCodec';
import type { ChatThemeConfig, RoleStyleConfig, SpecialEventConfig } from '../types/theme';

export function hexToRgba(hex: string, opacity: number): string {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(opacity) ? opacity : 100));
  const clean = hex.trim().replace(/^#/, '');
  let r = 0;
  let g = 0;
  let b = 0;

  if (clean.length === 3 && /^[0-9a-fA-F]{3}$/.test(clean)) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (clean.length === 6 && /^[0-9a-fA-F]{6}$/.test(clean)) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  }

  const alpha = Number((clamped / 100).toFixed(3));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function sanitizeFontFamily(raw: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9 _-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'Inter';
}

export function buildTextOutlineShadow(widthPx: number, color: string): string {
  const w = Math.max(0, Math.min(8, Number.isFinite(widthPx) ? widthPx : 0));
  if (w === 0) {
    return 'none';
  }
  const c = color || '#000000';
  const diag = w >= 1 ? Math.max(1, Math.round(w * 0.75)) : Number((w * 0.75).toFixed(2));
  return [
    `${w}px 0 0 ${c}`,
    `-${w}px 0 0 ${c}`,
    `0 ${w}px 0 ${c}`,
    `0 -${w}px 0 ${c}`,
    `${diag}px ${diag}px 0 ${c}`,
    `-${diag}px ${diag}px 0 ${c}`,
    `${diag}px -${diag}px 0 ${c}`,
    `-${diag}px -${diag}px 0 ${c}`,
  ].join(', ');
}

function buildBoxShadow(
  preset: ChatThemeConfig['layout']['shadowPreset'],
  color: string
): string {
  switch (preset) {
    case 'soft':
      return `0 6px 18px ${hexToRgba(color, 35)}`;
    case 'hard':
      return `4px 4px 0 ${color}`;
    case 'neon':
      return `0 0 12px ${hexToRgba(color, 55)}, inset 0 0 8px ${hexToRgba(color, 20)}`;
    case 'none':
    default:
      return 'none';
  }
}

function avatarBorderRadius(shape: ChatThemeConfig['avatarAndMeta']['avatarShape']): string {
  switch (shape) {
    case 'circle':
      return '50%';
    case 'rounded':
      return '6px';
    case 'square':
      return '0px';
  }
}

function sanitizeCssString(raw: string): string {
  return raw.replace(/["'\\\r\n]/g, '').trim().slice(0, 12);
}

function buildRoleCss(
  selector: string,
  role: RoleStyleConfig,
  baseMsgSelector: string,
  cardSelector: string,
  cardBgOpacity: number,
  hasAccentLeft: boolean
): string {
  const lines: string[] = [];
  lines.push(`${selector} {`);
  lines.push(`  color: ${role.authorColor} !important;`);
  if (role.usePill) {
    lines.push(`  display: inline-flex !important;`);
    lines.push(`  align-items: center !important;`);
    lines.push(`  background-color: ${role.pillBgColor} !important;`);
    lines.push(`  padding: 2px 8px !important;`);
    lines.push(`  border-radius: 999px !important;`);
  } else {
    lines.push(`  background-color: transparent !important;`);
    lines.push(`  padding: 0 !important;`);
    lines.push(`  border-radius: 0 !important;`);
  }
  lines.push(`}`);

  const safeTag = role.tagText ? sanitizeCssString(role.tagText) : '';
  if (safeTag) {
    lines.push(`${selector}::before {`);
    lines.push(`  content: "${safeTag}" !important;`);
    lines.push(`  display: inline-flex !important;`);
    lines.push(`  align-items: center !important;`);
    lines.push(`  margin-right: 5px !important;`);
    lines.push(`  padding: 1px 5px !important;`);
    lines.push(`  font-size: 0.72em !important;`);
    lines.push(`  font-weight: 800 !important;`);
    lines.push(`  letter-spacing: 0.04em !important;`);
    lines.push(`  line-height: 1.2 !important;`);
    lines.push(`  background-color: ${role.usePill ? 'rgba(0, 0, 0, 0.22)' : role.pillBgColor} !important;`);
    lines.push(`  color: ${role.authorColor} !important;`);
    lines.push(`  border-radius: 3px !important;`);
    lines.push(`}`);
  }

  if (role.useMessageOverride) {
    lines.push(`${baseMsgSelector} {`);
    lines.push(`  color: ${role.messageColorOverride} !important;`);
    lines.push(`}`);
  }

  if (role.useCardHighlight) {
    const bgHex = role.cardBgColor ?? '#181A1F';
    const borderHex = role.cardBorderColor ?? '#34D399';
    lines.push(`${cardSelector} {`);
    lines.push(`  background-color: ${hexToRgba(bgHex, Math.max(cardBgOpacity, 88))} !important;`);
    lines.push(`  border-color: ${borderHex} !important;`);
    if (hasAccentLeft) {
      lines.push(`  border-left-color: ${borderHex} !important;`);
    }
    lines.push(`}`);
  }

  return lines.join('\n');
}

function buildSpecialEventCss(
  tag: string,
  cfg: SpecialEventConfig,
  layout: ChatThemeConfig['layout']
): string {
  if (!cfg.show) {
    return `${tag} {\n  display: none !important;\n}`;
  }
  const isHorizontal = layout.messageLayout === 'horizontal';
  const lines: string[] = [];
  lines.push(`${tag} {`);
  lines.push(`  display: ${isHorizontal ? 'inline-flex' : 'block'} !important;`);
  lines.push(`  align-items: center !important;`);
  lines.push(`  flex-shrink: 0 !important;`);
  lines.push(`  margin: 0 !important;`);
  lines.push(`  padding: 0 !important;`);
  lines.push(`  max-width: ${isHorizontal ? 'none' : `${layout.maxWidth}%`} !important;`);
  lines.push(`  width: ${isHorizontal ? 'fit-content' : '100%'} !important;`);
  lines.push(`  border-radius: ${cfg.borderRadius}px !important;`);
  if (isHorizontal) {
    lines.push(`  white-space: nowrap !important;`);
  }
  if (cfg.scale !== 1) {
    lines.push(`  transform: scale(${cfg.scale}) !important;`);
    lines.push(`  transform-origin: left center !important;`);
  }
  lines.push(`  box-sizing: border-box !important;`);
  lines.push(`  overflow: hidden !important;`);
  lines.push(`}`);

  lines.push(`${tag} #card {`);
  lines.push(`  margin: 0 !important;`);
  if (isHorizontal) {
    lines.push(`  display: inline-flex !important;`);
    lines.push(`  flex-direction: row !important;`);
    lines.push(`  align-items: center !important;`);
    lines.push(`  width: fit-content !important;`);
  }
  lines.push(`}`);

  if (cfg.useCustomBg) {
    lines.push(`${tag} #card,`);
    lines.push(`${tag} #header,`);
    lines.push(`${tag} #content {`);
    lines.push(`  background-color: ${cfg.customBgColor} !important;`);
    lines.push(`  color: ${cfg.customTextColor} !important;`);
    lines.push(`}`);
  }

  if (cfg.shimmer) {
    lines.push(`${tag} {`);
    lines.push(`  position: relative !important;`);
    lines.push(`}`);
    lines.push(`${tag}::after {`);
    lines.push(`  content: "" !important;`);
    lines.push(`  position: absolute !important;`);
    lines.push(`  inset: 0 !important;`);
    lines.push(`  background: linear-gradient(110deg, transparent 20%, rgba(255, 255, 255, 0.24) 48%, transparent 76%) !important;`);
    lines.push(`  transform: translateX(-120%) !important;`);
    lines.push(`  animation: chatcraft-shimmer 3.2s ease-in-out infinite !important;`);
    lines.push(`  pointer-events: none !important;`);
    lines.push(`}`);
  }
  return lines.join('\n');
}

function buildGiftCss(
  cfg: SpecialEventConfig,
  layout: ChatThemeConfig['layout'],
  typography: ChatThemeConfig['typography'],
  fontFamily: string
): string {
  if (!cfg.show) {
    return `yt-gift-message-view-model,\n#gift-message-v2 {\n  display: none !important;\n}`;
  }
  const isHorizontal = layout.messageLayout === 'horizontal';
  const bg = cfg.useCustomBg
    ? cfg.customBgColor
    : hexToRgba(layout.containerBgColor, Math.max(layout.containerBgOpacity, 75));
  const giftGradient =
    !cfg.useCustomBg && layout.useGradientBg
      ? `linear-gradient(${layout.gradientAngle ?? 135}deg, ${hexToRgba(layout.containerBgColor, Math.max(layout.containerBgOpacity, 75))}, ${hexToRgba(layout.gradientColor2 ?? '#132A27', Math.max(layout.containerBgOpacity, 75))})`
      : null;
  const textColor = cfg.useCustomBg ? cfg.customTextColor : typography.messageColor;
  const borderRule =
    layout.borderWidth > 0
      ? `${layout.borderWidth}px ${layout.borderStyle} ${layout.borderColor}`
      : 'none';
  const boxShadow = buildBoxShadow(layout.shadowPreset, layout.shadowColor);

  const lines: string[] = [];
  lines.push(`yt-gift-message-view-model {`);
  lines.push(`  display: ${isHorizontal ? 'inline-flex' : 'flex'} !important;`);
  lines.push(`  align-items: center !important;`);
  lines.push(`  flex-shrink: 0 !important;`);
  lines.push(`  margin: 0 !important;`);
  lines.push(`  padding: 0 !important;`);
  lines.push(`  max-width: ${isHorizontal ? 'none' : `${layout.maxWidth}%`} !important;`);
  lines.push(`  width: fit-content !important;`);
  if (isHorizontal) {
    lines.push(`  white-space: nowrap !important;`);
  }
  if (cfg.scale !== 1) {
    lines.push(`  transform: scale(${cfg.scale}) !important;`);
    lines.push(`  transform-origin: left center !important;`);
  }
  lines.push(`  box-sizing: border-box !important;`);
  lines.push(`}`);

  lines.push(`yt-gift-message-view-model > * {`);
  lines.push(`  margin: 0 !important;`);
  lines.push(`}`);

  lines.push(`yt-gift-message-view-model #gift-message-v2,`);
  lines.push(`#gift-message-v2 {`);
  lines.push(`  display: inline-flex !important;`);
  lines.push(`  align-items: center !important;`);
  lines.push(`  gap: 8px !important;`);
  lines.push(`  width: fit-content !important;`);
  lines.push(`  max-width: 100% !important;`);
  lines.push(`  margin: 0 !important;`);
  lines.push(`  background-color: ${bg} !important;`);
  if (giftGradient) {
    lines.push(`  background-image: ${giftGradient} !important;`);
  }
  lines.push(`  color: ${textColor} !important;`);
  lines.push(`  border: ${borderRule} !important;`);
  lines.push(`  border-radius: ${cfg.borderRadius}px !important;`);
  lines.push(`  box-shadow: ${boxShadow} !important;`);
  lines.push(`  padding: ${layout.paddingY}px ${layout.paddingX}px !important;`);
  lines.push(`  font-size: ${typography.messageSize}px !important;`);
  lines.push(`  font-weight: ${typography.messageWeight} !important;`);
  lines.push(`  line-height: ${typography.lineHeight} !important;`);
  if (isHorizontal) {
    lines.push(`  white-space: nowrap !important;`);
  }
  lines.push(`  box-sizing: border-box !important;`);
  lines.push(`}`);

  lines.push(`yt-gift-message-view-model #gift-message-v2 > *,`);
  lines.push(`#gift-message-v2 > * {`);
  lines.push(`  margin: 0 !important;`);
  lines.push(`}`);

  lines.push(`yt-gift-message-view-model #gift-message-v2 *,`);
  lines.push(`#gift-message-v2 * {`);
  lines.push(`  font-family: '${fontFamily}', 'Inter', system-ui, sans-serif !important;`);
  lines.push(`  font-size: ${typography.messageSize}px !important;`);
  lines.push(`  line-height: ${typography.lineHeight} !important;`);
  if (cfg.useCustomBg) {
    lines.push(`  color: ${textColor} !important;`);
  }
  lines.push(`}`);
  if (cfg.shimmer) {
    lines.push(`yt-gift-message-view-model #gift-message-v2,`);
    lines.push(`#gift-message-v2 {`);
    lines.push(`  position: relative !important;`);
    lines.push(`  overflow: hidden !important;`);
    lines.push(`}`);
    lines.push(`yt-gift-message-view-model #gift-message-v2::after,`);
    lines.push(`#gift-message-v2::after {`);
    lines.push(`  content: "" !important;`);
    lines.push(`  position: absolute !important;`);
    lines.push(`  inset: 0 !important;`);
    lines.push(`  background: linear-gradient(110deg, transparent 20%, rgba(255, 255, 255, 0.24) 48%, transparent 76%) !important;`);
    lines.push(`  transform: translateX(-120%) !important;`);
    lines.push(`  animation: chatcraft-shimmer 3.2s ease-in-out infinite !important;`);
    lines.push(`  pointer-events: none !important;`);
    lines.push(`}`);
  }
  return lines.join('\n');
}

function buildExitKeyframes(exitStyle: NonNullable<ChatThemeConfig['animation']['exitStyle']>): string {
  switch (exitStyle) {
    case 'slide-up':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateY(0); }\n  to { opacity: 0; transform: translateY(-16px); }\n}`;
    case 'slide-down':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateY(0); }\n  to { opacity: 0; transform: translateY(16px); }\n}`;
    case 'slide-left':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateX(0); }\n  to { opacity: 0; transform: translateX(-28px); }\n}`;
    case 'slide-right':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateX(0); }\n  to { opacity: 0; transform: translateX(28px); }\n}`;
    case 'zoom-out':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: scale(1); }\n  to { opacity: 0; transform: scale(0.75); }\n}`;
    case 'blur-out':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; filter: blur(0); transform: translateY(0); }\n  to { opacity: 0; filter: blur(8px); transform: translateY(-4px); }\n}`;
    case 'flip-x':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: perspective(420px) rotateX(0deg); transform-origin: bottom center; }\n  to { opacity: 0; transform: perspective(420px) rotateX(55deg); transform-origin: bottom center; }\n}`;
    case 'wipe-left':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; clip-path: inset(0 0 0 0); }\n  to { opacity: 0.2; clip-path: inset(0 100% 0 0); }\n}`;
    case 'fade':
    default:
      return `@keyframes chatcraft-out {\n  from { opacity: 1; }\n  to { opacity: 0; }\n}`;
  }
}

function buildEntranceKeyframes(entrance: ChatThemeConfig['animation']['entrance']): string {
  switch (entrance) {
    case 'fade':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; }\n  to { opacity: 1; }\n}`;
    case 'slide-up':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: translateY(16px); }\n  to { opacity: 1; transform: translateY(0); }\n}`;
    case 'slide-down':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: translateY(-16px); }\n  to { opacity: 1; transform: translateY(0); }\n}`;
    case 'slide-left':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: translateX(28px); }\n  to { opacity: 1; transform: translateX(0); }\n}`;
    case 'slide-right':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: translateX(-28px); }\n  to { opacity: 1; transform: translateX(0); }\n}`;
    case 'pop':
      return `@keyframes chatcraft-in {\n  0% { opacity: 0; transform: scale(0.84); }\n  68% { opacity: 1; transform: scale(1.04); }\n  100% { opacity: 1; transform: scale(1); }\n}`;
    case 'zoom-in':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: scale(0.72); }\n  to { opacity: 1; transform: scale(1); }\n}`;
    case 'zoom-out':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: scale(1.16); }\n  to { opacity: 1; transform: scale(1); }\n}`;
    case 'blur-in':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; filter: blur(8px); transform: translateY(4px); }\n  to { opacity: 1; filter: blur(0); transform: translateY(0); }\n}`;
    case 'flip-x':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: perspective(420px) rotateX(-55deg); transform-origin: top center; }\n  to { opacity: 1; transform: perspective(420px) rotateX(0deg); transform-origin: top center; }\n}`;
    case 'wipe-right':
      return `@keyframes chatcraft-in {\n  from { opacity: 0.4; clip-path: inset(0 100% 0 0); }\n  to { opacity: 1; clip-path: inset(0 0 0 0); }\n}`;
    case 'none':
    default:
      return '';
  }
}

function getEntranceEasing(entrance: ChatThemeConfig['animation']['entrance']): string {
  switch (entrance) {
    case 'pop':
      return 'cubic-bezier(0.22, 1, 0.36, 1)';
    case 'slide-up':
    case 'slide-down':
    case 'slide-left':
    case 'slide-right':
    case 'zoom-in':
    case 'zoom-out':
    case 'flip-x':
    case 'wipe-right':
      return 'cubic-bezier(0.16, 1, 0.3, 1)';
    default:
      return 'ease-out';
  }
}

export function generateYouTubeChatCss(config: ChatThemeConfig): string {
  const { layout, typography, avatarAndMeta, roles, events, animation, customCss } = config;
  const safeFont = sanitizeFontFamily(typography.fontFamily);
  const useSeparateAuthorFont = Boolean(typography.useSeparateAuthorFont && typography.authorFontFamily?.trim());
  const safeAuthorFont = useSeparateAuthorFont
    ? sanitizeFontFamily(typography.authorFontFamily ?? typography.fontFamily)
    : safeFont;
  const parts: string[] = [];

  if (typography.fontSource === 'google') {
    parts.push(`@import url('${buildGoogleFontImportUrl(safeFont)}');`);
  }
  if (
    useSeparateAuthorFont &&
    (typography.authorFontSource ?? 'google') === 'google' &&
    safeAuthorFont.toLowerCase() !== safeFont.toLowerCase()
  ) {
    parts.push(`@import url('${buildGoogleFontImportUrl(safeAuthorFont)}');`);
  }

  parts.push(`/* Generated by ChatCraft — YouTube Live Chat OBS CSS */`);

  const hideSelectors: string[] = [];
  if (layout.hideHeader) {
    hideSelectors.push('yt-live-chat-header-renderer');
  }
  if (layout.hideInput) {
    hideSelectors.push('#input-panel', 'yt-live-chat-message-input-renderer');
  }
  if (layout.hideTicker) {
    hideSelectors.push('yt-live-chat-ticker-renderer');
  }
  if (layout.hidePinned) {
    hideSelectors.push('#pinned-message', 'yt-live-chat-banner-manager', 'yt-live-chat-banner-renderer');
  }
  if (layout.hideSystemMessages !== false) {
    hideSelectors.push(
      'yt-live-chat-viewer-engagement-message-renderer',
      'yt-live-chat-mode-change-message-renderer'
    );
  }

  const isHorizontal = layout.messageLayout === 'horizontal';

  parts.push(`
html,
body,
yt-live-chat-app,
yt-live-chat-renderer,
yt-live-chat-renderer #chat,
yt-live-chat-item-list-renderer,
yt-live-chat-item-list-renderer #item-scroller,
yt-live-chat-item-list-renderer #contents,
yt-live-chat-item-list-renderer #items {
  background: transparent !important;
  background-color: transparent !important;
  scrollbar-width: none !important;
}

html,
body,
yt-live-chat-app,
yt-live-chat-renderer,
yt-live-chat-item-list-renderer,
yt-live-chat-item-list-renderer #item-scroller,
yt-live-chat-item-list-renderer #contents {
  overflow: hidden !important;
}

html,
body,
yt-live-chat-renderer,
yt-live-chat-text-message-renderer,
yt-live-chat-author-chip,
yt-live-chat-author-chip #author-name,
yt-live-chat-text-message-renderer #message,
yt-live-chat-text-message-renderer #timestamp,
yt-live-chat-paid-message-renderer,
yt-live-chat-paid-sticker-renderer,
yt-live-chat-membership-item-renderer,
yt-live-chat-sponsorships-gift-purchase-announcement-renderer,
yt-live-chat-sponsorships-gift-redemption-announcement-renderer,
yt-gift-message-view-model {
  font-family: '${safeFont}', 'Inter', system-ui, sans-serif !important;
  -webkit-font-smoothing: antialiased !important;
  text-rendering: optimizeLegibility !important;
}

*::-webkit-scrollbar,
::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}

yt-live-chat-item-list-renderer #items {
  display: flex !important;
  flex-direction: ${isHorizontal ? 'row' : 'column'} !important;
  ${isHorizontal ? 'flex-wrap: nowrap !important;\n  justify-content: flex-end !important;\n  ' : ''}align-items: ${isHorizontal ? 'center' : layout.alignment === 'right' ? 'flex-end' : 'flex-start'} !important;
  gap: ${layout.messageGap}px !important;
  padding: 10px !important;
  box-sizing: border-box !important;
  overflow: visible !important;
}

yt-live-chat-item-list-renderer #items > * {
  margin: 0 !important;
}

yt-live-chat-item-list-renderer #items > [hidden],
yt-live-chat-item-list-renderer #items > :empty,
yt-live-chat-text-message-renderer #menu,
yt-live-chat-text-message-renderer #inline-action-button-container,
yt-live-chat-text-message-renderer #deleted-state,
yt-live-chat-text-message-renderer #show-original,
yt-live-chat-text-message-renderer #before-content-buttons,
yt-live-chat-author-chip #prepend-chat-badges:empty,
yt-live-chat-author-chip #chat-badges:empty {
  display: none !important;
}`.trim());

  if (hideSelectors.length > 0) {
    parts.push(`${hideSelectors.join(',\n')} {\n  display: none !important;\n}`);
  }

  if (layout.edgeFadeEnabled && (layout.edgeFadeSize ?? 0) > 0) {
    const fadePct = Math.max(2, Math.min(45, layout.edgeFadeSize ?? 18));
    const dir = isHorizontal ? 'to right' : 'to bottom';
    const maskVal = `linear-gradient(${dir}, transparent 0%, #000 ${fadePct}%, #000 100%)`;
    parts.push(`yt-live-chat-item-list-renderer {
  -webkit-mask-image: ${maskVal} !important;
  mask-image: ${maskVal} !important;
}`);
  }

  const containerBg = hexToRgba(layout.containerBgColor, layout.containerBgOpacity);
  const safeCardImageUrl = layout.cardImageEnabled ? sanitizeCssImageUrl(layout.cardImageUrl) : '';
  const cardImageMode = layout.cardImageMode ?? 'fill';
  const hasImageFill = Boolean(safeCardImageUrl && cardImageMode === 'fill');
  const hasImageFrame = Boolean(safeCardImageUrl && cardImageMode === 'frame');

  const containerGradient = layout.useGradientBg
    ? `linear-gradient(${layout.gradientAngle ?? 135}deg, ${containerBg}, ${hexToRgba(layout.gradientColor2 ?? '#132A27', layout.containerBgOpacity)})`
    : null;
  const borderRule =
    layout.borderWidth > 0
      ? `${layout.borderWidth}px ${layout.borderStyle} ${layout.borderColor}`
      : 'none';
  const boxShadow = buildBoxShadow(layout.shadowPreset, layout.shadowColor);

  const itemRules: string[] = [
    `  display: flex !important;`,
    `  align-items: ${layout.messageLayout === 'stacked' ? 'flex-start' : 'center'} !important;`,
    `  max-width: ${isHorizontal ? 'none' : `${layout.maxWidth}%`} !important;`,
    `  width: fit-content !important;`,
    ...(isHorizontal ? [`  flex-shrink: 0 !important;`, `  white-space: nowrap !important;`] : []),
    `  margin: 0 !important;`,
    `  padding: ${layout.paddingY}px ${layout.paddingX}px !important;`,
    `  background-color: ${containerBg} !important;`,
    ...(hasImageFill
      ? [
          `  background-image: linear-gradient(${containerBg}, ${containerBg}), url("${safeCardImageUrl}") !important;`,
          `  background-size: cover !important;`,
          `  background-position: center !important;`,
          `  background-repeat: no-repeat !important;`,
        ]
      : containerGradient
        ? [`  background-image: ${containerGradient} !important;`]
        : []),
    ...(hasImageFrame
      ? [
          `  border-style: solid !important;`,
          `  border-width: ${Math.max(4, Math.min(48, layout.cardImageBorderWidth ?? 14))}px !important;`,
          `  border-color: transparent !important;`,
          `  border-image-source: url("${safeCardImageUrl}") !important;`,
          `  border-image-slice: ${Math.max(4, Math.min(96, layout.cardImageSlice ?? 24))} fill !important;`,
          `  border-image-repeat: stretch !important;`,
        ]
      : [`  border: ${borderRule} !important;`]),
    `  border-radius: ${layout.borderRadius}px !important;`,
    `  box-shadow: ${boxShadow} !important;`,
    `  box-sizing: border-box !important;`,
    `  overflow: visible !important;`,
  ];

  if (layout.accentBorderLeftWidth > 0 && !hasImageFrame) {
    itemRules.push(
      `  border-left: ${layout.accentBorderLeftWidth}px solid ${layout.accentBorderLeftColor} !important;`
    );
  }
  if (layout.backdropBlur > 0) {
    itemRules.push(`  backdrop-filter: blur(${layout.backdropBlur}px) !important;`);
    itemRules.push(`  -webkit-backdrop-filter: blur(${layout.backdropBlur}px) !important;`);
  }

  const animDecls: string[] = [];
  if (animation.entrance !== 'none') {
    const easing = getEntranceEasing(animation.entrance);
    animDecls.push(`chatcraft-in ${animation.durationMs}ms ${easing} both`);
  }
  if (animation.autoHideEnabled) {
    animDecls.push(
      `chatcraft-out ${animation.autoHideFadeMs}ms ease-out ${animation.autoHideDelaySec}s forwards`
    );
  }
  parts.push(`yt-live-chat-text-message-renderer {\n${itemRules.join('\n')}\n}`);

  if (layout.bubbleTail && !isHorizontal && !hasImageFrame) {
    const isRight = layout.alignment === 'right';
    const tailColor = layout.accentBorderLeftWidth > 0 && !isRight ? layout.accentBorderLeftColor : containerBg;
    parts.push(`yt-live-chat-text-message-renderer {
  position: relative !important;
  margin-${isRight ? 'right' : 'left'}: 8px !important;
}

yt-live-chat-text-message-renderer::before {
  content: "" !important;
  position: absolute !important;
  top: 12px !important;
  ${isRight ? 'right: -7px !important;' : 'left: -7px !important;'}
  width: 0 !important;
  height: 0 !important;
  border-top: 6px solid transparent !important;
  border-bottom: 6px solid transparent !important;
  ${isRight ? `border-left: 7px solid ${tailColor} !important;` : `border-right: 7px solid ${tailColor} !important;`}
}`);
  }

  if (layout.zebraRows) {
    parts.push(`yt-live-chat-text-message-renderer:nth-child(even) {
  box-shadow: inset 0 0 0 999px rgba(255, 255, 255, 0.045), ${boxShadow} !important;
}`);
  }

  if (animDecls.length > 0) {
    parts.push(`yt-live-chat-text-message-renderer,
yt-live-chat-paid-message-renderer,
yt-live-chat-paid-sticker-renderer,
yt-live-chat-membership-item-renderer,
yt-gift-message-view-model {
  animation: ${animDecls.join(', ')} !important;
}`);
  }

  if (layout.messageLayout === 'stacked') {
    parts.push(`yt-live-chat-text-message-renderer #content {
  display: block !important;
  font-size: 0 !important;
  line-height: 0 !important;
  min-width: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
}`);
  } else {
    parts.push(`yt-live-chat-text-message-renderer #content {
  display: inline !important;
  min-width: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
}`);
  }

  const textShadow = buildTextOutlineShadow(typography.textOutlineWidth, typography.textOutlineColor);

  parts.push(`yt-live-chat-author-chip {
  display: inline-flex !important;
  align-items: center !important;
  vertical-align: middle !important;
  gap: 5px !important;
  margin: ${layout.messageLayout === 'stacked' ? '0 0 4px 0' : '0 6px 0 0'} !important;
  padding: 0 !important;
  line-height: 1.2 !important;
}

yt-live-chat-author-chip #author-name {
  ${useSeparateAuthorFont ? `font-family: '${safeAuthorFont}', 'Inter', system-ui, sans-serif !important;\n  ` : ''}font-size: ${typography.authorSize}px !important;
  font-weight: ${typography.authorWeight} !important;
  line-height: 1.25 !important;
  text-shadow: ${textShadow} !important;
  margin: 0 !important;
}

yt-live-chat-text-message-renderer #message {
  display: ${!isHorizontal && (layout.maxMessageLines ?? 0) > 0 ? '-webkit-box' : layout.messageLayout === 'stacked' ? 'block' : 'inline'} !important;
  ${!isHorizontal && (layout.maxMessageLines ?? 0) > 0 ? `-webkit-line-clamp: ${layout.maxMessageLines} !important;\n  -webkit-box-orient: vertical !important;\n  overflow: hidden !important;\n  ` : ''}font-size: ${typography.messageSize}px !important;
  font-weight: ${typography.messageWeight} !important;
  line-height: ${typography.lineHeight} !important;
  color: ${typography.messageColor} !important;
  text-shadow: ${textShadow} !important;
  word-break: break-word !important;
  margin: 0 !important;
  padding: 0 !important;
}

yt-live-chat-text-message-renderer #message img.emoji,
yt-live-chat-text-message-renderer #message .cc-emote {
  width: ${typography.emoteSize ?? 20}px !important;
  height: ${typography.emoteSize ?? 20}px !important;
  vertical-align: middle !important;
}`);

  const avatarLines: string[] = [];
  if (!avatarAndMeta.showAvatar) {
    avatarLines.push(`yt-live-chat-text-message-renderer #author-photo {\n  display: none !important;\n}`);
  } else {
    avatarLines.push(`yt-live-chat-text-message-renderer #author-photo {
  display: block !important;
  width: ${avatarAndMeta.avatarSize}px !important;
  height: ${avatarAndMeta.avatarSize}px !important;
  min-width: ${avatarAndMeta.avatarSize}px !important;
  min-height: ${avatarAndMeta.avatarSize}px !important;
  border-radius: ${avatarBorderRadius(avatarAndMeta.avatarShape)} !important;
  margin: 0 8px 0 0 !important;
  padding: 0 !important;
  flex-shrink: 0 !important;
  overflow: hidden !important;
  background: transparent !important;
  border: ${avatarAndMeta.avatarBorderWidth > 0 ? `${avatarAndMeta.avatarBorderWidth}px solid ${avatarAndMeta.avatarBorderColor}` : 'none'} !important;
  box-sizing: border-box !important;
}

yt-live-chat-text-message-renderer #author-photo img {
  width: 100% !important;
  height: 100% !important;
  display: block !important;
  object-fit: cover !important;
  border-radius: inherit !important;
}`);
  }

  if (!avatarAndMeta.showBadges) {
    avatarLines.push(`yt-live-chat-author-chip #chat-badges {\n  display: none !important;\n}`);
  } else {
    avatarLines.push(`yt-live-chat-author-chip #chat-badges {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
  margin: 0 !important;
}

yt-live-chat-author-chip #chat-badges yt-live-chat-author-badge-renderer {
  margin: 0 !important;
}

yt-live-chat-author-chip #chat-badges yt-live-chat-author-badge-renderer,
yt-live-chat-author-chip #chat-badges img,
yt-live-chat-author-chip #chat-badges svg {
  width: ${avatarAndMeta.badgeSize}px !important;
  height: ${avatarAndMeta.badgeSize}px !important;
}`);
  }

  if (!avatarAndMeta.showTimestamp) {
    avatarLines.push(`yt-live-chat-text-message-renderer #timestamp {\n  display: none !important;\n}`);
  } else {
    avatarLines.push(`yt-live-chat-text-message-renderer #timestamp {
  display: ${layout.messageLayout === 'stacked' ? 'inline-flex' : 'inline'} !important;
  ${layout.messageLayout === 'stacked' ? 'align-items: center !important;\n  vertical-align: middle !important;\n  ' : ''}line-height: 1.2 !important;
  color: ${avatarAndMeta.timestampColor} !important;
  font-size: ${avatarAndMeta.timestampSize}px !important;
  margin: ${layout.messageLayout === 'stacked' ? '0 6px 4px 0' : '0 6px 0 0'} !important;
}`);
  }
  parts.push(avatarLines.join('\n\n'));

  parts.push(
    [
      buildRoleCss(
        'yt-live-chat-text-message-renderer yt-live-chat-author-chip #author-name',
        roles.regular,
        'yt-live-chat-text-message-renderer #message',
        'yt-live-chat-text-message-renderer',
        layout.containerBgOpacity,
        layout.accentBorderLeftWidth > 0
      ),
      buildRoleCss(
        'yt-live-chat-text-message-renderer[author-type="member"] yt-live-chat-author-chip #author-name, yt-live-chat-author-chip #author-name[type="member"]',
        roles.member,
        'yt-live-chat-text-message-renderer[author-type="member"] #message',
        'yt-live-chat-text-message-renderer[author-type="member"]',
        layout.containerBgOpacity,
        layout.accentBorderLeftWidth > 0
      ),
      buildRoleCss(
        'yt-live-chat-text-message-renderer[author-type="moderator"] yt-live-chat-author-chip #author-name, yt-live-chat-author-chip #author-name[type="moderator"]',
        roles.moderator,
        'yt-live-chat-text-message-renderer[author-type="moderator"] #message',
        'yt-live-chat-text-message-renderer[author-type="moderator"]',
        layout.containerBgOpacity,
        layout.accentBorderLeftWidth > 0
      ),
      buildRoleCss(
        'yt-live-chat-text-message-renderer[author-type="owner"] yt-live-chat-author-chip #author-name, yt-live-chat-author-chip #author-name[type="owner"]',
        roles.owner,
        'yt-live-chat-text-message-renderer[author-type="owner"] #message',
        'yt-live-chat-text-message-renderer[author-type="owner"]',
        layout.containerBgOpacity,
        layout.accentBorderLeftWidth > 0
      ),
    ].join('\n\n')
  );

  const eventBlocks = [
    buildSpecialEventCss('yt-live-chat-paid-message-renderer', events.superChat, layout),
    buildSpecialEventCss('yt-live-chat-paid-sticker-renderer', events.superSticker, layout),
    buildSpecialEventCss('yt-live-chat-membership-item-renderer', events.membership, layout),
    buildGiftCss(events.gift, layout, typography, safeFont),
    events.membership.show
      ? `yt-live-chat-sponsorships-gift-purchase-announcement-renderer,
yt-live-chat-sponsorships-gift-redemption-announcement-renderer {
  margin: 0 !important;
  padding: 0 !important;
  box-sizing: border-box !important;${
    isHorizontal
      ? `\n  display: inline-flex !important;\n  align-items: center !important;\n  flex-shrink: 0 !important;\n  width: fit-content !important;\n  max-width: none !important;\n  white-space: nowrap !important;`
      : ''
  }
}`
      : `yt-live-chat-sponsorships-gift-purchase-announcement-renderer,
yt-live-chat-sponsorships-gift-redemption-announcement-renderer {
  display: none !important;
}`,
  ];

  if (isHorizontal) {
    eventBlocks.push(`yt-live-chat-viewer-engagement-message-renderer,
yt-live-chat-mode-change-message-renderer,
yt-live-chat-moderation-message-renderer,
yt-live-chat-auto-mod-message-renderer {
  flex-shrink: 0 !important;
  width: fit-content !important;
  max-width: none !important;
  white-space: nowrap !important;
  margin: 0 !important;
  padding: ${layout.paddingY}px ${layout.paddingX}px !important;
  box-sizing: border-box !important;
}

yt-live-chat-paid-message-renderer #header,
yt-live-chat-paid-message-renderer #content,
yt-live-chat-membership-item-renderer #header,
yt-live-chat-membership-item-renderer #content {
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  padding: ${layout.paddingY}px ${layout.paddingX}px !important;
  margin: 0 !important;
  width: auto !important;
}

yt-live-chat-paid-message-renderer #author-photo,
yt-live-chat-membership-item-renderer #author-photo {
  margin: 0 !important;
  flex-shrink: 0 !important;
}

yt-live-chat-paid-message-renderer #header-content {
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
}

yt-live-chat-paid-message-renderer #content:empty,
yt-live-chat-membership-item-renderer #content:empty,
yt-live-chat-paid-message-renderer #message:empty,
yt-live-chat-membership-item-renderer #message:empty {
  display: none !important;
}

yt-live-chat-paid-sticker-renderer #card {
  gap: 8px !important;
  padding: ${Math.max(4, Math.floor(layout.paddingY * 0.75))}px ${layout.paddingX}px !important;
}

yt-live-chat-paid-sticker-renderer #sticker img {
  max-height: 28px !important;
  width: auto !important;
}`);
  }

  parts.push(eventBlocks.join('\n\n'));

  const keyframeBlocks: string[] = [];
  const inKf = buildEntranceKeyframes(animation.entrance);
  if (inKf) {
    keyframeBlocks.push(inKf);
  }
  if (animation.autoHideEnabled) {
    keyframeBlocks.push(buildExitKeyframes(animation.exitStyle ?? 'fade'));
  }
  const hasAnyShimmer =
    events.superChat.shimmer ||
    events.superSticker.shimmer ||
    events.membership.shimmer ||
    events.gift.shimmer;
  if (hasAnyShimmer) {
    keyframeBlocks.push(
      `@keyframes chatcraft-shimmer {\n  0%, 70% { transform: translateX(-120%); }\n  100% { transform: translateX(120%); }\n}`
    );
  }
  if (keyframeBlocks.length > 0) {
    parts.push(keyframeBlocks.join('\n\n'));
  }

  const trimmedCustom = customCss.trim();
  if (trimmedCustom) {
    parts.push(`/* Custom CSS Overrides */\n${trimmedCustom}`);
  }

  return parts.join('\n\n');
}

export function minifyCss(css: string): string {
  const lines = css.split('\n');
  const importLines: string[] = [];
  const restLines: string[] = [];

  for (const line of lines) {
    if (line.trim().startsWith('@import ')) {
      importLines.push(line.trim());
    } else {
      restLines.push(line);
    }
  }

  const body = restLines
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~+])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();

  return importLines.length > 0 ? `${importLines.join('\n')}\n${body}` : body;
}
