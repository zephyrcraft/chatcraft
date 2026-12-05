import { PET_CANVAS_HEIGHT, type PetSnackKind } from './onyxFennecSprites';

export interface PetLedge {
  id: string;
  left: number;
  right: number;
  y: number;
}

export interface JumpArc {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  ctrlY: number;
  startAt: number;
  durationMs: number;
  targetLedgeId: string;
}

export interface ClimbState {
  side: 'left' | 'right';
  targetY: number;
  phase: 'to-wall' | 'climbing' | 'peeking';
  peekUntil: number;
}

export interface DescentState {
  kind: 'walk-off' | 'climb-down';
  side: 'left' | 'right';
  edgeX: number;
  targetY: number;
  phase: 'to-edge' | 'climbing-down';
}

export interface DroppedSnack {
  kind: PetSnackKind;
  x: number;
  y: number;
  vy: number;
  groundY: number;
  landed: boolean;
  userTriggered: boolean;
}

export const INACTIVITY_EAT_MS = 30_000;
export const INACTIVITY_SLEEP_MS = 45_000;
export const YAWN_DURATION_MS = 1_600;
export const AUTO_BUBBLE_COOLDOWN_MS = 20_000;
export const FAST_CURSOR_COOLDOWN_MS = 12_000;
export const CURIOUS_HOVER_DELAY_MS = 1_800;
export const FLOOR_MARGIN = 6;
export const EDGE_PADDING = 52;
export const WALL_PADDING = 30;
export const FALL_GRAVITY = 1000;
export const JUMP_MIN_MS = 800;
export const JUMP_MAX_MS = 1000;
export const MAX_THROW_SPEED = 900;

export const QUIPS = {
  id: {
    pet: [
      'Heh, kupingku bukan tombol.',
      'Jangan pegang-pegang, bayar snack dulu.',
      'Ngapain klik aku? Kerjain tuh CSS.',
      'Iya iya aku lucu, lanjut edit sana.',
      'Tanganmu usil amat sih.',
    ],
    copySuccess: [
      'Akhirnya kelar, kirain sampe besok.',
      'Yakin udah bagus? Yaudah deh, gas.',
      'Awas lupa paste ke OBS ya.',
      'Lumayan lah, daripada default doang.',
    ],
    copyError: ['Yah gagal copy. Skill issue?', 'Clipboard-mu mogok tuh, coba lagi.'],
    presetChange: [
      'Ganti lagi? Labil amat.',
      'Cie nyontek preset lagi.',
      'Yang tadi padahal lumayan, terserah deh.',
      'Pilih satu kek, pusing liatnya.',
    ],
    reset: [
      'Hahaha ulang dari nol lagi.',
      'Capek-capek bikin malah di-reset.',
      'Balik awal? Nyerah ya?',
    ],
    surprised: [
      'Woi pelan! Mouse-nya nggak kabur.',
      'Hati-hati dong, kena kupingku tuh!',
      'Santai aja kali geraknya.',
    ],
    eat: [
      'Lumayan lah. Kurang satu lagi nih.',
      'Nyam. Baru ini bener kerjamu.',
      'Pelit amat ngasihnya cuma satu.',
    ],
    dizzy: [
      'Woi! Kamu kira aku bola?!',
      'Dendam nih aku, inget ya...',
      'Pusing tau! Nanti aku laporin mod.',
    ],
    lowContrast: [
      'Mataku sakit, yakin itu kebaca?',
      'Warnanya tabrakan tuh, serius?',
      'Penontonmu bakal nyipit liat ini.',
      'Kontras segini? Ya udah, bukan stream-ku.',
    ],
  },
  en: {
    pet: [
      'Hey, my ears are not buttons.',
      'Hands off. Pay in snacks first.',
      'Quit poking me, finish your CSS.',
      'Yeah I know I am cute. Keep editing.',
      'Stop poking, start designing.',
    ],
    copySuccess: [
      'Finally. Thought you would tweak forever.',
      'Bold choice. Good luck on OBS.',
      'Do not forget to paste it in OBS.',
      'Not bad. Better than default, I guess.',
    ],
    copyError: ['Copy failed. Skill issue?', 'Your clipboard gave up. Try again.'],
    presetChange: [
      'Switching again? Pick a lane.',
      'Borrowing presets again, huh?',
      'The last one was fine, whatever.',
      'Make up your mind already.',
    ],
    reset: [
      'All that work, straight to the bin.',
      'Back to square one? Classic.',
      'Starting over again? Really?',
    ],
    surprised: [
      'Slow down! Almost hit my ears!',
      'Easy there, the mouse is not running away.',
      'Whoa! Watch where you swing that.',
    ],
    eat: [
      'Not bad. Drop one more.',
      'Finally doing something right.',
      'Only one snack? Kinda stingy.',
    ],
    dizzy: [
      'Hey! Do I look like a ball?!',
      'Remembering this. Watch your back.',
      'So dizzy... telling the mods on you.',
    ],
    lowContrast: [
      'My eyes hurt. Can anyone read that?',
      'Bold contrast choice. Good luck.',
      'Chat is gonna squint at this.',
      'Readable? Sure, if you say so.',
    ],
  },
} as const;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getFloorY(): number {
  return Math.max(PET_CANVAS_HEIGHT, window.innerHeight - FLOOR_MARGIN);
}

export function getPetBedSpot(): { x: number; y: number } | null {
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

export function getFoodBowlSpot(): { x: number; y: number } | null {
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

export function getVisibleLedges(): PetLedge[] {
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

export function findSupportingLedge(x: number, y: number, ledges: PetLedge[]): PetLedge | null {
  for (const ledge of ledges) {
    if (Math.abs(ledge.y - y) <= 12 && x >= ledge.left - 18 && x <= ledge.right + 18) {
      return ledge;
    }
  }
  return null;
}

const INTERACTIVE_CONTROL_SELECTOR =
  'button, a, input, select, textarea, [role="button"], [role="tab"]';

export function isSpotOverInteractiveControl(x: number, y: number): boolean {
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

export function pickClearSpotOnLedge(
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

export function getInitialCoords(storedX: number | null, storedY: number | null): { x: number; y: number } {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const floorY = typeof window !== 'undefined' ? getFloorY() : 600;
  const defaultX = clamp(vw - 140, EDGE_PADDING, Math.max(EDGE_PADDING, vw - EDGE_PADDING));
  return {
    x: storedX !== null ? clamp(storedX, EDGE_PADDING, Math.max(EDGE_PADDING, vw - EDGE_PADDING)) : defaultX,
    y: storedY !== null ? clamp(storedY, PET_CANVAS_HEIGHT, floorY) : floorY,
  };
}

export function isCuriousTarget(el: EventTarget | null): HTMLElement | null {
  if (!(el instanceof HTMLElement)) return null;
  if (el.matches('input[type="range"]')) return el;
  return el.closest<HTMLElement>('[data-pet-curious]');
}
