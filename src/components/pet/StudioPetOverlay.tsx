/**
 * Studio-only floating mascot overlay (Onyx Fennec Fluff · Size M).
 *
 * IMPORTANT BOUNDARY:
 * This component is purely aesthetic for the ChatCraft Studio web UI.
 * It NEVER modifies ChatThemeConfig or the CSS exported to OBS Studio.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Cookie, Eye, EyeOff, Footprints, Moon, Pause, Sun } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import {
  PET_BED_HEIGHT,
  PET_BED_WIDTH,
  PET_BOWL_HEIGHT,
  PET_BOWL_WIDTH,
  PET_CANVAS_HEIGHT,
  PET_CANVAS_WIDTH,
  PET_SNACK_SIZE,
  renderFoodBowl,
  renderOnyxFennec,
  renderPetBed,
  renderSnack,
  type PetPose,
  type PetSnackKind,
} from './onyxFennecSprites';
import { loadPetState, savePetState, type PetMode } from './petStorage';

export type StudioPetEventType =
  | 'copy-success'
  | 'copy-error'
  | 'preset-change'
  | 'reset';

export interface StudioPetEvent {
  type: StudioPetEventType;
  nonce: number;
}

interface StudioPetOverlayProps {
  /** Hide pet temporarily while modals or command palette are open */
  suppressed?: boolean;
  /** Read-only studio events that the pet can react to */
  petEvent?: StudioPetEvent | null;
  /** Controlled visibility state (optional; falls back to internal state) */
  hidden?: boolean;
  /** Callback when visibility changes from inside the pet context menu */
  onHiddenChange?: (hidden: boolean) => void;
}

interface PetLedge {
  id: string;
  left: number;
  right: number;
  y: number;
}

interface JumpArc {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  ctrlY: number;
  startAt: number;
  durationMs: number;
  targetLedgeId: string;
}

interface ClimbState {
  side: 'left' | 'right';
  targetY: number;
  phase: 'to-wall' | 'climbing' | 'peeking';
  peekUntil: number;
}

interface DescentState {
  kind: 'walk-off' | 'climb-down';
  side: 'left' | 'right';
  edgeX: number;
  targetY: number;
  phase: 'to-edge' | 'climbing-down';
}

interface DroppedSnack {
  kind: PetSnackKind;
  x: number;
  y: number;
  vy: number;
  groundY: number;
  landed: boolean;
  userTriggered: boolean;
}

const INACTIVITY_EAT_MS = 30_000;
const INACTIVITY_SLEEP_MS = 45_000;
const YAWN_DURATION_MS = 1_600;
const AUTO_BUBBLE_COOLDOWN_MS = 20_000;
const FAST_CURSOR_COOLDOWN_MS = 12_000;
const CURIOUS_HOVER_DELAY_MS = 1_800;
const FLOOR_MARGIN = 6;
const EDGE_PADDING = 52;
const WALL_PADDING = 30;
const FALL_GRAVITY = 1000;
const JUMP_MIN_MS = 800;
const JUMP_MAX_MS = 1000;
const MAX_THROW_SPEED = 900;

const QUIPS = {
  id: {
    pet: ['Yip! ~', 'Halo, aku Onyx!', 'Selamat datang di rumahku!', 'Kuping radar aktif!', 'Jangan lupa minum~'],
    copySuccess: ['CSS siap ke OBS!', 'Gas live!', 'Mantap bos!'],
    copyError: ['Eh gagal copy!', 'Coba lagi ya!'],
    presetChange: ['Gaya baru nih!', 'Ooh keren!'],
    reset: ['Mulai ulang!', 'Fresh lagi~'],
    surprised: ['Whoa!', 'Kaget!'],
    eat: ['Nyam! Enak!', 'Kriuk! Makasih~', 'Minta lagi dong!'],
    dizzy: ['Aduh pusing...', 'Bintang-bintang~', 'Ughh...'],
  },
  en: {
    pet: ['Yip! ~', "Hi, I'm Onyx!", 'Welcome to my studio!', 'Radar ears on!', 'Stay hydrated~'],
    copySuccess: ['OBS ready!', 'Go live!', 'Nice style!'],
    copyError: ['Copy failed!', 'Oops, try again!'],
    presetChange: ['Fresh look!', 'Ooh nice preset!'],
    reset: ['Fresh start!', 'Back to default~'],
    surprised: ['Whoa!', 'Startled!'],
    eat: ['Nom nom!', 'Crunchy! Thanks~', 'Yummy!'],
    dizzy: ['So dizzy...', 'Seeing stars~', 'Oof...'],
  },
} as const;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getFloorY(): number {
  return Math.max(PET_CANVAS_HEIGHT, window.innerHeight - FLOOR_MARGIN);
}

function getPetBedSpot(): { x: number; y: number } | null {
  const el = document.querySelector<HTMLElement>('[data-pet-bed="true"]');
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 64 || rect.height < 20) return null;
  const y = Math.round(rect.top);
  if (y < PET_CANVAS_HEIGHT - 12 || y > window.innerHeight) return null;
  return {
    x: Math.round(rect.left + rect.width / 2),
    y,
  };
}

function getFoodBowlSpot(): { x: number; y: number } | null {
  const el = document.querySelector<HTMLElement>('[data-pet-bowl="true"]');
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 90 || rect.height < 20) return null;
  const y = Math.round(rect.top);
  if (y < PET_CANVAS_HEIGHT - 12 || y > window.innerHeight) return null;
  return {
    x: Math.round(rect.left + rect.width / 2),
    y,
  };
}

function getVisibleLedges(): PetLedge[] {
  const vw = window.innerWidth;
  const floorY = getFloorY();
  const ledges: PetLedge[] = [
    {
      id: 'floor',
      left: EDGE_PADDING,
      right: Math.max(EDGE_PADDING, vw - EDGE_PADDING),
      y: floorY,
    },
  ];

  const nodes = document.querySelectorAll<HTMLElement>('[data-pet-ledge]');
  nodes.forEach((el, idx) => {
    const rect = el.getBoundingClientRect();
    // Allow 1px thin horizontal dividers (e.g. sidebar-divider) as well as cards/panels
    if (rect.width < 60 || rect.height < 1) return;
    const y = Math.round(rect.top);
    // Keep headroom so the Fennec's tall ears stay inside the viewport
    if (y < PET_CANVAS_HEIGHT - 10 || y > floorY - 12) return;

    // If inside a scrollable tabpanel (e.g. PresetGallery), ensure top edge is visible
    const scrollPanel = el.closest<HTMLElement>('[role="tabpanel"]');
    if (scrollPanel) {
      const panelRect = scrollPanel.getBoundingClientRect();
      if (y < panelRect.top + 8 || y > panelRect.bottom - 4) return;
    }

    const inset = Math.min(20, Math.round(rect.width * 0.16));
    const left = clamp(Math.round(rect.left) + inset, WALL_PADDING, Math.max(WALL_PADDING, vw - WALL_PADDING));
    const right = clamp(Math.round(rect.right) - inset, WALL_PADDING, Math.max(WALL_PADDING, vw - WALL_PADDING));
    if (right - left < 24) return;
    ledges.push({
      id: `${el.dataset.petLedge || 'ledge'}-${idx}`,
      left,
      right,
      y,
    });
  });

  return ledges;
}

function findSupportingLedge(x: number, y: number, ledges: PetLedge[]): PetLedge | null {
  for (const ledge of ledges) {
    if (Math.abs(ledge.y - y) <= 12 && x >= ledge.left - 18 && x <= ledge.right + 18) {
      return ledge;
    }
  }
  return null;
}

const INTERACTIVE_CONTROL_SELECTOR =
  'button, a, input, select, textarea, [role="button"], [role="tab"]';

function isSpotOverInteractiveControl(x: number, y: number): boolean {
  if (typeof document === 'undefined' || typeof document.elementsFromPoint !== 'function') {
    return false;
  }
  const sampleY = clamp(
    Math.round(y - PET_CANVAS_HEIGHT * 0.45),
    0,
    Math.max(0, window.innerHeight - 1)
  );
  for (const dx of [0, -18, 18]) {
    const sampleX = clamp(Math.round(x + dx), 0, Math.max(0, window.innerWidth - 1));
    const stack = document.elementsFromPoint(sampleX, sampleY);
    for (const el of stack) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.closest('[data-testid^="studio-pet-"]')) continue;
      if (el.closest(INTERACTIVE_CONTROL_SELECTOR)) return true;
      break;
    }
  }
  return false;
}

function pickClearSpotOnLedge(
  ledge: PetLedge,
  preferredX: number,
  avoidButtons: boolean
): number {
  const clamped = clamp(preferredX, ledge.left, ledge.right);
  if (!avoidButtons || !isSpotOverInteractiveControl(clamped, ledge.y)) {
    return clamped;
  }
  const span = ledge.right - ledge.left;
  if (span <= 24) return clamped;
  for (let delta = 28; delta <= span; delta += 28) {
    const leftCandidate = clamp(clamped - delta, ledge.left, ledge.right);
    if (!isSpotOverInteractiveControl(leftCandidate, ledge.y)) return leftCandidate;
    const rightCandidate = clamp(clamped + delta, ledge.left, ledge.right);
    if (!isSpotOverInteractiveControl(rightCandidate, ledge.y)) return rightCandidate;
  }
  return clamped;
}

function getInitialCoords(storedX: number | null, storedY: number | null): { x: number; y: number } {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const floorY = typeof window !== 'undefined' ? getFloorY() : 600;
  const defaultX = clamp(vw - 140, EDGE_PADDING, Math.max(EDGE_PADDING, vw - EDGE_PADDING));
  return {
    x: storedX !== null ? clamp(storedX, EDGE_PADDING, Math.max(EDGE_PADDING, vw - EDGE_PADDING)) : defaultX,
    y: storedY !== null ? clamp(storedY, PET_CANVAS_HEIGHT, floorY) : floorY,
  };
}

function isCuriousTarget(el: EventTarget | null): HTMLElement | null {
  if (!(el instanceof HTMLElement)) return null;
  if (el.matches('input[type="range"]')) return el;
  return el.closest<HTMLElement>('[data-pet-curious]');
}

export const StudioPetOverlay: React.FC<StudioPetOverlayProps> = ({
  suppressed = false,
  petEvent = null,
  hidden: controlledHidden,
  onHiddenChange,
}) => {
  const { locale } = useI18n();
  const initialStored = useRef(loadPetState());

  const [internalHidden, setInternalHidden] = useState<boolean>(initialStored.current.hidden);
  const isControlledHidden = controlledHidden !== undefined;
  const hidden = isControlledHidden ? controlledHidden : internalHidden;
  const setHidden = useCallback(
    (next: boolean) => {
      if (!isControlledHidden) {
        setInternalHidden(next);
      }
      onHiddenChange?.(next);
    },
    [isControlledHidden, onHiddenChange]
  );
  const [mode, setMode] = useState<PetMode>(initialStored.current.mode);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [bubble, setBubble] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [isSleepingUi, setIsSleepingUi] = useState(false);

  const petContainerRef = useRef<HTMLDivElement | null>(null);
  const bedContainerRef = useRef<HTMLDivElement | null>(null);
  const bedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bowlContainerRef = useRef<HTMLDivElement | null>(null);
  const bowlCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const snackContainerRef = useRef<HTMLDivElement | null>(null);
  const snackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const lastAutoBubbleRef = useRef<number>(0);
  const quipCounterRef = useRef<number>(0);

  // Mutable animation & physics state (kept in ref for 60fps zero-re-render motion)
  const initialCoords = getInitialCoords(initialStored.current.x, initialStored.current.y);
  const simRef = useRef({
    x: initialCoords.x,
    y: initialCoords.y,
    vx: 0,
    vy: 0,
    facing: 1 as 1 | -1,
    pose: 'idle' as PetPose,
    targetX: null as number | null,
    idleUntil: performance.now() + 7000,
    poseUntil: 0,
    yawnUntil: 0,
    lastActivityAt: performance.now(),
    lastFastCursorAt: 0,
    lastLedgeCheckAt: performance.now(),
    dragging: false,
    dragPointerId: -1,
    dragStartX: 0,
    dragStartY: 0,
    dragOffsetX: 0,
    dragOffsetY: 0,
    dragMoved: false,
    dragTrail: [] as Array<{ x: number; y: number; t: number }>,
    falling: false,
    softLanding: false,
    fallPeakVy: 0,
    fallPeakSpeed: 0,
    jumpArc: null as JumpArc | null,
    climb: null as ClimbState | null,
    descent: null as DescentState | null,
    mouseX: initialCoords.x,
    mouseY: initialCoords.y,
    prevMouseX: initialCoords.x,
    prevMouseY: initialCoords.y,
    prevMouseAt: performance.now(),
    lookX: 0 as -1 | 0 | 1,
    lookY: 0 as -1 | 0 | 1,
    curiousHoverTarget: null as HTMLElement | null,
    curiousHoverSince: 0,
    curiousTriggered: false,
    pendingCuriousAfterWalk: false,
    pendingSleepAtBed: false,
    pendingEatAtBowl: false,
    ateDuringIdle: false,
    eatUserTriggered: false,
    snack: null as DroppedSnack | null,
    spriteTick: 0,
    lastSpriteFrameAt: performance.now(),
    manualSleep: false,
  });

  const modeRef = useRef(mode);
  modeRef.current = mode;
  const hiddenRef = useRef(hidden);
  hiddenRef.current = hidden;
  const suppressedRef = useRef(suppressed);
  suppressedRef.current = suppressed;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const localeRef = useRef(locale);
  localeRef.current = locale;

  const persistNow = useCallback((nextHidden?: boolean, nextMode?: PetMode) => {
    savePetState({
      hidden: nextHidden ?? hiddenRef.current,
      mode: nextMode ?? modeRef.current,
      x: Math.round(simRef.current.x),
      y: Math.round(simRef.current.y),
    });
  }, []);

  const showBubble = useCallback((text: string, userTriggered: boolean) => {
    const now = performance.now();
    if (!userTriggered && now - lastAutoBubbleRef.current < AUTO_BUBBLE_COOLDOWN_MS) {
      return;
    }
    if (!userTriggered) {
      lastAutoBubbleRef.current = now;
    }
    setBubble(text);
    if (bubbleTimerRef.current !== null) {
      window.clearTimeout(bubbleTimerRef.current);
    }
    bubbleTimerRef.current = window.setTimeout(() => {
      setBubble(null);
    }, 2600);
  }, []);

  const pickQuip = useCallback((category: keyof (typeof QUIPS)['id']): string => {
    const lang = localeRef.current === 'id' ? 'id' : 'en';
    const list = QUIPS[lang][category];
    const idx = quipCounterRef.current++;
    return list[idx % list.length];
  }, []);

  const sendToBed = useCallback((now: number, isManual: boolean) => {
    const sim = simRef.current;
    sim.manualSleep = isManual;
    sim.targetX = null;
    sim.climb = null;
    sim.descent = null;
    sim.pendingCuriousAfterWalk = false;

    const bed = getPetBedSpot();
    if (!bed) {
      // Fallback if sidebar/bed is not currently visible
      sim.pendingSleepAtBed = false;
      sim.jumpArc = null;
      sim.pose = 'yawn';
      sim.yawnUntil = now + YAWN_DURATION_MS;
      return;
    }

    const bedRestY = bed.y - 4;
    if (Math.hypot(sim.x - bed.x, sim.y - bedRestY) <= 24 || reducedMotionRef.current) {
      sim.x = bed.x;
      sim.y = bedRestY;
      sim.jumpArc = null;
      sim.pendingSleepAtBed = false;
      sim.pose = 'yawn';
      sim.yawnUntil = now + YAWN_DURATION_MS;
      persistNow();
      return;
    }

    // Hop smoothly to the Pet Bed before yawning & sleeping!
    const dist = Math.hypot(bed.x - sim.x, bedRestY - sim.y);
    const peakY = Math.max(PET_CANVAS_HEIGHT, Math.min(sim.y, bedRestY) - 72);
    sim.facing = bed.x >= sim.x ? 1 : -1;
    sim.pendingSleepAtBed = true;
    sim.jumpArc = {
      startX: sim.x,
      startY: sim.y,
      endX: bed.x,
      endY: bedRestY,
      ctrlY: peakY,
      startAt: now,
      durationMs: clamp(Math.round(dist * 1.4), JUMP_MIN_MS, JUMP_MAX_MS),
      targetLedgeId: 'pet-bed',
    };
    sim.pose = 'jump';
  }, [persistNow]);

  const triggerSurprised = useCallback(
    (userTriggered: boolean, customQuipCategory: 'copyError' | 'reset' | 'surprised' = 'surprised') => {
      const sim = simRef.current;
      const now = performance.now();
      sim.manualSleep = false;
      sim.pose = 'surprised';
      sim.poseUntil = now + 1100;
      sim.targetX = null;
      sim.jumpArc = null;
      sim.climb = null;
      sim.descent = null;
      sim.pendingCuriousAfterWalk = false;
      sim.pendingSleepAtBed = false;
      setIsSleepingUi(false);

      // Hop slightly backward along current surface (skip motion if reduced-motion)
      if (!reducedMotionRef.current) {
        const ledges = getVisibleLedges();
        const currentLedge = findSupportingLedge(sim.x, sim.y, ledges);
        const minX = currentLedge ? currentLedge.left : EDGE_PADDING;
        const maxX = currentLedge ? currentLedge.right : Math.max(EDGE_PADDING, window.innerWidth - EDGE_PADDING);
        const hopDir = sim.mouseX >= sim.x ? -1 : 1;
        sim.facing = hopDir === 1 ? 1 : -1;
        sim.x = clamp(sim.x + hopDir * 24, minX, maxX);
      }
      showBubble(pickQuip(customQuipCategory), userTriggered);
    },
    [pickQuip, showBubble]
  );

  // Listen to prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Persist visibility when controlled externally (e.g., HeaderBar toggle button)
  const prevHiddenRef = useRef(hidden);
  useEffect(() => {
    if (prevHiddenRef.current === hidden) return;
    prevHiddenRef.current = hidden;
    if (!hidden) {
      simRef.current.lastActivityAt = performance.now();
      simRef.current.manualSleep = false;
      simRef.current.pose = 'happy';
      simRef.current.poseUntil = performance.now() + 1200;
      setIsSleepingUi(false);
    }
    persistNow(hidden, undefined);
  }, [hidden, persistNow]);

  // Close context menu when suppressed or hidden
  useEffect(() => {
    if (suppressed || hidden) {
      setMenuPos(null);
    }
  }, [suppressed, hidden]);

  // React to ChatCraft studio events (Copy CSS, Copy Error, Preset Change, Reset)
  useEffect(() => {
    if (!petEvent || hiddenRef.current) return;
    const sim = simRef.current;
    const now = performance.now();
    sim.lastActivityAt = now;

    if (petEvent.type === 'copy-success') {
      sim.manualSleep = false;
      sim.pose = 'happy';
      sim.poseUntil = now + 1800;
      sim.targetX = null;
      sim.jumpArc = null;
      sim.climb = null;
      setIsSleepingUi(false);
      showBubble(pickQuip('copySuccess'), true);
    } else if (petEvent.type === 'copy-error') {
      triggerSurprised(true, 'copyError');
    } else if (petEvent.type === 'preset-change') {
      sim.manualSleep = false;
      sim.pose = 'happy';
      sim.poseUntil = now + 1500;
      sim.targetX = null;
      sim.jumpArc = null;
      sim.climb = null;
      setIsSleepingUi(false);
      showBubble(pickQuip('presetChange'), true);
    } else if (petEvent.type === 'reset') {
      triggerSurprised(true, 'reset');
    }
  }, [petEvent, pickQuip, showBubble, triggerSurprised]);

  // Track global user activity (including slider input/change!), cursor tracking, fast-cursor surprise & curious hover
  useEffect(() => {
    const markActive = () => {
      const sim = simRef.current;
      sim.lastActivityAt = performance.now();
      sim.ateDuringIdle = false;
      if (!sim.manualSleep && (sim.pose === 'sleep' || sim.pose === 'yawn')) {
        sim.pose = 'idle';
        sim.idleUntil = performance.now() + 6000;
        setIsSleepingUi(false);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const sim = simRef.current;
      const now = performance.now();
      markActive();

      const dt = Math.max(8, now - sim.prevMouseAt);
      const dist = Math.hypot(e.clientX - sim.prevMouseX, e.clientY - sim.prevMouseY);
      const speedPxPerMs = dist / dt;

      sim.prevMouseX = sim.mouseX;
      sim.prevMouseY = sim.mouseY;
      sim.prevMouseAt = now;
      sim.mouseX = e.clientX;
      sim.mouseY = e.clientY;

      // Eye tracking deltas relative to pet head center
      const headX = sim.x;
      const headY = sim.y - 44;
      const dx = e.clientX - headX;
      const dy = e.clientY - headY;
      sim.lookX = Math.abs(dx) < 28 ? 0 : dx > 0 ? 1 : -1;
      sim.lookY = Math.abs(dy) < 28 ? 0 : dy > 0 ? 1 : -1;

      // Fast cursor zipping right near the pet -> surprised!
      if (
        !hiddenRef.current &&
        !suppressedRef.current &&
        !reducedMotionRef.current &&
        !sim.dragging &&
        !sim.falling &&
        !sim.jumpArc &&
        !sim.climb &&
        sim.pose !== 'sleep' &&
        sim.pose !== 'yawn' &&
        sim.pose !== 'surprised' &&
        speedPxPerMs > 1.85 &&
        Math.hypot(dx, dy) < 76 &&
        now - sim.lastFastCursorAt > FAST_CURSOR_COOLDOWN_MS
      ) {
        sim.lastFastCursorAt = now;
        triggerSurprised(false, 'surprised');
      }

      // Curious hover detection on sliders / presets
      const curiousEl = isCuriousTarget(e.target);
      if (curiousEl !== sim.curiousHoverTarget) {
        sim.curiousHoverTarget = curiousEl;
        sim.curiousHoverSince = curiousEl ? now : 0;
        sim.curiousTriggered = false;
      }
    };

    const onResize = () => {
      const sim = simRef.current;
      const vw = window.innerWidth;
      const floorY = getFloorY();
      sim.x = clamp(sim.x, EDGE_PADDING, Math.max(EDGE_PADDING, vw - EDGE_PADDING));
      sim.y = clamp(sim.y, PET_CANVAS_HEIGHT, floorY);
    };

    const onGlobalPointerDown = (e: PointerEvent) => {
      markActive();
      const target = e.target as HTMLElement | null;
      if (target && !target.closest('[data-pet-menu]')) {
        setMenuPos(null);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onGlobalPointerDown, { passive: true });
    window.addEventListener('keydown', markActive, { passive: true });
    window.addEventListener('input', markActive, { passive: true });
    window.addEventListener('change', markActive, { passive: true });
    window.addEventListener('wheel', markActive, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onGlobalPointerDown);
      window.removeEventListener('keydown', markActive);
      window.removeEventListener('input', markActive);
      window.removeEventListener('change', markActive);
      window.removeEventListener('wheel', markActive);
      window.removeEventListener('resize', onResize);
    };
  }, [triggerSurprised]);

  // Main requestAnimationFrame loop (zero React re-renders per frame)
  useEffect(() => {
    if (hidden || suppressed) return;

    let rafId = 0;
    let lastTs = performance.now();

    // Cached layout geometry to avoid forced synchronous reflows (layout thrashing) in the 60fps loop!
    let cachedLedges: PetLedge[] = getVisibleLedges();
    let cachedBed = getPetBedSpot();
    let cachedBowl = getFoodBowlSpot();
    let lastLayoutSyncAt = performance.now();
    let lastBedKey = '';
    let lastBowlKey = '';
    let lastSnackVisible = false;

    const syncStaticPropsDom = () => {
      const bedEl = bedContainerRef.current;
      if (bedEl) {
        const key = cachedBed ? `${cachedBed.x},${cachedBed.y}` : 'none';
        if (key !== lastBedKey) {
          lastBedKey = key;
          if (cachedBed) {
            bedEl.style.opacity = '1';
            bedEl.style.transform = `translate3d(${Math.round(cachedBed.x - PET_BED_WIDTH / 2)}px, ${Math.round(cachedBed.y - PET_BED_HEIGHT + 2)}px, 0)`;
          } else {
            bedEl.style.opacity = '0';
          }
        }
      }
      const bowlEl = bowlContainerRef.current;
      if (bowlEl) {
        const key = cachedBowl ? `${cachedBowl.x},${cachedBowl.y}` : 'none';
        if (key !== lastBowlKey) {
          lastBowlKey = key;
          if (cachedBowl) {
            bowlEl.style.opacity = '1';
            bowlEl.style.transform = `translate3d(${Math.round(cachedBowl.x - PET_BOWL_WIDTH / 2)}px, ${Math.round(cachedBowl.y - PET_BOWL_HEIGHT + 2)}px, 0)`;
          } else {
            bowlEl.style.opacity = '0';
          }
        }
      }
    };

    const refreshLayoutCache = (now: number) => {
      lastLayoutSyncAt = now;
      cachedLedges = getVisibleLedges();
      cachedBed = getPetBedSpot();
      cachedBowl = getFoodBowlSpot();
      syncStaticPropsDom();
    };

    const applyTransform = () => {
      const el = petContainerRef.current;
      if (el) {
        const sim = simRef.current;
        const left = (sim.x - PET_CANVAS_WIDTH / 2).toFixed(1);
        const top = (sim.y - PET_CANVAS_HEIGHT).toFixed(1);
        el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      }
      const snackEl = snackContainerRef.current;
      if (snackEl) {
        const snack = simRef.current.snack;
        if (snack) {
          if (!lastSnackVisible) {
            lastSnackVisible = true;
            snackEl.style.opacity = '1';
          }
          snackEl.style.transform = `translate3d(${(snack.x - PET_SNACK_SIZE / 2).toFixed(1)}px, ${(snack.y - PET_SNACK_SIZE).toFixed(1)}px, 0)`;
        } else if (lastSnackVisible) {
          lastSnackVisible = false;
          snackEl.style.opacity = '0';
        }
      }
    };

    // Draw static pixel props once per mount & position them
    const bedCtx = bedCanvasRef.current?.getContext('2d');
    if (bedCtx) {
      renderPetBed(bedCtx);
    }
    const bowlCtx = bowlCanvasRef.current?.getContext('2d');
    if (bowlCtx) {
      renderFoodBowl(bowlCtx);
    }
    syncStaticPropsDom();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const sim = simRef.current;
      const vw = window.innerWidth;
      const floorY = getFloorY();
      const isReduced = reducedMotionRef.current;

      // Refresh cached DOM rects at most every 350ms (and never mid-throw/mid-drag)
      if (!sim.dragging && !sim.falling && now - lastLayoutSyncAt >= 350) {
        refreshLayoutCache(now);
      }

      // 0. Dropped snack gravity & bounce physics
      if (sim.snack && !sim.snack.landed) {
        if (isReduced) {
          sim.snack.y = sim.snack.groundY;
          sim.snack.vy = 0;
          sim.snack.landed = true;
        } else {
          sim.snack.vy += 1200 * dt;
          sim.snack.y += sim.snack.vy * dt;
          if (sim.snack.y >= sim.snack.groundY) {
            sim.snack.y = sim.snack.groundY;
            if (Math.abs(sim.snack.vy) > 160) {
              sim.snack.vy = -sim.snack.vy * 0.35;
            } else {
              sim.snack.vy = 0;
              sim.snack.landed = true;
            }
          }
        }
      }

      // 1. Physics: gravity drop (after drag/throw, wall push-off, or vanished ledge) -> uses cached ledges (0 reflows!)
      if (sim.falling && !sim.dragging) {
        const ledges = cachedLedges;
        if (isReduced) {
          const below = ledges
            .filter((l) => sim.x >= l.left - 16 && sim.x <= l.right + 16 && l.y >= sim.y - 8)
            .sort((a, b) => a.y - b.y);
          sim.y = below[0]?.y ?? floorY;
          sim.vx = 0;
          sim.vy = 0;
          sim.falling = false;
          sim.pose = 'idle';
          persistNow();
        } else {
          const prevY = sim.y;
          sim.vy += FALL_GRAVITY * dt;
          sim.vx *= Math.max(0, 1 - 0.35 * dt);
          const currentSpeed = Math.hypot(sim.vx, sim.vy);
          if (sim.vy > sim.fallPeakVy) {
            sim.fallPeakVy = sim.vy;
          }
          if (currentSpeed > sim.fallPeakSpeed) {
            sim.fallPeakSpeed = currentSpeed;
          }

          let nextX = sim.x + sim.vx * dt;
          let nextY = sim.y + sim.vy * dt;
          const maxWallX = Math.max(WALL_PADDING, vw - WALL_PADDING);

          // Bounce softly off left/right viewport walls
          if (nextX <= WALL_PADDING) {
            nextX = WALL_PADDING;
            sim.vx = Math.abs(sim.vx) * 0.55;
            sim.facing = 1;
          } else if (nextX >= maxWallX) {
            nextX = maxWallX;
            sim.vx = -Math.abs(sim.vx) * 0.55;
            sim.facing = -1;
          }

          // Bounce softly off top of viewport
          if (nextY <= PET_CANVAS_HEIGHT) {
            nextY = PET_CANVAS_HEIGHT;
            sim.vy = Math.abs(sim.vy) * 0.4;
          }

          sim.x = nextX;
          sim.y = nextY;

          // Check if crossing any ledge surface while moving downward
          let landedLedge: PetLedge | null = null;
          if (sim.vy >= 0) {
            const crossed = ledges
              .filter(
                (l) =>
                  sim.x >= l.left - 16 &&
                  sim.x <= l.right + 16 &&
                  prevY <= l.y + 8 &&
                  sim.y >= l.y
              )
              .sort((a, b) => a.y - b.y);
            if (crossed.length > 0) {
              landedLedge = crossed[0];
            }
          }

          if (landedLedge) {
            sim.y = landedLedge.y;
            sim.vx *= 0.45;
            if (Math.abs(sim.vy) > 190) {
              sim.vy = -sim.vy * 0.28; // gentle single bounce
            } else {
              const hardFall = !sim.softLanding && (sim.fallPeakVy > 280 || sim.fallPeakSpeed > 380);
              sim.vx = 0;
              sim.vy = 0;
              sim.fallPeakVy = 0;
              sim.fallPeakSpeed = 0;
              sim.softLanding = false;
              sim.falling = false;
              if (hardFall) {
                sim.pose = 'dizzy';
                sim.poseUntil = now + 2200;
                showBubble(pickQuip('dizzy'), false);
              } else {
                sim.pose = 'idle';
                sim.idleUntil = now + 6500 + Math.random() * 6000;
              }
              persistNow();
            }
          } else if (sim.y >= floorY) {
            sim.y = floorY;
            sim.vx *= 0.45;
            if (!sim.softLanding && Math.abs(sim.vy) > 190) {
              sim.vy = -sim.vy * 0.28;
            } else {
              const hardFall = !sim.softLanding && (sim.fallPeakVy > 280 || sim.fallPeakSpeed > 380);
              sim.vx = 0;
              sim.vy = 0;
              sim.fallPeakVy = 0;
              sim.fallPeakSpeed = 0;
              sim.softLanding = false;
              sim.falling = false;
              if (hardFall) {
                sim.pose = 'dizzy';
                sim.poseUntil = now + 2200;
                showBubble(pickQuip('dizzy'), false);
              } else {
                sim.pose = 'idle';
                sim.idleUntil = now + 6500 + Math.random() * 6000;
              }
              persistNow();
            }
          }
        }
      }

      // 2. Parabolic Jump Arc between UI ledges
      if (sim.jumpArc && !sim.dragging && !sim.falling) {
        if (isReduced) {
          sim.x = sim.jumpArc.endX;
          sim.y = sim.jumpArc.endY;
          sim.jumpArc = null;
          sim.pose = 'idle';
          persistNow();
        } else {
          const arc = sim.jumpArc;
          const t = clamp((now - arc.startAt) / arc.durationMs, 0, 1);
          const inv = 1 - t;
          sim.x = arc.startX + (arc.endX - arc.startX) * t;
          sim.y = inv * inv * arc.startY + 2 * inv * t * arc.ctrlY + t * t * arc.endY;
          sim.pose = 'jump';

          if (t >= 1) {
            sim.x = arc.endX;
            sim.y = arc.endY;
            sim.jumpArc = null;
            if (sim.pendingSleepAtBed) {
              sim.pendingSleepAtBed = false;
              sim.pose = 'yawn';
              sim.yawnUntil = now + YAWN_DURATION_MS;
            } else if (sim.pendingEatAtBowl) {
              sim.pendingEatAtBowl = false;
              const bowl = getFoodBowlSpot();
              if (bowl) {
                // Face toward the center of the bowl (right if standing left, left if standing right)
                sim.facing = sim.x <= bowl.x ? 1 : -1;
              }
              sim.pose = 'eat';
              sim.eatUserTriggered = false;
              sim.poseUntil = now + 2400;
            } else {
              sim.pose = 'idle';
              sim.idleUntil = now + 6500 + Math.random() * 6500;
            }
            persistNow();
          }
        }
      }

      // 3. Wall Climbing along left/right viewport edges
      if (sim.climb && !sim.dragging && !sim.falling && !sim.jumpArc) {
        if (isReduced) {
          sim.climb = null;
          sim.pose = 'idle';
        } else {
          const c = sim.climb;
          const wallX = c.side === 'right' ? Math.max(WALL_PADDING, vw - WALL_PADDING) : WALL_PADDING;

          if (c.phase === 'to-wall') {
            const dx = wallX - sim.x;
            if (Math.abs(dx) <= 5) {
              sim.x = wallX;
              sim.facing = c.side === 'right' ? 1 : -1;
              sim.pose = 'climb';
              c.phase = 'climbing';
            } else {
              sim.facing = dx > 0 ? 1 : -1;
              sim.pose = 'walk';
              sim.x += sim.facing * 82 * dt;
            }
          } else if (c.phase === 'climbing') {
            sim.x = wallX;
            sim.facing = c.side === 'right' ? 1 : -1;
            sim.pose = 'climb';
            const dy = c.targetY - sim.y;
            if (Math.abs(dy) <= 4) {
              sim.y = c.targetY;
              c.phase = 'peeking';
              c.peekUntil = now + 1350;
            } else {
              sim.y += Math.sign(dy) * 60 * dt;
            }
          } else if (c.phase === 'peeking') {
            sim.x = wallX;
            sim.pose = 'climb';
            if (now >= c.peekUntil) {
              // Push off gently from the wall and arc down onto a UI ledge or the floor!
              const pushDir = c.side === 'right' ? -1 : 1;
              sim.climb = null;
              sim.facing = pushDir;
              sim.vx = pushDir * 115;
              sim.vy = -190;
              sim.falling = true;
              sim.pose = 'jump';
            }
          }
        }
      }

      // 3b. Walking off or climbing down from a box/ledge without flying
      if (sim.descent && !sim.dragging && !sim.falling && !sim.jumpArc && !sim.climb) {
        if (isReduced) {
          sim.descent = null;
          sim.pose = 'idle';
        } else {
          const d = sim.descent;
          if (d.phase === 'to-edge') {
            const dx = d.edgeX - sim.x;
            if (Math.abs(dx) <= 5) {
              sim.x = d.edgeX;
              if (d.kind === 'walk-off') {
                // Step gently off the ledge edge and glide down with gravity (soft landing, no dizzy!)
                const pushDir = d.side === 'right' ? 1 : -1;
                sim.x = clamp(d.edgeX + pushDir * 14, WALL_PADDING, Math.max(WALL_PADDING, vw - WALL_PADDING));
                sim.descent = null;
                sim.facing = pushDir;
                sim.vx = pushDir * 68;
                sim.vy = 20;
                sim.fallPeakVy = 0;
                sim.fallPeakSpeed = 0;
                sim.softLanding = true;
                sim.falling = true;
                sim.pose = 'jump';
              } else {
                // Cling to the side of the box and climb down gently!
                d.phase = 'climbing-down';
                sim.facing = d.side === 'right' ? -1 : 1;
                sim.pose = 'climb';
              }
            } else {
              sim.facing = dx > 0 ? 1 : -1;
              sim.pose = 'walk';
              sim.x += sim.facing * 78 * dt;
            }
          } else if (d.phase === 'climbing-down') {
            sim.pose = 'climb';
            sim.facing = d.side === 'right' ? -1 : 1;
            sim.y += 62 * dt;
            if (sim.y >= d.targetY) {
              sim.y = d.targetY;
              sim.descent = null;
              sim.pose = 'idle';
              sim.idleUntil = now + 6500 + Math.random() * 6000;
              persistNow();
            }
          }
        }
      }

      // 4. Ledge integrity check (if perched on a panel that gets collapsed or moved, drop gracefully!)
      if (
        !sim.dragging &&
        !sim.falling &&
        !sim.jumpArc &&
        !sim.climb &&
        !sim.descent &&
        sim.y < floorY - 16 &&
        now - sim.lastLedgeCheckAt >= 320
      ) {
        sim.lastLedgeCheckAt = now;
        const ledges = getVisibleLedges();
        const support = findSupportingLedge(sim.x, sim.y, ledges);
        if (!support) {
          sim.falling = true;
          sim.vy = 20;
          sim.targetX = null;
          sim.pose = 'surprised';
        } else {
          // Keep gently synced if panel shifted slightly (e.g. zoom/scroll)
          const isInBed =
            support.id.startsWith('pet-bed') && (sim.pose === 'sleep' || sim.pose === 'yawn');
          sim.y = isInBed ? support.y - 4 : support.y;
          sim.x = clamp(sim.x, support.left, support.right);
        }
      }

      // 5. Standard State Machine (when grounded & not mid-jump/climb/descent)
      if (!sim.dragging && !sim.falling && !sim.jumpArc && !sim.climb && !sim.descent) {
        // Timed poses (happy / surprised / curious / eat / dizzy)
        if (
          (sim.pose === 'happy' ||
            sim.pose === 'surprised' ||
            sim.pose === 'curious' ||
            sim.pose === 'eat' ||
            sim.pose === 'dizzy') &&
          sim.poseUntil > 0 &&
          now >= sim.poseUntil
        ) {
          if (sim.pose === 'eat') {
            sim.pose = 'happy';
            sim.poseUntil = now + 1300;
            showBubble(pickQuip('eat'), sim.eatUserTriggered);
            sim.eatUserTriggered = false;
          } else {
            sim.pose = 'idle';
            sim.poseUntil = 0;
            sim.idleUntil = now + 7000 + Math.random() * 6000;
          }
        }

        // Chase a dropped snack!
        if (sim.snack && sim.pose !== 'eat') {
          if (isReduced) {
            const wasUser = sim.snack.userTriggered;
            sim.snack = null;
            sim.pose = 'eat';
            sim.eatUserTriggered = wasUser;
            sim.poseUntil = now + 2000;
          } else {
            const dx = sim.snack.x - sim.x;
            if (Math.abs(dx) <= 18 && sim.snack.landed) {
              const wasUser = sim.snack.userTriggered;
              sim.snack = null;
              sim.targetX = null;
              sim.pose = 'eat';
              sim.eatUserTriggered = wasUser;
              sim.poseUntil = now + 2300;
            } else if (Math.abs(dx) > 10) {
              sim.facing = dx > 0 ? 1 : -1;
              sim.pose = 'walk';
              sim.x += sim.facing * 105 * dt;
            } else {
              sim.pose = 'idle';
            }
          }
        }

        // Yawn -> Sleep transition (1.6s)
        if (sim.pose === 'yawn' && now >= sim.yawnUntil) {
          sim.pose = 'sleep';
          setIsSleepingUi(true);
        }

        // Auto-eat at Food Bowl after 30s of inactivity (once per idle stretch, before 45s sleep!)
        if (
          !sim.ateDuringIdle &&
          (sim.pose === 'idle' || sim.pose === 'walk') &&
          !sim.snack &&
          now - sim.lastActivityAt >= INACTIVITY_EAT_MS &&
          now - sim.lastActivityAt < INACTIVITY_SLEEP_MS
        ) {
          const bowl = getFoodBowlSpot();
          sim.ateDuringIdle = true;
          if (bowl) {
            const side = sim.x <= bowl.x ? -1 : 1;
            const endX = clamp(bowl.x + side * 30, EDGE_PADDING, Math.max(EDGE_PADDING, vw - EDGE_PADDING));
            const endY = bowl.y;
            sim.targetX = null;
            if (isReduced || Math.hypot(endX - sim.x, endY - sim.y) <= 20) {
              sim.x = endX;
              sim.y = endY;
              sim.facing = sim.x <= bowl.x ? 1 : -1;
              sim.pose = 'eat';
              sim.eatUserTriggered = false;
              sim.poseUntil = now + 2400;
            } else {
              const dist = Math.hypot(endX - sim.x, endY - sim.y);
              const peakY = Math.max(PET_CANVAS_HEIGHT, Math.min(sim.y, endY) - 64);
              sim.facing = endX >= sim.x ? 1 : -1;
              sim.pendingEatAtBowl = true;
              sim.jumpArc = {
                startX: sim.x,
                startY: sim.y,
                endX,
                endY,
                ctrlY: peakY,
                startAt: now,
                durationMs: clamp(Math.round(dist * 1.4), JUMP_MIN_MS, JUMP_MAX_MS),
                targetLedgeId: 'food-bowl',
              };
              sim.pose = 'jump';
            }
          }
        }

        // Auto-sleep after 45s of true inactivity -> MUST go to Pet Bed first, then yawn & sleep!
        if (sim.pose === 'idle' && now - sim.lastActivityAt >= INACTIVITY_SLEEP_MS) {
          sendToBed(now, false);
        }

        // Curious hover trigger on slider/preset (> 1.8s)
        if (
          sim.curiousHoverTarget &&
          !sim.curiousTriggered &&
          now - sim.curiousHoverSince >= CURIOUS_HOVER_DELAY_MS &&
          (sim.pose === 'idle' || sim.pose === 'walk')
        ) {
          sim.curiousTriggered = true;
          const ledges = getVisibleLedges();
          const currentLedge = findSupportingLedge(sim.x, sim.y, ledges) ?? ledges[0];
          const rect = sim.curiousHoverTarget.getBoundingClientRect();
          const targetX = clamp(rect.left + rect.width / 2, currentLedge.left, currentLedge.right);
          if (modeRef.current === 'roam' && !isReduced && Math.abs(targetX - sim.x) > 36) {
            sim.pose = 'walk';
            sim.targetX = targetX;
            sim.facing = targetX >= sim.x ? 1 : -1;
            sim.pendingCuriousAfterWalk = true;
          } else {
            sim.pose = 'curious';
            sim.poseUntil = now + 3800;
          }
        }

        // Relaxed Roam Decision Tree: stroll current ledge, jump to another UI ledge, or climb a wall!
        if (
          sim.pose === 'idle' &&
          modeRef.current === 'roam' &&
          !isReduced &&
          now >= sim.idleUntil
        ) {
          const ledges = cachedLedges;
          const currentLedge = findSupportingLedge(sim.x, sim.y, ledges) ?? ledges[0];
          const otherLedges = ledges.filter((l) => l.id !== currentLedge.id);
          const isPerchedHigh = sim.y < floorY - 20;
          const roll = Math.random();

          if (isPerchedHigh && roll < 0.42) {
            // Leaving a box/ledge: 44% walk-off drop, 33% climb down side, 23% parabolic jump!
            const descRoll = Math.random();
            if (descRoll < 0.77) {
              const kind: 'walk-off' | 'climb-down' = descRoll < 0.44 ? 'walk-off' : 'climb-down';
              // Pick the edge with more open room (avoid stepping directly into a screen wall)
              const canGoRight = currentLedge.right < vw - WALL_PADDING - 24;
              const canGoLeft = currentLedge.left > WALL_PADDING + 24;
              const side: 'left' | 'right' =
                canGoRight && canGoLeft
                  ? Math.abs(sim.x - currentLedge.right) <= Math.abs(sim.x - currentLedge.left)
                    ? 'right'
                    : 'left'
                  : canGoRight
                    ? 'right'
                    : 'left';
              const edgeX = side === 'right' ? currentLedge.right : currentLedge.left;
              const belowLedges = ledges
                .filter(
                  (l) =>
                    l.y > currentLedge.y + 16 &&
                    edgeX >= l.left - 24 &&
                    edgeX <= l.right + 24
                )
                .sort((a, b) => a.y - b.y);
              const targetY = belowLedges[0]?.y ?? floorY;
              sim.descent = {
                kind,
                side,
                edgeX,
                targetY,
                phase: 'to-edge',
              };
            } else if (otherLedges.length > 0) {
              // 23% parabolic jump to another ledge or the floor
              const dest = otherLedges[Math.floor(Math.random() * otherLedges.length)];
              const rawEndX = dest.left + Math.random() * Math.max(1, dest.right - dest.left);
              const endX = pickClearSpotOnLedge(dest, rawEndX, dest.id === 'floor');
              const dist = Math.hypot(endX - sim.x, dest.y - sim.y);
              const peakY = Math.max(PET_CANVAS_HEIGHT, Math.min(sim.y, dest.y) - 64);
              sim.facing = endX >= sim.x ? 1 : -1;
              sim.jumpArc = {
                startX: sim.x,
                startY: sim.y,
                endX,
                endY: dest.y,
                ctrlY: peakY,
                startAt: now,
                durationMs: clamp(Math.round(dist * 1.4), JUMP_MIN_MS, JUMP_MAX_MS),
                targetLedgeId: dest.id,
              };
              sim.pose = 'jump';
            }
          } else if (!isPerchedHigh && otherLedges.length > 0 && roll < 0.28) {
            // On floor -> parabolic hop up onto a UI ledge!
            const dest = otherLedges[Math.floor(Math.random() * otherLedges.length)];
            const endX = clamp(
              dest.left + Math.random() * Math.max(1, dest.right - dest.left),
              dest.left,
              dest.right
            );
            const dist = Math.hypot(endX - sim.x, dest.y - sim.y);
            const peakY = Math.max(PET_CANVAS_HEIGHT, Math.min(sim.y, dest.y) - 64);
            sim.facing = endX >= sim.x ? 1 : -1;
            sim.jumpArc = {
              startX: sim.x,
              startY: sim.y,
              endX,
              endY: dest.y,
              ctrlY: peakY,
              startAt: now,
              durationMs: clamp(Math.round(dist * 1.4), JUMP_MIN_MS, JUMP_MAX_MS),
              targetLedgeId: dest.id,
            };
            sim.pose = 'jump';
          } else if (!isPerchedHigh && roll < 0.44 && floorY > PET_CANVAS_HEIGHT + 160) {
            // Wall climb on nearest viewport edge!
            const side: 'left' | 'right' = sim.x >= vw / 2 ? 'right' : 'left';
            const minClimbY = PET_CANVAS_HEIGHT + 30;
            const maxClimbY = Math.max(minClimbY + 20, floorY - 130);
            const targetY = minClimbY + Math.random() * Math.max(10, maxClimbY - minClimbY);
            sim.climb = {
              side,
              targetY: Math.round(targetY),
              phase: 'to-wall',
              peekUntil: 0,
            };
          } else {
            // Calm stroll along current ledge
            const span = currentLedge.right - currentLedge.left;
            if (span > 50) {
              let nextX = currentLedge.left + Math.random() * span;
              if (Math.abs(nextX - sim.x) < Math.min(90, span * 0.4)) {
                nextX = sim.x > (currentLedge.left + currentLedge.right) / 2
                  ? currentLedge.left + span * 0.2
                  : currentLedge.right - span * 0.2;
              }
              sim.targetX = pickClearSpotOnLedge(
                currentLedge,
                nextX,
                currentLedge.id === 'floor'
              );
              sim.facing = sim.targetX >= sim.x ? 1 : -1;
              sim.pose = 'walk';
            } else {
              sim.idleUntil = now + 5000;
            }
          }
        }

        // Walking movement along current ledge
        if (sim.pose === 'walk' && sim.targetX !== null) {
          if (isReduced) {
            sim.pose = 'idle';
            sim.targetX = null;
          } else {
            const dx = sim.targetX - sim.x;
            const speed = 78;
            if (Math.abs(dx) <= 4) {
              sim.x = sim.targetX;
              sim.targetX = null;
              if (sim.pendingCuriousAfterWalk) {
                sim.pendingCuriousAfterWalk = false;
                sim.pose = 'curious';
                sim.poseUntil = now + 3800;
              } else {
                sim.pose = 'idle';
                sim.idleUntil = now + 6500 + Math.random() * 7500;
              }
              persistNow();
            } else {
              sim.facing = dx > 0 ? 1 : -1;
              sim.x += sim.facing * speed * dt;
            }
          }
        }
      }

      // 6. Apply GPU-accelerated transform
      applyTransform();

      // 7. Redraw pixel sprite at ~10 FPS retro cadence
      if (now - sim.lastSpriteFrameAt >= 105) {
        sim.lastSpriteFrameAt = now;
        sim.spriteTick += 1;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) {
          renderOnyxFennec(ctx, {
            pose: sim.pose,
            tick: sim.spriteTick,
            facing: sim.facing,
            lookX: sim.lookX,
            lookY: sim.lookY,
            reducedMotion: isReduced,
          });
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    applyTransform();
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [hidden, suppressed, persistNow, sendToBed, pickQuip, showBubble]);

  // Pointer handlers on the pet itself (click to pet, drag to move/perch)
  const handlePetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setMenuPos(null);

    const sim = simRef.current;
    sim.lastActivityAt = performance.now();
    sim.dragging = true;
    sim.dragPointerId = e.pointerId;
    sim.dragStartX = e.clientX;
    sim.dragStartY = e.clientY;
    sim.dragOffsetX = sim.x - e.clientX;
    sim.dragOffsetY = sim.y - e.clientY;
    sim.dragMoved = false;
    sim.dragTrail = [{ x: sim.x, y: sim.y, t: performance.now() }];
    sim.falling = false;
    sim.softLanding = false;
    sim.fallPeakVy = 0;
    sim.fallPeakSpeed = 0;
    sim.jumpArc = null;
    sim.climb = null;
    sim.descent = null;
    sim.vx = 0;
    sim.vy = 0;
    sim.targetX = null;
    sim.pendingCuriousAfterWalk = false;
    sim.pendingSleepAtBed = false;

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const sim = simRef.current;
    if (!sim.dragging || e.pointerId !== sim.dragPointerId) return;

    const dist = Math.hypot(e.clientX - sim.dragStartX, e.clientY - sim.dragStartY);
    if (dist > 5) {
      sim.dragMoved = true;
      sim.manualSleep = false;
      setIsSleepingUi(false);
      sim.pose = 'dragged';
    }
    if (sim.dragMoved) {
      const now = performance.now();
      const vw = window.innerWidth;
      const floorY = getFloorY();
      sim.x = clamp(e.clientX + sim.dragOffsetX, WALL_PADDING, Math.max(WALL_PADDING, vw - WALL_PADDING));
      sim.y = clamp(e.clientY + sim.dragOffsetY, PET_CANVAS_HEIGHT, floorY);
      sim.dragTrail.push({ x: sim.x, y: sim.y, t: now });
      while (sim.dragTrail.length > 12 || (sim.dragTrail.length > 2 && now - sim.dragTrail[0].t > 200)) {
        sim.dragTrail.shift();
      }
    }
  };

  const handlePetPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const sim = simRef.current;
    if (!sim.dragging || e.pointerId !== sim.dragPointerId) return;

    sim.dragging = false;
    sim.dragPointerId = -1;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const now = performance.now();
    if (!sim.dragMoved) {
      // Short click = pet / poke the fox!
      sim.manualSleep = false;
      setIsSleepingUi(false);
      sim.pose = 'happy';
      sim.poseUntil = now + 1500;
      showBubble(pickQuip('pet'), true);
    } else {
      // Compute throw velocity from recent drag trail (180ms window + peak segment fallback)
      const recent = sim.dragTrail.filter((pt) => now - pt.t <= 180);
      let throwVx = 0;
      let throwVy = 0;
      if (!reducedMotionRef.current && recent.length >= 2) {
        const last = recent[recent.length - 1];
        // If user intentionally held still for > 150ms before releasing, treat as calm drop
        if (now - last.t <= 150) {
          const first = recent[0];
          const overallDt = Math.max(0.012, (last.t - first.t) / 1000);
          let bestVx = (last.x - first.x) / overallDt;
          let bestVy = (last.y - first.y) / overallDt;
          let bestSpeed = Math.hypot(bestVx, bestVy);

          // Also check recent segments so a tiny deceleration right before mouse-up doesn't kill the fling
          for (let i = 1; i < recent.length; i += 1) {
            const prev = recent[i - 1];
            const curr = recent[i];
            if (now - curr.t > 140) continue;
            const segDt = Math.max(0.012, (curr.t - prev.t) / 1000);
            const segVx = (curr.x - prev.x) / segDt;
            const segVy = (curr.y - prev.y) / segDt;
            const segSpeed = Math.hypot(segVx, segVy);
            if (segSpeed > bestSpeed) {
              bestSpeed = segSpeed;
              bestVx = segVx;
              bestVy = segVy;
            }
          }

          // Blend peak impulse with overall direction for smooth, reliable flings
          const overallVx = (last.x - first.x) / overallDt;
          const overallVy = (last.y - first.y) / overallDt;
          throwVx = clamp(bestVx * 0.65 + overallVx * 0.35, -MAX_THROW_SPEED, MAX_THROW_SPEED);
          throwVy = clamp(bestVy * 0.65 + overallVy * 0.35, -MAX_THROW_SPEED, MAX_THROW_SPEED);
        }
      }
      sim.dragTrail = [];

      const throwSpeed = Math.hypot(throwVx, throwVy);
      if (throwSpeed > 55 && !reducedMotionRef.current) {
        // Flung into the air with parabolic arc!
        sim.falling = true;
        sim.vx = throwVx;
        sim.vy = throwVy;
        sim.fallPeakVy = Math.max(0, throwVy);
        sim.fallPeakSpeed = throwSpeed;
        sim.facing = throwVx >= 0 ? 1 : -1;
        sim.pose = 'jump';
      } else {
        // Released calmly -> perch on ledge if already aligned, else gentle straight drop
        const ledges = getVisibleLedges();
        const alreadySupported = findSupportingLedge(sim.x, sim.y, ledges);
        if (alreadySupported) {
          sim.y = alreadySupported.y;
          sim.pose = 'idle';
          sim.idleUntil = now + 7000;
          persistNow();
        } else {
          sim.falling = true;
          sim.vx = 0;
          sim.vy = 40;
          sim.fallPeakVy = 40;
          sim.fallPeakSpeed = 40;
        }
      }
    }
  };

  const handlePetContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const menuW = 176;
    const menuH = 112;
    const x = clamp(e.clientX, 8, Math.max(8, window.innerWidth - menuW - 8));
    const y = clamp(e.clientY - menuH, 8, Math.max(8, window.innerHeight - menuH - 8));
    setMenuPos({ x, y });
  };

  const toggleMode = () => {
    const next: PetMode = mode === 'roam' ? 'stay' : 'roam';
    setMode(next);
    if (next === 'stay') {
      simRef.current.targetX = null;
      simRef.current.jumpArc = null;
      simRef.current.climb = null;
      simRef.current.descent = null;
      if (simRef.current.pose === 'walk' || simRef.current.pose === 'climb' || simRef.current.pose === 'jump') {
        simRef.current.pose = 'idle';
      }
    } else {
      simRef.current.idleUntil = performance.now() + 3000;
    }
    persistNow(undefined, next);
    setMenuPos(null);
  };

  const toggleSleep = () => {
    const sim = simRef.current;
    const now = performance.now();
    if (sim.pose === 'sleep' || sim.pose === 'yawn' || sim.pendingSleepAtBed) {
      sim.manualSleep = false;
      sim.pendingSleepAtBed = false;
      sim.jumpArc = null;
      sim.pose = 'idle';
      sim.idleUntil = now + 7000;
      sim.lastActivityAt = now;
      setIsSleepingUi(false);
    } else {
      sendToBed(now, true);
    }
    setMenuPos(null);
  };

  const handleFeedOnyx = () => {
    const sim = simRef.current;
    const now = performance.now();
    sim.lastActivityAt = now;
    sim.manualSleep = false;
    sim.pendingSleepAtBed = false;
    sim.pendingEatAtBowl = false;
    sim.jumpArc = null;
    sim.climb = null;
    sim.targetX = null;
    setIsSleepingUi(false);

    const ledges = getVisibleLedges();
    const currentLedge = findSupportingLedge(sim.x, sim.y, ledges) ?? ledges[0];
    const dir = sim.x > (currentLedge.left + currentLedge.right) / 2 ? -1 : 1;
    const snackX = clamp(sim.x + dir * 68, currentLedge.left + 8, currentLedge.right - 8);
    const kind: PetSnackKind = Math.random() < 0.5 ? 'berry' : 'biscuit';

    const snackCtx = snackCanvasRef.current?.getContext('2d');
    if (snackCtx) {
      renderSnack(snackCtx, kind);
    }

    sim.snack = {
      kind,
      x: snackX,
      y: Math.max(PET_SNACK_SIZE, currentLedge.y - 72),
      vy: 40,
      groundY: currentLedge.y,
      landed: reducedMotionRef.current,
      userTriggered: true,
    };
    setMenuPos(null);
  };

  const handleHidePet = () => {
    setHidden(true);
    setMenuPos(null);
    persistNow(true, undefined);
  };

  const handleShowPet = () => {
    setHidden(false);
    simRef.current.lastActivityAt = performance.now();
    simRef.current.manualSleep = false;
    simRef.current.pose = 'happy';
    simRef.current.poseUntil = performance.now() + 1200;
    setIsSleepingUi(false);
    persistNow(false, undefined);
  };

  const labels =
    locale === 'id'
      ? {
          feed: 'Kasih makan Onyx',
          stay: 'Duduk diam di sini',
          roam: 'Jalan bebas (Roam)',
          sleep: 'Tidurkan Onyx',
          wake: 'Bangunkan Onyx',
          hide: 'Sembunyikan Onyx',
          show: 'Panggil Onyx',
          ariaPet: 'Onyx — klik untuk elus, seret untuk pindah, klik kanan untuk menu',
        }
      : {
          feed: 'Feed Onyx',
          stay: 'Stay here',
          roam: 'Roam freely',
          sleep: 'Put Onyx to sleep',
          wake: 'Wake Onyx up',
          hide: 'Hide Onyx',
          show: 'Summon Onyx',
          ariaPet: 'Onyx — click to pet, drag to move, right-click for menu',
        };

  if (suppressed) {
    return null;
  }

  return (
    /* Fullscreen container MUST remain pointer-events-none so studio UI stays 100% clickable */
    <div
      data-testid="studio-pet-overlay"
      className="fixed inset-0 z-[45] pointer-events-none overflow-hidden select-none"
      aria-live="off"
    >
      {hidden ? (
        !isControlledHidden && (
          <button
            type="button"
            onClick={handleShowPet}
            title={labels.show}
            aria-label={labels.show}
            className="pointer-events-auto fixed bottom-3 left-3 inline-flex h-7 items-center gap-1.5 border px-2 text-[11px] font-mono-code transition-colors hover:brightness-110"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-muted-foreground)',
            }}
          >
            <Eye className="h-3 w-3" style={{ color: 'var(--color-accent)' }} aria-hidden="true" />
            <span>Onyx</span>
          </button>
        )
      ) : (
        <>
          {/* Cozy Pixel-Art Pet Bed resting on top of the DO NOT CLICK footer (pointer-events-none!) */}
          <div
            ref={bedContainerRef}
            data-testid="studio-pet-bed"
            className="pointer-events-none fixed top-0 left-0 opacity-0 transition-opacity duration-150"
            style={{
              width: `${PET_BED_WIDTH}px`,
              height: `${PET_BED_HEIGHT}px`,
              willChange: 'transform',
            }}
            aria-hidden="true"
          >
            <canvas
              ref={bedCanvasRef}
              width={PET_BED_WIDTH}
              height={PET_BED_HEIGHT}
              className="block"
              style={{
                width: `${PET_BED_WIDTH}px`,
                height: `${PET_BED_HEIGHT}px`,
                imageRendering: 'pixelated',
              }}
            />
          </div>

          {/* Cozy Pixel-Art Food Bowl resting on top of the CSS panel footer (pointer-events-none!) */}
          <div
            ref={bowlContainerRef}
            data-testid="studio-pet-bowl"
            className="pointer-events-none fixed top-0 left-0 opacity-0 transition-opacity duration-150"
            style={{
              width: `${PET_BOWL_WIDTH}px`,
              height: `${PET_BOWL_HEIGHT}px`,
              willChange: 'transform',
            }}
            aria-hidden="true"
          >
            <canvas
              ref={bowlCanvasRef}
              width={PET_BOWL_WIDTH}
              height={PET_BOWL_HEIGHT}
              className="block"
              style={{
                width: `${PET_BOWL_WIDTH}px`,
                height: `${PET_BOWL_HEIGHT}px`,
                imageRendering: 'pixelated',
              }}
            />
          </div>

          {/* Dropped Pixel Snack (pointer-events-none!) */}
          <div
            ref={snackContainerRef}
            data-testid="studio-pet-snack"
            className="pointer-events-none fixed top-0 left-0 opacity-0"
            style={{
              width: `${PET_SNACK_SIZE}px`,
              height: `${PET_SNACK_SIZE}px`,
              willChange: 'transform',
            }}
            aria-hidden="true"
          >
            <canvas
              ref={snackCanvasRef}
              width={PET_SNACK_SIZE}
              height={PET_SNACK_SIZE}
              className="block"
              style={{
                width: `${PET_SNACK_SIZE}px`,
                height: `${PET_SNACK_SIZE}px`,
                imageRendering: 'pixelated',
              }}
            />
          </div>

          {/* Interactive Pet Hitbox: pointer-events-auto ONLY on the mascot itself */}
          <div
            ref={petContainerRef}
            role="button"
            tabIndex={-1}
            aria-label={labels.ariaPet}
            data-testid="studio-pet-mascot"
            onPointerDown={handlePetPointerDown}
            onPointerMove={handlePetPointerMove}
            onPointerUp={handlePetPointerUp}
            onPointerCancel={handlePetPointerUp}
            onContextMenu={handlePetContextMenu}
            className="pointer-events-auto fixed top-0 left-0 touch-none cursor-grab active:cursor-grabbing"
            style={{
              width: `${PET_CANVAS_WIDTH}px`,
              height: `${PET_CANVAS_HEIGHT}px`,
              willChange: 'transform',
            }}
          >
            {bubble && (
              <div
                data-testid="studio-pet-bubble"
                className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap border-2 bg-clip-padding px-2 py-0.5 font-mono-code text-[10px] font-bold shadow-md"
                style={{
                  backgroundColor: 'var(--color-accent)',
                  backgroundClip: 'padding-box',
                  color: 'var(--color-on-accent)',
                  borderColor: '#07080A',
                }}
              >
                {bubble}
              </div>
            )}
            <canvas
              ref={canvasRef}
              width={PET_CANVAS_WIDTH}
              height={PET_CANVAS_HEIGHT}
              className="block"
              style={{
                width: `${PET_CANVAS_WIDTH}px`,
                height: `${PET_CANVAS_HEIGHT}px`,
                imageRendering: 'pixelated',
              }}
            />
          </div>

          {/* Right-click Context Menu: pointer-events-auto */}
          {menuPos && (
            <div
              data-pet-menu
              role="menu"
              className="pointer-events-auto fixed w-44 border py-1 text-xs shadow-2xl"
              style={{
                left: `${menuPos.x}px`,
                top: `${menuPos.y}px`,
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            >
              <button
                type="button"
                role="menuitem"
                onClick={handleFeedOnyx}
                className="flex w-full items-center gap-2 p-2 text-left transition-colors hover:bg-white/10"
              >
                <Cookie className="h-3.5 w-3.5" style={{ color: 'var(--color-muted-foreground)' }} aria-hidden="true" />
                <span>{labels.feed}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={toggleMode}
                className="flex w-full items-center gap-2 p-2 text-left transition-colors hover:bg-white/[0.06]"
              >
                {mode === 'roam' ? (
                  <>
                    <Pause className="h-3.5 w-3.5" style={{ color: 'var(--color-muted-foreground)' }} aria-hidden="true" />
                    <span>{labels.stay}</span>
                  </>
                ) : (
                  <>
                    <Footprints className="h-3.5 w-3.5" style={{ color: 'var(--color-muted-foreground)' }} aria-hidden="true" />
                    <span>{labels.roam}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={toggleSleep}
                className="flex w-full items-center gap-2 p-2 text-left transition-colors hover:bg-white/[0.06]"
              >
                {isSleepingUi ? (
                  <>
                    <Sun className="h-3.5 w-3.5" style={{ color: 'var(--color-muted-foreground)' }} aria-hidden="true" />
                    <span>{labels.wake}</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" style={{ color: 'var(--color-muted-foreground)' }} aria-hidden="true" />
                    <span>{labels.sleep}</span>
                  </>
                )}
              </button>

              <div className="my-1 h-px w-full" style={{ backgroundColor: 'var(--color-border)' }} />

              <button
                type="button"
                role="menuitem"
                onClick={handleHidePet}
                className="flex w-full items-center gap-2 p-2 text-left transition-colors hover:bg-white/10"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{labels.hide}</span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
