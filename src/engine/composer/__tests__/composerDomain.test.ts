import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME_CONFIG } from '../../../data/presets';
import { canAttachToTarget, createDefaultElementConfig } from '../../css/cardComposer';
import {
  applyComposerLayoutOnlyToAllTextRoles,
  isCardHiddenByConfig,
  isElementHiddenByConfig,
  patchComposerElement,
  patchComposerElementBox,
  patchComposerElementMedia,
  pruneComposerConfig,
  reorderComposerLayers,
  resetComposerElement,
} from '../composerModel';
import { computeAnchoredDragSnap, computeFlowDragSnap } from '../composerSnap';

describe('Composer Domain module', () => {
  it('patches, prunes, and resets elements cleanly without leaving empty card shells', () => {
    const patched = patchComposerElement(undefined, 'member', 'author', { x: 24, y: 8 });
    expect(patched?.member?.elements.author?.x).toBe(24);

    const withBox = patchComposerElementBox(patched, 'member', 'author', {
      enabled: true,
      bgColor: '#111827',
    });
    expect(withBox?.member?.elements.author?.box?.enabled).toBe(true);

    const withMedia = patchComposerElementMedia(withBox, 'member', 'avatar', {
      shape: 'hex',
      ringWidth: 2,
    });
    expect(withMedia?.member?.elements.avatar?.media?.shape).toBe('hex');

    const clearedMedia = patchComposerElementMedia(withMedia, 'member', 'avatar', {
      shape: 'auto',
      ringWidth: 0,
      glowEnabled: false,
    });
    expect(clearedMedia?.member?.elements.avatar?.media).toBeUndefined();

    const afterReset1 = resetComposerElement(clearedMedia, 'member', 'author');
    const afterReset2 = resetComposerElement(afterReset1, 'member', 'avatar');
    expect(afterReset2).toBeUndefined();
    expect(pruneComposerConfig({ member: { elements: {} } })).toBeUndefined();
  });

  it('reorders layers deterministically and applies layout-only across text roles', () => {
    const start = patchComposerElement(undefined, 'member', 'author', {
      x: 40,
      textColor: '#34D399',
    });
    const reordered = reorderComposerLayers(start, 'member', 'badges', 'avatar', 'before');
    expect(reordered?.member?.elements.badges?.zIndex).toBeGreaterThan(
      reordered?.member?.elements.avatar?.zIndex ?? 0
    );

    const withOwnerStyle = patchComposerElement(reordered, 'owner', 'author', {
      x: 0,
      textColor: '#FBBF24',
    });
    const synced = applyComposerLayoutOnlyToAllTextRoles(withOwnerStyle, 'member');
    expect(synced?.owner?.elements.author?.x).toBe(40);
    expect(synced?.owner?.elements.author?.textColor).toBe('#FBBF24');
  });

  it('evaluates card and element visibility from theme config', () => {
    const hiddenEvents = {
      ...DEFAULT_THEME_CONFIG,
      events: {
        ...DEFAULT_THEME_CONFIG.events,
        superChat: { ...DEFAULT_THEME_CONFIG.events.superChat, show: false },
      },
      avatarAndMeta: {
        ...DEFAULT_THEME_CONFIG.avatarAndMeta,
        showTimestamp: false,
      },
    };
    expect(isCardHiddenByConfig('superchat', hiddenEvents)).toBe(true);
    expect(isCardHiddenByConfig('regular', hiddenEvents)).toBe(false);
    expect(isElementHiddenByConfig('member', 'timestamp', hiddenEvents)).toBe(true);
  });

  it('snaps anchored elements magnetically to sibling edges and emits guides', () => {
    const cardRect = { left: 100, top: 100, width: 320, height: 80 };
    const authorRect = { left: 150, top: 112, width: 80, height: 20 }; // right = 230
    const badgeStart = { left: 200, top: 112, width: 18, height: 18 };

    // Dragging badge +28px puts left at 228, within 5px of author's right edge (230)
    const snapped = computeAnchoredDragSnap({
      elId: 'badges',
      startElRect: badgeStart,
      cardRect,
      elRects: { author: authorRect, badges: badgeStart },
      dx: 28,
      dy: 0,
      snapEnabled: true,
      snapThreshold: 5,
    });
    expect(snapped.left).toBe(230);
    expect(snapped.guides).toContainEqual({ axis: 'x', pos: 230 });
  });

  it('snaps flow elements to sibling left edges while respecting bounds', () => {
    const cardRect = { left: 100, top: 100, width: 320, height: 90 };
    const authorRect = { left: 148, top: 110, width: 80, height: 20 };
    const msgStart = { left: 110, top: 140, width: 200, height: 24 };

    // Dragging message +36px puts left at 146, snapping to author's left edge (148)
    const snapped = computeFlowDragSnap({
      elId: 'message',
      startX: 10,
      startY: 0,
      startElRect: msgStart,
      cardRect,
      elRects: { author: authorRect, message: msgStart },
      dx: 36,
      dy: 0,
      maxFlowX: 240,
      minFlowY: 0,
      maxFlowY: 240,
      snapEnabled: true,
      snapThreshold: 5,
    });
    expect(snapped.x).toBe(48);
    expect(snapped.guides).toContainEqual({ axis: 'x', pos: 148 });
  });

  it('blocks DOM-order-invalid CSS Anchor Positioning pairs when target is positioned', () => {
    const anchoredAuthor = createDefaultElementConfig('anchored');
    const anchoredTime = createDefaultElementConfig('anchored');
    const anchoredAvatar = createDefaultElementConfig('anchored');

    // Time (#timestamp) precedes Author (#author-name) in YouTube DOM -> blocked when Author is absolute
    expect(
      canAttachToTarget('regular', { author: anchoredAuthor, timestamp: anchoredTime }, 'timestamp', 'author')
    ).toBe(false);

    // Allowed when Author is still in-flow (not positioned)
    expect(canAttachToTarget('regular', { timestamp: anchoredTime }, 'timestamp', 'author')).toBe(true);

    // Allowed when target precedes element in YouTube DOM (Avatar -> Time, or Time -> Author reversed)
    expect(
      canAttachToTarget('regular', { avatar: anchoredAvatar, timestamp: anchoredTime }, 'timestamp', 'avatar')
    ).toBe(true);
    expect(
      canAttachToTarget('regular', { author: anchoredAuthor, timestamp: anchoredTime }, 'author', 'timestamp')
    ).toBe(true);
  });
});
