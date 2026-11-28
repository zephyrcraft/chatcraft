import { describe, expect, it } from 'vitest';
import {
  buildTextOutlineShadow,
  generateYouTubeChatCss,
  hexToRgba,
  minifyCss,
  sanitizeFontFamily,
} from '../cssGenerator';
import { BUILT_IN_PRESETS, DEFAULT_THEME_CONFIG } from '../../data/presets';

describe('cssGenerator', () => {
  it('converts 6-digit hex and opacity (0-100) to rgba()', () => {
    expect(hexToRgba('#0F0F23', 80)).toBe('rgba(15, 15, 35, 0.8)');
    expect(hexToRgba('#ffffff', 0)).toBe('rgba(255, 255, 255, 0)');
  });

  it('places Google Font @import on the very first line when fontSource is google', () => {
    const css = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      typography: { ...DEFAULT_THEME_CONFIG.typography, fontSource: 'google', fontFamily: 'Poppins' },
    });
    expect(css.startsWith("@import url('https://fonts.googleapis.com/css2?family=Poppins:")).toBe(true);
  });

  it('omits @import when fontSource is custom and sanitizes dangerous characters in fontFamily', () => {
    expect(sanitizeFontFamily('MyFont"; } body { display: none')).toBe('MyFont body display none');
    const css = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      typography: {
        ...DEFAULT_THEME_CONFIG.typography,
        fontSource: 'custom',
        fontFamily: 'Segoe UI"; } * { color: red',
      },
    });
    expect(css).not.toContain('@import');
    expect(css).not.toContain('"; }');
  });

  it('emits YouTube native DOM selectors for chrome hiding, roles, and special events', () => {
    const css = generateYouTubeChatCss(DEFAULT_THEME_CONFIG);
    expect(css).toContain('yt-live-chat-renderer');
    expect(css).toContain('yt-live-chat-text-message-renderer');
    expect(css).toContain('yt-live-chat-author-chip');
    expect(css).toContain('[type="owner"]');
    expect(css).toContain('[type="moderator"]');
    expect(css).toContain('[type="member"]');
    expect(css).toContain('yt-live-chat-paid-message-renderer');
    expect(css).toContain('yt-live-chat-paid-sticker-renderer');
    expect(css).toContain('yt-live-chat-membership-item-renderer');
  });

  it('combines entrance animation and auto-hide fade-out into a single comma-separated animation property', () => {
    const css = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      animation: {
        entrance: 'slide-up',
        durationMs: 300,
        autoHideEnabled: true,
        autoHideDelaySec: 15,
        autoHideFadeMs: 500,
      },
    });
    expect(css).toContain('@keyframes chatcraft-in');
    expect(css).toContain('@keyframes chatcraft-out');
    expect(css).toMatch(/animation:\s*chatcraft-in 300ms[^;]+,\s*chatcraft-out 500ms[^;]+15s forwards !important;/);
  });

  it('generates multi-directional text-shadow for outline and none when width is 0', () => {
    expect(buildTextOutlineShadow(0, '#000000')).toBe('none');
    expect(buildTextOutlineShadow(2, '#000000')).toContain('2px 0 0 #000000');
  });

  it('appends user customCss at the end and compiles all 6 built-in presets with balanced braces', () => {
    for (const preset of BUILT_IN_PRESETS) {
      const css = generateYouTubeChatCss(preset.config);
      const opens = (css.match(/\{/g) ?? []).length;
      const closes = (css.match(/\}/g) ?? []).length;
      expect(opens).toBeGreaterThan(5);
      expect(opens).toBe(closes);
    }
    const withCustom = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      customCss: '/* my tweak */\n#message { letter-spacing: 0.5px; }',
    });
    expect(withCustom.trim().endsWith('#message { letter-spacing: 0.5px; }')).toBe(true);
  });

  it('targets real YouTube OBS DOM quirks: #item-scroller, #author-photo img, font-family on #message, and empty nodes', () => {
    const css = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      avatarAndMeta: { ...DEFAULT_THEME_CONFIG.avatarAndMeta, showAvatar: true },
    });
    expect(css).toContain('yt-live-chat-item-list-renderer #item-scroller');
    expect(css).toContain('yt-live-chat-text-message-renderer #author-photo img');
    expect(css).toContain('yt-live-chat-text-message-renderer #message');
    expect(css).toContain('yt-live-chat-text-message-renderer #deleted-state');
    expect(css).toContain('yt-live-chat-text-message-renderer #before-content-buttons');
    expect(css).toContain('yt-live-chat-text-message-renderer #menu');
    expect(css).toContain('scrollbar-width: none !important;');
  });

  it('emits gift selectors and hides the gift view-model when disabled', () => {
    const shown = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      events: {
        ...DEFAULT_THEME_CONFIG.events,
        gift: { ...DEFAULT_THEME_CONFIG.events.gift, useCustomBg: true },
      },
    });
    expect(shown).toContain('yt-gift-message-view-model');
    expect(shown).toContain('yt-gift-message-view-model #gift-message-v2');

    const hidden = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      events: {
        ...DEFAULT_THEME_CONFIG.events,
        gift: { ...DEFAULT_THEME_CONFIG.events.gift, show: false },
      },
    });
    expect(hidden).toMatch(/yt-gift-message-view-model,\s*#gift-message-v2 \{\s*display: none !important;/);
  });

  it('compiles all 11 animated entrance styles with valid @keyframes chatcraft-in and balanced braces', () => {
    const styles = [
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

    for (const entrance of styles) {
      const css = generateYouTubeChatCss({
        ...DEFAULT_THEME_CONFIG,
        animation: { ...DEFAULT_THEME_CONFIG.animation, entrance },
      });
      expect(css).toContain('@keyframes chatcraft-in');
      expect(css).toContain('animation: chatcraft-in');
      expect(css).toContain('yt-live-chat-paid-message-renderer,\nyt-live-chat-paid-sticker-renderer,\nyt-live-chat-membership-item-renderer,\nyt-gift-message-view-model');
      const opens = (css.match(/\{/g) ?? []).length;
      const closes = (css.match(/\}/g) ?? []).length;
      expect(opens).toBe(closes);
    }
  });

  it('supports horizontal bottom-bar layout, per-role card highlights, and CSS minification', () => {
    const css = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      layout: {
        ...DEFAULT_THEME_CONFIG.layout,
        messageLayout: 'horizontal',
        messageGap: 14,
        paddingX: 16,
        paddingY: 6,
      },
      roles: {
        ...DEFAULT_THEME_CONFIG.roles,
        owner: {
          ...DEFAULT_THEME_CONFIG.roles.owner,
          useCardHighlight: true,
          cardBgColor: '#261C0A',
          cardBorderColor: '#F59E0B',
        },
      },
    });
    expect(css).toContain('flex-direction: row !important;');
    expect(css).toContain('gap: 14px !important;');
    expect(css).toContain('white-space: nowrap !important;');
    expect(css).toContain('yt-live-chat-item-list-renderer #items > * {\n  margin: 0 !important;\n}');
    expect(css).toContain('yt-gift-message-view-model {\n  display: inline-flex !important;\n  align-items: center !important;\n  flex-shrink: 0 !important;\n  margin: 0 !important;\n  padding: 0 !important;');
    expect(css).toContain('yt-live-chat-paid-message-renderer {\n  display: inline-flex !important;\n  align-items: center !important;\n  flex-shrink: 0 !important;\n  margin: 0 !important;\n  padding: 0 !important;');
    expect(css).toContain('padding: 6px 16px !important;');
    expect(css).toContain('yt-live-chat-text-message-renderer[author-type="owner"] {');
    expect(css).toContain('border-color: #F59E0B !important;');

    const min = minifyCss(css);
    expect(min.length).toBeLessThan(css.length);
    expect(min).not.toContain('/* Generated by ChatCraft');
    expect(min.startsWith('@import url(')).toBe(true);
  });

  it('emits edge fade mask (top/left), gradient card backgrounds, and custom emote sizes', () => {
    const verticalCss = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      layout: {
        ...DEFAULT_THEME_CONFIG.layout,
        messageLayout: 'stacked',
        edgeFadeEnabled: true,
        edgeFadeSize: 22,
        useGradientBg: true,
        gradientColor2: '#1E3A5F',
        gradientAngle: 120,
      },
      typography: {
        ...DEFAULT_THEME_CONFIG.typography,
        emoteSize: 28,
      },
    });
    expect(verticalCss).toContain('mask-image: linear-gradient(to bottom, transparent 0%, #000 22%, #000 100%) !important;');
    expect(verticalCss).toContain('background-image: linear-gradient(120deg,');
    expect(verticalCss).toContain('width: 28px !important;');

    const horizontalCss = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      layout: {
        ...DEFAULT_THEME_CONFIG.layout,
        messageLayout: 'horizontal',
        edgeFadeEnabled: true,
        edgeFadeSize: 15,
      },
    });
    expect(horizontalCss).toContain('mask-image: linear-gradient(to right, transparent 0%, #000 15%, #000 100%) !important;');
  });

  it('supports hybrid custom card images in Fill and 9-Slice Frame modes and rejects unsafe URLs', () => {
    const fillCss = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      layout: {
        ...DEFAULT_THEME_CONFIG.layout,
        cardImageEnabled: true,
        cardImageMode: 'fill',
        cardImageUrl: 'https://example.com/card.webp',
      },
    });
    expect(fillCss).toContain('url("https://example.com/card.webp") !important;');
    expect(fillCss).toContain('background-size: cover !important;');

    const frameCss = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      layout: {
        ...DEFAULT_THEME_CONFIG.layout,
        cardImageEnabled: true,
        cardImageMode: 'frame',
        cardImageUrl: 'data:image/webp;base64,UklGRiIAAABXRUJQ',
        cardImageBorderWidth: 16,
        cardImageSlice: 28,
      },
    });
    expect(frameCss).toContain('border-image-source: url("data:image/webp;base64,UklGRiIAAABXRUJQ") !important;');
    expect(frameCss).toContain('border-image-slice: 28 fill !important;');
    expect(frameCss).toContain('border-width: 16px !important;');

    const unsafeCss = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      layout: {
        ...DEFAULT_THEME_CONFIG.layout,
        cardImageEnabled: true,
        cardImageMode: 'fill',
        cardImageUrl: 'javascript:alert(1)',
      },
    });
    expect(unsafeCss).not.toContain('javascript:');
  });

  it('supports exit animation styles, max lines, font pairing, role tags, and event shimmer', () => {
    const css = generateYouTubeChatCss({
      ...DEFAULT_THEME_CONFIG,
      layout: {
        ...DEFAULT_THEME_CONFIG.layout,
        messageLayout: 'stacked',
        maxMessageLines: 3,
        hideSystemMessages: true,
      },
      typography: {
        ...DEFAULT_THEME_CONFIG.typography,
        fontSource: 'google',
        fontFamily: 'Inter',
        useSeparateAuthorFont: true,
        authorFontSource: 'google',
        authorFontFamily: 'Space Grotesk',
      },
      roles: {
        ...DEFAULT_THEME_CONFIG.roles,
        owner: {
          ...DEFAULT_THEME_CONFIG.roles.owner,
          tagText: 'HOST',
          tagTextColor: '#0B0C0E',
          tagBgColor: '#D4F92A',
        },
      },
      events: {
        ...DEFAULT_THEME_CONFIG.events,
        superChat: { ...DEFAULT_THEME_CONFIG.events.superChat, shimmer: true },
      },
      animation: {
        ...DEFAULT_THEME_CONFIG.animation,
        autoHideEnabled: true,
        exitStyle: 'blur-out',
        autoHideFadeMs: 600,
      },
    });

    expect(css).toContain('family=Inter:');
    expect(css).toContain('family=Space+Grotesk:');
    expect(css).toContain('-webkit-line-clamp: 3 !important;');
    expect(css).toContain('yt-live-chat-viewer-engagement-message-renderer');
    // Both comma-separated owner selectors must target ::before so #author-name text is preserved
    expect(css).toContain('yt-live-chat-text-message-renderer[author-type="owner"] yt-live-chat-author-chip #author-name::before,');
    expect(css).toContain('yt-live-chat-author-chip #author-name[type="owner"]::before {');
    expect(css).toContain('content: "HOST" !important;');
    expect(css).toContain('background-color: #D4F92A !important;');
    expect(css).toContain('color: #0B0C0E !important;');
    expect(css).toContain('@keyframes chatcraft-shimmer');
    expect(css).not.toContain('transform: translateX(-120%) !important;');
    expect(css).toContain('filter: blur(8px)');
  });
});
