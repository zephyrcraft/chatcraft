import type {
  CardComposerCardConfig,
  CardComposerElementConfig,
  CardComposerElementId,
  PreviewMessageKind,
} from '../../types/theme';
import { CARD_COMPOSER_CARD_MAP, createDefaultElementConfig } from './cardComposer';

export type CardRecipeId = 'nameplate' | 'rpg' | 'cyber-hud' | 'bubble';

export interface CardRecipeDefinition {
  id: CardRecipeId;
  labelKey:
    | 'composer.recipeNameplate'
    | 'composer.recipeRpg'
    | 'composer.recipeCyberHud'
    | 'composer.recipeBubble';
}

export const CARD_RECIPES: CardRecipeDefinition[] = [
  { id: 'nameplate', labelKey: 'composer.recipeNameplate' },
  { id: 'rpg', labelKey: 'composer.recipeRpg' },
  { id: 'cyber-hud', labelKey: 'composer.recipeCyberHud' },
  { id: 'bubble', labelKey: 'composer.recipeBubble' },
];

type PositionPatch = Pick<
  CardComposerElementConfig,
  'mode' | 'anchorX' | 'anchorY' | 'x' | 'y' | 'rotate' | 'scale' | 'skewX' | 'skewY' | 'zIndex'
> &
  Pick<CardComposerElementConfig, 'attachTo' | 'attachSide' | 'attachAlign' | 'attachGap'>;

const RECIPE_POSITIONS: Record<
  CardRecipeId,
  {
    cardMinHeight?: number;
    elements: Partial<Record<CardComposerElementId, PositionPatch>>;
  }
> = {
  nameplate: {
    cardMinHeight: 74,
    elements: {
      avatar: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        x: 10,
        y: 12,
        rotate: 0,
        scale: 1,
        skewX: 0,
        skewY: 0,
        zIndex: 3,
      },
      author: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        x: 52,
        y: 8,
        rotate: 0,
        scale: 1,
        skewX: 0,
        skewY: 0,
        zIndex: 4,
      },
      badges: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        attachTo: 'author',
        attachSide: 'right',
        attachAlign: 'center',
        attachGap: 6,
        x: 0,
        y: 0,
        rotate: 0,
        scale: 1,
        skewX: 0,
        skewY: 0,
        zIndex: 4,
      },
      timestamp: {
        mode: 'anchored',
        anchorX: 'right',
        anchorY: 'top',
        x: -10,
        y: 10,
        rotate: 0,
        scale: 0.9,
        skewX: 0,
        skewY: 0,
        zIndex: 2,
      },
      message: {
        mode: 'flow',
        anchorX: 'left',
        anchorY: 'top',
        x: 42,
        y: 26,
        rotate: 0,
        scale: 1,
        skewX: 0,
        skewY: 0,
        zIndex: 1,
      },
    },
  },
  rpg: {
    cardMinHeight: 82,
    elements: {
      avatar: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        x: 10,
        y: 12,
        rotate: 0,
        scale: 1.25,
        skewX: 0,
        skewY: 0,
        zIndex: 4,
      },
      author: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        x: 62,
        y: 10,
        rotate: 0,
        scale: 1.05,
        skewX: 0,
        skewY: 0,
        zIndex: 4,
      },
      badges: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        attachTo: 'author',
        attachSide: 'right',
        attachAlign: 'center',
        attachGap: 6,
        x: 0,
        y: 0,
        rotate: 0,
        scale: 1,
        skewX: 0,
        skewY: 0,
        zIndex: 4,
      },
      timestamp: {
        mode: 'anchored',
        anchorX: 'right',
        anchorY: 'bottom',
        x: -10,
        y: -8,
        rotate: 0,
        scale: 0.85,
        skewX: 0,
        skewY: 0,
        zIndex: 2,
      },
      message: {
        mode: 'flow',
        anchorX: 'left',
        anchorY: 'top',
        x: 52,
        y: 30,
        rotate: 0,
        scale: 1,
        skewX: 0,
        skewY: 0,
        zIndex: 1,
      },
    },
  },
  'cyber-hud': {
    cardMinHeight: 72,
    elements: {
      avatar: {
        mode: 'anchored',
        anchorX: 'right',
        anchorY: 'top',
        x: -10,
        y: 10,
        rotate: 0,
        scale: 1,
        skewX: 0,
        skewY: 0,
        zIndex: 3,
      },
      author: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        x: 12,
        y: 10,
        rotate: 0,
        scale: 1,
        skewX: -6,
        skewY: 0,
        zIndex: 4,
      },
      badges: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        attachTo: 'author',
        attachSide: 'right',
        attachAlign: 'center',
        attachGap: 6,
        x: 0,
        y: 0,
        rotate: 0,
        scale: 1,
        skewX: 0,
        skewY: 0,
        zIndex: 4,
      },
      timestamp: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        attachTo: 'badges',
        attachSide: 'right',
        attachAlign: 'center',
        attachGap: 8,
        x: 0,
        y: 0,
        rotate: 0,
        scale: 0.9,
        skewX: 0,
        skewY: 0,
        zIndex: 2,
      },
      message: {
        mode: 'flow',
        anchorX: 'left',
        anchorY: 'top',
        x: 4,
        y: 28,
        rotate: 0,
        scale: 1,
        skewX: 0,
        skewY: 0,
        zIndex: 1,
      },
    },
  },
  bubble: {
    cardMinHeight: 68,
    elements: {
      avatar: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        x: 10,
        y: 14,
        rotate: 0,
        scale: 1.05,
        skewX: 0,
        skewY: 0,
        zIndex: 3,
      },
      author: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        attachTo: 'avatar',
        attachSide: 'right',
        attachAlign: 'start',
        attachGap: 10,
        x: 0,
        y: -2,
        rotate: 0,
        scale: 1,
        skewX: 0,
        skewY: 0,
        zIndex: 4,
      },
      badges: {
        mode: 'anchored',
        anchorX: 'left',
        anchorY: 'top',
        attachTo: 'author',
        attachSide: 'right',
        attachAlign: 'center',
        attachGap: 5,
        x: 0,
        y: 0,
        rotate: 0,
        scale: 0.95,
        skewX: 0,
        skewY: 0,
        zIndex: 4,
      },
      timestamp: {
        mode: 'anchored',
        anchorX: 'right',
        anchorY: 'top',
        x: -10,
        y: 10,
        rotate: 0,
        scale: 0.85,
        skewX: 0,
        skewY: 0,
        zIndex: 2,
      },
      message: {
        mode: 'flow',
        anchorX: 'left',
        anchorY: 'top',
        x: 44,
        y: 24,
        rotate: 0,
        scale: 1,
        skewX: 0,
        skewY: 0,
        zIndex: 1,
      },
    },
  },
};

/**
 * Applies a layout recipe to `existingCard`, updating ONLY positional/anchor fields
 * while preserving the user's custom colors, fonts, boxes, media FX, and motions.
 */
export function applyCardRecipeToCard(
  kind: PreviewMessageKind,
  recipeId: CardRecipeId,
  existingCard?: CardComposerCardConfig
): CardComposerCardConfig {
  const cardMeta = CARD_COMPOSER_CARD_MAP[kind];
  const recipe = RECIPE_POSITIONS[recipeId];
  const nextElements: Partial<Record<CardComposerElementId, CardComposerElementConfig>> = {
    ...(existingCard?.elements ?? {}),
  };

  for (const elMeta of cardMeta.elements) {
    const pos = recipe.elements[elMeta.id];
    if (!pos) continue;
    const prev = nextElements[elMeta.id] ?? createDefaultElementConfig(elMeta.defaultMode);
    // If recipe specifies attachTo a missing element on this card (e.g. 'badges' on regular card),
    // fall back to attaching to 'author' or Card anchor cleanly.
    const hasAttachTarget =
      pos.attachTo && cardMeta.elements.some((candidate) => candidate.id === pos.attachTo);
    nextElements[elMeta.id] = {
      ...prev,
      ...pos,
      attachTo: hasAttachTarget ? pos.attachTo : undefined,
      attachSide: hasAttachTarget ? pos.attachSide : undefined,
      attachAlign: hasAttachTarget ? pos.attachAlign : undefined,
      attachGap: hasAttachTarget ? pos.attachGap : undefined,
    };
  }

  return {
    ...(existingCard ?? { elements: {} }),
    allowOverflow: existingCard?.allowOverflow ?? false,
    ...(recipe.cardMinHeight !== undefined ? { cardMinHeight: recipe.cardMinHeight } : {}),
    elements: nextElements,
  };
}

/**
 * Merges ONLY positional/anchor fields from `sourceCard` into `targetCard`,
 * keeping `targetCard`'s existing colors, typography, element boxes, and media FX intact.
 */
export function mergeCardLayoutOnly(
  targetKind: PreviewMessageKind,
  sourceCard: CardComposerCardConfig,
  targetCard?: CardComposerCardConfig
): CardComposerCardConfig {
  const targetMeta = CARD_COMPOSER_CARD_MAP[targetKind];
  const validIds = new Set(targetMeta.elements.map((e) => e.id));
  const nextElements: Partial<Record<CardComposerElementId, CardComposerElementConfig>> = {
    ...(targetCard?.elements ?? {}),
  };

  for (const elMeta of targetMeta.elements) {
    const src = sourceCard.elements[elMeta.id];
    if (!src) continue;
    const prev = nextElements[elMeta.id] ?? createDefaultElementConfig(elMeta.defaultMode);
    const canAttach = Boolean(src.attachTo && validIds.has(src.attachTo));
    nextElements[elMeta.id] = {
      ...prev,
      mode: src.mode,
      anchorX: src.anchorX,
      anchorY: src.anchorY,
      attachTo: canAttach ? src.attachTo : undefined,
      attachSide: canAttach ? src.attachSide : undefined,
      attachAlign: canAttach ? src.attachAlign : undefined,
      attachGap: canAttach ? src.attachGap : undefined,
      x: src.x,
      y: src.y,
      rotate: src.rotate,
      scale: src.scale,
      skewX: src.skewX,
      skewY: src.skewY,
      zIndex: src.zIndex,
    };
  }

  return {
    ...(targetCard ?? { elements: {} }),
    allowOverflow: sourceCard.allowOverflow ?? targetCard?.allowOverflow ?? false,
    ...(sourceCard.cardWidth !== undefined ? { cardWidth: sourceCard.cardWidth } : {}),
    ...(sourceCard.cardMinHeight !== undefined ? { cardMinHeight: sourceCard.cardMinHeight } : {}),
    ...(sourceCard.headerMinHeight !== undefined
      ? { headerMinHeight: sourceCard.headerMinHeight }
      : {}),
    elements: nextElements,
  };
}
