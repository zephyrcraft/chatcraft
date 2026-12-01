import React from 'react';
import { ArrowDown, ArrowUp, EyeOff, GripVertical, Layers } from 'lucide-react';
import type { CardComposerCardMeta } from '../../../engine/css/cardComposer';
import { useI18n } from '../../../i18n/I18nContext';
import type { TranslationKey } from '../../../i18n/translations';
import type {
  CardComposerCardConfig,
  CardComposerElementConfig,
  CardComposerElementId,
  ChatThemeConfig,
  PreviewMessageKind,
} from '../../../types/theme';
import { clamp, isElementHiddenByConfig } from './composerPrimitives';

export interface LayersListSectionProps {
  config: ChatThemeConfig;
  activeCard: PreviewMessageKind;
  cardMeta: CardComposerCardMeta;
  activeCardCfg: CardComposerCardConfig | undefined;
  selectedEl: CardComposerElementId | null;
  draggedLayerId: CardComposerElementId | null;
  dragOverLayer: { id: CardComposerElementId; edge: 'before' | 'after' } | null;
  onSelectEl: (el: CardComposerElementId | null) => void;
  onSetDraggedLayerId: (id: CardComposerElementId | null) => void;
  onSetDragOverLayer: (
    val:
      | { id: CardComposerElementId; edge: 'before' | 'after' }
      | null
      | ((
          prev: { id: CardComposerElementId; edge: 'before' | 'after' } | null
        ) => { id: CardComposerElementId; edge: 'before' | 'after' } | null)
  ) => void;
  onReorderLayer: (
    dragId: CardComposerElementId,
    targetId: CardComposerElementId,
    edge: 'before' | 'after'
  ) => void;
  onCommitElementPatch: (
    elId: CardComposerElementId,
    patch: Partial<CardComposerElementConfig>
  ) => void;
}

export const LayersListSection: React.FC<LayersListSectionProps> = ({
  config,
  activeCard,
  cardMeta,
  activeCardCfg,
  selectedEl,
  draggedLayerId,
  dragOverLayer,
  onSelectEl,
  onSetDraggedLayerId,
  onSetDragOverLayer,
  onReorderLayer,
  onCommitElementPatch,
}) => {
  const { t } = useI18n();
  const setDraggedLayerId = onSetDraggedLayerId;
  const setDragOverLayer = onSetDragOverLayer;
  const handleReorderLayer = onReorderLayer;
  const commitElementPatch = onCommitElementPatch;

  return (
      <div
        className="flex flex-col gap-2 border p-3"
        style={{
          backgroundColor: 'var(--color-card)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1 text-xs font-semibold tracking-tight"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            <Layers className="h-3 w-3" aria-hidden="true" />
            <span>{t('composer.layers')}</span>
          </span>
        </div>
        <div className="flex flex-col gap-1">
          {[...cardMeta.elements]
            .sort((a, b) => {
              const za = activeCardCfg?.elements?.[a.id]?.zIndex ?? 0;
              const zb = activeCardCfg?.elements?.[b.id]?.zIndex ?? 0;
              return zb - za;
            })
            .map((elMeta) => {
              const isSelected = selectedEl === elMeta.id;
              const isModified = Boolean(activeCardCfg?.elements?.[elMeta.id]);
              const isHidden = isElementHiddenByConfig(activeCard, elMeta.id, config);
              const curZ = activeCardCfg?.elements?.[elMeta.id]?.zIndex ?? 0;
              const label = t(elMeta.labelKey as TranslationKey);
              const isDragBefore =
                dragOverLayer?.id === elMeta.id &&
                dragOverLayer.edge === 'before' &&
                draggedLayerId !== elMeta.id;
              const isDragAfter =
                dragOverLayer?.id === elMeta.id &&
                dragOverLayer.edge === 'after' &&
                draggedLayerId !== elMeta.id;

              return (
                <div
                  key={elMeta.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    const rect = e.currentTarget.getBoundingClientRect();
                    const edge: 'before' | 'after' =
                      e.clientY > rect.top + rect.height / 2 ? 'after' : 'before';
                    if (dragOverLayer?.id !== elMeta.id || dragOverLayer.edge !== edge) {
                      setDragOverLayer({ id: elMeta.id, edge });
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverLayer?.id === elMeta.id) {
                      setDragOverLayer(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const sourceId = (draggedLayerId ??
                      e.dataTransfer.getData('text/plain')) as CardComposerElementId;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const edge: 'before' | 'after' =
                      e.clientY > rect.top + rect.height / 2 ? 'after' : 'before';
                    if (sourceId) {
                      handleReorderLayer(sourceId, elMeta.id, edge);
                    }
                    setDraggedLayerId(null);
                    setDragOverLayer(null);
                  }}
                  className={`flex h-8 items-center justify-between gap-1 px-1.5 text-xs transition-colors ${
                    isSelected
                      ? 'font-semibold'
                      : 'hover:bg-white/[0.06] hover:text-[var(--color-foreground)]'
                  } ${draggedLayerId === elMeta.id ? 'opacity-45' : ''}`}
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--color-secondary-subtle)'
                      : 'var(--color-background)',
                    color: isSelected
                      ? 'var(--color-secondary)'
                      : 'var(--color-muted-foreground)',
                    borderLeft: isSelected
                      ? '2px solid var(--color-secondary)'
                      : '2px solid transparent',
                    borderTop: isDragBefore
                      ? '2px solid var(--color-accent)'
                      : '2px solid transparent',
                    borderBottom: isDragAfter
                      ? '2px solid var(--color-accent)'
                      : '2px solid transparent',
                  }}
                >
                  <span
                    draggable
                    title="Drag to reorder layer"
                    onDragStart={(e) => {
                      setDraggedLayerId(elMeta.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', elMeta.id);
                      const rowEl = e.currentTarget.parentElement;
                      if (rowEl && typeof e.dataTransfer.setDragImage === 'function') {
                        e.dataTransfer.setDragImage(rowEl, 12, 14);
                      }
                    }}
                    onDragEnd={() => {
                      setDraggedLayerId(null);
                      setDragOverLayer(null);
                    }}
                    className="inline-flex h-5 w-4 shrink-0 cursor-grab items-center justify-center opacity-50 transition-opacity hover:opacity-100 active:cursor-grabbing"
                  >
                    <GripVertical className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </span>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    title={isHidden ? t('composer.hiddenInMenu') : undefined}
                    onClick={() => onSelectEl(elMeta.id)}
                    className={`inline-flex flex-1 min-w-0 items-center gap-2 text-left truncate ${
                      isHidden ? 'opacity-50' : ''
                    }`}
                  >
                    <span className="truncate">{label}</span>
                    {isHidden && (
                      <EyeOff className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
                    )}
                    {isModified && (
                      <span
                        className="inline-block h-1.5 w-1.5 shrink-0"
                        style={{
                          borderRadius: '9999px',
                          backgroundColor: 'var(--color-accent)',
                        }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`${label} ${t('composer.bringForward')}`}
                      title={t('composer.bringForward')}
                      onClick={() => {
                        onSelectEl(elMeta.id);
                        commitElementPatch(elMeta.id, { zIndex: clamp(curZ + 1, -10, 50) });
                      }}
                      className="inline-flex h-5 w-5 items-center justify-center opacity-60 transition-opacity hover:bg-white/[0.1] hover:opacity-100"
                    >
                      <ArrowUp className="h-2.5 w-2.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`${label} ${t('composer.sendBackward')}`}
                      title={t('composer.sendBackward')}
                      onClick={() => {
                        onSelectEl(elMeta.id);
                        commitElementPatch(elMeta.id, { zIndex: clamp(curZ - 1, -10, 50) });
                      }}
                      className="inline-flex h-5 w-5 items-center justify-center opacity-60 transition-opacity hover:bg-white/[0.1] hover:opacity-100"
                    >
                      <ArrowDown className="h-2.5 w-2.5" aria-hidden="true" />
                    </button>
                  </span>
                </div>
              );
            })}
        </div>
      </div>
  );
};
