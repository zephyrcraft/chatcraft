/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import publicLlmsTxt from '../../../public/llms.txt?raw';
import { GOOGLE_FONTS } from '../../data/fonts';
import { DEFAULT_THEME_CONFIG } from '../../data/presets';
import {
  ANIMATED_BORDERS,
  CARD_ORNAMENTS,
  ENTRANCE_STYLES,
  MESSAGE_LAYOUTS,
} from '../../types/themeSchema';
import {
  buildAiThemePrompt,
  buildLlmsTxt,
  extractJsonFromAiResponse,
  parseAiThemeJson,
} from '../llmPrompt';
import { isLikelyConfigObject } from '../storage/configSanitizer';

describe('isLikelyConfigObject (partial sections)', () => {
  it('accepts partial configs targeting animation, events, avatarAndMeta, or cardComposer', () => {
    expect(isLikelyConfigObject({ animation: { entrance: 'pop' } })).toBe(true);
    expect(isLikelyConfigObject({ events: { superChat: { shimmer: true } } })).toBe(true);
    expect(isLikelyConfigObject({ avatarAndMeta: { showAvatar: false } })).toBe(true);
    expect(isLikelyConfigObject({ cardComposer: { regular: { elements: {} } } })).toBe(true);
    expect(isLikelyConfigObject({ hello: 'world' })).toBe(false);
  });
});

describe('extractJsonFromAiResponse', () => {
  it('strips markdown json fences and surrounding conversational prose', () => {
    const raw =
      'Here is your theme!\n```json\n{"name":"Matcha","config":{"layout":{"borderRadius":16}}}\n```\nEnjoy!';
    expect(extractJsonFromAiResponse(raw)).toBe(
      '{"name":"Matcha","config":{"layout":{"borderRadius":16}}}'
    );
  });

  it('preserves braces inside JSON string values such as customCss', () => {
    const raw =
      'Sure:\n{"name":"CSS Test","config":{"layout":{"borderRadius":8},"customCss":"yt-live-chat-text-message-renderer { color: #fff; }"}}\nDone.';
    const extracted = extractJsonFromAiResponse(raw);
    expect(() => JSON.parse(extracted)).not.toThrow();
    expect(JSON.parse(extracted).config.customCss).toBe(
      'yt-live-chat-text-message-renderer { color: #fff; }'
    );
  });
});

describe('parseAiThemeJson', () => {
  it('parses a wrapped partial theme and merges defaults', () => {
    const raw =
      '```json\n{"name":"Cozy Matcha","config":{"layout":{"containerBgColor":"#1F2D24","borderRadius":18}}}\n```';
    const result = parseAiThemeJson(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.name).toBe('Cozy Matcha');
    expect(result.config.layout.containerBgColor).toBe('#1F2D24');
    expect(result.config.layout.borderRadius).toBe(18);
    expect(result.config.typography.fontFamily).toBeTruthy();
    expect(result.warnings).toEqual([]);
  });

  it('records non-fatal warnings for unknown top-level config keys', () => {
    const raw = '{"layout":{"borderRadius":12},"unknownSection":true}';
    const result = parseAiThemeJson(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.warnings).toContain('unknownSection');
  });

  it('rejects empty input, oversized input, array roots, and invalid syntax with a fixPrompt', () => {
    const empty = parseAiThemeJson('   ');
    expect(empty.ok).toBe(false);

    const oversized = parseAiThemeJson('a'.repeat(2 * 1024 * 1024 + 1));
    expect(oversized.ok).toBe(false);

    const arr = parseAiThemeJson('[1, 2, 3]');
    expect(arr.ok).toBe(false);
    if (!arr.ok) expect(arr.fixPrompt).toContain('JSON');

    const badSyntax = parseAiThemeJson('{"layout": {"borderRadius": 12,}}');
    expect(badSyntax.ok).toBe(false);
    if (!badSyntax.ok) {
      expect(badSyntax.error).toMatch(/JSON/i);
      expect(badSyntax.fixPrompt).toContain(badSyntax.error);
    }

    const unrelated = parseAiThemeJson('{"foo":"bar"}');
    expect(unrelated.ok).toBe(false);
    if (!unrelated.ok) expect(unrelated.fixPrompt).toContain('ChatCraft');
  });
});

describe('buildLlmsTxt & public/llms.txt sync', () => {
  it('embeds live schema enums, Google Fonts, and a self-validating few-shot example', () => {
    const doc = buildLlmsTxt();
    expect(doc.startsWith('# ChatCraft')).toBe(true);
    for (const val of [
      ...MESSAGE_LAYOUTS,
      ...ANIMATED_BORDERS,
      ...CARD_ORNAMENTS,
      ...ENTRANCE_STYLES,
    ]) {
      expect(doc).toContain(val);
    }
    for (const font of GOOGLE_FONTS) {
      expect(doc).toContain(font.family);
    }
    expect(doc).toContain('#RRGGBB');
    expect(doc).not.toContain('#RRGGBBAA');
    const exampleMatch = doc.match(/```json\n([\s\S]*?)\n```/);
    expect(exampleMatch).not.toBeNull();
    const parsed = parseAiThemeJson(exampleMatch![1]);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.warnings).toEqual([]);
      expect(parsed.name).toBeTruthy();
    }
  });

  it('matches public/llms.txt byte-for-byte', () => {
    const expected = buildLlmsTxt();
    const actual = publicLlmsTxt.replace(/\r\n/g, '\n');
    expect(actual).toBe(expected);
  });
});

describe('buildAiThemePrompt', () => {
  it('appends user brief and optional base theme JSON', () => {
    const prompt = buildAiThemePrompt({
      userBrief: 'Cozy matcha VTuber chat',
      baseConfig: DEFAULT_THEME_CONFIG,
      baseName: 'YouTube Default',
    });
    expect(prompt).toContain('# ChatCraft');
    expect(prompt).toContain('Cozy matcha VTuber chat');
    expect(prompt).toContain('"YouTube Default"');
    expect(prompt).toContain('"containerBgColor"');
  });
});
