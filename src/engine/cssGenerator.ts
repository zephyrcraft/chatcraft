import { buildGoogleFontImportUrl } from '../data/fonts';
import { sanitizeCssColor } from '../lib/colorValidation';
import { sanitizeCssImageUrl } from '../lib/imageCodec';
import type { ChatThemeConfig } from '../types/theme';
import {
  buildEntranceKeyframes,
  buildExitKeyframes,
  getEntranceEasing,
} from './css/keyframes';
import {
  avatarBorderRadius,
  buildBorderRadiusCss,
  buildBoxShadow,
  buildTextOutlineShadow,
  buildTextShadow,
  getInlineSeparatorChar,
  hexToRgba,
  resolveCornerRadii,
  sanitizeFontFamily,
} from './css/layoutAndTypography';
import {
  buildGiftCss,
  buildRoleCss,
  buildSpecialEventCss,
} from './css/rolesAndEvents';
import {
  buildCardComposerCss,
  collectComposerFontFamilies,
} from './css/cardComposer';

export {
  buildBorderRadiusCss,
  buildTextOutlineShadow,
  buildTextShadow,
  getEntranceEasing,
  hexToRgba,
  resolveCornerRadii,
  sanitizeCssColor,
  sanitizeFontFamily,
};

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

  const importedFonts = new Set<string>();
  if (typography.fontSource === 'google') {
    importedFonts.add(safeFont.toLowerCase());
    parts.push(`@import url('${buildGoogleFontImportUrl(safeFont)}');`);
  }
  if (
    useSeparateAuthorFont &&
    (typography.authorFontSource ?? 'google') === 'google' &&
    !importedFonts.has(safeAuthorFont.toLowerCase())
  ) {
    importedFonts.add(safeAuthorFont.toLowerCase());
    parts.push(`@import url('${buildGoogleFontImportUrl(safeAuthorFont)}');`);
  }
  for (const elFont of collectComposerFontFamilies(config.cardComposer)) {
    if (!importedFonts.has(elFont.toLowerCase())) {
      importedFonts.add(elFont.toLowerCase());
      parts.push(`@import url('${buildGoogleFontImportUrl(elFont)}');`);
    }
  }

  const hideSelectors: string[] = [];
  if (layout.hideHeader) {
    hideSelectors.push('yt-live-chat-header-renderer');
  }
  if (layout.hideInput) {
    hideSelectors.push(
      '#input-panel',
      '#panel-pages',
      'yt-live-chat-message-input-renderer',
      'yt-live-chat-message-renderer'
    );
  }
  if (layout.hideTicker) {
    hideSelectors.push('yt-live-chat-ticker-renderer');
  }
  if (layout.hideHeader || layout.hideTicker) {
    hideSelectors.push('yt-live-chat-renderer #separator');
  }
  if (layout.hidePinned) {
    hideSelectors.push(
      '#pinned-message',
      'yt-live-chat-banner-manager',
      'yt-live-chat-banner-renderer',
      'yt-live-chat-docked-message',
      '#docked-messages'
    );
  }
  if (layout.hideSystemMessages !== false) {
    hideSelectors.push(
      'yt-live-chat-viewer-engagement-message-renderer',
      'yt-live-chat-mode-change-message-renderer',
      'ytls-widget-overlay-manager',
      'yt-live-chat-toast-renderer',
      '#inline-toast-container',
      '#overlay-toast-container'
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

  const surfaceBgImages: string[] = [];
  const surfaceBgSizes: string[] = [];
  if (!hasImageFill && layout.surfacePattern && layout.surfacePattern !== 'none') {
    if (layout.surfacePattern === 'dots') {
      surfaceBgImages.push('radial-gradient(rgba(255, 255, 255, 0.18) 1px, transparent 1px)');
      surfaceBgSizes.push('8px 8px');
    } else if (layout.surfacePattern === 'grid') {
      surfaceBgImages.push(
        'linear-gradient(rgba(255, 255, 255, 0.12) 1px, transparent 1px)',
        'linear-gradient(90deg, rgba(255, 255, 255, 0.12) 1px, transparent 1px)'
      );
      surfaceBgSizes.push('10px 10px', '10px 10px');
    } else if (layout.surfacePattern === 'stripes') {
      surfaceBgImages.push(
        'repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.12) 0px, rgba(255, 255, 255, 0.12) 4px, transparent 4px, transparent 8px)'
      );
      surfaceBgSizes.push('auto');
    } else if (layout.surfacePattern === 'scanline') {
      surfaceBgImages.push(
        'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.22) 0px, rgba(0, 0, 0, 0.22) 1px, transparent 1px, transparent 3px)'
      );
      surfaceBgSizes.push('auto');
    }
  }
  if (!hasImageFill && containerGradient) {
    surfaceBgImages.push(containerGradient);
    surfaceBgSizes.push('100% 100%');
  }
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
      : surfaceBgImages.length > 0
        ? [
            `  background-image: ${surfaceBgImages.join(', ')} !important;`,
            ...(surfaceBgSizes.some((s) => s !== 'auto' && s !== '100% 100%')
              ? [`  background-size: ${surfaceBgSizes.join(', ')} !important;`]
              : []),
          ]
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
    typography.authorTransform === 'uppercase' ||
    typography.authorTransform === 'lowercase' ||
    typography.authorTransform === 'capitalize'
      ? typography.authorTransform
      : null;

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
  ${typography.messageItalic ? 'font-style: italic !important;\n  ' : ''}${typography.textAlign && typography.textAlign !== 'left' ? `text-align: ${typography.textAlign} !important;\n  ` : ''}${letterSpacingVal !== 0 ? `letter-spacing: ${letterSpacingVal}px !important;\n  ` : ''}line-height: ${typography.lineHeight} !important;
  ${
    typography.textGradientEnabled
      ? `background-image: linear-gradient(${Math.round(Math.max(0, Math.min(360, typography.textGradientAngle ?? 90)))}deg, ${sanitizeCssColor(typography.messageColor, '#F4F4F5')}, ${sanitizeCssColor(typography.textGradientColor2, '#5EEAD4')}) !important;\n  -webkit-background-clip: text !important;\n  background-clip: text !important;\n  -webkit-text-fill-color: transparent !important;\n  color: transparent !important;`
      : `color: ${sanitizeCssColor(typography.messageColor, '#F4F4F5')} !important;`
  }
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
    avatarLines.push(`yt-live-chat-author-chip #chat-badges,
yt-live-chat-author-chip #prepend-chat-badges,
yt-live-chat-text-message-renderer #before-content-buttons {
  display: none !important;
}`);
  } else {
    avatarLines.push(`yt-live-chat-author-chip #chat-badges,
yt-live-chat-author-chip #prepend-chat-badges {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
  margin: 0 !important;
}

yt-live-chat-author-chip #chat-badges yt-live-chat-author-badge-renderer,
yt-live-chat-author-chip #prepend-chat-badges yt-live-chat-author-badge-renderer {
  margin: 0 !important;
}

yt-live-chat-author-chip #chat-badges yt-live-chat-author-badge-renderer,
yt-live-chat-author-chip #chat-badges img,
yt-live-chat-author-chip #chat-badges svg,
yt-live-chat-author-chip #prepend-chat-badges yt-live-chat-author-badge-renderer,
yt-live-chat-author-chip #prepend-chat-badges img,
yt-live-chat-author-chip #prepend-chat-badges svg {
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

  const composerCss = buildCardComposerCss(config.cardComposer);
  if (composerCss) {
    parts.push(composerCss);
  }

  if (layout.paletteCycleEnabled && Array.isArray(layout.paletteCycleColors) && layout.paletteCycleColors.length >= 2) {
    const cycleColors = layout.paletteCycleColors
      .slice(0, 6)
      .map((c) => sanitizeCssColor(c, '#1B1726'));
    const count = cycleColors.length;
    const composerUsesMsgBox = Boolean(config.cardComposer?.regular?.elements?.message?.box?.enabled);
    const effectiveOpacity = composerUsesMsgBox
      ? (config.cardComposer?.regular?.elements?.message?.box?.bgOpacity ?? 92)
      : layout.containerBgOpacity > 0
        ? layout.containerBgOpacity
        : 92;
    const cycleRules = cycleColors.map((hex, idx) => {
      const bg = hexToRgba(hex, effectiveOpacity);
      const selector = composerUsesMsgBox
        ? `yt-live-chat-item-list-renderer #items > yt-live-chat-text-message-renderer:nth-child(${count}n+${idx + 1}) #message`
        : `yt-live-chat-item-list-renderer #items > yt-live-chat-text-message-renderer:nth-child(${count}n+${idx + 1})`;
      return `${selector} {\n  background-color: ${bg} !important;\n}`;
    });
    parts.push(`/* Palette Row Cycling */\n${cycleRules.join('\n')}`);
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
