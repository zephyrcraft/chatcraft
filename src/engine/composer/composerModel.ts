import type {
  CardComposerConfig,
  CardComposerElementBoxStyle,
  CardComposerElementConfig,
  CardComposerElementId,
  CardComposerMediaStyle,
  ChatThemeConfig,
  PreviewMessageKind,
} from '../../types/theme';
import {
  CARD_COMPOSER_CARD_MAP,
  computeAutoAnchor,
  createDefaultElementBoxStyle,
  createDefaultElementConfig,
  type RectLike,
} from '../css/cardComposer';
import { mergeCardLayoutOnly } from '../css/cardRecipes';

export const TEXT_CARD_KINDS: PreviewMessageKind[] = [
  'regular',
  'member',
  'moderator',
  'owner',
];

export function clampComposerNumber(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function isCardHiddenByConfig(
  kind: PreviewMessageKind,
  config: ChatThemeConfig
): boolean {
  switch (kind) {
    case 'superchat':
      return !config.events.superChat.show;
    case 'supersticker':
      return !config.events.superSticker.show;
    case 'membership':
      return !config.events.membership.show;
    case 'gift':
      return !config.events.gift.show;
    default:
      return false;
  }
}

export function isElementHiddenByConfig(
  kind: PreviewMessageKind,
  elId: CardComposerElementId,
  config: ChatThemeConfig
): boolean {
  if (elId === 'timestamp') return !config.avatarAndMeta.showTimestamp;
  if (elId === 'avatar') {
    if (!config.avatarAndMeta.showAvatar) return true;
    if (kind === 'regular' || kind === 'member' || kind === 'moderator' || kind === 'owner') {
      return Boolean(config.roles[kind].hideAvatar);
    }
    return false;
  }
  if (elId === 'badges') {
    if (!config.avatarAndMeta.showBadges) return true;
    if (kind === 'member' || kind === 'moderator' || kind === 'owner') {
      return Boolean(config.roles[kind].hideBadges);
    }
    return false;
  }
  return false;
}

/**
 * Canonical CardComposerConfig pruner: strips empty element entries and empty card objects,
 * returning `undefined` when no overrides remain.
 */
export function pruneComposerConfig(
  next: CardComposerConfig | undefined
): CardComposerConfig | undefined {
  if (!next) return undefined;
  const cleaned: CardComposerConfig = {};
  let hasAny = false;
  for (const [kindKey, cardCfg] of Object.entries(next) as Array<
    [PreviewMessageKind, CardComposerConfig[PreviewMessageKind]]
  >) {
    if (!cardCfg) continue;
    const entries = Object.entries(cardCfg.elements ?? {}).filter(([, v]) => Boolean(v));
    if (
      entries.length > 0 ||
      cardCfg.cardWidth !== undefined ||
      cardCfg.cardMinHeight !== undefined ||
      cardCfg.headerMinHeight !== undefined
    ) {
      cleaned[kindKey] = {
        ...(cardCfg.cardWidth !== undefined ? { cardWidth: cardCfg.cardWidth } : {}),
        ...(cardCfg.cardMinHeight !== undefined ? { cardMinHeight: cardCfg.cardMinHeight } : {}),
        ...(cardCfg.headerMinHeight !== undefined
          ? { headerMinHeight: cardCfg.headerMinHeight }
          : {}),
        ...(cardCfg.allowOverflow !== undefined ? { allowOverflow: cardCfg.allowOverflow } : {}),
        elements: Object.fromEntries(entries),
      };
      hasAny = true;
    }
  }
  return hasAny ? cleaned : undefined;
}

export function resolveElementConfig(
  composer: CardComposerConfig | undefined,
  activeCard: PreviewMessageKind,
  elId: CardComposerElementId,
  measured?: { cardRect: RectLike | null; elRect?: RectLike }
): CardComposerElementConfig {
  const existing = composer?.[activeCard]?.elements?.[elId];
  if (existing) return existing;
  const cardMeta = CARD_COMPOSER_CARD_MAP[activeCard];
  const meta = cardMeta.elements.find((e) => e.id === elId);
  const base = createDefaultElementConfig(meta?.defaultMode ?? 'anchored');
  if (base.mode === 'anchored' && measured?.cardRect && measured.elRect) {
    const auto = computeAutoAnchor(measured.elRect, measured.cardRect);
    return { ...base, ...auto };
  }
  return base;
}

export function patchComposerElement(
  composer: CardComposerConfig | undefined,
  activeCard: PreviewMessageKind,
  elId: CardComposerElementId,
  patch: Partial<CardComposerElementConfig>,
  measured?: { cardRect: RectLike | null; elRect?: RectLike }
): CardComposerConfig | undefined {
  const currentCard = composer?.[activeCard];
  const cardMeta = CARD_COMPOSER_CARD_MAP[activeCard];
  const meta = cardMeta.elements.find((e) => e.id === elId);
  const fallback = resolveElementConfig(composer, activeCard, elId, measured);
  const merged: CardComposerElementConfig = {
    ...fallback,
    ...patch,
    mode: patch.mode ?? fallback.mode ?? meta?.defaultMode ?? 'anchored',
  };
  return pruneComposerConfig({
    ...(composer ?? {}),
    [activeCard]: {
      ...(currentCard ?? { elements: {} }),
      allowOverflow: currentCard?.allowOverflow ?? false,
      elements: {
        ...(currentCard?.elements ?? {}),
        [elId]: merged,
      },
    },
  });
}

export function patchComposerElementBox(
  composer: CardComposerConfig | undefined,
  activeCard: PreviewMessageKind,
  elId: CardComposerElementId,
  boxPatch: Partial<CardComposerElementBoxStyle>
): CardComposerConfig | undefined {
  const currentEl = resolveElementConfig(composer, activeCard, elId);
  const baseBox = currentEl.box ?? createDefaultElementBoxStyle();
  return patchComposerElement(composer, activeCard, elId, {
    box: {
      ...baseBox,
      ...boxPatch,
    },
  });
}

export function patchComposerElementMedia(
  composer: CardComposerConfig | undefined,
  activeCard: PreviewMessageKind,
  elId: CardComposerElementId,
  mediaPatch: Partial<CardComposerMediaStyle>
): CardComposerConfig | undefined {
  const currentEl = resolveElementConfig(composer, activeCard, elId);
  const nextMedia: CardComposerMediaStyle = {
    ...(currentEl.media ?? {}),
    ...mediaPatch,
  };
  const hasAny =
    (nextMedia.shape && nextMedia.shape !== 'auto') ||
    (nextMedia.ringWidth && nextMedia.ringWidth > 0) ||
    Boolean(nextMedia.glowEnabled);
  return patchComposerElement(composer, activeCard, elId, {
    media: hasAny ? nextMedia : undefined,
  });
}

export function resetComposerElement(
  composer: CardComposerConfig | undefined,
  activeCard: PreviewMessageKind,
  elId: CardComposerElementId
): CardComposerConfig | undefined {
  const currentCard = composer?.[activeCard];
  if (!currentCard?.elements?.[elId]) return composer;
  const nextElements = { ...currentCard.elements };
  delete nextElements[elId];
  return pruneComposerConfig({
    ...(composer ?? {}),
    [activeCard]: {
      ...currentCard,
      elements: nextElements,
    },
  });
}

export function resetComposerCard(
  composer: CardComposerConfig | undefined,
  activeCard: PreviewMessageKind
): CardComposerConfig | undefined {
  if (!composer?.[activeCard]) return composer;
  const next = { ...composer };
  delete next[activeCard];
  return pruneComposerConfig(next);
}

export function copyComposerCard(
  composer: CardComposerConfig | undefined,
  targetCard: PreviewMessageKind,
  sourceCard: PreviewMessageKind
): CardComposerConfig | undefined {
  const sourceCfg = composer?.[sourceCard];
  if (!sourceCfg) {
    return resetComposerCard(composer, targetCard);
  }
  return pruneComposerConfig({
    ...(composer ?? {}),
    [targetCard]: structuredClone(sourceCfg),
  });
}

export function applyComposerCardToAllTextRoles(
  composer: CardComposerConfig | undefined,
  sourceCard: PreviewMessageKind
): CardComposerConfig | undefined {
  const currentCfg = composer?.[sourceCard];
  const next: CardComposerConfig = { ...(composer ?? {}) };
  for (const kind of TEXT_CARD_KINDS) {
    if (currentCfg) {
      next[kind] = structuredClone(currentCfg);
    } else {
      delete next[kind];
    }
  }
  return pruneComposerConfig(next);
}

export function applyComposerLayoutOnlyToAllTextRoles(
  composer: CardComposerConfig | undefined,
  sourceCard: PreviewMessageKind
): CardComposerConfig | undefined {
  const currentCfg = composer?.[sourceCard];
  if (!currentCfg) return composer;
  const next: CardComposerConfig = { ...(composer ?? {}) };
  for (const kind of TEXT_CARD_KINDS) {
    if (kind === sourceCard) continue;
    next[kind] = mergeCardLayoutOnly(kind, currentCfg, composer?.[kind]);
  }
  return pruneComposerConfig(next);
}

export function reorderComposerLayers(
  composer: CardComposerConfig | undefined,
  activeCard: PreviewMessageKind,
  sourceId: CardComposerElementId,
  targetId: CardComposerElementId,
  edge: 'before' | 'after' = 'before'
): CardComposerConfig | undefined {
  if (sourceId === targetId) return composer;
  const cardMeta = CARD_COMPOSER_CARD_MAP[activeCard];
  const currentCard = composer?.[activeCard];
  const ordered = [...cardMeta.elements].sort((a, b) => {
    const za = currentCard?.elements?.[a.id]?.zIndex ?? 0;
    const zb = currentCard?.elements?.[b.id]?.zIndex ?? 0;
    return zb - za;
  });
  const fromIdx = ordered.findIndex((e) => e.id === sourceId);
  if (fromIdx < 0) return composer;

  const reordered = [...ordered];
  const [moved] = reordered.splice(fromIdx, 1);
  const targetIdxAfterRemove = reordered.findIndex((e) => e.id === targetId);
  if (targetIdxAfterRemove < 0) return composer;
  const insertAt = edge === 'after' ? targetIdxAfterRemove + 1 : targetIdxAfterRemove;
  reordered.splice(insertAt, 0, moved);

  const nextElements: Partial<Record<CardComposerElementId, CardComposerElementConfig>> = {
    ...(currentCard?.elements ?? {}),
  };
  const total = reordered.length;
  reordered.forEach((meta, idx) => {
    const newZ = total - idx;
    const base = nextElements[meta.id] ?? resolveElementConfig(composer, activeCard, meta.id);
    nextElements[meta.id] = { ...base, zIndex: newZ };
  });

  return pruneComposerConfig({
    ...(composer ?? {}),
    [activeCard]: {
      ...(currentCard ?? { elements: {} }),
      allowOverflow: currentCard?.allowOverflow ?? false,
      elements: nextElements,
    },
  });
}
