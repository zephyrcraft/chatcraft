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
  const hasOrnament = Boolean(layout.cardOrnament && layout.cardOrnament !== 'none');
  const hasHoloSweep = Boolean(layout.holoSweep);
  const animBorder = layout.animatedBorder && layout.animatedBorder !== 'none' ? layout.animatedBorder : null;
  const effectiveBorderWidth = animBorder ? Math.max(2, layout.borderWidth) : layout.borderWidth;
  const safeBorderColor = sanitizeCssColor(layout.borderColor, '#27272A');
  const borderRule =
    effectiveBorderWidth > 0
      ? `${effectiveBorderWidth}px ${layout.borderStyle} ${safeBorderColor}`
      : 'none';
  const boxShadow = buildBoxShadow(layout.shadowPreset, layout.shadowColor);

  const itemRules: string[] = [
    `  display: flex !important;`,
    ...(hasOrnament || hasHoloSweep ? [`  position: relative !important;`] : []),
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
      : animBorder
        ? [
            `  border-width: ${effectiveBorderWidth}px !important;`,
            `  border-style: ${layout.borderStyle} !important;`,
            `  border-color: ${safeBorderColor};`,
          ]
        : [`  border: ${borderRule} !important;`]),
    `  border-radius: ${buildBorderRadiusCss(layout)} !important;`,
    animBorder ? `  box-shadow: ${boxShadow};` : `  box-shadow: ${boxShadow} !important;`,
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
  if (animBorder === 'rainbow') {
    animDecls.push('chatcraft-border-rainbow 4s linear infinite');
  } else if (animBorder === 'neon-pulse') {
    animDecls.push('chatcraft-border-neon 2.4s ease-in-out infinite');
  } else if (animBorder === 'gold-shimmer') {
    animDecls.push('chatcraft-border-gold 3s ease-in-out infinite');
  }

  parts.push(`yt-live-chat-text-message-renderer {\n${itemRules.join('\n')}\n}`);

  if (animBorder === 'rainbow') {
    parts.push(`@keyframes chatcraft-border-rainbow {
  0%, 100% { border-color: #5EEAD4; box-shadow: 0 0 10px rgba(94, 234, 212, 0.45); }
  25% { border-color: #818CF8; box-shadow: 0 0 10px rgba(129, 140, 248, 0.45); }
  50% { border-color: #F472B6; box-shadow: 0 0 10px rgba(244, 114, 182, 0.45); }
  75% { border-color: #FBBF24; box-shadow: 0 0 10px rgba(251, 191, 36, 0.45); }
}`);
  } else if (animBorder === 'neon-pulse') {
    const pulseCol = sanitizeCssColor(layout.animatedBorderColor ?? layout.borderColor, '#5EEAD4');
    parts.push(`@keyframes chatcraft-border-neon {
  0%, 100% { border-color: ${hexToRgba(pulseCol, 70)}; box-shadow: 0 0 4px ${hexToRgba(pulseCol, 35)}, inset 0 0 4px ${hexToRgba(pulseCol, 18)}; }
  50% { border-color: ${pulseCol}; box-shadow: 0 0 18px ${hexToRgba(pulseCol, 90)}, inset 0 0 10px ${hexToRgba(pulseCol, 40)}; }
}`);
  } else if (animBorder === 'gold-shimmer') {
    const shimmerCol = sanitizeCssColor(layout.animatedBorderColor ?? layout.borderColor, '#F59E0B');
    parts.push(`@keyframes chatcraft-border-gold {
  0%, 100% { border-color: ${hexToRgba(shimmerCol, 65)}; box-shadow: 0 0 6px ${hexToRgba(shimmerCol, 35)}; }
  50% { border-color: #FFFFFF; box-shadow: 0 0 18px ${hexToRgba(shimmerCol, 85)}, inset 0 0 8px ${hexToRgba(shimmerCol, 35)}; }
}`);
  }

  if (hasHoloSweep) {
    parts.push(`yt-live-chat-text-message-renderer::before {
  content: "" !important;
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  z-index: 1 !important;
  background: linear-gradient(115deg, transparent 22%, rgba(255, 255, 255, 0.14) 44%, rgba(94, 234, 212, 0.14) 54%, transparent 74%) !important;
  background-size: 260% 100% !important;
  animation: chatcraft-holo-sweep 4.2s ease-in-out infinite !important;
}

@keyframes chatcraft-holo-sweep {
  0%, 18% { background-position: 140% 0; }
  55%, 100% { background-position: -140% 0; }
}`);
  }

  if (hasOrnament) {
    const ornColor = sanitizeCssColor(layout.cardOrnamentColor, '#5EEAD4');
    const encColor = encodeURIComponent(ornColor);
    if (layout.cardOrnament === 'hud-brackets') {
      parts.push(`yt-live-chat-text-message-renderer::after {
  content: "" !important;
  position: absolute !important;
  inset: -1px !important;
  pointer-events: none !important;
  z-index: 6 !important;
  background:
    linear-gradient(${ornColor}, ${ornColor}) top left / 10px 2px no-repeat,
    linear-gradient(${ornColor}, ${ornColor}) top left / 2px 10px no-repeat,
    linear-gradient(${ornColor}, ${ornColor}) top right / 10px 2px no-repeat,
    linear-gradient(${ornColor}, ${ornColor}) top right / 2px 10px no-repeat,
    linear-gradient(${ornColor}, ${ornColor}) bottom left / 10px 2px no-repeat,
    linear-gradient(${ornColor}, ${ornColor}) bottom left / 2px 10px no-repeat,
    linear-gradient(${ornColor}, ${ornColor}) bottom right / 10px 2px no-repeat,
    linear-gradient(${ornColor}, ${ornColor}) bottom right / 2px 10px no-repeat !important;
}`);
    } else if (layout.cardOrnament === 'washi-tape') {
      parts.push(`yt-live-chat-text-message-renderer::after {
  content: "" !important;
  position: absolute !important;
  top: 2px !important;
  left: 50% !important;
  width: 44px !important;
  height: 8px !important;
  transform: translateX(-50%) rotate(-1.5deg) !important;
  background-color: ${hexToRgba(ornColor, 62)} !important;
  border: 1px dashed ${hexToRgba(ornColor, 90)} !important;
  pointer-events: none !important;
  z-index: 6 !important;
}`);
    } else {
      const svgMap: Record<string, { svg: string; pos: string; size: string }> = {
        sparkles: {
          svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='${encColor}'><path d='M12 1l2.4 7.2L22 10.6l-7.6 2.4L12 20.2l-2.4-7.2L2 10.6l7.6-2.4z'/></svg>`,
          pos: 'top: 4px !important;\n  right: 5px !important;',
          size: 'width: 14px !important;\n  height: 14px !important;',
        },
        'pixel-heart': {
          svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='${encColor}'><path d='M3 2h3v2h4V2h3v2h2v4h-2v2h-2v2H9v2H7v-2H5v-2H3V8H1V4h2z'/></svg>`,
          pos: 'top: 4px !important;\n  right: 6px !important;',
          size: 'width: 13px !important;\n  height: 13px !important;',
        },
        crown: {
          svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 18' fill='${encColor}'><path d='M2 16L0 4l7 5 5-8 5 8 7-5-2 12H2z'/></svg>`,
          pos: 'top: 3px !important;\n  right: 6px !important;',
          size: 'width: 16px !important;\n  height: 12px !important;',
        },
      };
      const chosen = svgMap[layout.cardOrnament ?? 'sparkles'];
      if (chosen) {
        parts.push(`yt-live-chat-text-message-renderer::after {
  content: "" !important;
  position: absolute !important;
  ${chosen.pos}
  ${chosen.size}
  background: url("data:image/svg+xml,${chosen.svg}") center / contain no-repeat !important;
  filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.45)) !important;
  pointer-events: none !important;
  z-index: 6 !important;
}`);
      }
    }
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
    const badgeGap = Math.max(0, Math.min(16, avatarAndMeta.badgeGap ?? 4));
    avatarLines.push(`yt-live-chat-author-chip #chat-badges,
yt-live-chat-author-chip #prepend-chat-badges {
  display: inline-flex !important;
  align-items: center !important;
  gap: ${badgeGap}px !important;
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
  height: ${avatarAndMeta.badgeSize}px !important;${avatarAndMeta.badgeGlow ? '\n  filter: drop-shadow(0 0 5px rgba(255, 255, 255, 0.55)) !important;' : ''}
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

  if (avatarAndMeta.emoteAnimation && avatarAndMeta.emoteAnimation !== 'none') {
    const emoteAnimRule =
      avatarAndMeta.emoteAnimation === 'pop'
        ? 'chatcraft-emote-pop 420ms cubic-bezier(0.34, 1.56, 0.64, 1) both'
        : avatarAndMeta.emoteAnimation === 'wiggle'
          ? 'chatcraft-emote-wiggle 2.2s ease-in-out infinite'
          : 'chatcraft-emote-float 2.4s ease-in-out infinite';
    const emoteKeyframe =
      avatarAndMeta.emoteAnimation === 'pop'
        ? `@keyframes chatcraft-emote-pop {\n  0% { transform: scale(0.35); opacity: 0; }\n  100% { transform: scale(1); opacity: 1; }\n}`
        : avatarAndMeta.emoteAnimation === 'wiggle'
          ? `@keyframes chatcraft-emote-wiggle {\n  0%, 100% { transform: rotate(0deg); }\n  25% { transform: rotate(-8deg); }\n  75% { transform: rotate(8deg); }\n}`
          : `@keyframes chatcraft-emote-float {\n  0%, 100% { transform: translateY(0); }\n  50% { transform: translateY(-3px); }\n}`;
    parts.push(`yt-live-chat-text-message-renderer #message img.emoji,
yt-live-chat-text-message-renderer #message .cc-emote {
  display: inline-block !important;
  animation: ${emoteAnimRule} !important;
}

${emoteKeyframe}`);
  }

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
