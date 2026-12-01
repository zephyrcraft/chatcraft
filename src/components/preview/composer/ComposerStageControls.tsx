import React from 'react';
import { Hand, Maximize2, Minimize2, Minus, Plus } from 'lucide-react';
import { useI18n } from '../../../i18n/I18nContext';

export interface ComposerStageControlsProps {
  panMode: boolean;
  zoom: number;
  isFullscreen: boolean;
  onTogglePanMode: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onZoomIn: () => void;
  onToggleFullscreen: () => void;
}

export const ComposerStageControls: React.FC<ComposerStageControlsProps> = ({
  panMode,
  zoom,
  isFullscreen,
  onTogglePanMode,
  onZoomOut,
  onResetZoom,
  onZoomIn,
  onToggleFullscreen,
}) => {
  const { t } = useI18n();
  return (
    <div
      data-canvas-controls="true"
      aria-label="Canvas Navigation Controls"
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute bottom-3 right-3 z-40 inline-flex h-11 items-center gap-1 border p-1 shadow-lg backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--color-card) 90%, transparent)',
        borderColor: 'var(--color-border)',
      }}
    >
      <button
        type="button"
        aria-label={t('preview.panMode')}
        title={t('preview.panMode')}
        aria-pressed={panMode}
        onClick={onTogglePanMode}
        className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors ${
          panMode ? 'hover:brightness-110' : 'hover:bg-white/10'
        }`}
        style={{
          backgroundColor: panMode ? 'var(--color-accent)' : undefined,
          color: panMode ? 'var(--color-on-accent)' : 'var(--color-foreground)',
        }}
      >
        <Hand className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <div className="h-4 w-px mx-0.5" style={{ backgroundColor: 'var(--color-border)' }} />

      <button
        type="button"
        aria-label={t('preview.zoomOut')}
        title={t('preview.zoomOut')}
        onClick={onZoomOut}
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors hover:bg-white/10"
        style={{ color: 'var(--color-foreground)' }}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label={t('preview.resetZoom')}
        title={t('preview.resetZoom')}
        onClick={onResetZoom}
        className="font-mono-code inline-flex h-8 min-w-[46px] cursor-pointer items-center justify-center px-1.5 text-[11px] font-semibold transition-colors hover:bg-white/10"
        style={{ color: 'var(--color-foreground)' }}
      >
        {Math.round(zoom * 100)}%
      </button>

      <button
        type="button"
        aria-label={t('preview.zoomIn')}
        title={t('preview.zoomIn')}
        onClick={onZoomIn}
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors hover:bg-white/10"
        style={{ color: 'var(--color-foreground)' }}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <div className="h-4 w-px mx-0.5" style={{ backgroundColor: 'var(--color-border)' }} />

      <button
        type="button"
        aria-label={isFullscreen ? t('preview.exitFullscreen') : t('preview.fullscreen')}
        title={isFullscreen ? t('preview.exitFullscreen') : t('preview.fullscreen')}
        aria-pressed={isFullscreen}
        onClick={onToggleFullscreen}
        className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center transition-colors ${
          isFullscreen ? 'hover:brightness-110' : 'hover:bg-white/10'
        }`}
        style={{
          backgroundColor: isFullscreen ? 'var(--color-accent)' : undefined,
          color: isFullscreen ? 'var(--color-on-accent)' : 'var(--color-foreground)',
        }}
      >
        {isFullscreen ? (
          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
};
