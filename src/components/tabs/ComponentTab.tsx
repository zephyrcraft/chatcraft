import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClipboardPaste,
  Copy,
  RotateCcw,
} from 'lucide-react';
import { SliderControl } from '../controls/ControlPrimitives';
import {
  CARD_COMPOSER_CARD_MAP,
  hasCardOverrides,
} from '../../engine/css/cardComposer';
import {
  applyCardRecipeToCard,
  type CardRecipeId,
} from '../../engine/css/cardRecipes';
import {
  applyComposerCardToAllTextRoles,
  applyComposerLayoutOnlyToAllTextRoles,
  copyComposerCard,
  patchComposerElement,
  patchComposerElementBox,
  patchComposerElementMedia,
  pruneComposerConfig,
  reorderComposerLayers,
  resetComposerCard,
  resetComposerElement,
  resolveElementConfig,
} from '../../engine/composer/composerModel';
import { useI18n } from '../../i18n/I18nContext';
import type { TranslationKey } from '../../i18n/translations';
import type {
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
} from './component/composerPrimitives';
import { ElementAnchorSection } from './component/ElementAnchorSection';
import { ElementTypographySection } from './component/ElementTypographySection';
import { CardSelectorSection } from './component/CardSelectorSection';
import { ElementSurfaceSection } from './component/ElementSurfaceSection';
import { LayersListSection } from './component/LayersListSection';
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
    typography: false,
    surface: false,
    media: false,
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
    (elId: CardComposerElementId): CardComposerElementConfig =>
      resolveElementConfig(config.cardComposer, activeCard, elId),
    [activeCard, config.cardComposer]
  );

  const commitElementPatch = useCallback(
    (elId: CardComposerElementId, patch: Partial<CardComposerElementConfig>) => {
      onCardComposerChange(patchComposerElement(config.cardComposer, activeCard, elId, patch));
    },
    [activeCard, config.cardComposer, onCardComposerChange]
  );

  const commitElementBoxPatch = useCallback(
    (elId: CardComposerElementId, boxPatch: Partial<CardComposerElementBoxStyle>) => {
      onCardComposerChange(
        patchComposerElementBox(config.cardComposer, activeCard, elId, boxPatch)
      );
    },
    [activeCard, config.cardComposer, onCardComposerChange]
  );

  const commitElementMediaPatch = useCallback(
    (elId: CardComposerElementId, mediaPatch: Partial<CardComposerMediaStyle>) => {
      onCardComposerChange(
        patchComposerElementMedia(config.cardComposer, activeCard, elId, mediaPatch)
      );
    },
    [activeCard, config.cardComposer, onCardComposerChange]
  );

  const handleResetElement = useCallback(
    (elId: CardComposerElementId) => {
      onCardComposerChange(resetComposerElement(config.cardComposer, activeCard, elId));
    },
    [activeCard, config.cardComposer, onCardComposerChange]
  );

  const handleResetCard = useCallback(() => {
    onCardComposerChange(resetComposerCard(config.cardComposer, activeCard));
  }, [activeCard, config.cardComposer, onCardComposerChange]);

  const handleCopyFromCard = useCallback(
    (sourceKind: PreviewMessageKind) => {
      onCardComposerChange(copyComposerCard(config.cardComposer, activeCard, sourceKind));
      setCopyMenuOpen(false);
    },
    [activeCard, config.cardComposer, onCardComposerChange]
  );

  const handleApplyToAllTextRoles = useCallback(() => {
    onCardComposerChange(applyComposerCardToAllTextRoles(config.cardComposer, activeCard));
    setCopyMenuOpen(false);
  }, [activeCard, config.cardComposer, onCardComposerChange]);

  const handleApplyLayoutOnlyToAllTextRoles = useCallback(() => {
    onCardComposerChange(applyComposerLayoutOnlyToAllTextRoles(config.cardComposer, activeCard));
    setCopyMenuOpen(false);
  }, [activeCard, config.cardComposer, onCardComposerChange]);

  const handleApplyRecipe = useCallback(
    (recipeId: CardRecipeId) => {
      const currentCfg = config.cardComposer?.[activeCard];
      const updatedCard = applyCardRecipeToCard(activeCard, recipeId, currentCfg);
      onCardComposerChange(
        pruneComposerConfig({
          ...(config.cardComposer ?? {}),
          [activeCard]: updatedCard,
        })
      );
    },
    [activeCard, config.cardComposer, onCardComposerChange]
  );

  const handleReorderLayer = useCallback(
    (
      sourceId: CardComposerElementId,
      targetId: CardComposerElementId,
      edge: 'before' | 'after' = 'before'
    ) => {
      if (sourceId === targetId) return;
      onCardComposerChange(
        reorderComposerLayers(config.cardComposer, activeCard, sourceId, targetId, edge)
      );
      onSelectEl(sourceId);
    },
    [activeCard, config.cardComposer, onCardComposerChange, onSelectEl]
  );

  const selectedCfg = selectedEl ? getElementConfig(selectedEl) : null;
  const selectedMeta = selectedEl
    ? cardMeta.elements.find((e) => e.id === selectedEl) ?? null
    : null;
  const isTwoSectionEvent = activeCard === 'superchat' || activeCard === 'membership';

  return (
    <div className="flex flex-col gap-3 text-xs">
      {/* Section 1: 8-Card Selector (p-3 matching SectionCard rhythm) */}
      <CardSelectorSection
        config={config}
        activeCard={activeCard}
        cardMeta={cardMeta}
        activeCardModified={activeCardModified}
        copyMenuOpen={copyMenuOpen}
        copyMenuRef={copyMenuRef}
        setCopyMenuOpen={setCopyMenuOpen}
        onSelectCard={onSelectCard}
        onSelectEl={onSelectEl}
        handleCopyFromCard={handleCopyFromCard}
        handleApplyToAllTextRoles={handleApplyToAllTextRoles}
        handleApplyLayoutOnlyToAllTextRoles={handleApplyLayoutOnlyToAllTextRoles}
        handleApplyRecipe={handleApplyRecipe}
        handleResetCard={handleResetCard}
      />

      <LayersListSection
        config={config}
        activeCard={activeCard}
        cardMeta={cardMeta}
        activeCardCfg={activeCardCfg}
        selectedEl={selectedEl}
        draggedLayerId={draggedLayerId}
        dragOverLayer={dragOverLayer}
        onSelectEl={onSelectEl}
        onSetDraggedLayerId={setDraggedLayerId}
        onSetDragOverLayer={setDragOverLayer}
        onReorderLayer={handleReorderLayer}
        onCommitElementPatch={commitElementPatch}
      />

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
            {/* Header: Element Name / Flow-Safe + Copy/Paste Style + Reset */}
            <div className="flex items-center justify-between gap-2 p-3">
              {selectedCfg.mode === 'anchored' ? (
                <span
                  className="text-xs font-semibold truncate"
                  style={{ color: 'var(--color-foreground)' }}
                >
                  {t(selectedMeta.labelKey as TranslationKey)}
                </span>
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

              <div className="inline-flex items-center gap-1">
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

            {/* Dynamic Anchor Target: Card (6-point) or Sibling Element (CSS Anchor Positioning) */}
            {selectedCfg.mode === 'anchored' && (
              <ElementAnchorSection
                activeCard={activeCard}
                cardMeta={cardMeta}
                activeCardCfg={activeCardCfg}
                selectedEl={selectedEl}
                selectedCfg={selectedCfg}
                commitElementPatch={commitElementPatch}
              />
            )}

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
              {selectedCfg.mode === 'anchored' && !selectedCfg.attachTo && (
                <div className="flex flex-col gap-1.5">
                  <span
                    className="text-xs font-medium"
                    style={{ color: 'var(--color-muted-foreground)' }}
                  >
                    {t('composer.quickAlign')}
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    <div
                      className="col-span-3 grid h-8 grid-cols-3 border"
                      style={{
                        backgroundColor: 'var(--color-background)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      {(
                        [
                          ['left', t('composer.attachSideLeft')],
                          ['center', t('composer.attachAlignCenter')],
                          ['right', t('composer.attachSideRight')],
                        ] as const
                      ).map(([ax, label]) => {
                        const active = selectedCfg.anchorX === ax && selectedCfg.x === 0;
                        return (
                          <button
                            key={ax}
                            type="button"
                            aria-pressed={active}
                            title={`Align ${ax} (X = 0px)`}
                            onClick={() => commitElementPatch(selectedEl, { anchorX: ax, x: 0 })}
                            className="h-full text-[11px] font-medium transition-colors duration-150 hover:bg-white/[0.07]"
                            style={{
                              backgroundColor: active ? 'var(--color-secondary-subtle)' : undefined,
                              color: active
                                ? 'var(--color-secondary)'
                                : 'var(--color-muted-foreground)',
                              fontWeight: active ? 600 : 500,
                            }}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    <div
                      className="col-span-2 grid h-8 grid-cols-2 border"
                      style={{
                        backgroundColor: 'var(--color-background)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      {(
                        [
                          ['top', t('composer.attachSideTop')],
                          ['bottom', t('composer.attachSideBottom')],
                        ] as const
                      ).map(([ay, label]) => {
                        const active = selectedCfg.anchorY === ay && selectedCfg.y === 0;
                        return (
                          <button
                            key={ay}
                            type="button"
                            aria-pressed={active}
                            title={`Align ${ay} (Y = 0px)`}
                            onClick={() => commitElementPatch(selectedEl, { anchorY: ay, y: 0 })}
                            className="h-full text-[11px] font-medium transition-colors duration-150 hover:bg-white/[0.07]"
                            style={{
                              backgroundColor: active ? 'var(--color-secondary-subtle)' : undefined,
                              color: active
                                ? 'var(--color-secondary)'
                                : 'var(--color-muted-foreground)',
                              fontWeight: active ? 600 : 500,
                            }}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    [
                      'x',
                      'X',
                      'X',
                      'px',
                      selectedCfg.x,
                      selectedCfg.mode === 'flow' ? 0 : -400,
                      selectedCfg.mode === 'flow' ? 240 : 400,
                      1,
                    ],
                    [
                      'y',
                      'Y',
                      'Y',
                      'px',
                      selectedCfg.y,
                      selectedCfg.mode === 'flow' ? (isTwoSectionEvent ? -400 : 0) : -400,
                      selectedCfg.mode === 'flow' ? 240 : 400,
                      1,
                    ],
                    ['rotate', 'Rotate', 'Rot°', '°', selectedCfg.rotate, -180, 180, 1],
                    ['scale', 'Scale', 'Scale', '×', selectedCfg.scale, 0.25, 3, 0.05],
                    ['skewX', 'Skew X', 'Skew X', '°', selectedCfg.skewX, -45, 45, 1],
                    ['skewY', 'Skew Y', 'Skew Y', '°', selectedCfg.skewY, -45, 45, 1],
                  ] as Array<
                    [keyof CardComposerElementConfig, string, string, string, number, number, number, number]
                  >
                ).map(([field, label, ariaSuffix, unit, val, min, max, step]) => (
                  <CompactNumberCell
                    key={`${activeCard}-${selectedEl}-${field}`}
                    label={label}
                    ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${ariaSuffix}`}
                    value={val}
                    min={min}
                    max={max}
                    step={step}
                    unit={unit}
                    isFloat={field === 'scale'}
                    onCommit={(clamped) => commitElementPatch(selectedEl, { [field]: clamped })}
                  />
                ))}
              </div>

              <SliderControl
                label="Opacity"
                value={selectedCfg.opacity ?? 100}
                min={0}
                max={100}
                step={5}
                unit="%"
                onChange={(clamped) =>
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
                  className="grid h-8 grid-cols-5 border"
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
                        className="h-full text-[11px] font-medium transition-colors duration-150 hover:bg-white/[0.07]"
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
                <div className="grid grid-cols-2 gap-2">
                  <CompactNumberCell
                    key={`${activeCard}-${selectedEl}-ringW`}
                    label={t('composer.mediaRing')}
                    ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.mediaRing')}`}
                    value={selectedCfg.media?.ringWidth ?? 0}
                    min={0}
                    max={6}
                    step={1}
                    unit="px"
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
                        className="flex h-8 min-w-0 cursor-pointer items-center justify-between gap-1.5 border bg-[var(--color-input-bg)] px-2 transition-colors duration-150 hover:bg-white/[0.06]"
                        style={{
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
                          className="font-mono-code text-[11px] uppercase"
                          style={{ color: 'var(--color-foreground)' }}
                        >
                          {safeHex}
                        </span>
                      </button>
                    )}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs font-medium"
                    style={{ color: 'var(--color-muted-foreground)' }}
                  >
                    {t('composer.mediaGlow')}
                  </span>
                  <div className="inline-flex items-center gap-1">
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
              <div className="grid grid-cols-3 gap-2">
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
                      className="h-8 border bg-[var(--color-background)] text-[11px] font-medium transition-colors duration-150 hover:bg-white/[0.07] hover:border-white/25"
                      style={{
                        backgroundColor: active ? 'var(--color-secondary-subtle)' : undefined,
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

