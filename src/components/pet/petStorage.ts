/**
 * Studio-only persistence for the Onyx Fennec mascot overlay.
 * Completely isolated from OBS CSS generation/export.
 */

export type PetMode = 'roam' | 'stay';

export interface StoredPetState {
  hidden: boolean;
  mode: PetMode;
  x: number | null;
  y: number | null;
}

export const PET_STORAGE_KEY = 'chatcraft.studioPet.v1';

const DEFAULT_STATE: StoredPetState = {
  hidden: false,
  mode: 'roam',
  x: null,
  y: null,
};

export function loadPetState(): StoredPetState {
  try {
    const raw = window.localStorage.getItem(PET_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<StoredPetState>;
    return {
      hidden: Boolean(parsed.hidden),
      mode: parsed.mode === 'stay' ? 'stay' : 'roam',
      x: typeof parsed.x === 'number' && Number.isFinite(parsed.x) ? parsed.x : null,
      y: typeof parsed.y === 'number' && Number.isFinite(parsed.y) ? parsed.y : null,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function savePetState(state: StoredPetState): void {
  try {
    window.localStorage.setItem(PET_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
