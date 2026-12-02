import { GOOGLE_FONTS } from '../data/fonts';
import type { ChatThemeConfig } from '../types/theme';
import {
  ALIGNMENTS,
  ANIMATED_BORDERS,
  ANIMATION_EASINGS,
  AVATAR_SHAPES,
  BORDER_RADIUS_STYLES,
  BORDER_STYLES,
  CARD_ORNAMENTS,
  CHAT_DIRECTIONS,
  EMOTE_ANIMATIONS,
  ENTRANCE_STYLES,
  EXIT_STYLES,
  FONT_SOURCES,
  INLINE_SEPARATORS,
  MESSAGE_LAYOUTS,
  SHADOW_PRESETS,
  SURFACE_PATTERNS,
  TEXT_ALIGNS,
  TEXT_TRANSFORMS,
  THEME_BOUNDS,
} from '../types/themeSchema';
import { isLikelyConfigObject, isRecord, mergeWithDefaults } from './storage/configSanitizer';

export interface AiThemePromptOptions {
  userBrief?: string;
  baseConfig?: ChatThemeConfig;
  baseName?: string;
}

const fmt = (values: readonly string[]): string => values.map((v) => `"${v}"`).join(' | ');

const EXAMPLE_AI_THEME_JSON = JSON.stringify(
  {
    name: 'Midnight Matcha',
    config: {
      layout: {
        messageLayout: 'stacked',
        alignment: 'left',
        messageGap: 8,
        paddingX: 14,
        paddingY: 10,
        containerBgColor: '#16211B',
        containerBgOpacity: 92,
        borderWidth: 1,
        borderColor: '#4ADE80',
        borderStyle: 'solid',
        borderRadius: 16,
        borderRadiusStyle: 'bubble-bl',
        shadowPreset: 'soft',
        shadowColor: '#000000',
        surfacePattern: 'dots',
        cardOrnament: 'sparkles',
        cardOrnamentColor: '#86EFAC',
        animatedBorder: 'none',
      },
      typography: {
        fontSource: 'google',
        fontFamily: 'Plus Jakarta Sans',
        authorSize: 13,
        authorWeight: 700,
        messageSize: 15,
        messageWeight: 500,
        lineHeight: 1.4,
        messageColor: '#ECFDF5',
        textOutlineWidth: 0,
      },
      avatarAndMeta: {
        showAvatar: true,
        avatarSize: 28,
        avatarShape: 'circle',
        showBadges: true,
        showTimestamp: false,
      },
      roles: {
        regular: { authorColor: '#A7F3D0', usePill: false, pillBgColor: '#1E293B' },
        member: { authorColor: '#6EE7B7', usePill: true, pillBgColor: '#064E3B' },
        moderator: { authorColor: '#93C5FD', usePill: true, pillBgColor: '#1E3A8A' },
        owner: { authorColor: '#FDE68A', usePill: true, pillBgColor: '#78350F' },
      },
      animation: {
        entrance: 'slide-up',
        durationMs: 280,
        easing: 'smooth',
        autoHideEnabled: false,
      },
    },
  },
  null,
  2
);

export function buildLlmsTxt(): string {
  const googleFontNames = GOOGLE_FONTS.map((f) => `"${f.family}"`).join(', ');

  return [
    '# ChatCraft',
    '',
    '> ChatCraft (https://trychatcraft.vercel.app/) is a browser-based CSS studio for styling YouTube Live Chat overlays in OBS Studio. Use this specification to generate valid ChatCraft theme JSON that users can paste directly into ChatCraft.',
    '',
    '## Output Rules',
    '',
    '- Output ONLY a single valid JSON object (no `//` comments, no trailing commas).',
    '- Wrap the theme as `{ "name": "<Theme Name>", "config": { ... } }`.',
    '- Partial JSON is encouraged: omit any section or field you want left at default. ChatCraft deep-merges defaults automatically.',
    '- Use 6-digit hex colors (`#RRGGBB`); control card transparency via `layout.containerBgOpacity` (`0..100`). Ensure readable WCAG AA contrast (>= 4.5:1) between `typography.messageColor` / role `authorColor` and `layout.containerBgColor`.',
    '- Leave `customCss` omitted or empty (`""`) unless the user explicitly asks for custom CSS.',
    '',
    '## Schema Reference (`config`)',
    '',
    '### `layout`',
    `- alignment: ${fmt(ALIGNMENTS)}`,
    `- messageLayout: ${fmt(MESSAGE_LAYOUTS)}`,
    `- chatDirection: ${fmt(CHAT_DIRECTIONS)}`,
    `- inlineSeparator: ${fmt(INLINE_SEPARATORS)}`,
    `- messageGap: number (0..64), paddingX: number (0..64), paddingY: number (0..64), maxWidth: number (20..100), maxMessageLines: number (0..10, 0 = unlimited)`,
    `- containerBgColor: hex, containerBgOpacity: number (0..100)`,
    `- useGradientBg: boolean, gradientColor2: hex, gradientAngle: number (0..360)`,
    `- paletteCycleEnabled: boolean, paletteCycleColors: hex[] (up to 6)`,
    `- surfacePattern: ${fmt(SURFACE_PATTERNS)}`,
    `- backdropBlur: number (${THEME_BOUNDS.backdropBlur.min}..${THEME_BOUNDS.backdropBlur.max})`,
    `- borderWidth: number (${THEME_BOUNDS.borderWidth.min}..${THEME_BOUNDS.borderWidth.max}), borderColor: hex, borderStyle: ${fmt(BORDER_STYLES)}`,
    `- accentBorderLeftWidth: number (${THEME_BOUNDS.accentBorderWidth.min}..${THEME_BOUNDS.accentBorderWidth.max}), accentBorderLeftColor: hex, accentBorderRightWidth: number (${THEME_BOUNDS.accentBorderWidth.min}..${THEME_BOUNDS.accentBorderWidth.max}), accentBorderRightColor: hex`,
    `- borderRadius: number (${THEME_BOUNDS.borderRadius.min}..${THEME_BOUNDS.borderRadius.max}), borderRadiusStyle: ${fmt(BORDER_RADIUS_STYLES)}, borderRadiusCorners: { tl, tr, br, bl } (0..64, when "custom")`,
    `- shadowPreset: ${fmt(SHADOW_PRESETS)}, shadowColor: hex`,
    `- cardOrnament: ${fmt(CARD_ORNAMENTS)}, cardOrnamentColor: hex`,
    `- animatedBorder: ${fmt(ANIMATED_BORDERS)}, animatedBorderColor: hex, holoSweep: boolean`,
    `- edgeFadeEnabled: boolean, edgeFadeSize: number (${THEME_BOUNDS.edgeFadeSize.min}..${THEME_BOUNDS.edgeFadeSize.max})`,
    `- hideHeader / hideInput / hideTicker / hidePinned / hideSystemMessages: boolean`,
    '',
    '### `typography`',
    `- fontSource: ${fmt(FONT_SOURCES)}`,
    `- fontFamily: string (recommended Google Fonts: ${googleFontNames})`,
    `- useSeparateAuthorFont: boolean, authorFontSource: ${fmt(FONT_SOURCES)}, authorFontFamily: string`,
    `- authorSize: number (10..48), authorWeight: number (400..900), messageSize: number (10..48), messageWeight: number (400..900), emoteSize: number (12..64), lineHeight: number (1..2.5)`,
    `- messageColor: hex, textAlign: ${fmt(TEXT_ALIGNS)}`,
    `- textGradientEnabled: boolean, textGradientColor2: hex, textGradientAngle: number (0..360)`,
    `- authorTransform: ${fmt(TEXT_TRANSFORMS)}, authorItalic: boolean, messageItalic: boolean, letterSpacing: number (-2..6)`,
    `- textOutlineWidth: number (${THEME_BOUNDS.textOutlineWidth.min}..${THEME_BOUNDS.textOutlineWidth.max}), textOutlineColor: hex, authorOutlineWidth: number (0..8)`,
    `- textGlowEnabled: boolean, textGlowBlur: number (0..30), textGlowColor: hex`,
    '',
    '### `avatarAndMeta`',
    `- showAvatar: boolean, avatarSize: number (12..96), avatarShape: ${fmt(AVATAR_SHAPES)}, avatarBorderWidth: number (0..12), avatarBorderColor: hex`,
    `- showBadges: boolean, badgeSize: number (${THEME_BOUNDS.badgeSize.min}..${THEME_BOUNDS.badgeSize.max}), badgeGap: number (${THEME_BOUNDS.badgeGap.min}..${THEME_BOUNDS.badgeGap.max}), badgeGlow: boolean`,
    `- emoteAnimation: ${fmt(EMOTE_ANIMATIONS)}`,
    `- showTimestamp: boolean, timestampColor: hex, timestampSize: number (8..32)`,
    '',
    '### `roles` (`regular`, `member`, `moderator`, `owner`)',
    `- Each role: { authorColor: hex, usePill: boolean, pillBgColor: hex, useMessageOverride?: boolean, messageColorOverride?: hex, useCardHighlight?: boolean, cardBgColor?: hex, cardBorderColor?: hex, tagText?: string (<=12 chars), tagTextColor?: hex, tagBgColor?: hex, hideAvatar?: boolean, hideBadges?: boolean }`,
    '',
    '### `events` (`superChat`, `superSticker`, `membership`, `gift`)',
    `- Each event: { show: boolean, borderRadius: number (0..64), scale: number (0.5..2), useCustomBg: boolean, customBgColor: hex, customHeaderBgColor?: hex, customTextColor: hex, shimmer?: boolean }`,
    '',
    '### `animation`',
    `- entrance: ${fmt(ENTRANCE_STYLES)}`,
    `- durationMs: number (0..5000), easing: ${fmt(ANIMATION_EASINGS)}`,
    `- autoHideEnabled: boolean, exitStyle: ${fmt(EXIT_STYLES)}, autoHideDelaySec: number (1..300), autoHideFadeMs: number (0..5000)`,
    '',
    '### `customCss` (optional)',
    '- String of raw OBS-safe CSS (default `""`). Omit unless specifically requested.',
    '',
    '## Example Output',
    '',
    '```json',
    EXAMPLE_AI_THEME_JSON,
    '```',
    '',
  ].join('\n');
}

export function buildAiThemePrompt(options?: AiThemePromptOptions): string {
  const sections: string[] = [buildLlmsTxt().trimEnd()];

  if (options?.baseConfig) {
    const basePayload = JSON.stringify(
      {
        name: options.baseName?.trim() || 'Current Theme',
        config: options.baseConfig,
      },
      null,
      2
    );
    sections.push(
      '## Starting Theme (Modify This)',
      'Base your changes on this existing ChatCraft theme JSON and keep untouched details cohesive:',
      '```json',
      basePayload,
      '```'
    );
  }

  const trimmedBrief = options?.userBrief?.trim();
  if (trimmedBrief) {
    sections.push(
      '## User Request',
      trimmedBrief,
      '',
      'Generate the ChatCraft JSON theme now. Return ONLY valid JSON.'
    );
  } else {
    sections.push(
      '## User Request',
      'Describe the theme you want here (mood, colors, font style, layout):'
    );
  }

  return `${sections.join('\n\n')}\n`;
}

const MAX_AI_JSON_CHARS = 2 * 1024 * 1024; // 2 MB cap matching presetStorage

const KNOWN_CONFIG_KEYS = new Set([
  'version',
  'layout',
  'typography',
  'avatarAndMeta',
  'roles',
  'events',
  'animation',
  'cardComposer',
  'customCss',
]);

export type AiThemeParseResult =
  | { ok: true; config: ChatThemeConfig; name?: string; warnings: string[] }
  | { ok: false; error: string; fixPrompt: string };

function sliceBalancedJsonObject(input: string): string | null {
  const start = input.indexOf('{');
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < input.length; i += 1) {
    const ch = input[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return input.slice(start, i + 1);
      }
    }
  }

  return null;
}

export function extractJsonFromAiResponse(raw: string): string {
  const cleaned = raw.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return '';

  const fenceRegex = /```(?:json|jsonc)?\s*\r?\n([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(cleaned)) !== null) {
    const block = match[1].trim();
    if (block.startsWith('{')) {
      return sliceBalancedJsonObject(block) ?? block;
    }
  }

  const balanced = sliceBalancedJsonObject(cleaned);
  return balanced ?? cleaned;
}

function buildFixPrompt(errorMessage: string): string {
  return [
    `The JSON you generated failed ChatCraft validation with this error:`,
    `> ${errorMessage}`,
    ``,
    `Please fix it and return ONLY a single valid JSON object (no markdown commentary outside JSON, no // comments, no trailing commas) using this structure:`,
    `{ "name": "Theme Name", "config": { "layout": { ... }, "typography": { ... } } }`,
  ].join('\n');
}

export function parseAiThemeJson(raw: string): AiThemeParseResult {
  if (raw.length > MAX_AI_JSON_CHARS) {
    const error = 'Pasted JSON exceeds maximum allowed size (2 MB).';
    return { ok: false, error, fixPrompt: buildFixPrompt(error) };
  }

  const extracted = extractJsonFromAiResponse(raw);
  if (!extracted) {
    const error = 'No JSON content found. Paste the AI response containing a JSON object.';
    return { ok: false, error, fixPrompt: buildFixPrompt(error) };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extracted);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Syntax error';
    const error = `Invalid JSON syntax: ${detail}`;
    return { ok: false, error, fixPrompt: buildFixPrompt(error) };
  }

  if (!isRecord(parsed)) {
    const error = 'JSON root must be an object (for example: { "name": "...", "config": { ... } }).';
    return { ok: false, error, fixPrompt: buildFixPrompt(error) };
  }

  const candidate = isRecord(parsed.config) ? parsed.config : parsed;
  if (!isLikelyConfigObject(candidate)) {
    const error =
      'Missing ChatCraft theme sections. Include at least one of: layout, typography, avatarAndMeta, roles, events, animation, or cardComposer.';
    return { ok: false, error, fixPrompt: buildFixPrompt(error) };
  }

  const warnings: string[] = [];
  for (const key of Object.keys(candidate)) {
    if (!KNOWN_CONFIG_KEYS.has(key)) {
      warnings.push(key);
    }
  }

  const name =
    typeof parsed.name === 'string' && parsed.name.trim()
      ? parsed.name.trim().slice(0, 80)
      : undefined;

  return {
    ok: true,
    config: mergeWithDefaults(candidate),
    ...(name ? { name } : {}),
    warnings,
  };
}
