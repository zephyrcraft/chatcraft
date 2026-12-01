import React from 'react';
import { Cookie, EyeOff, Footprints, Moon, Pause, Sun } from 'lucide-react';
import type { PetMode } from './petStorage';

export interface PetContextMenuProps {
  menuPos: { x: number; y: number };
  mode: PetMode;
  isSleepingUi: boolean;
  labels: {
    feed: string;
    stay: string;
    roam: string;
    wake: string;
    sleep: string;
    hide: string;
  };
  onFeed: () => void;
  onToggleMode: () => void;
  onToggleSleep: () => void;
  onHide: () => void;
}

export const PetContextMenu: React.FC<PetContextMenuProps> = ({
  menuPos,
  mode,
  isSleepingUi,
  labels,
  onFeed,
  onToggleMode,
  onToggleSleep,
  onHide,
}) => (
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
      onClick={onFeed}
      className="flex w-full items-center gap-2 p-2 text-left transition-colors hover:bg-white/10"
    >
      <Cookie className="h-3.5 w-3.5" style={{ color: 'var(--color-muted-foreground)' }} aria-hidden="true" />
      <span>{labels.feed}</span>
    </button>

    <button
      type="button"
      role="menuitem"
      onClick={onToggleMode}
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
      onClick={onToggleSleep}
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
      onClick={onHide}
      className="flex w-full items-center gap-2 p-2 text-left transition-colors hover:bg-white/10"
      style={{ color: 'var(--color-muted-foreground)' }}
    >
      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{labels.hide}</span>
    </button>
  </div>
);
