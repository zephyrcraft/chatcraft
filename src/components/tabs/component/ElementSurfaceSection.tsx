import React from 'react';
import { createDefaultElementBoxStyle } from '../../../engine/css/cardComposer';
import { useI18n } from '../../../i18n/I18nContext';
import type { TranslationKey } from '../../../i18n/translations';
import type {
  CardComposerBorderStyle,
  CardComposerCornerStyle,
  CardComposerElementBoxStyle,
  CardComposerElementConfig,
  CardComposerElementId,
  CardComposerPatternPreset,
  CardComposerShadowPreset,
  PreviewMessageKind,
} from '../../../types/theme';
import { resolveCornerRadii } from '../../../engine/css/layoutAndTypography';
import { CompactNumberCell, InspectorAccordion } from './composerPrimitives';
import { StudioColorPicker } from '../../controls/StudioColorPicker';

export interface ElementSurfaceSectionProps {
  activeCard: PreviewMessageKind;
  selectedEl: CardComposerElementId;
  selectedCfg: CardComposerElementConfig;
  selectedLabelKey: TranslationKey;
  open: boolean;
  onToggle: () => void;
  commitElementBoxPatch: (
    elId: CardComposerElementId,
    boxPatch: Partial<CardComposerElementBoxStyle>
  ) => void;
}

export const ElementSurfaceSection: React.FC<ElementSurfaceSectionProps> = ({
  activeCard,
  selectedEl,
  selectedCfg,
  selectedLabelKey,
  open,
  onToggle,
  commitElementBoxPatch,
}) => {
  const { t } = useI18n();
  const selectedMeta = { labelKey: selectedLabelKey };
  const openSections = { surface: open };
  const toggleSection = (_?: string) => onToggle();
              const boxCfg = selectedCfg.box ?? createDefaultElementBoxStyle();
              const resolvedCorners = resolveCornerRadii(boxCfg);
              const activeCornerStyle = boxCfg.borderRadiusStyle ?? 'uniform';
              return (
                <InspectorAccordion
                  title={t('composer.boxBg')}
                  open={openSections.surface}
                  onToggle={() => toggleSection('surface')}
                  hasChanges={boxCfg.enabled}
                  badge={
                    <span
                      className="inline-flex h-4 items-center border px-1.5 font-mono-code text-[10px] font-semibold"
                      style={{
                        backgroundColor: boxCfg.enabled
                          ? 'var(--color-secondary-subtle)'
                          : 'var(--color-background)',
                        borderColor: boxCfg.enabled
                          ? 'var(--color-secondary)'
                          : 'var(--color-border)',
                        color: boxCfg.enabled
                          ? 'var(--color-secondary)'
                          : 'var(--color-muted-foreground)',
                      }}
                    >
                      {boxCfg.enabled ? t('composer.boxOn') : t('composer.boxOff')}
                    </span>
                  }
                >
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span
                          className="text-xs font-medium"
                          style={{ color: 'var(--color-muted-foreground)' }}
                        >
                          {t('composer.boxFill')}
                        </span>
                        <button
                          type="button"
                          aria-pressed={boxCfg.enabled}
                          onClick={() =>
                            commitElementBoxPatch(selectedEl, { enabled: !boxCfg.enabled })
                          }
                          className="inline-flex h-6 items-center border px-2 font-mono-code text-[10px] font-semibold transition-colors hover:bg-white/[0.07]"
                          style={{
                            backgroundColor: boxCfg.enabled
                              ? 'var(--color-secondary-subtle)'
                              : 'var(--color-background)',
                            borderColor: boxCfg.enabled
                              ? 'var(--color-secondary)'
                              : 'var(--color-border)',
                            color: boxCfg.enabled
                              ? 'var(--color-secondary)'
                              : 'var(--color-muted-foreground)',
                          }}
                        >
                          {boxCfg.enabled ? t('composer.boxOn') : t('composer.boxOff')}
                        </button>
                      </div>

                      {boxCfg.enabled && (
                        <div className="flex flex-col gap-2">
                          {/* Row 1: Fill Color + Fill Opacity */}
                          <div className="grid grid-cols-2 gap-1">
                            <StudioColorPicker
                              ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxFill')}`}
                              value={boxCfg.bgColor}
                              onChange={(hex) => commitElementBoxPatch(selectedEl, { bgColor: hex })}
                              renderTrigger={({ open, toggle, triggerRef, safeHex }) => (
                                <button
                                  ref={triggerRef}
                                  type="button"
                                  aria-label={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxFill')}`}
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
                                    className="font-mono-code text-[11px] uppercase"
                                    style={{ color: 'var(--color-foreground)' }}
                                  >
                                    {safeHex}
                                  </span>
                                </button>
                              )}
                            />
                            <CompactNumberCell
                              key={`${activeCard}-${selectedEl}-bgOpacity`}
                              label={t('composer.boxOpacity')}
                              ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxOpacity')}`}
                              value={boxCfg.bgOpacity}
                              min={0}
                              max={100}
                              step={5}
                              onCommit={(v) => commitElementBoxPatch(selectedEl, { bgOpacity: v })}
                            />
                          </div>

                          {/* Row 2: Gradient Toggle + Color 2 & Angle */}
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-xs font-medium"
                              style={{ color: 'var(--color-muted-foreground)' }}
                            >
                              {t('composer.boxGradient')}
                            </span>
                            <button
                              type="button"
                              aria-pressed={Boolean(boxCfg.useGradient)}
                              onClick={() =>
                                commitElementBoxPatch(selectedEl, {
                                  useGradient: !boxCfg.useGradient,
                                  gradientColor2: boxCfg.gradientColor2 ?? '#5EEAD4',
                                  gradientAngle: boxCfg.gradientAngle ?? 135,
                                })
                              }
                              className="inline-flex h-6 items-center border px-2 font-mono-code text-[10px] font-semibold transition-colors hover:bg-white/[0.07]"
                              style={{
                                backgroundColor: boxCfg.useGradient
                                  ? 'var(--color-secondary-subtle)'
                                  : 'var(--color-background)',
                                borderColor: boxCfg.useGradient
                                  ? 'var(--color-secondary)'
                                  : 'var(--color-border)',
                                color: boxCfg.useGradient
                                  ? 'var(--color-secondary)'
                                  : 'var(--color-muted-foreground)',
                              }}
                            >
                              {boxCfg.useGradient ? t('composer.boxOn') : t('composer.boxOff')}
                            </button>
                          </div>

                          {boxCfg.useGradient && (
                            <div className="grid grid-cols-2 gap-1">
                              <StudioColorPicker
                                ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxGradColor2')}`}
                                value={boxCfg.gradientColor2 ?? '#5EEAD4'}
                                onChange={(hex) =>
                                  commitElementBoxPatch(selectedEl, { gradientColor2: hex })
                                }
                                renderTrigger={({ open, toggle, triggerRef, safeHex }) => (
                                  <button
                                    ref={triggerRef}
                                    type="button"
                                    aria-label={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxGradColor2')}`}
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
                                      className="font-mono-code text-[11px] uppercase"
                                      style={{ color: 'var(--color-foreground)' }}
                                    >
                                      {safeHex}
                                    </span>
                                  </button>
                                )}
                              />
                              <CompactNumberCell
                                key={`${activeCard}-${selectedEl}-gradientAngle`}
                                label={t('composer.boxGradAngle')}
                                ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxGradAngle')}`}
                                value={boxCfg.gradientAngle ?? 135}
                                min={0}
                                max={360}
                                step={15}
                                onCommit={(v) =>
                                  commitElementBoxPatch(selectedEl, { gradientAngle: v })
                                }
                              />
                            </div>
                          )}

                          {/* Surface Pattern (pure CSS texture over Fill) */}
                          <div className="flex flex-col gap-1">
                            <span
                              className="text-xs font-medium"
                              style={{ color: 'var(--color-muted-foreground)' }}
                            >
                              {t('composer.pattern')}
                            </span>
                            <div
                              className="grid grid-cols-5 border"
                              style={{
                                backgroundColor: 'var(--color-background)',
                                borderColor: 'var(--color-border)',
                              }}
                            >
                              {(
                                [
                                  ['none', t('composer.patternNone')],
                                  ['dots', t('composer.patternDots')],
                                  ['grid', t('composer.patternGrid')],
                                  ['stripes', t('composer.patternStripes')],
                                  ['scanline', t('composer.patternScanline')],
                                ] as Array<[CardComposerPatternPreset, string]>
                              ).map(([pVal, pLabel]) => {
                                const active = (boxCfg.pattern ?? 'none') === pVal;
                                return (
                                  <button
                                    key={pVal}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                      commitElementBoxPatch(selectedEl, { pattern: pVal })
                                    }
                                    className="h-6 text-[10px] font-medium transition-colors hover:bg-white/[0.07]"
                                    style={{
                                      backgroundColor: active
                                        ? 'var(--color-secondary-subtle)'
                                        : undefined,
                                      color: active
                                        ? 'var(--color-secondary)'
                                        : 'var(--color-muted-foreground)',
                                      fontWeight: active ? 600 : 500,
                                    }}
                                  >
                                    {pLabel}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Row 3: Dense 2×2 Grid for PadX, PadY, Rad, Blur (matches LayoutTab order: Blur & Radius before Border) */}
                          <div className="grid grid-cols-2 gap-1">
                            <CompactNumberCell
                              key={`${activeCard}-${selectedEl}-paddingX`}
                              label={t('composer.boxPadX')}
                              ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxPadX')}`}
                              value={boxCfg.paddingX}
                              min={0}
                              max={48}
                              step={1}
                              onCommit={(v) => commitElementBoxPatch(selectedEl, { paddingX: v })}
                            />
                            <CompactNumberCell
                              key={`${activeCard}-${selectedEl}-paddingY`}
                              label={t('composer.boxPadY')}
                              ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxPadY')}`}
                              value={boxCfg.paddingY}
                              min={0}
                              max={48}
                              step={1}
                              onCommit={(v) => commitElementBoxPatch(selectedEl, { paddingY: v })}
                            />
                            <CompactNumberCell
                              key={`${activeCard}-${selectedEl}-borderRadius`}
                              label={t('composer.boxRadius')}
                              ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxRadius')}`}
                              value={boxCfg.borderRadius}
                              min={0}
                              max={32}
                              step={1}
                              onCommit={(v) => {
                                const curStyle = boxCfg.borderRadiusStyle ?? 'uniform';
                                const nextStyle =
                                  v === 0 && curStyle !== 'custom'
                                    ? 'square'
                                    : v > 0 && curStyle === 'square'
                                      ? 'uniform'
                                      : curStyle;
                                commitElementBoxPatch(selectedEl, {
                                  borderRadius: v,
                                  borderRadiusStyle: nextStyle,
                                });
                              }}
                            />
                            <CompactNumberCell
                              key={`${activeCard}-${selectedEl}-backdropBlur`}
                              label={t('composer.boxBlur')}
                              ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxBlur')}`}
                              value={boxCfg.backdropBlur ?? 0}
                              min={0}
                              max={24}
                              step={1}
                              onCommit={(v) =>
                                commitElementBoxPatch(selectedEl, { backdropBlur: v })
                              }
                            />
                          </div>

                          {/* Row 4: Visual Corner Style Picker (matches LayoutTab 1:1!) */}
                          <div className="flex flex-col gap-1">
                            <span
                              className="text-xs font-medium"
                              style={{ color: 'var(--color-muted-foreground)' }}
                            >
                              {t('composer.boxCorner')}
                            </span>
                            <div className="grid grid-cols-3 gap-1">
                              {(
                                [
                                  ['square', t('layout.cornerSquare'), '0px', false],
                                  ['uniform', t('layout.cornerUniform'), '6px', false],
                                  ['bubble-bl', t('layout.cornerBubbleBL'), '8px 8px 8px 1px', false],
                                  ['bubble-br', t('layout.cornerBubbleBR'), '8px 8px 1px 8px', false],
                                  ['diagonal', t('layout.cornerDiagonal'), '8px 1px 8px 1px', false],
                                  ['custom', t('layout.cornerCustom'), '10px 3px 10px 1px', true],
                                ] as Array<[CardComposerCornerStyle, string, string, boolean]>
                              ).map(([cornerVal, cornerLabel, previewRadius, isDashed]) => {
                                const effectiveStyle =
                                  boxCfg.borderRadius === 0 && activeCornerStyle === 'uniform'
                                    ? 'square'
                                    : activeCornerStyle;
                                const active = effectiveStyle === cornerVal;
                                return (
                                  <button
                                    key={cornerVal}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => {
                                      const nextRadius =
                                        cornerVal === 'square'
                                          ? 0
                                          : boxCfg.borderRadius === 0
                                            ? 12
                                            : boxCfg.borderRadius;
                                      const nextBase = {
                                        ...boxCfg,
                                        borderRadius: nextRadius,
                                        borderRadiusStyle: cornerVal,
                                      };
                                      commitElementBoxPatch(selectedEl, {
                                        borderRadius: nextRadius,
                                        borderRadiusStyle: cornerVal,
                                        ...(cornerVal === 'custom'
                                          ? { borderRadiusCorners: resolveCornerRadii(nextBase) }
                                          : {}),
                                      });
                                    }}
                                    className="flex flex-col items-center gap-1 border p-2 transition-colors hover:bg-white/[0.06]"
                                    style={{
                                      backgroundColor: active
                                        ? 'var(--color-secondary-subtle)'
                                        : 'var(--color-background)',
                                      borderColor: active
                                        ? 'var(--color-secondary)'
                                        : 'var(--color-border)',
                                      color: active
                                        ? 'var(--color-secondary)'
                                        : 'var(--color-muted-foreground)',
                                    }}
                                  >
                                    <div className="flex h-5 w-full items-center justify-center">
                                      <div
                                        className={`h-4 w-8 border-2 ${isDashed ? 'border-dashed' : ''}`}
                                        style={{
                                          borderRadius: previewRadius,
                                          borderColor: active
                                            ? 'var(--color-secondary)'
                                            : 'var(--color-muted-foreground)',
                                          backgroundColor: 'var(--color-muted)',
                                        }}
                                      />
                                    </div>
                                    <span className="truncate text-[11px] font-medium">
                                      {cornerLabel}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            {activeCornerStyle === 'custom' && (
                              <div className="grid grid-cols-2 gap-1 pt-0.5">
                                {(
                                  [
                                    ['tl', 'TL', resolvedCorners.tl],
                                    ['tr', 'TR', resolvedCorners.tr],
                                    ['bl', 'BL', resolvedCorners.bl],
                                    ['br', 'BR', resolvedCorners.br],
                                  ] as Array<['tl' | 'tr' | 'bl' | 'br', string, number]>
                                ).map(([key, lbl, val]) => (
                                  <CompactNumberCell
                                    key={`${activeCard}-${selectedEl}-corner-${key}`}
                                    label={lbl}
                                    ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} Corner ${lbl}`}
                                    value={val}
                                    min={0}
                                    max={32}
                                    step={1}
                                    onCommit={(v) =>
                                      commitElementBoxPatch(selectedEl, {
                                        borderRadiusStyle: 'custom',
                                        borderRadiusCorners: {
                                          ...resolvedCorners,
                                          [key]: v,
                                        },
                                      })
                                    }
                                  />
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Row 5: Border Width + Border Color + Visual Border Style (matches LayoutTab 1:1!) */}
                          <div className="grid grid-cols-2 gap-1">
                            <CompactNumberCell
                              key={`${activeCard}-${selectedEl}-borderWidth`}
                              label={t('composer.boxBorderWidth')}
                              ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxBorderWidth')}`}
                              value={boxCfg.borderWidth}
                              min={0}
                              max={8}
                              step={1}
                              onCommit={(v) =>
                                commitElementBoxPatch(selectedEl, { borderWidth: v })
                              }
                            />
                            <StudioColorPicker
                              ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxBorder')}`}
                              value={boxCfg.borderColor}
                              onChange={(hex) => commitElementBoxPatch(selectedEl, { borderColor: hex })}
                              renderTrigger={({ open, toggle, triggerRef, safeHex }) => (
                                <button
                                  ref={triggerRef}
                                  type="button"
                                  aria-label={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxBorder')}`}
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
                                    className="font-mono-code text-[11px] uppercase"
                                    style={{ color: 'var(--color-foreground)' }}
                                  >
                                    {safeHex}
                                  </span>
                                </button>
                              )}
                            />
                          </div>

                          {boxCfg.borderWidth > 0 && (
                            <div className="grid grid-cols-3 gap-1">
                              {(
                                [
                                  ['solid', t('layout.borderSolid')],
                                  ['dashed', t('layout.borderDashed')],
                                  ['dotted', t('layout.borderDotted')],
                                ] as Array<[CardComposerBorderStyle, string]>
                              ).map(([stVal, stLabel]) => {
                                const active = (boxCfg.borderStyle ?? 'solid') === stVal;
                                return (
                                  <button
                                    key={stVal}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                      commitElementBoxPatch(selectedEl, { borderStyle: stVal })
                                    }
                                    className="flex flex-col items-center gap-1 border p-2 transition-colors hover:bg-white/[0.06]"
                                    style={{
                                      backgroundColor: active
                                        ? 'var(--color-secondary-subtle)'
                                        : 'var(--color-background)',
                                      borderColor: active
                                        ? 'var(--color-secondary)'
                                        : 'var(--color-border)',
                                      color: active
                                        ? 'var(--color-secondary)'
                                        : 'var(--color-muted-foreground)',
                                    }}
                                  >
                                    <div className="flex h-3.5 w-full items-center justify-center px-1">
                                      <div
                                        className="w-full"
                                        style={{
                                          borderTop: `2px ${stVal} ${
                                            active
                                              ? 'var(--color-secondary)'
                                              : 'var(--color-muted-foreground)'
                                          }`,
                                        }}
                                      />
                                    </div>
                                    <span className="truncate text-[11px] font-medium">
                                      {stLabel}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Row 6: Accent Bars (Left & Right — matches LayoutTab 1:1) */}
                          <div className="grid grid-cols-2 gap-1">
                            <div className="flex items-center gap-1 min-w-0">
                              <div className="flex-1 min-w-0">
                                <CompactNumberCell
                                  key={`${activeCard}-${selectedEl}-accentL`}
                                  label="L-Bar"
                                  ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} Left Accent Bar`}
                                  value={boxCfg.accentLeftWidth ?? 0}
                                  min={0}
                                  max={12}
                                  step={1}
                                  onCommit={(v) =>
                                    commitElementBoxPatch(selectedEl, {
                                      accentLeftWidth: v <= 0 ? undefined : v,
                                      accentLeftColor:
                                        v <= 0 ? undefined : (boxCfg.accentLeftColor ?? '#5EEAD4'),
                                    })
                                  }
                                />
                              </div>
                              {(boxCfg.accentLeftWidth ?? 0) > 0 && (
                                <StudioColorPicker
                                  ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} Left Accent Color`}
                                  value={boxCfg.accentLeftColor ?? '#5EEAD4'}
                                  onChange={(hex) =>
                                    commitElementBoxPatch(selectedEl, { accentLeftColor: hex })
                                  }
                                  triggerClassName="inline-flex h-7 w-7 shrink-0 cursor-pointer border p-0"
                                />
                              )}
                            </div>

                            <div className="flex items-center gap-1 min-w-0">
                              <div className="flex-1 min-w-0">
                                <CompactNumberCell
                                  key={`${activeCard}-${selectedEl}-accentR`}
                                  label="R-Bar"
                                  ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} Right Accent Bar`}
                                  value={boxCfg.accentRightWidth ?? 0}
                                  min={0}
                                  max={12}
                                  step={1}
                                  onCommit={(v) =>
                                    commitElementBoxPatch(selectedEl, {
                                      accentRightWidth: v <= 0 ? undefined : v,
                                      accentRightColor:
                                        v <= 0 ? undefined : (boxCfg.accentRightColor ?? '#5EEAD4'),
                                    })
                                  }
                                />
                              </div>
                              {(boxCfg.accentRightWidth ?? 0) > 0 && (
                                <StudioColorPicker
                                  ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} Right Accent Color`}
                                  value={boxCfg.accentRightColor ?? '#5EEAD4'}
                                  onChange={(hex) =>
                                    commitElementBoxPatch(selectedEl, { accentRightColor: hex })
                                  }
                                  triggerClassName="inline-flex h-7 w-7 shrink-0 cursor-pointer border p-0"
                                />
                              )}
                            </div>
                          </div>

                          {/* Row 7: Visual Drop Shadow Picker (matches LayoutTab 1:1 order: None | Soft | Hard | Neon) */}
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className="text-xs font-medium"
                                style={{ color: 'var(--color-muted-foreground)' }}
                              >
                                {t('layout.shadowPreset')}
                              </span>
                              {boxCfg.shadowPreset && boxCfg.shadowPreset !== 'none' && (
                                <StudioColorPicker
                                  ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.boxShadow')}`}
                                  value={boxCfg.shadowColor ?? '#000000'}
                                  onChange={(hex) =>
                                    commitElementBoxPatch(selectedEl, { shadowColor: hex })
                                  }
                                  triggerClassName="inline-flex h-5 w-5 shrink-0 cursor-pointer border p-0"
                                />
                              )}
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              {(
                                [
                                  ['none', t('layout.shadowNone'), 'none'],
                                  [
                                    'soft',
                                    t('layout.shadowSoft'),
                                    `0 4px 10px color-mix(in srgb, ${boxCfg.shadowColor || '#000000'} 70%, transparent)`,
                                  ],
                                  [
                                    'hard',
                                    t('layout.shadowHard'),
                                    `3px 3px 0px ${boxCfg.shadowColor || '#000000'}`,
                                  ],
                                  [
                                    'neon',
                                    t('layout.shadowNeon'),
                                    `0 0 8px ${boxCfg.shadowColor || '#5EEAD4'}`,
                                  ],
                                ] as Array<[CardComposerShadowPreset, string, string]>
                              ).map(([presetVal, presetLabel, previewShadow]) => {
                                const active = (boxCfg.shadowPreset ?? 'none') === presetVal;
                                return (
                                  <button
                                    key={presetVal}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                      commitElementBoxPatch(selectedEl, {
                                        shadowPreset: presetVal,
                                        shadowColor: boxCfg.shadowColor ?? '#000000',
                                      })
                                    }
                                    className="flex flex-col items-center gap-1 border p-2 transition-colors hover:bg-white/[0.06]"
                                    style={{
                                      backgroundColor: active
                                        ? 'var(--color-secondary-subtle)'
                                        : 'var(--color-background)',
                                      borderColor: active
                                        ? 'var(--color-secondary)'
                                        : 'var(--color-border)',
                                      color: active
                                        ? 'var(--color-secondary)'
                                        : 'var(--color-muted-foreground)',
                                    }}
                                  >
                                    <div
                                      className="flex h-7 w-full items-center justify-center"
                                      style={{ backgroundColor: 'var(--color-muted)' }}
                                    >
                                      <div
                                        className="h-3.5 w-9 border"
                                        style={{
                                          backgroundColor: 'var(--color-card)',
                                          borderColor: 'var(--color-border)',
                                          boxShadow: previewShadow,
                                        }}
                                      />
                                    </div>
                                    <span className="truncate text-[11px] font-medium">
                                      {presetLabel}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}
                </InspectorAccordion>
              );
};
