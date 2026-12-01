import { sanitizeCssColor } from '../../lib/colorValidation';
import type { ChatThemeConfig, RoleStyleConfig, SpecialEventConfig } from '../../types/theme';
import { buildBoxShadow, hexToRgba } from './layoutAndTypography';

function sanitizeCssString(raw: string): string {
  return raw.replace(/["'\\\r\n]/g, '').trim().slice(0, 12);
}

export function buildRoleCss(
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
        ? [
            'yt-live-chat-text-message-renderer:not([author-type]) yt-live-chat-author-chip #chat-badges',
            'yt-live-chat-text-message-renderer[author-type=""] yt-live-chat-author-chip #chat-badges',
            'yt-live-chat-text-message-renderer:not([author-type]) yt-live-chat-author-chip #prepend-chat-badges',
            'yt-live-chat-text-message-renderer[author-type=""] yt-live-chat-author-chip #prepend-chat-badges',
            'yt-live-chat-text-message-renderer:not([author-type]) #before-content-buttons',
            'yt-live-chat-text-message-renderer[author-type=""] #before-content-buttons',
          ].join(',\n')
        : [
            `${cardSelector} yt-live-chat-author-chip #chat-badges`,
            `${cardSelector} yt-live-chat-author-chip #prepend-chat-badges`,
            `${cardSelector} #before-content-buttons`,
          ].join(',\n');
    lines.push(`${badgeSel} {`);
    lines.push(`  display: none !important;`);
    lines.push(`}`);
  }

  return lines.join('\n');
}

export function buildSpecialEventCss(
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

export function buildGiftCss(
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
