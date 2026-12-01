import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ClipboardPaste,
  Copy,
  EyeOff,
  GripVertical,
  Layers,
  RotateCcw,
} from 'lucide-react';
import {
  CARD_COMPOSER_CARD_MAP,
  CARD_COMPOSER_CARDS,
  createDefaultElementBoxStyle,
  createDefaultElementConfig,
  hasCardOverrides,
} from '../../engine/css/cardComposer';
import { useI18n } from '../../i18n/I18nContext';
import type { TranslationKey } from '../../i18n/translations';
import type {
  CardComposerAnchorX,
  CardComposerAnchorY,
  CardComposerConfig,
  CardComposerElementBoxStyle,
  CardComposerElementConfig,
  CardComposerElementId,
  CardComposerMediaShape,
  CardComposerMediaStyle,
  CardComposerMotionPreset,
  ChatThemeConfig,
  PreviewMessageKind,
} from '../../types/theme';
import {
  CompactNumberCell,
  InspectorAccordion,
  TEXT_KINDS,
  clamp,
  isCardHiddenByConfig,
  isElementHiddenByConfig,
  pruneComposerConfig,
} from './component/composerPrimitives';
import { ElementTypographySection } from './component/ElementTypographySection';
import { ElementSurfaceSection } from './component/ElementSurfaceSection';
import { StudioColorPicker } from '../controls/StudioColorPicker';

export interface ComponentTabProps {
  config: ChatThemeConfig;
  activeCard: PreviewMessageKind;
  selectedEl: CardComposerElementId | null;
  onSelectCard: (card: PreviewMessageKind) => void;
  onSelectEl: (el: CardComposerElementId | null) => void;
  onCardComposerChange: (next: CardComposerConfig | undefined) => void;
}

export const ComponentTab: React.FC<ComponentTabProps> = ({
  config,
  activeCard,
  selectedEl,
  onSelectCard,
  onSelectEl,
  onCardComposerChange,
}) => {
  const { t } = useI18n();
  const [copyMenuOpen, setCopyMenuOpen] = useState(false);
  const [draggedLayerId, setDraggedLayerId] = useState<CardComposerElementId | null>(null);
  const [dragOverLayer, setDragOverLayer] = useState<{
    id: CardComposerElementId;
    edge: 'before' | 'after';
  } | null>(null);
  const [copiedStyle, setCopiedStyle] = useState<Pick<
    CardComposerElementConfig,
    | 'opacity'
    | 'motion'
    | 'entranceDelayMs'
    | 'textAlign'
    | 'textColor'
    | 'textGradient'
    | 'textGradientColor2'
    | 'textGradientAngle'
    | 'textOutlineWidth'
    | 'textOutlineColor'
    | 'textGlowEnabled'
    | 'textGlowColor'
    | 'fontFamily'
    | 'fontSize'
    | 'fontWeight'
    | 'lineHeight'
    | 'letterSpacing'
    | 'textTransform'
    | 'italic'
    | 'uppercase'
    | 'prefix'
    | 'suffix'
    | 'box'
    | 'media'
  > | null>(null);
  const [styleCopiedFlash, setStyleCopiedFlash] = useState(false);
  const [openSections, setOpenSections] = useState<
    Record<'transform' | 'typography' | 'surface' | 'media' | 'motion', boolean>
  >({
    transform: true,
    typography: true,
    surface: true,
    media: true,
    motion: false,
  });
  const toggleSection = useCallback(
    (id: 'transform' | 'typography' | 'surface' | 'media' | 'motion') => {
      setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
    },
    []
  );
  const copyMenuRef = useRef<HTMLDivElement | null>(null);

  const cardMeta = CARD_COMPOSER_CARD_MAP[activeCard];
  const activeCardCfg = config.cardComposer?.[activeCard];
  const activeCardModified = hasCardOverrides(activeCardCfg);

  useEffect(() => {
    if (!copyMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (copyMenuRef.current && !copyMenuRef.current.contains(e.target as Node)) {
        setCopyMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [copyMenuOpen]);

  const getElementConfig = useCallback(
    (elId: CardComposerElementId): CardComposerElementConfig => {
      const existing = activeCardCfg?.elements?.[elId];
      if (existing) return existing;
      const meta = cardMeta.elements.find((e) => e.id === elId);
      return createDefaultElementConfig(meta?.defaultMode ?? 'anchored');
    },
    [activeCardCfg, cardMeta.elements]
  );

  const commitElementPatch = useCallback(
    (elId: CardComposerElementId, patch: Partial<CardComposerElementConfig>) => {
      const currentCard = config.cardComposer?.[activeCard];
      const existing = currentCard?.elements?.[elId];
      const meta = cardMeta.elements.find((e) => e.id === elId);
      const fallback = existing ?? getElementConfig(elId);
      const merged: CardComposerElementConfig = {
        ...fallback,
        ...patch,
        mode: patch.mode ?? fallback.mode ?? meta?.defaultMode ?? 'anchored',
      };
      onCardComposerChange(
        pruneComposerConfig({
          ...(config.cardComposer ?? {}),
          [activeCard]: {
            ...(currentCard ?? { elements: {} }),
            allowOverflow: currentCard?.allowOverflow ?? false,
            elements: {
              ...(currentCard?.elements ?? {}),
              [elId]: merged,
            },
          },
        })
      );
    },
    [activeCard, cardMeta.elements, config.cardComposer, getElementConfig, onCardComposerChange]
  );

  const commitElementBoxPatch = useCallback(
    (elId: CardComposerElementId, boxPatch: Partial<CardComposerElementBoxStyle>) => {
      const currentEl = getElementConfig(elId);
      const baseBox = currentEl.box ?? createDefaultElementBoxStyle();
      commitElementPatch(elId, {
        box: {
          ...baseBox,
          ...boxPatch,
        },
      });
    },
    [commitElementPatch, getElementConfig]
  );

  const commitElementMediaPatch = useCallback(
    (elId: CardComposerElementId, mediaPatch: Partial<CardComposerMediaStyle>) => {
      const currentEl = getElementConfig(elId);
      const nextMedia: CardComposerMediaStyle = {
        ...(currentEl.media ?? {}),
        ...mediaPatch,
      };
      const hasAny =
        (nextMedia.shape && nextMedia.shape !== 'auto') ||
        (nextMedia.ringWidth && nextMedia.ringWidth > 0) ||
        Boolean(nextMedia.glowEnabled);
      commitElementPatch(elId, {
        media: hasAny ? nextMedia : undefined,
      });
    },
    [commitElementPatch, getElementConfig]
  );

  const handleResetElement = useCallback(
    (elId: CardComposerElementId) => {
      const currentCard = config.cardComposer?.[activeCard];
      if (!currentCard?.elements?.[elId]) return;
      const nextElements = { ...currentCard.elements };
      delete nextElements[elId];
      onCardComposerChange(
        pruneComposerConfig({
          ...(config.cardComposer ?? {}),
          [activeCard]: {
            ...currentCard,
            elements: nextElements,
          },
        })
      );
    },
    [activeCard, config.cardComposer, onCardComposerChange]
  );

  const handleResetCard = useCallback(() => {
    if (!config.cardComposer?.[activeCard]) return;
    const next = { ...config.cardComposer };
    delete next[activeCard];
    onCardComposerChange(pruneComposerConfig(next));
  }, [activeCard, config.cardComposer, onCardComposerChange]);

  const handleCopyFromCard = useCallback(
    (sourceKind: PreviewMessageKind) => {
      const sourceCfg = config.cardComposer?.[sourceKind];
      if (!sourceCfg) {
        handleResetCard();
      } else {
        onCardComposerChange(
          pruneComposerConfig({
            ...(config.cardComposer ?? {}),
            [activeCard]: structuredClone(sourceCfg),
          })
        );
      }
      setCopyMenuOpen(false);
    },
    [activeCard, config.cardComposer, handleResetCard, onCardComposerChange]
  );

  const handleApplyToAllTextRoles = useCallback(() => {
    const currentCfg = config.cardComposer?.[activeCard];
    const next: CardComposerConfig = { ...(config.cardComposer ?? {}) };
    for (const kind of TEXT_KINDS) {
      if (currentCfg) {
        next[kind] = structuredClone(currentCfg);
      } else {
        delete next[kind];
      }
    }
    onCardComposerChange(pruneComposerConfig(next));
    setCopyMenuOpen(false);
  }, [activeCard, config.cardComposer, onCardComposerChange]);

  const handleReorderLayer = useCallback(
    (
      sourceId: CardComposerElementId,
      targetId: CardComposerElementId,
      edge: 'before' | 'after' = 'before'
    ) => {
      if (sourceId === targetId) return;
      const ordered = [...cardMeta.elements].sort((a, b) => {
        const za = activeCardCfg?.elements?.[a.id]?.zIndex ?? 0;
        const zb = activeCardCfg?.elements?.[b.id]?.zIndex ?? 0;
        return zb - za;
      });
      const fromIdx = ordered.findIndex((e) => e.id === sourceId);
      if (fromIdx < 0) return;

      const reordered = [...ordered];
      const [moved] = reordered.splice(fromIdx, 1);
      const targetIdxAfterRemove = reordered.findIndex((e) => e.id === targetId);
      if (targetIdxAfterRemove < 0) return;
      const insertAt = edge === 'after' ? targetIdxAfterRemove + 1 : targetIdxAfterRemove;
      reordered.splice(insertAt, 0, moved);

      const currentCard = config.cardComposer?.[activeCard];
      const nextElements: Partial<Record<CardComposerElementId, CardComposerElementConfig>> = {
        ...(currentCard?.elements ?? {}),
      };
      const total = reordered.length;
      reordered.forEach((meta, idx) => {
        const newZ = total - idx;
        const base = nextElements[meta.id] ?? getElementConfig(meta.id);
        nextElements[meta.id] = { ...base, zIndex: newZ };
      });

      onCardComposerChange(
        pruneComposerConfig({
          ...(config.cardComposer ?? {}),
          [activeCard]: {
            ...(currentCard ?? { elements: {} }),
            allowOverflow: currentCard?.allowOverflow ?? false,
            elements: nextElements,
          },
        })
      );
      onSelectEl(sourceId);
    },
    [
      activeCard,
      activeCardCfg?.elements,
      cardMeta.elements,
      config.cardComposer,
      getElementConfig,
      onCardComposerChange,
      onSelectEl,
    ]
  );

  const selectedCfg = selectedEl ? getElementConfig(selectedEl) : null;
  const selectedMeta = selectedEl
    ? cardMeta.elements.find((e) => e.id === selectedEl) ?? null
    : null;
  const isTwoSectionEvent = activeCard === 'superchat' || activeCard === 'membership';

  return (
    <div className="flex flex-col gap-2 text-xs">
      {/* Section 1: 8-Card Selector (p-2 gap-2, var(--color-card) matching other tabs) */}
      <div
        className="flex flex-col gap-2 border p-2"
        style={{
          backgroundColor: 'var(--color-card)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-xs font-semibold tracking-tight"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            {t('composer.cardsTitle')}
          </span>
          <div className="inline-flex items-center gap-1">
            {cardMeta.group === 'text' && (
              <div ref={copyMenuRef} className="relative">
                <button
                  type="button"
                  aria-expanded={copyMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setCopyMenuOpen((v) => !v)}
                  className="inline-flex h-6 items-center gap-1 border px-1.5 text-[11px] font-medium transition-colors hover:bg-white/[0.06]"
                  style={{
                    backgroundColor: 'var(--color-background)',
                    borderColor: copyMenuOpen ? 'var(--color-secondary)' : 'var(--color-border)',
                    color: 'var(--color-foreground)',
                  }}
                >
                  <Copy className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>{t('composer.copyFrom')}</span>
                  <ChevronDown className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
                {copyMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-40 mt-1.5 w-44 border p-1.5 shadow-2xl flex flex-col gap-1 animate-panel-in"
                    style={{
                      backgroundColor: 'var(--color-card)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    {TEXT_KINDS.filter((k) => k !== activeCard).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        role="menuitem"
                        onClick={() => handleCopyFromCard(kind)}
                        className="flex h-7 w-full items-center px-2 text-left text-[11px] transition-colors hover:bg-white/[0.07]"
                        style={{ color: 'var(--color-foreground)' }}
                      >
                        <span>
                          {t('composer.copyFromCard')}{' '}
                          {t(CARD_COMPOSER_CARD_MAP[kind].labelKey as TranslationKey)}
                        </span>
                      </button>
                    ))}
                    <div
                      className="my-0.5 h-px w-full"
                      style={{ backgroundColor: 'var(--color-border)' }}
                    />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleApplyToAllTextRoles}
                      className="flex h-7 w-full items-center px-2 text-left text-[11px] font-semibold transition-colors hover:bg-white/[0.07]"
                      style={{ color: 'var(--color-accent)' }}
                    >
                      {t('composer.applyAllText')}
                    </button>
                  </div>
                )}
              </div>
            )}
            <button
              type="button"
              disabled={!activeCardModified}
              onClick={handleResetCard}
              title={t('composer.resetCard')}
              className="inline-flex h-6 items-center gap-1 px-1.5 text-[11px] font-medium text-[var(--color-muted-foreground)] transition-colors hover:bg-red-500/12 hover:text-[var(--color-destructive)] disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[var(--color-muted-foreground)]"
            >
              <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
              <span>{t('composer.resetElement')}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {CARD_COMPOSER_CARDS.map((card) => {
            const active = activeCard === card.kind;
            const modified = hasCardOverrides(config.cardComposer?.[card.kind]);
            const hiddenCard = isCardHiddenByConfig(card.kind, config);
            return (
              <button
                key={card.kind}
                type="button"
                aria-pressed={active}
                title={hiddenCard ? t('composer.cardHiddenInEvents') : undefined}
                onClick={() => {
                  onSelectCard(card.kind);
                  onSelectEl(null);
                  setCopyMenuOpen(false);
                }}
                className={`inline-flex h-8 items-center justify-between gap-1.5 border px-2 text-xs font-medium transition-colors ${
                  active
                    ? 'font-semibold'
                    : 'hover:bg-white/[0.07] hover:text-[var(--color-foreground)]'
                } ${hiddenCard && !active ? 'opacity-55' : ''}`}
                style={{
                  backgroundColor: active
                    ? 'var(--color-secondary-subtle)'
                    : 'var(--color-background)',
                  borderColor: active ? 'var(--color-secondary)' : 'var(--color-border)',
                  color: active ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                }}
              >
                <span className="truncate">{t(card.labelKey as TranslationKey)}</span>
                <span className="inline-flex items-center gap-1 shrink-0">
                  {hiddenCard && <EyeOff className="h-3 w-3 opacity-75" aria-hidden="true" />}
                  {modified && (
                    <span
                      className="inline-block h-1.5 w-1.5"
                      style={{
                        borderRadius: '9999px',
                        backgroundColor: 'var(--color-accent)',
                      }}
                      aria-hidden="true"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 2: Layers List (p-2 gap-2, var(--color-card)) */}
      <div
        className="flex flex-col gap-2 border p-2"
        style={{
          backgroundColor: 'var(--color-card)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-tight"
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
                    className={`inline-flex flex-1 min-w-0 items-center gap-1.5 text-left truncate ${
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
                  <span className="inline-flex items-center gap-0.5 shrink-0">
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

      {/* Section 3: Element Inspector (uniform p-2 gap-2 per section) */}
      <div
        className="flex flex-col border"
        style={{
          backgroundColor: 'var(--color-card)',
          borderColor: 'var(--color-border)',
        }}
      >
        {selectedEl && selectedCfg && selectedMeta ? (
          <>
            {/* Header: Anchor / Flow-Safe + Copy/Paste Style + Reset */}
            <div className="flex items-center justify-between gap-2 p-2">
              {selectedCfg.mode === 'anchored' ? (
                <div className="flex items-center gap-1.5">
                  <span
                    className="text-xs font-medium"
                    style={{ color: 'var(--color-muted-foreground)' }}
                  >
                    {t('composer.anchor')}
                  </span>
                  <div
                    className="grid grid-cols-3 gap-0.5 border p-0.5"
                    style={{
                      backgroundColor: 'var(--color-background)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    {(
                      [
                        ['left', 'top'],
                        ['center', 'top'],
                        ['right', 'top'],
                        ['left', 'bottom'],
                        ['center', 'bottom'],
                        ['right', 'bottom'],
                      ] as Array<[CardComposerAnchorX, CardComposerAnchorY]>
                    ).map(([ax, ay]) => {
                      const active = selectedCfg.anchorX === ax && selectedCfg.anchorY === ay;
                      return (
                        <button
                          key={`${ax}-${ay}`}
                          type="button"
                          aria-label={`Anchor ${ay}-${ax}`}
                          title={`${ay}-${ax}`}
                          onClick={() =>
                            commitElementPatch(selectedEl, { anchorX: ax, anchorY: ay })
                          }
                          className="h-2.5 w-2.5 transition-colors"
                          style={{
                            backgroundColor: active
                              ? 'var(--color-secondary)'
                              : 'rgba(255,255,255,0.14)',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              ) : (
                <span
                  title={t('composer.flowSafeHint')}
                  className="inline-flex h-6 items-center border px-1.5 font-mono-code text-[10px] font-semibold"
                  style={{
                    backgroundColor: 'var(--color-secondary-subtle)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-secondary)',
                  }}
                >
                  {t('composer.flowSafe')}
                </span>
              )}

              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label={t('composer.copyStyle')}
                  title={styleCopiedFlash ? t('composer.styleCopied') : t('composer.copyStyle')}
                  onClick={() => {
                    setCopiedStyle({
                      opacity: selectedCfg.opacity,
                      motion: selectedCfg.motion,
                      entranceDelayMs: selectedCfg.entranceDelayMs,
                      textAlign: selectedCfg.textAlign,
                      textColor: selectedCfg.textColor,
                      textGradient: selectedCfg.textGradient,
                      textGradientColor2: selectedCfg.textGradientColor2,
                      textGradientAngle: selectedCfg.textGradientAngle,
                      textOutlineWidth: selectedCfg.textOutlineWidth,
                      textOutlineColor: selectedCfg.textOutlineColor,
                      textGlowEnabled: selectedCfg.textGlowEnabled,
                      textGlowColor: selectedCfg.textGlowColor,
                      fontFamily: selectedCfg.fontFamily,
                      fontSize: selectedCfg.fontSize,
                      fontWeight: selectedCfg.fontWeight,
                      lineHeight: selectedCfg.lineHeight,
                      letterSpacing: selectedCfg.letterSpacing,
                      textTransform: selectedCfg.textTransform,
                      italic: selectedCfg.italic,
                      uppercase: selectedCfg.uppercase,
                      prefix: selectedCfg.prefix,
                      suffix: selectedCfg.suffix,
                      box: selectedCfg.box ? structuredClone(selectedCfg.box) : undefined,
                      media: selectedCfg.media ? { ...selectedCfg.media } : undefined,
                    });
                    setStyleCopiedFlash(true);
                    window.setTimeout(() => setStyleCopiedFlash(false), 1200);
                  }}
                  className="inline-flex h-6 w-6 items-center justify-center transition-colors hover:bg-white/[0.08]"
                  style={{
                    color: styleCopiedFlash
                      ? 'var(--color-accent)'
                      : 'var(--color-muted-foreground)',
                  }}
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                </button>
                {copiedStyle && (
                  <button
                    type="button"
                    aria-label={t('composer.pasteStyle')}
                    title={t('composer.pasteStyle')}
                    onClick={() => {
                      const patch: Partial<CardComposerElementConfig> = {
                        opacity: copiedStyle.opacity,
                        motion: copiedStyle.motion,
                        entranceDelayMs: copiedStyle.entranceDelayMs,
                      };
                      if (selectedMeta.supportsTextBox) {
                        patch.textAlign = copiedStyle.textAlign;
                        patch.textColor = copiedStyle.textColor;
                        patch.textGradient = copiedStyle.textGradient;
                        patch.textGradientColor2 = copiedStyle.textGradientColor2;
                        patch.textGradientAngle = copiedStyle.textGradientAngle;
                        patch.textOutlineWidth = copiedStyle.textOutlineWidth;
                        patch.textOutlineColor = copiedStyle.textOutlineColor;
                        patch.textGlowEnabled = copiedStyle.textGlowEnabled;
                        patch.textGlowColor = copiedStyle.textGlowColor;
                        patch.fontFamily = copiedStyle.fontFamily;
                        patch.fontSize = copiedStyle.fontSize;
                        patch.fontWeight = copiedStyle.fontWeight;
                        patch.lineHeight = copiedStyle.lineHeight;
                        patch.letterSpacing = copiedStyle.letterSpacing;
                        patch.textTransform = copiedStyle.textTransform;
                        patch.italic = copiedStyle.italic;
                        patch.uppercase = copiedStyle.uppercase;
                        patch.prefix = copiedStyle.prefix;
                        patch.suffix = copiedStyle.suffix;
                        patch.box = copiedStyle.box ? structuredClone(copiedStyle.box) : undefined;
                      } else {
                        patch.media = copiedStyle.media ? { ...copiedStyle.media } : undefined;
                      }
                      commitElementPatch(selectedEl, patch);
                    }}
                    className="inline-flex h-6 w-6 items-center justify-center transition-colors hover:bg-white/[0.08]"
                    style={{ color: 'var(--color-accent)' }}
                  >
                    <ClipboardPaste className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {activeCardCfg?.elements?.[selectedEl] && (
                  <button
                    type="button"
                    onClick={() => handleResetElement(selectedEl)}
                    className="inline-flex h-6 items-center gap-1 px-1.5 text-[11px] font-medium text-[var(--color-muted-foreground)] transition-colors hover:bg-white/[0.08] hover:text-[var(--color-foreground)]"
                  >
                    <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                    <span>{t('composer.resetElement')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Accordion 1: Transform */}
            <InspectorAccordion
              title={t('composer.transformTitle')}
              open={openSections.transform}
              onToggle={() => toggleSection('transform')}
              hasChanges={
                selectedCfg.x !== 0 ||
                selectedCfg.y !== 0 ||
                selectedCfg.rotate !== 0 ||
                selectedCfg.scale !== 1 ||
                selectedCfg.skewX !== 0 ||
                selectedCfg.skewY !== 0 ||
                (selectedCfg.opacity !== undefined && selectedCfg.opacity < 100)
              }
            >
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    [
                      'x',
                      'X',
                      selectedCfg.x,
                      selectedCfg.mode === 'flow' ? 0 : -400,
                      selectedCfg.mode === 'flow' ? 240 : 400,
                      1,
                    ],
                    [
                      'y',
                      'Y',
                      selectedCfg.y,
                      selectedCfg.mode === 'flow' ? (isTwoSectionEvent ? -400 : 0) : -400,
                      selectedCfg.mode === 'flow' ? 240 : 400,
                      1,
                    ],
                    ['rotate', 'Rot°', selectedCfg.rotate, -180, 180, 1],
                    ['scale', 'Sc', selectedCfg.scale, 0.25, 3, 0.05],
                    ['skewX', 'SkX', selectedCfg.skewX, -45, 45, 1],
                    ['skewY', 'SkY', selectedCfg.skewY, -45, 45, 1],
                  ] as Array<[keyof CardComposerElementConfig, string, number, number, number, number]>
                ).map(([field, label, val, min, max, step]) => (
                  <CompactNumberCell
                    key={`${activeCard}-${selectedEl}-${field}`}
                    label={label}
                    ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${label}`}
                    value={val}
                    min={min}
                    max={max}
                    step={step}
                    isFloat={field === 'scale'}
                    onCommit={(clamped) => commitElementPatch(selectedEl, { [field]: clamped })}
                  />
                ))}
              </div>

              <CompactNumberCell
                key={`${activeCard}-${selectedEl}-opacity`}
                label={t('composer.elOpacity')}
                ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.elOpacity')}`}
                value={selectedCfg.opacity ?? 100}
                min={0}
                max={100}
                step={5}
                onCommit={(clamped) =>
                  commitElementPatch(selectedEl, {
                    opacity: clamped >= 100 ? undefined : clamped,
                  })
                }
              />
            </InspectorAccordion>

            {/* Accordion: Media FX (for Avatar / Sticker / Gift Icon) */}
            {!selectedMeta.supportsTextBox && (
              <InspectorAccordion
                title={t('composer.mediaFx')}
                open={openSections.media}
                onToggle={() => toggleSection('media')}
                hasChanges={Boolean(
                  (selectedCfg.media?.shape && selectedCfg.media.shape !== 'auto') ||
                    (selectedCfg.media?.ringWidth && selectedCfg.media.ringWidth > 0) ||
                    selectedCfg.media?.glowEnabled
                )}
              >
                <div
                  className="grid grid-cols-5 border"
                  style={{
                    backgroundColor: 'var(--color-background)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  {(
                    [
                      ['auto', t('composer.mediaShapeAuto')],
                      ['circle', t('composer.mediaShapeCircle')],
                      ['rounded', t('composer.mediaShapeRounded')],
                      ['square', t('composer.mediaShapeSquare')],
                      ['hex', t('composer.mediaShapeHex')],
                    ] as Array<[CardComposerMediaShape, string]>
                  ).map(([sVal, sLabel]) => {
                    const active = (selectedCfg.media?.shape ?? 'auto') === sVal;
                    return (
                      <button
                        key={sVal}
                        type="button"
                        aria-pressed={active}
                        onClick={() => commitElementMediaPatch(selectedEl, { shape: sVal })}
                        className="h-6 text-[10px] font-medium transition-colors hover:bg-white/[0.07]"
                        style={{
                          backgroundColor: active ? 'var(--color-secondary-subtle)' : undefined,
                          color: active ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                          fontWeight: active ? 600 : 500,
                        }}
                      >
                        {sLabel}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <CompactNumberCell
                    key={`${activeCard}-${selectedEl}-ringW`}
                    label={t('composer.mediaRing')}
                    ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.mediaRing')}`}
                    value={selectedCfg.media?.ringWidth ?? 0}
                    min={0}
                    max={6}
                    step={1}
                    onCommit={(v) =>
                      commitElementMediaPatch(selectedEl, {
                        ringWidth: v,
                        ringColor: selectedCfg.media?.ringColor ?? '#5EEAD4',
                      })
                    }
                  />
                  <StudioColorPicker
                    ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.mediaRing')} Color`}
                    value={selectedCfg.media?.ringColor ?? '#5EEAD4'}
                    onChange={(hex) =>
                      commitElementMediaPatch(selectedEl, {
                        ringWidth: Math.max(1, selectedCfg.media?.ringWidth ?? 2),
                        ringColor: hex,
                      })
                    }
                    renderTrigger={({ open, toggle, triggerRef, safeHex }) => (
                      <button
                        ref={triggerRef}
                        type="button"
                        aria-label={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.mediaRing')} Color`}
                        aria-expanded={open}
                        onClick={toggle}
                        className="flex h-7 min-w-0 cursor-pointer items-center justify-between gap-1 border px-1.5"
                        style={{
                          backgroundColor: 'var(--color-input-bg)',
                          borderColor: open ? 'var(--color-accent)' : 'var(--color-border)',
                        }}
                      >
                        <span
                          className="h-4 w-4 shrink-0 border"
                          style={{
                            backgroundColor: safeHex,
                            borderColor: 'rgba(255,255,255,0.2)',
                          }}
                        />
                        <span
                          className="font-mono-code text-[10px] uppercase"
                          style={{ color: 'var(--color-foreground)' }}
                        >
                          {safeHex}
                        </span>
                      </button>
                    )}
                  />
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className="text-xs font-medium"
                    style={{ color: 'var(--color-muted-foreground)' }}
                  >
                    {t('composer.mediaGlow')}
                  </span>
                  <div className="inline-flex items-center gap-1.5">
                    {selectedCfg.media?.glowEnabled && (
                      <StudioColorPicker
                        ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.mediaGlow')} Color`}
                        value={selectedCfg.media?.glowColor ?? '#5EEAD4'}
                        onChange={(hex) =>
                          commitElementMediaPatch(selectedEl, {
                            glowEnabled: true,
                            glowColor: hex,
                          })
                        }
                        triggerClassName="inline-flex h-5 w-5 shrink-0 cursor-pointer border p-0"
                      />
                    )}
                    <button
                      type="button"
                      aria-pressed={Boolean(selectedCfg.media?.glowEnabled)}
                      onClick={() =>
                        commitElementMediaPatch(selectedEl, {
                          glowEnabled: !selectedCfg.media?.glowEnabled,
                          glowColor: selectedCfg.media?.glowColor ?? '#5EEAD4',
                        })
                      }
                      className="inline-flex h-6 items-center border px-2 font-mono-code text-[10px] font-semibold transition-colors hover:bg-white/[0.07]"
                      style={{
                        backgroundColor: selectedCfg.media?.glowEnabled
                          ? 'var(--color-secondary-subtle)'
                          : 'var(--color-background)',
                        borderColor: selectedCfg.media?.glowEnabled
                          ? 'var(--color-secondary)'
                          : 'var(--color-border)',
                        color: selectedCfg.media?.glowEnabled
                          ? 'var(--color-secondary)'
                          : 'var(--color-muted-foreground)',
                      }}
                    >
                      {selectedCfg.media?.glowEnabled ? t('composer.boxOn') : t('composer.boxOff')}
                    </button>
                  </div>
                </div>
              </InspectorAccordion>
            )}

            {/* Accordion 2: Typography (mirrors TypographyTab 1:1 order) */}
            {selectedMeta.supportsTextBox && (
              <ElementTypographySection
                activeCard={activeCard}
                selectedEl={selectedEl}
                selectedCfg={selectedCfg}
                selectedLabelKey={selectedMeta.labelKey as TranslationKey}
                open={openSections.typography}
                onToggle={() => toggleSection('typography')}
                commitElementPatch={commitElementPatch}
              />
            )}

            {/* Accordion 3: Element Surface (mirrors LayoutTab Card Surface 1:1 order) */}
            {selectedMeta.supportsTextBox && (
              <ElementSurfaceSection
                activeCard={activeCard}
                selectedEl={selectedEl}
                selectedCfg={selectedCfg}
                selectedLabelKey={selectedMeta.labelKey as TranslationKey}
                open={openSections.surface}
                onToggle={() => toggleSection('surface')}
                commitElementBoxPatch={commitElementBoxPatch}
              />
            )}

            {/* Accordion 4: Motion & Entrance Delay (for ALL elements, collapsible) */}
            <InspectorAccordion
              title={t('composer.motionTitle')}
              open={openSections.motion}
              onToggle={() => toggleSection('motion')}
              hasChanges={Boolean(
                (selectedCfg.motion && selectedCfg.motion !== 'none') ||
                  (selectedCfg.entranceDelayMs && selectedCfg.entranceDelayMs > 0)
              )}
            >
              <CompactNumberCell
                key={`${activeCard}-${selectedEl}-delay`}
                label={t('composer.delayMs')}
                ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.delayMs')}`}
                value={selectedCfg.entranceDelayMs ?? 0}
                min={0}
                max={400}
                step={20}
                onCommit={(v) =>
                  commitElementPatch(selectedEl, {
                    entranceDelayMs: v <= 0 ? undefined : v,
                  })
                }
              />
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['none', t('composer.motionNone')],
                    ['float', t('composer.motionFloat')],
                    ['pulse', t('composer.motionPulse')],
                    ['wiggle', t('composer.motionWiggle')],
                    ['glow', t('composer.motionGlow')],
                    ['shimmer', t('composer.motionShimmer')],
                  ] as Array<[CardComposerMotionPreset, string]>
                ).map(([mVal, mLabel]) => {
                  const active = (selectedCfg.motion ?? 'none') === mVal;
                  return (
                    <button
                      key={mVal}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        commitElementPatch(selectedEl, {
                          motion: mVal === 'none' ? undefined : mVal,
                        })
                      }
                      className="h-7 border text-[11px] font-medium transition-colors hover:bg-white/[0.07]"
                      style={{
                        backgroundColor: active
                          ? 'var(--color-secondary-subtle)'
                          : 'var(--color-background)',
                        borderColor: active ? 'var(--color-secondary)' : 'var(--color-border)',
                        color: active ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      {mLabel}
                    </button>
                  );
                })}
              </div>
            </InspectorAccordion>
          </>
        ) : (
          <p
            className="p-2 text-xs leading-relaxed"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            {t('composer.selectPrompt')}
          </p>
        )}
      </div>
    </div>
  );
};
