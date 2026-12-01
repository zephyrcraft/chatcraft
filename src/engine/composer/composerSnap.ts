import type { CardComposerElementId } from '../../types/theme';
import type { RectLike } from '../css/cardComposer';
import { clampComposerNumber } from './composerModel';

export interface SnapGuide {
  axis: 'x' | 'y';
  pos: number;
}

interface SnapCandidate {
  target: number;
  guidePos: number;
}

function pickNearestCandidate(
  value: number,
  candidates: SnapCandidate[],
  threshold: number
): SnapCandidate | null {
  let bestDist = threshold + 1;
  let best: SnapCandidate | null = null;
  for (const cand of candidates) {
    const dist = Math.abs(value - cand.target);
    if (dist <= threshold && dist < bestDist) {
      bestDist = dist;
      best = cand;
    }
  }
  return best;
}

export function computeAnchoredDragSnap(args: {
  elId: CardComposerElementId;
  startElRect: RectLike;
  cardRect: RectLike;
  elRects: Partial<Record<CardComposerElementId, RectLike>>;
  dx: number;
  dy: number;
  snapEnabled: boolean;
  snapThreshold: number;
}): { left: number; top: number; guides: SnapGuide[] } {
  const { elId, startElRect, cardRect, elRects, dx, dy, snapEnabled, snapThreshold } = args;
  let nextLeft = startElRect.left + dx;
  let nextTop = startElRect.top + dy;
  const guides: SnapGuide[] = [];

  if (!snapEnabled) {
    return { left: nextLeft, top: nextTop, guides };
  }

  const snapDist = snapThreshold + 1;
  const w = startElRect.width;
  const h = startElRect.height;
  const cardLeft = cardRect.left;
  const cardRight = cardRect.left + cardRect.width;
  const cardCenterX = cardRect.left + cardRect.width / 2;
  const cardTop = cardRect.top;
  const cardBottom = cardRect.top + cardRect.height;
  const cardCenterY = cardRect.top + cardRect.height / 2;

  const xCandidates: SnapCandidate[] = [
    { target: cardLeft, guidePos: cardLeft },
    { target: cardCenterX - w / 2, guidePos: cardCenterX },
    { target: cardRight - w, guidePos: cardRight },
  ];
  const yCandidates: SnapCandidate[] = [
    { target: cardTop, guidePos: cardTop },
    { target: cardCenterY - h / 2, guidePos: cardCenterY },
    { target: cardBottom - h, guidePos: cardBottom },
  ];

  for (const [otherId, otherRect] of Object.entries(elRects) as Array<
    [CardComposerElementId, RectLike | undefined]
  >) {
    if (otherId === elId || !otherRect) continue;
    const oLeft = otherRect.left;
    const oRight = otherRect.left + otherRect.width;
    const oCenterX = otherRect.left + otherRect.width / 2;
    const oTop = otherRect.top;
    const oBottom = otherRect.top + otherRect.height;
    const oCenterY = otherRect.top + otherRect.height / 2;

    xCandidates.push(
      { target: oLeft, guidePos: oLeft },
      { target: oRight - w, guidePos: oRight },
      { target: oCenterX - w / 2, guidePos: oCenterX },
      { target: oRight, guidePos: oRight },
      { target: oLeft - w, guidePos: oLeft }
    );
    yCandidates.push(
      { target: oTop, guidePos: oTop },
      { target: oBottom - h, guidePos: oBottom },
      { target: oCenterY - h / 2, guidePos: oCenterY },
      { target: oBottom, guidePos: oBottom },
      { target: oTop - h, guidePos: oTop }
    );
  }

  const bestX = pickNearestCandidate(nextLeft, xCandidates, snapDist);
  if (bestX) {
    nextLeft = bestX.target;
    guides.push({ axis: 'x', pos: bestX.guidePos });
  }

  const bestY = pickNearestCandidate(nextTop, yCandidates, snapDist);
  if (bestY) {
    nextTop = bestY.target;
    guides.push({ axis: 'y', pos: bestY.guidePos });
  }

  return { left: nextLeft, top: nextTop, guides };
}

export function computeFlowDragSnap(args: {
  elId: CardComposerElementId;
  startX: number;
  startY: number;
  startElRect?: RectLike;
  cardRect: RectLike | null;
  elRects: Partial<Record<CardComposerElementId, RectLike>>;
  dx: number;
  dy: number;
  maxFlowX: number;
  minFlowY: number;
  maxFlowY: number;
  snapEnabled: boolean;
  snapThreshold: number;
}): { x: number; y: number; guides: SnapGuide[] } {
  const {
    elId,
    startX,
    startY,
    startElRect,
    cardRect,
    elRects,
    dx,
    dy,
    maxFlowX,
    minFlowY,
    maxFlowY,
    snapEnabled,
    snapThreshold,
  } = args;

  let nextX = clampComposerNumber(Math.round(startX + dx), 0, maxFlowX);
  let nextY = clampComposerNumber(Math.round(startY + dy), minFlowY, maxFlowY);
  const guides: SnapGuide[] = [];

  if (!snapEnabled || !startElRect || !cardRect) {
    return { x: nextX, y: nextY, guides };
  }

  const snapDist = snapThreshold + 1;
  const curLeft = startElRect.left + (nextX - startX);
  const curTop = startElRect.top + (nextY - startY);
  const w = startElRect.width;
  const h = startElRect.height;

  const xCands: SnapCandidate[] = [
    { target: cardRect.left, guidePos: cardRect.left },
    { target: cardRect.left + cardRect.width / 2 - w / 2, guidePos: cardRect.left + cardRect.width / 2 },
    { target: cardRect.left + cardRect.width - w, guidePos: cardRect.left + cardRect.width },
  ];
  const yCands: SnapCandidate[] = [
    { target: cardRect.top, guidePos: cardRect.top },
    { target: cardRect.top + cardRect.height / 2 - h / 2, guidePos: cardRect.top + cardRect.height / 2 },
    { target: cardRect.top + cardRect.height - h, guidePos: cardRect.top + cardRect.height },
  ];

  for (const [otherId, otherRect] of Object.entries(elRects) as Array<
    [CardComposerElementId, RectLike | undefined]
  >) {
    if (otherId === elId || !otherRect) continue;
    xCands.push(
      { target: otherRect.left, guidePos: otherRect.left },
      { target: otherRect.left + otherRect.width, guidePos: otherRect.left + otherRect.width },
      { target: otherRect.left + otherRect.width - w, guidePos: otherRect.left + otherRect.width }
    );
    yCands.push(
      { target: otherRect.top, guidePos: otherRect.top },
      { target: otherRect.top + otherRect.height, guidePos: otherRect.top + otherRect.height },
      { target: otherRect.top + otherRect.height - h, guidePos: otherRect.top + otherRect.height }
    );
  }

  const bestX = pickNearestCandidate(curLeft, xCands, snapDist);
  if (bestX) {
    nextX = clampComposerNumber(Math.round(startX + (bestX.target - startElRect.left)), 0, maxFlowX);
    guides.push({ axis: 'x', pos: bestX.guidePos });
  }

  const bestY = pickNearestCandidate(curTop, yCands, snapDist);
  if (bestY) {
    nextY = clampComposerNumber(
      Math.round(startY + (bestY.target - startElRect.top)),
      minFlowY,
      maxFlowY
    );
    guides.push({ axis: 'y', pos: bestY.guidePos });
  }

  return { x: nextX, y: nextY, guides };
}
