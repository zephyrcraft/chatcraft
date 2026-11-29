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

const SAFE_CSS_COLOR_RE =
  /^(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|transparent)$/i;

export function sanitizeCssColor(raw: string | undefined, fallback = '#FFFFFF'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  return SAFE_CSS_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export function buildTextOutlineShadow(widthPx: number, color: string): string {
  const w = Math.max(0, Math.min(8, Number.isFinite(widthPx) ? widthPx : 0));
  if (w === 0) {
    return 'none';
  }
  const c = sanitizeCssColor(color, '#000000');
  const fmt = (n: number): string => {
    const rounded = Math.round(n * 100) / 100;
    return Object.is(rounded, -0) || rounded === 0 ? '0' : `${rounded}px`;
  };

  // Multi-ring circular sampling prevents gaps and jagged corners at >= 2px
  const rings: Array<{ r: number; steps: number }> =
    w <= 1
      ? [{ r: w, steps: 8 }]
      : w <= 2
        ? [
            { r: w, steps: 16 },
            { r: w * 0.5, steps: 8 },
          ]
        : [
            { r: w, steps: 24 },
            { r: w * 0.5, steps: 12 },
          ];

  const seen = new Set<string>();
  const shadows: string[] = [];
  for (const ring of rings) {
    for (let i = 0; i < ring.steps; i++) {
      const angle = (i * 2 * Math.PI) / ring.steps;
      const x = fmt(Math.cos(angle) * ring.r);
      const y = fmt(Math.sin(angle) * ring.r);
      const key = `${x} ${y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      shadows.push(`${x} ${y} 0 ${c}`);
    }
  }
  return shadows.join(', ');
}

export function buildTextShadow(
  typography: ChatThemeConfig['typography'],
  target: 'author' | 'message' = 'message'
): string {
  const outlineWidth =
    target === 'author'
      ? (typography.authorOutlineWidth ?? typography.textOutlineWidth)
      : typography.textOutlineWidth;
  const outline = buildTextOutlineShadow(outlineWidth, typography.textOutlineColor);
  if (!typography.textGlowEnabled) {
    return outline;
  }
  const blur = Math.max(
    1,
    Math.min(30, Number.isFinite(typography.textGlowBlur) ? (typography.textGlowBlur as number) : 8)
  );
  const glowColor = sanitizeCssColor(typography.textGlowColor, '#38BDF8');
  const glow = `0 0 ${blur}px ${glowColor}`;
  return outline !== 'none' ? `${outline}, ${glow}` : glow;
}

function buildBoxShadow(
  preset: ChatThemeConfig['layout']['shadowPreset'],
  color: string
): string {
  const safeColor = sanitizeCssColor(color, '#000000');
  switch (preset) {
    case 'soft':
      return `0 6px 18px ${hexToRgba(safeColor, 35)}`;
    case 'hard':
      return `4px 4px 0 ${safeColor}`;
    case 'neon':
      return `0 0 12px ${hexToRgba(safeColor, 55)}, inset 0 0 8px ${hexToRgba(safeColor, 20)}`;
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
  hasAccentLeft: boolean,
  hasAccentRight: boolean
): string {
  const safeAuthorColor = sanitizeCssColor(role.authorColor, '#FFFFFF');
  const safePillBg = sanitizeCssColor(role.pillBgColor, 'transparent');
  const safeMsgOverride = sanitizeCssColor(role.messageColorOverride, '#FFFFFF');
  const lines: string[] = [];
  lines.push(`${selector} {`);
  lines.push(`  color: ${safeAuthorColor} !important;`);
  if (role.usePill) {
    lines.push(`  display: inline-flex !important;`);
    lines.push(`  align-items: center !important;`);
    lines.push(`  background-color: ${safePillBg} !important;`);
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
    const beforeSelector = selector
      .split(',')
      .map((part) => `${part.trim()}::before`)
      .join(',\n');
    lines.push(`${beforeSelector} {`);
    lines.push(`  content: "${safeTag}" !important;`);
    lines.push(`  display: inline-flex !important;`);
    lines.push(`  align-items: center !important;`);
    lines.push(`  margin-right: 5px !important;`);
    lines.push(`  padding: 1px 5px !important;`);
    lines.push(`  font-size: 0.72em !important;`);
    lines.push(`  font-weight: 800 !important;`);
    lines.push(`  letter-spacing: 0.04em !important;`);
    lines.push(`  line-height: 1.2 !important;`);
    const tagBg = sanitizeCssColor(
      role.tagBgColor,
      role.usePill ? 'rgba(0, 0, 0, 0.22)' : safePillBg
    );
    const tagColor = sanitizeCssColor(role.tagTextColor, safeAuthorColor);
    lines.push(`  background-color: ${tagBg} !important;`);
    lines.push(`  color: ${tagColor} !important;`);
    lines.push(`  border-radius: 3px !important;`);
    lines.push(`}`);
  }

  if (role.useMessageOverride) {
    lines.push(`${baseMsgSelector} {`);
    lines.push(`  color: ${safeMsgOverride} !important;`);
    lines.push(`}`);
  }

  if (role.useCardHighlight) {
    const bgHex = sanitizeCssColor(role.cardBgColor, '#181A1F');
    const borderHex = sanitizeCssColor(role.cardBorderColor, '#34D399');
    lines.push(`${cardSelector} {`);
    lines.push(`  background-color: ${hexToRgba(bgHex, Math.max(cardBgOpacity, 88))} !important;`);
    lines.push(`  border-color: ${borderHex} !important;`);
    if (hasAccentLeft) {
      lines.push(`  border-left-color: ${borderHex} !important;`);
    }
    if (hasAccentRight) {
      lines.push(`  border-right-color: ${borderHex} !important;`);
    }
    lines.push(`}`);
  }

  if (role.hideAvatar) {
    const avatarSel =
      cardSelector === 'yt-live-chat-text-message-renderer'
        ? 'yt-live-chat-text-message-renderer:not([author-type]) #author-photo,\nyt-live-chat-text-message-renderer[author-type=""] #author-photo'
        : `${cardSelector} #author-photo`;
    lines.push(`${avatarSel} {`);
    lines.push(`  display: none !important;`);
    lines.push(`}`);
  }

  if (role.hideBadges) {
    const badgeSel =
      cardSelector === 'yt-live-chat-text-message-renderer'
        ? 'yt-live-chat-text-message-renderer:not([author-type]) yt-live-chat-author-chip #chat-badges,\nyt-live-chat-text-message-renderer[author-type=""] yt-live-chat-author-chip #chat-badges'
        : `${cardSelector} yt-live-chat-author-chip #chat-badges`;
    lines.push(`${badgeSel} {`);
    lines.push(`  display: none !important;`);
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
    const bodyBg = sanitizeCssColor(cfg.customBgColor, '#181A1F');
    const headerBg = sanitizeCssColor(cfg.customHeaderBgColor ?? cfg.customBgColor, bodyBg);
    const textColor = sanitizeCssColor(cfg.customTextColor, '#FFFFFF');
    if (headerBg !== bodyBg) {
      lines.push(`${tag} #card,`);
      lines.push(`${tag} #content {`);
      lines.push(`  background-color: ${bodyBg} !important;`);
      lines.push(`  color: ${textColor} !important;`);
      lines.push(`}`);
      lines.push(`${tag} #header {`);
      lines.push(`  background-color: ${headerBg} !important;`);
      lines.push(`  color: ${textColor} !important;`);
      lines.push(`}`);
    } else {
      lines.push(`${tag} #card,`);
      lines.push(`${tag} #header,`);
      lines.push(`${tag} #content {`);
      lines.push(`  background-color: ${bodyBg} !important;`);
      lines.push(`  color: ${textColor} !important;`);
      lines.push(`}`);
    }
  }

  if (cfg.shimmer) {
    lines.push(`${tag} {`);
    lines.push(`  position: relative !important;`);
    lines.push(`}`);
    lines.push(`${tag}::after {`);
    lines.push(`  content: "" !important;`);
    lines.push(`  position: absolute !important;`);
    lines.push(`  inset: 0 !important;`);
    lines.push(`  z-index: 2 !important;`);
    lines.push(`  background: linear-gradient(110deg, transparent 15%, rgba(255, 255, 255, 0.36) 48%, transparent 80%) !important;`);
    lines.push(`  animation: chatcraft-shimmer 2.6s ease-in-out infinite !important;`);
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
    ? sanitizeCssColor(cfg.customBgColor, '#181A1F')
    : hexToRgba(layout.containerBgColor, Math.max(layout.containerBgOpacity, 75));
  const giftGradient =
    !cfg.useCustomBg && layout.useGradientBg
      ? `linear-gradient(${layout.gradientAngle ?? 135}deg, ${hexToRgba(layout.containerBgColor, Math.max(layout.containerBgOpacity, 75))}, ${hexToRgba(layout.gradientColor2 ?? '#132A27', Math.max(layout.containerBgOpacity, 75))})`
      : null;
  const textColor = cfg.useCustomBg
    ? sanitizeCssColor(cfg.customTextColor, '#FFFFFF')
    : sanitizeCssColor(typography.messageColor, '#F4F4F5');
  const borderRule =
    layout.borderWidth > 0
      ? `${layout.borderWidth}px ${layout.borderStyle} ${sanitizeCssColor(layout.borderColor, '#27272A')}`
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
    lines.push(`  z-index: 2 !important;`);
    lines.push(`  background: linear-gradient(110deg, transparent 15%, rgba(255, 255, 255, 0.36) 48%, transparent 80%) !important;`);
    lines.push(`  animation: chatcraft-shimmer 2.6s ease-in-out infinite !important;`);
    lines.push(`  pointer-events: none !important;`);
    lines.push(`}`);
  }
  return lines.join('\n');
}

function buildExitKeyframes(exitStyle: NonNullable<ChatThemeConfig['animation']['exitStyle']>): string {
  switch (exitStyle) {
    case 'none':
      return `@keyframes chatcraft-out {\n  from { opacity: 0; }\n  to { opacity: 0; }\n}`;
    case 'slide-up':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateY(0); }\n  to { opacity: 0; transform: translateY(-16px); }\n}`;
    case 'slide-down':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateY(0); }\n  to { opacity: 0; transform: translateY(16px); }\n}`;
    case 'slide-left':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateX(0); }\n  to { opacity: 0; transform: translateX(-28px); }\n}`;
    case 'slide-right':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateX(0); }\n  to { opacity: 0; transform: translateX(28px); }\n}`;
    case 'pop':
      return `@keyframes chatcraft-out {\n  0% { opacity: 1; transform: scale(1); }\n  32% { opacity: 1; transform: scale(1.06); }\n  100% { opacity: 0; transform: scale(0.8); }\n}`;
    case 'zoom-in':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: scale(1); }\n  to { opacity: 0; transform: scale(1.18); }\n}`;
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

export function getEntranceEasing(
  entrance: ChatThemeConfig['animation']['entrance'],
  easing?: ChatThemeConfig['animation']['easing']
): string {
  switch (easing) {
    case 'smooth':
      return 'cubic-bezier(0.22, 1, 0.36, 1)';
    case 'snappy':
      return 'cubic-bezier(0.16, 1, 0.3, 1)';
    case 'bouncy':
      return 'cubic-bezier(0.34, 1.56, 0.64, 1)';
    case 'linear':
      return 'linear';
    case 'auto':
    default:
      break;
  }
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

export function resolveCornerRadii(layout: ChatThemeConfig['layout']): {
  tl: number;
  tr: number;
  br: number;
  bl: number;
} {
  const r = Math.max(0, layout.borderRadius);
  const tail = Math.min(2, r);
  switch (layout.borderRadiusStyle ?? 'uniform') {
    case 'bubble-bl':
      return { tl: r, tr: r, br: r, bl: tail };
    case 'bubble-br':
      return { tl: r, tr: r, br: tail, bl: r };
    case 'bubble-tl':
      return { tl: tail, tr: r, br: r, bl: r };
    case 'diagonal':
      return { tl: r, tr: tail, br: r, bl: tail };
    case 'custom': {
      const c = layout.borderRadiusCorners;
      return {
        tl: Math.max(0, c?.tl ?? r),
        tr: Math.max(0, c?.tr ?? r),
        br: Math.max(0, c?.br ?? r),
        bl: Math.max(0, c?.bl ?? r),
      };
    }
    case 'uniform':
    default:
      return { tl: r, tr: r, br: r, bl: r };
  }
}

export function buildBorderRadiusCss(layout: ChatThemeConfig['layout']): string {
  const style = layout.borderRadiusStyle ?? 'uniform';
  if (style === 'uniform') {
    return `${layout.borderRadius}px`;
  }
  const { tl, tr, br, bl } = resolveCornerRadii(layout);
  if (tl === tr && tr === br && br === bl) {
    return `${tl}px`;
  }
  return `${tl}px ${tr}px ${br}px ${bl}px`;
}

function getInlineSeparatorChar(sep: ChatThemeConfig['layout']['inlineSeparator']): string | null {
  switch (sep) {
    case 'colon':
      return ':';
    case 'dash':
      return '—';
    case 'arrow':
      return '›';
    case 'dot':
      return '·';
    case 'none':
    default:
      return null;
  }
}

export function generateYouTubeChatCss(config: ChatThemeConfig): string {
  const { layout, typography, avatarAndMeta, roles, events, animation, customCss } = config;
  const safeFont = sanitizeFontFamily(typography.fontFamily);
  const useSeparateAuthorFont = Boolean(typography.useSeparateAuthorFont && typography.authorFontFamily?.trim());
  const safeAuthorFont = useSeparateAuthorFont
    ? sanitizeFontFamily(typography.authorFontFamily ?? typography.fontFamily)
    : safeFont;
  const parts: string[] = [
    [
      '/*! ============================================================================',
      ' *  ChatCraft — YouTube Live Chat Studio (OBS Custom CSS)',
      ' *  Paste into OBS Browser Source → Custom CSS',
      ' * ============================================================================ */',
    ].join('\n'),
  ];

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
  flex-direction: ${isHorizontal ? 'row' : layout.chatDirection === 'top-down' ? 'column-reverse' : 'column'} !important;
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
    const dir = isHorizontal ? 'to right' : layout.chatDirection === 'top-down' ? 'to top' : 'to bottom';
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
      ? `${layout.borderWidth}px ${layout.borderStyle} ${sanitizeCssColor(layout.borderColor, '#27272A')}`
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
    `  border-radius: ${buildBorderRadiusCss(layout)} !important;`,
    `  box-shadow: ${boxShadow} !important;`,
    `  box-sizing: border-box !important;`,
    `  overflow: visible !important;`,
  ];

  if (layout.accentBorderLeftWidth > 0 && !hasImageFrame) {
    itemRules.push(
      `  border-left: ${layout.accentBorderLeftWidth}px solid ${sanitizeCssColor(layout.accentBorderLeftColor, '#D4F92A')} !important;`
    );
  }
  if ((layout.accentBorderRightWidth ?? 0) > 0 && !hasImageFrame) {
    itemRules.push(
      `  border-right: ${layout.accentBorderRightWidth}px solid ${sanitizeCssColor(layout.accentBorderRightColor ?? layout.accentBorderLeftColor, '#D4F92A')} !important;`
    );
  }
  if (layout.backdropBlur > 0) {
    itemRules.push(`  backdrop-filter: blur(${layout.backdropBlur}px) !important;`);
    itemRules.push(`  -webkit-backdrop-filter: blur(${layout.backdropBlur}px) !important;`);
  }

  const animDecls: string[] = [];
  if (animation.entrance !== 'none') {
    const easing = getEntranceEasing(animation.entrance, animation.easing);
    animDecls.push(`chatcraft-in ${animation.durationMs}ms ${easing} both`);
  }
  if (animation.autoHideEnabled) {
    animDecls.push(
      `chatcraft-out ${animation.autoHideFadeMs}ms ease-out ${animation.autoHideDelaySec}s forwards`
    );
  }
  parts.push(`yt-live-chat-text-message-renderer {\n${itemRules.join('\n')}\n}`);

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

  const authorTextShadow = buildTextShadow(typography, 'author');
  const messageTextShadow = buildTextShadow(typography, 'message');
  const letterSpacingVal =
    typeof typography.letterSpacing === 'number' && Number.isFinite(typography.letterSpacing) && typography.letterSpacing !== 0
      ? Number(Math.max(-2, Math.min(6, typography.letterSpacing)).toFixed(2))
      : 0;
  const authorTransform =
    typography.authorTransform && typography.authorTransform !== 'none' ? typography.authorTransform : null;

  const inlineSepChar =
    layout.messageLayout === 'inline' ? getInlineSeparatorChar(layout.inlineSeparator) : null;

  parts.push(`yt-live-chat-author-chip {
  display: inline-flex !important;
  align-items: center !important;
  vertical-align: middle !important;
  gap: 5px !important;
  margin: ${layout.messageLayout === 'stacked' ? '0 0 4px 0' : '0 6px 0 0'} !important;
  padding: 0 !important;
  line-height: 1.2 !important;
}${
    inlineSepChar
      ? `\n\nyt-live-chat-text-message-renderer yt-live-chat-author-chip::after {\n  content: "${inlineSepChar}" !important;\n  margin-left: 2px !important;\n  opacity: 0.75 !important;\n  color: ${sanitizeCssColor(typography.messageColor, '#FFFFFF')} !important;\n  font-weight: ${typography.authorWeight} !important;\n}`
      : ''
  }

yt-live-chat-author-chip #author-name {
  ${useSeparateAuthorFont ? `font-family: '${safeAuthorFont}', 'Inter', system-ui, sans-serif !important;\n  ` : ''}font-size: ${typography.authorSize}px !important;
  font-weight: ${typography.authorWeight} !important;
  ${typography.authorItalic ? 'font-style: italic !important;\n  ' : ''}${authorTransform ? `text-transform: ${authorTransform} !important;\n  ` : ''}${letterSpacingVal !== 0 ? `letter-spacing: ${letterSpacingVal}px !important;\n  ` : ''}line-height: 1.25 !important;
  text-shadow: ${authorTextShadow} !important;
  margin: 0 !important;
}

yt-live-chat-text-message-renderer #message {
  display: ${!isHorizontal && (layout.maxMessageLines ?? 0) > 0 ? '-webkit-box' : layout.messageLayout === 'stacked' ? 'block' : 'inline'} !important;
  ${!isHorizontal && (layout.maxMessageLines ?? 0) > 0 ? `-webkit-line-clamp: ${layout.maxMessageLines} !important;\n  -webkit-box-orient: vertical !important;\n  overflow: hidden !important;\n  ` : ''}font-size: ${typography.messageSize}px !important;
  font-weight: ${typography.messageWeight} !important;
  ${typography.messageItalic ? 'font-style: italic !important;\n  ' : ''}${letterSpacingVal !== 0 ? `letter-spacing: ${letterSpacingVal}px !important;\n  ` : ''}line-height: ${typography.lineHeight} !important;
  color: ${sanitizeCssColor(typography.messageColor, '#F4F4F5')} !important;
  text-shadow: ${messageTextShadow} !important;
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
  border: ${avatarAndMeta.avatarBorderWidth > 0 ? `${avatarAndMeta.avatarBorderWidth}px solid ${sanitizeCssColor(avatarAndMeta.avatarBorderColor, '#FFFFFF')}` : 'none'} !important;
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
  color: ${sanitizeCssColor(avatarAndMeta.timestampColor, '#A1A1AA')} !important;
  font-size: ${avatarAndMeta.timestampSize}px !important;
  margin: ${layout.messageLayout === 'stacked' ? '0 6px 4px 0' : '0 6px 0 0'} !important;
}`);
  }
  parts.push(avatarLines.join('\n\n'));

  const hasAccentRight = (layout.accentBorderRightWidth ?? 0) > 0;
  parts.push(
    [
      buildRoleCss(
        'yt-live-chat-text-message-renderer yt-live-chat-author-chip #author-name',
        roles.regular,
        'yt-live-chat-text-message-renderer #message',
        'yt-live-chat-text-message-renderer',
        layout.containerBgOpacity,
        layout.accentBorderLeftWidth > 0,
        hasAccentRight
      ),
      buildRoleCss(
        'yt-live-chat-text-message-renderer[author-type="member"] yt-live-chat-author-chip #author-name, yt-live-chat-author-chip #author-name[type="member"]',
        roles.member,
        'yt-live-chat-text-message-renderer[author-type="member"] #message',
        'yt-live-chat-text-message-renderer[author-type="member"]',
        layout.containerBgOpacity,
        layout.accentBorderLeftWidth > 0,
        hasAccentRight
      ),
      buildRoleCss(
        'yt-live-chat-text-message-renderer[author-type="moderator"] yt-live-chat-author-chip #author-name, yt-live-chat-author-chip #author-name[type="moderator"]',
        roles.moderator,
        'yt-live-chat-text-message-renderer[author-type="moderator"] #message',
        'yt-live-chat-text-message-renderer[author-type="moderator"]',
        layout.containerBgOpacity,
        layout.accentBorderLeftWidth > 0,
        hasAccentRight
      ),
      buildRoleCss(
        'yt-live-chat-text-message-renderer[author-type="owner"] yt-live-chat-author-chip #author-name, yt-live-chat-author-chip #author-name[type="owner"]',
        roles.owner,
        'yt-live-chat-text-message-renderer[author-type="owner"] #message',
        'yt-live-chat-text-message-renderer[author-type="owner"]',
        layout.containerBgOpacity,
        layout.accentBorderLeftWidth > 0,
        hasAccentRight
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
      `@keyframes chatcraft-shimmer {\n  0% { transform: translateX(-130%); }\n  38%, 100% { transform: translateX(130%); }\n}`
    );
  }
  if (keyframeBlocks.length > 0) {
    parts.push(keyframeBlocks.join('\n\n'));
  }

  const trimmedCustom = customCss.trim();
  if (trimmedCustom) {
    parts.push(`/* Custom CSS Overrides */\n${trimmedCustom}`);
  }

  parts.push(
    [
      '/*! ============================================================================',
      ' *  End of ChatCraft CSS — Generated by ChatCraft',
      ' * ============================================================================ */',
    ].join('\n')
  );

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

  const topMark = '/*! ChatCraft — YouTube Live Chat Studio */';
  const bottomMark = '/*! End of ChatCraft CSS */';
  const sections = [topMark, ...importLines, body, bottomMark].filter(Boolean);
  return sections.join('\n');
}
