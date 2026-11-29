/**
 * Studio-only pixel art sprite definitions and Canvas 2D renderer for
 * ChatCraft's mascot "Onyx" — a young-adult (~20s) male Fennec Fox
 * (Size M · 4x exact square pixels, collar-free natural dark onyx fur).
 *
 * Strictly for the ChatCraft web studio UI — never included in OBS CSS export.
 */

export type PetPose =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'climb'
  | 'eat'
  | 'dizzy'
  | 'happy'
  | 'surprised'
  | 'yawn'
  | 'sleep'
  | 'curious'
  | 'dragged';

export interface PetRenderOptions {
  pose: PetPose;
  tick: number;
  facing: 1 | -1;
  lookX: -1 | 0 | 1;
  lookY: -1 | 0 | 1;
  reducedMotion: boolean;
}

export const PET_PIXEL_SCALE = 4; // Size M · Standar (4x exact 1:1 square pixels)
export const PET_CANVAS_WIDTH = 96; // Fits 20x4=80px sprite + small particle padding
export const PET_CANVAS_HEIGHT = 96; // Fits 20x4=80px sprite + jump/ear headroom
export const PET_BED_WIDTH = 76; // 19x4 pixel cozy studio pet bed
export const PET_BED_HEIGHT = 28; // 7x4 pixel height
export const PET_BOWL_WIDTH = 44; // 11x4 pixel food bowl
export const PET_BOWL_HEIGHT = 24; // 6x4 pixel height
export const PET_SNACK_SIZE = 24; // 6x4 pixel snack sprite

const PALETTE: Record<string, string | null> = {
  '.': null,
  P: '#0D0F14', // deep onyx ear tips & paws
  O: '#272C38', // onyx studio fur
  o: '#3F4759', // onyx highlight
  d: '#171A22', // onyx shadow
  W: '#D4F92A', // acid-lime primary glow (tail tip, inner ear)
  I: '#D4F92A', // acid-lime inner ear
  E: '#D4F92A', // acid-lime glowing eyes
  H: '#EEFF88', // bright highlight lime
  G: '#F8FAFC', // bright eye glint / white sparkle
  K: '#090A0D', // dark pupil / open yawn mouth
  N: '#0B0C0E', // nose
  F: '#F3F4F6', // white chest/jaw tuft
  M: '#F472B6', // cute yawn tongue/blush
  B: '#D97706', // kibble amber/brown
  b: '#F59E0B', // kibble bright highlight
};

function getFennecIdleGrid(
  tick: number,
  lookX: -1 | 0 | 1,
  lookY: -1 | 0 | 1,
  reducedMotion: boolean
): string[] {
  const blink = !reducedMotion && tick % 26 === 24;
  const wag = !reducedMotion && Math.floor(tick / 3) % 2 === 1;
  const earTwitch = !reducedMotion && tick % 34 === 14;

  const r1 = earTwitch ? '...P...........P..' : '...P..........P...';
  const r2 = earTwitch ? '...PP.........PP..' : '...PP........PP...';

  // Eyes (2x2 glowing blocks at cols 6..7 and 11..12, rows 9..10) with subtle pupil tracking!
  let e9 = '....OOEOOOOEOO....';
  let e10 = '....OOEOOOOEOO....';
  if (blink) {
    e9 = '....OOOOOOOOOO....';
    e10 = '....OOdOOOOdOO....';
  } else {
    // 2px wide eye sockets (cols 6..7 and 11..12) so pupil ('K') can shift left/right/up/down
    const leftEyeTop = lookY < 0 ? (lookX < 0 ? 'KE' : lookX > 0 ? 'EK' : 'EE') : 'EE';
    const leftEyeBot = lookY >= 0 ? (lookX < 0 ? 'KE' : lookX > 0 ? 'EK' : 'EK') : 'EE';
    const rightEyeTop = lookY < 0 ? (lookX < 0 ? 'KE' : lookX > 0 ? 'EK' : 'EE') : 'EE';
    const rightEyeBot = lookY >= 0 ? (lookX < 0 ? 'KE' : lookX > 0 ? 'EK' : 'KE') : 'EE';

    e9 = `....O${leftEyeTop}OOOO${rightEyeTop}O....`;
    e10 = `....O${leftEyeBot}OOOO${rightEyeBot}O....`;
  }

  const t11 = wag ? '..WWW' : '.WWW.';
  const t12 = wag ? '.WWWW' : 'WWWW.';

  return [
    '..................',
    r1,
    r2,
    '...POP......POP...',
    '...POIP....PIOP...',
    '....POIP..PIOP....',
    '....POOOOOOOOP....',
    '.....OOoOOoOO.....',
    '....OOOOOOOOOO....',
    e9,
    e10,
    `${t11}WWONOWWW.....`,
    `${t12}OOOFFOO......`,
    'WOOOO.OOFFOO......',
    'WOOOOOOOFFOO......',
    '.OOOOOOOFFOO......',
    '..ddOOOOOOOO......',
    '......OO..OO......',
    '......PP..PP......',
    '..................',
  ];
}

function getFennecHappyGrid(tick: number, reducedMotion: boolean): string[] {
  const wag = !reducedMotion && Math.floor(tick / 2) % 2 === 1;
  const t11 = wag ? '..WWW' : '.WWW.';
  const t12 = wag ? '.WWWW' : 'WWWW.';

  return [
    '..................',
    '...P..........P...',
    '...PP........PP...',
    '...POP......POP...',
    '...POIP....PIOP...',
    '....POIP..PIOP....',
    '....POOOOOOOOP....',
    '.....OOoOOoOO.....',
    '....OOOOOOOOOO....',
    '....OHEOOOOEHO....',
    '....OOdOOOOdOO....',
    `${t11}WWONOWWW.....`,
    `${t12}OOOFFOO......`,
    'WOOOO.OOFFOO......',
    'WOOOOOOOFFOO......',
    '.OOOOOOOFFOO......',
    '..ddOOOOOOOO......',
    '.....OO....OO.....',
    '....PP......PP....',
    '..................',
  ];
}

function getFennecSurprisedGrid(): string[] {
  // Ears straight upright, wide glowing eyes with white glint, startled open mouth
  return [
    '....P........P....',
    '....PP......PP....',
    '....POP....POP....',
    '....PIP....PIP....',
    '....POP....POP....',
    '....POOOOOOOOP....',
    '.....OOoOOoOO.....',
    '....OOOOOOOOOO....',
    '....OGEOOOOGEO....',
    '....OEEOOOOEEO....',
    '....WWOOOKOWWW....',
    '.WWW.OOOFFOO......',
    'WWWW..OOFFOO......',
    'WOOOOOOOFFOO......',
    '.OOOOOOOFFOO......',
    '..ddOOOOOOOO......',
    '.....OO....OO.....',
    '....PP......PP....',
    '..................',
    '..................',
  ];
}

function getFennecYawnGrid(tick: number, reducedMotion: boolean): string[] {
  // Squinting eyes + wide cute pixel yawn mouth before curling up
  const wide = reducedMotion || tick % 6 >= 1;
  const mouthRow = wide ? '.WWW.WWOKMOWWW....' : '.WWW.WWOKOWWW.....';
  const chinRow = wide ? 'WWWW..OOKKOO......' : 'WWWW.OOOFFOO......';

  return [
    '..................',
    '..................',
    '...P..........P...',
    '...PP........PP...',
    '...POP......POP...',
    '...POIP....PIOP...',
    '....POOOOOOOOP....',
    '.....OOoOOoOO.....',
    '....OOOOOOOOOO....',
    '....OOdOOOOdOO....',
    '....OOdOOOOdOO....',
    mouthRow,
    chinRow,
    'WOOOO.OOFFOO......',
    'WOOOOOOOFFOO......',
    '.OOOOOOOFFOO......',
    '..ddOOOOOOOO......',
    '......OO..OO......',
    '......PP..PP......',
    '..................',
  ];
}

function getFennecSleepGrid(): string[] {
  return [
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '...P..........P...',
    '...PP........PP...',
    '...POIP....PIOP...',
    '....POOOOOOOOP....',
    '...OOOOOOOOOOOO...',
    '..WWOOdOOOOdOOOW..',
    '.WWWWWWONOWWWWW...',
    '.WOOOOOOOOOOOOO...',
    '..WWOOOOOOOOddd...',
    '....dddddddddd....',
    '..................',
    '..................',
    '..................',
  ];
}

function getFennecCuriousGrid(tick: number, reducedMotion: boolean): string[] {
  // Tilts head/ears playfully side-to-side while peeking at hovered slider/preset
  const tilt = !reducedMotion && Math.floor(tick / 5) % 2 === 1;
  const r1 = tilt ? '....P..........P..' : '..P..........P....';
  const r2 = tilt ? '....PP........PP..' : '..PP........PP....';
  const r3 = tilt ? '....POP......POP..' : '..POP......POP....';
  const r4 = tilt ? '....POIP....PIOP..' : '..POIP....PIOP....';

  return [
    '..................',
    r1,
    r2,
    r3,
    r4,
    '....POIP..PIOP....',
    '....POOOOOOOOP....',
    '.....OOoOOoOO.....',
    '....OOOOOOOOOO....',
    '....OEGGOOEGGO....',
    '....OEEOOOOEEO....',
    '.WWW.WWONOWWW.....',
    'WWWW.OOOFFOO......',
    'WOOOO.OOFFOO......',
    'WOOOOOOOFFOO......',
    '.OOOOOOOFFOO......',
    '..ddOOOOOOOO......',
    '......OO..OO......',
    '......PP..PP......',
    '..................',
  ];
}

function getFennecDraggedGrid(tick: number, reducedMotion: boolean): string[] {
  // Wiggling dangling paws while held by user
  const wiggle = !reducedMotion && tick % 2 === 1;
  const l17 = wiggle ? '....OO......OO....' : '.....OO....OO.....';
  const l18 = wiggle ? '...PP........PP...' : '......PP..PP......';

  return [
    '....P........P....',
    '....PP......PP....',
    '....POP....POP....',
    '....POIP..PIOP....',
    '....POOOOOOOOP....',
    '.....OOoOOoOO.....',
    '....OOOOOOOOOO....',
    '....OGEOOOOGEO....',
    '....OEEOOOOEEO....',
    '....WWONOWWW......',
    '.WWW.OOOFFOO......',
    'WWWW..OOFFOO......',
    'WOOOO.OOFFOO......',
    'WOOOOOOOFFOO......',
    '.OOOOOOOFFOO......',
    '..ddOOOOOOOO......',
    '.....OO..OO.......',
    l17,
    l18,
    '..................',
  ];
}

function getFennecWalkGrid(tick: number, reducedMotion: boolean): string[] {
  // 4-legged side-profile Fennec Fluff (20x18) facing RIGHT; flipped for LEFT
  const step = !reducedMotion && Math.floor(tick / 2) % 2 === 1;
  const wag = !reducedMotion && Math.floor(tick / 3) % 2 === 1;
  const t7 = wag ? '..WWW.' : '.WWW..';
  const t8 = wag ? '.WWWW.' : 'WWWW..';

  const legs = step
    ? [
        '.....O.OO...O.OO....',
        '.....O..OO..O..OO...',
        '.....P..PP..P..PP...',
      ]
    : [
        '....OO..O..OO..O....',
        '...OO...O...OO.O....',
        '...PP...P...PP.P....',
      ];

  return [
    '....................',
    '..........P....P....',
    '..........PP..PP....',
    '.........POP..POP...',
    '.........POIPPOIP...',
    '..........POOOOOOP..',
    '..........OOoOOEOOO.',
    `${t7}....OOOOOOONN.`,
    `${t8}...OOWWFFFFF..`,
    'WOOOO...OOOOFFOO....',
    'WOOOOO.OOOOOOOFFO...',
    '.OOOOOOOOOOOOOFFO...',
    '..dOOOOOOOOOOOOO....',
    '....ddOOOOOOOO......',
    legs[0],
    legs[1],
    legs[2],
    '....................',
  ];
}

function getFennecJumpGrid(): string[] {
  // Dynamic leaping Fennec Fluff (20x18) facing RIGHT; flipped for LEFT
  return [
    '..........P....P....',
    '..........PP..PP....',
    '.........POP..POP...',
    '.........POIPPOIP...',
    '..........POOOOOOP..',
    '..........OOoOOHEOO.',
    '.WWW......OOOOOOONN.',
    'WWWW.....OOWWFFFFF..',
    'WOOOO...OOOOFFOO....',
    'WOOOOO.OOOOOOOFFOO..',
    '.OOOOOOOOOOOOOFFOP..',
    '..ddOOOOOOOOOO..PP..',
    '....OO......OO......',
    '...OO........PP.....',
    '..PP................',
    '....................',
    '....................',
    '....................',
  ];
}

function getFennecClimbGrid(tick: number, reducedMotion: boolean): string[] {
  // Vertical wall-climbing Fennec Fluff (16x20) clinging to RIGHT wall; flipped for LEFT wall
  const step = !reducedMotion && Math.floor(tick / 2) % 2 === 1;
  const r7 = step ? '.....OOOOOOON.P.' : '.....OOOOOOONP..';
  const r8 = step ? '......OOOOOF.PP.' : '......OOOOOFPP..';
  const r12 = step ? '.WOOOOOOOOOO.P..' : '.WOOOOOOOOOOP...';
  const r13 = step ? '.WOOOOOOOOO.PP..' : '.WOOOOOOOOOPP...';
  const r16 = step ? '......OO...PP...' : '.......OO..PP...';
  const r17 = step ? '......PP........' : '.......PP.......';

  return [
    '................',
    '.....P....P.....',
    '.....PP..PP.....',
    '....POP..POP....',
    '....POIPPOIP....',
    '.....POOOOOOP...',
    '.....OOoOOEOO...',
    r7,
    r8,
    '......OOOOOOP...',
    '...WW.OOOOOOF...',
    '..WWW.OOOOOOF...',
    r12,
    r13,
    '..OOOOOOOOOO....',
    '...ddOOOOOO.....',
    r16,
    r17,
    '................',
    '................',
  ];
}

function getFennecEatGrid(tick: number, reducedMotion: boolean): string[] {
  // Side-profile leaning-down munching Fennec Fluff (20x18) facing RIGHT toward the bowl; flipped for LEFT!
  const chew = !reducedMotion && tick % 2 === 1;
  const wag = !reducedMotion && Math.floor(tick / 2) % 2 === 1;
  const t8 = wag ? '..WWW.' : '.WWW..';
  const t9 = wag ? '.WWWW.' : 'WWWW..';

  if (chew) {
    return [
      '....................',
      '....................',
      '....................',
      '...........P....P...',
      '...........PP..PP...',
      '..........POP..POP..',
      '..........POIPPOIP..',
      '...........POOOOOOP.',
      `${t8}.....OOoOOHEOO`,
      `${t9}....OOOOOOONN.`,
      'WOOOO...OOOOFFOM....',
      'WOOOOO.OOOOOOOFFO...',
      '.OOOOOOOOOOOOOFFO...',
      '..dOOOOOOOOOOOOO....',
      '....ddOOOOOOOO......',
      '.....OO....OO.......',
      '.....PP....PP.......',
      '....................',
    ];
  }

  return [
    '....................',
    '....................',
    '...........P....P...',
    '...........PP..PP...',
    '..........POP..POP..',
    '..........POIPPOIP..',
    '...........POOOOOOP.',
    '...........OOoOOHEOO',
    `${t8}.....OOOOOOONN.`,
    `${t9}....OOWWFFFFF..`,
    'WOOOO...OOOOFFOO....',
    'WOOOOO.OOOOOOOFFO...',
    '.OOOOOOOOOOOOOFFO...',
    '..dOOOOOOOOOOOOO....',
    '....ddOOOOOOOO......',
    '.....OO....OO.......',
    '.....PP....PP.......',
    '....................',
  ];
}

function getFennecDizzyGrid(tick: number, reducedMotion: boolean): string[] {
  // Flopped flat on the floor with drooped Fennec ears, dizzy eyes, and cute tongue out!
  const twitch = !reducedMotion && tick % 4 >= 2;
  const eyeRow = twitch ? '..OOEOdOOOdEOO....' : '..OOdOEOOEOdOO....';

  return [
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '.PP...........PP..',
    'POIP..OOOOO..PIOP.',
    '.POOOOOOOOOOOOOP..',
    '..OOoOOOOOOOoOO...',
    eyeRow,
    '..WWOOONMOOOWW....',
    '.WWWWOOOOOOOFFO...',
    'WOOOOOOOOOOOFFOO..',
    '..ddOOOOOOOOOOPP..',
    '....PP......PP....',
    '..................',
  ];
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  ox: number,
  oy: number,
  scale: number,
  flipX: boolean
): void {
  const rows = grid.length;
  const cols = grid[0].length;
  for (let y = 0; y < rows; y += 1) {
    const row = grid[y];
    for (let x = 0; x < cols; x += 1) {
      const color = PALETTE[row[x]];
      if (!color) continue;
      const dx = flipX ? cols - 1 - x : x;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(ox + dx * scale), Math.round(oy + y * scale), scale, scale);
    }
  }
}

export function renderOnyxFennec(
  ctx: CanvasRenderingContext2D,
  options: PetRenderOptions
): void {
  const { pose, tick, facing, lookX, lookY, reducedMotion } = options;

  ctx.clearRect(0, 0, PET_CANVAS_WIDTH, PET_CANVAS_HEIGHT);
  ctx.imageSmoothingEnabled = false;

  let grid: string[];
  switch (pose) {
    case 'walk':
      grid = getFennecWalkGrid(tick, reducedMotion);
      break;
    case 'jump':
      grid = getFennecJumpGrid();
      break;
    case 'climb':
      grid = getFennecClimbGrid(tick, reducedMotion);
      break;
    case 'eat':
      grid = getFennecEatGrid(tick, reducedMotion);
      break;
    case 'dizzy':
      grid = getFennecDizzyGrid(tick, reducedMotion);
      break;
    case 'happy':
      grid = getFennecHappyGrid(tick, reducedMotion);
      break;
    case 'surprised':
      grid = getFennecSurprisedGrid();
      break;
    case 'yawn':
      grid = getFennecYawnGrid(tick, reducedMotion);
      break;
    case 'sleep':
      grid = getFennecSleepGrid();
      break;
    case 'curious':
      grid = getFennecCuriousGrid(tick, reducedMotion);
      break;
    case 'dragged':
      grid = getFennecDraggedGrid(tick, reducedMotion);
      break;
    case 'idle':
    default:
      grid = getFennecIdleGrid(tick, lookX, lookY, reducedMotion);
      break;
  }

  const wPx = grid[0].length * PET_PIXEL_SCALE;
  const hPx = grid.length * PET_PIXEL_SCALE;
  const floorY = PET_CANVAS_HEIGHT - 6;

  let bobY = 0;
  if (!reducedMotion) {
    if (pose === 'happy') {
      bobY = -Math.abs(Math.sin(tick * 0.65)) * 10;
    } else if (pose === 'surprised') {
      bobY = -Math.abs(Math.sin(tick * 0.9)) * 8;
    } else if (pose === 'walk') {
      bobY = -(tick % 2) * 3;
    } else if (pose === 'idle') {
      bobY = (Math.floor(tick / 7) % 2) * 1;
    }
  }

  const ox = Math.round((PET_CANVAS_WIDTH - wPx) / 2);
  const oy = Math.round(floorY - hPx + 4 + bobY);

  // Subtle floor contact shadow (hidden while airborne, climbing, or dragged)
  if (pose !== 'dragged' && pose !== 'jump' && pose !== 'climb') {
    const shadowW = pose === 'walk' || pose === 'dizzy' ? 58 : pose === 'sleep' ? 54 : 44;
    const shadowAlpha = bobY < -4 ? 0.25 : 0.42;
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.fillRect(Math.round((PET_CANVAS_WIDTH - shadowW) / 2), floorY - 2, shadowW, 4);
  }

  const flipX =
    (pose === 'walk' || pose === 'jump' || pose === 'climb' || pose === 'eat') && facing === -1;
  drawGrid(ctx, grid, ox, oy, PET_PIXEL_SCALE, flipX);

  // Crisp pixel state particles
  if (pose === 'sleep') {
    const phase = reducedMotion ? 0.35 : (tick % 18) / 18;
    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = `rgba(212, 249, 42, ${1 - phase * 0.85})`;
    ctx.textAlign = 'center';
    ctx.fillText('z', PET_CANVAS_WIDTH * 0.76 + phase * 6, oy + 32 - phase * 14);
  } else if (pose === 'surprised') {
    ctx.font = 'bold 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#EF4444';
    ctx.textAlign = 'center';
    ctx.fillText('!', PET_CANVAS_WIDTH * 0.5, Math.max(12, oy + 4));
  } else if (pose === 'curious') {
    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#D4F92A';
    ctx.textAlign = 'center';
    ctx.fillText('?', PET_CANVAS_WIDTH * 0.78, Math.max(13, oy + 10));
  } else if (pose === 'dizzy') {
    // Orbiting dizzy pixel stars above Onyx's head!
    const angle = reducedMotion ? 0 : tick * 0.65;
    const cx = PET_CANVAS_WIDTH / 2;
    const cy = oy + 32;
    const sx1 = Math.round(cx + Math.cos(angle) * 20);
    const sy1 = Math.round(cy + Math.sin(angle) * 5);
    const sx2 = Math.round(cx + Math.cos(angle + Math.PI) * 20);
    const sy2 = Math.round(cy + Math.sin(angle + Math.PI) * 5);

    ctx.fillStyle = '#D4F92A';
    ctx.fillRect(sx1 - 2, sy1 - 2, 4, 4);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(sx2 - 1, sy2 - 1, 3, 3);
  } else if (pose === 'eat') {
    // Tiny flying acid-lime & crumb pixels while munching!
    const alt = !reducedMotion && tick % 3 === 1;
    ctx.fillStyle = '#D4F92A';
    ctx.fillRect(ox + (alt ? 16 : 20), oy + hPx - (alt ? 22 : 16), 3, 3);
    ctx.fillStyle = '#F3F4F6';
    ctx.fillRect(ox + wPx - (alt ? 18 : 24), oy + hPx - (alt ? 18 : 24), 3, 3);
  } else if (pose === 'happy') {
    const alt = !reducedMotion && tick % 4 >= 2;
    ctx.fillStyle = '#D4F92A';
    if (!alt) {
      ctx.fillRect(ox - 2, oy + 10, 4, 4);
      ctx.fillRect(ox + wPx - 2, oy + 4, 4, 4);
    } else {
      ctx.fillRect(ox + 2, oy + 4, 3, 3);
      ctx.fillRect(ox + wPx - 4, oy + 12, 4, 4);
    }
  }
}

const PET_BED_GRID = [
  '..PPPPPPPPPPPPPPP..',
  '.PoooooooooooooooP.',
  'PoWdddddddddddddWoP',
  'PoOOWWWWWWWWWWWOOoP',
  'PoOOOOOOOOOOOOOOOoP',
  'PdddddWWdddWWdddddP',
  '.PPPPPPPPPPPPPPPPP.',
];

export function renderPetBed(ctx: CanvasRenderingContext2D): void {
  ctx.clearRect(0, 0, PET_BED_WIDTH, PET_BED_HEIGHT);
  ctx.imageSmoothingEnabled = false;
  drawGrid(ctx, PET_BED_GRID, 0, 0, PET_PIXEL_SCALE, false);
}

const PET_BOWL_GRID = [
  '...bB.Bb...',
  '..BbbBbbB..',
  '.PPPPPPPPP.',
  '.PoooooooP.',
  'PPOOWWWOOPP',
  '.PPPPPPPPP.',
];

export function renderFoodBowl(ctx: CanvasRenderingContext2D): void {
  ctx.clearRect(0, 0, PET_BOWL_WIDTH, PET_BOWL_HEIGHT);
  ctx.imageSmoothingEnabled = false;
  drawGrid(ctx, PET_BOWL_GRID, 0, 0, PET_PIXEL_SCALE, false);
}

export type PetSnackKind = 'berry' | 'biscuit';

const SNACK_GRIDS: Record<PetSnackKind, string[]> = {
  // Glowing acid-lime studio berry
  berry: [
    '..WW..',
    '.PWWP.',
    'PWHWWP',
    'PWWWWP',
    '.PWWP.',
    '..PP..',
  ],
  // Crisp >_ studio biscuit
  biscuit: [
    '.PPPP.',
    'PooooP',
    'PoWWoP',
    'PoWWoP',
    'PooooP',
    '.PPPP.',
  ],
};

export function renderSnack(ctx: CanvasRenderingContext2D, kind: PetSnackKind): void {
  ctx.clearRect(0, 0, PET_SNACK_SIZE, PET_SNACK_SIZE);
  ctx.imageSmoothingEnabled = false;
  drawGrid(ctx, SNACK_GRIDS[kind], 0, 0, PET_PIXEL_SCALE, false);
}
