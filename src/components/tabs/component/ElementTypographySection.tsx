import React from 'react';
import { AlignCenter, AlignLeft, AlignRight, Italic, X } from 'lucide-react';
import { GOOGLE_FONTS } from '../../../data/fonts';
import { useI18n } from '../../../i18n/I18nContext';
import type { TranslationKey } from '../../../i18n/translations';
import type {
  CardComposerElementConfig,
  CardComposerElementId,
  CardComposerTextAlign,
  PreviewMessageKind,
} from '../../../types/theme';
import { CompactNumberCell, InspectorAccordion } from './composerPrimitives';
import { StudioColorPicker } from '../../controls/StudioColorPicker';

export interface ElementTypographySectionProps {
  activeCard: PreviewMessageKind;
  selectedEl: CardComposerElementId;
  selectedCfg: CardComposerElementConfig;
  selectedLabelKey: TranslationKey;
  open: boolean;
  onToggle: () => void;
  commitElementPatch: (
    elId: CardComposerElementId,
    patch: Partial<CardComposerElementConfig>
  ) => void;
}

export const ElementTypographySection: React.FC<ElementTypographySectionProps> = ({
  activeCard,
  selectedEl,
  selectedCfg,
  selectedLabelKey,
  open,
  onToggle,
  commitElementPatch,
}) => {
  const { t } = useI18n();
  const selectedMeta = { labelKey: selectedLabelKey };
  const openSections = { typography: open };
  const toggleSection = (_?: string) => onToggle();
              const hasTypoOverride = Boolean(
                selectedCfg.fontFamily ||
                  selectedCfg.fontSize ||
                  selectedCfg.fontWeight ||
                  selectedCfg.lineHeight ||
                  selectedCfg.letterSpacing ||
                  selectedCfg.textTransform ||
                  selectedCfg.italic ||
                  selectedCfg.uppercase ||
                  selectedCfg.textAlign ||
                  selectedCfg.textColor ||
                  selectedCfg.textGradient ||
                  selectedCfg.textOutlineWidth ||
                  selectedCfg.textGlowEnabled ||
                  selectedCfg.prefix ||
                  selectedCfg.suffix
              );
              return (
                <InspectorAccordion
                  title={t('tab.typography')}
                  open={openSections.typography}
                  onToggle={() => toggleSection('typography')}
                  hasChanges={hasTypoOverride}
                  badge={
                    <span
                      className="inline-flex h-4 items-center border px-1.5 font-mono-code text-[10px] font-semibold"
                      style={{
                        backgroundColor: hasTypoOverride
                          ? 'var(--color-secondary-subtle)'
                          : 'var(--color-background)',
                        borderColor: hasTypoOverride
                          ? 'var(--color-secondary)'
                          : 'var(--color-border)',
                        color: hasTypoOverride
                          ? 'var(--color-secondary)'
                          : 'var(--color-muted-foreground)',
                      }}
                    >
                      {hasTypoOverride
                        ? t('composer.customOverride')
                        : t('composer.followsMenu')}
                    </span>
                  }
                >
                  {/* 1. Font Family (Auto = follows global Typography) */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-medium shrink-0"
                      style={{ color: 'var(--color-muted-foreground)' }}
                    >
                      Font
                    </span>
                    <select
                      aria-label={`${t(selectedMeta.labelKey as TranslationKey)} Font Family`}
                      value={selectedCfg.fontFamily ?? ''}
                      onChange={(e) =>
                        commitElementPatch(selectedEl, {
                          fontFamily: e.target.value || undefined,
                        })
                      }
                      className="h-8 flex-1 min-w-0 border px-2 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--color-input-bg)',
                        borderColor: 'var(--color-border)',
                        color: selectedCfg.fontFamily
                          ? 'var(--color-foreground)'
                          : 'var(--color-muted-foreground)',
                      }}
                    >
                      <option value="">{t('composer.textColorAuto')}</option>
                      {GOOGLE_FONTS.map((f) => (
                        <option key={f.family} value={f.family}>
                          {f.family}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 2. Sizing: Size | Weight | Line Height | Tracking */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <CompactNumberCell
                      key={`${activeCard}-${selectedEl}-fontSize`}
                      label="Size"
                      ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} Font Size`}
                      value={selectedCfg.fontSize ?? 0}
                      min={0}
                      max={42}
                      step={1}
                      unit="px"
                      onCommit={(v) =>
                        commitElementPatch(selectedEl, {
                          fontSize: v < 10 ? undefined : v,
                        })
                      }
                    />
                    <CompactNumberCell
                      key={`${activeCard}-${selectedEl}-fontWeight`}
                      label="Weight"
                      ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} Font Weight`}
                      value={selectedCfg.fontWeight ?? 0}
                      min={0}
                      max={900}
                      step={100}
                      onCommit={(v) =>
                        commitElementPatch(selectedEl, {
                          fontWeight: v < 400 ? undefined : v,
                        })
                      }
                    />
                    <CompactNumberCell
                      key={`${activeCard}-${selectedEl}-lineHeight`}
                      label="Line H."
                      ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} Line Height`}
                      value={selectedCfg.lineHeight ?? 0}
                      min={0}
                      max={2.2}
                      step={0.1}
                      isFloat
                      onCommit={(v) =>
                        commitElementPatch(selectedEl, {
                          lineHeight: v < 1 ? undefined : v,
                        })
                      }
                    />
                    <CompactNumberCell
                      key={`${activeCard}-${selectedEl}-letterSpacing`}
                      label="Spacing"
                      ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} Letter Spacing`}
                      value={selectedCfg.letterSpacing ?? 0}
                      min={-2}
                      max={8}
                      step={0.5}
                      isFloat
                      unit="px"
                      onCommit={(v) =>
                        commitElementPatch(selectedEl, {
                          letterSpacing: v === 0 ? undefined : v,
                        })
                      }
                    />
                  </div>

                  {/* 3. Text Transform (4-way matching TypographyTab) + Italic */}
                  <div className="flex items-center gap-1.5">
                    <div
                      className="grid h-8 flex-1 grid-cols-4 border"
                      style={{
                        backgroundColor: 'var(--color-background)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      {(
                        [
                          ['none', t('typo.transformNone')],
                          ['uppercase', t('typo.transformUpper')],
                          ['lowercase', t('typo.transformLower')],
                          ['capitalize', t('typo.transformCap')],
                        ] as Array<['none' | 'uppercase' | 'lowercase' | 'capitalize', string]>
                      ).map(([tVal, tLabel]) => {
                        const currentT =
                          selectedCfg.textTransform ?? (selectedCfg.uppercase ? 'uppercase' : 'none');
                        const active = currentT === tVal;
                        return (
                          <button
                            key={tVal}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              commitElementPatch(selectedEl, {
                                textTransform: tVal === 'none' ? undefined : tVal,
                                uppercase: undefined,
                              })
                            }
                            className="h-full text-[11px] font-medium transition-colors duration-150 hover:bg-white/[0.07]"
                            style={{
                              backgroundColor: active ? 'var(--color-secondary-subtle)' : undefined,
                              color: active ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                              fontWeight: active ? 600 : 500,
                            }}
                          >
                            {tLabel}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      aria-label="Italic"
                      aria-pressed={Boolean(selectedCfg.italic)}
                      onClick={() =>
                        commitElementPatch(selectedEl, {
                          italic: selectedCfg.italic ? undefined : true,
                        })
                      }
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center border bg-[var(--color-background)] transition-colors duration-150 hover:bg-white/[0.07]"
                      style={{
                        backgroundColor: selectedCfg.italic
                          ? 'var(--color-secondary-subtle)'
                          : undefined,
                        borderColor: selectedCfg.italic
                          ? 'var(--color-secondary)'
                          : 'var(--color-border)',
                        color: selectedCfg.italic
                          ? 'var(--color-secondary)'
                          : 'var(--color-muted-foreground)',
                      }}
                    >
                      <Italic className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {/* 4. Text Align (matches TypographyTab 1:1) */}
                  <div
                    className="grid h-7 grid-cols-3 border"
                    style={{
                      backgroundColor: 'var(--color-background)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    {(
                      [
                        ['left', AlignLeft],
                        ['center', AlignCenter],
                        ['right', AlignRight],
                      ] as Array<[CardComposerTextAlign, typeof AlignLeft]>
                    ).map(([alignVal, Icon]) => {
                      const active = (selectedCfg.textAlign ?? 'left') === alignVal;
                      return (
                        <button
                          key={alignVal}
                          type="button"
                          aria-label={`${t(selectedMeta.labelKey as TranslationKey)} ${alignVal}`}
                          aria-pressed={active}
                          onClick={() =>
                            commitElementPatch(selectedEl, {
                              textAlign: alignVal === 'left' ? undefined : alignVal,
                            })
                          }
                          className="inline-flex h-full items-center justify-center transition-colors hover:bg-white/[0.07]"
                          style={{
                            backgroundColor: active
                              ? 'var(--color-secondary-subtle)'
                              : undefined,
                            color: active
                              ? 'var(--color-secondary)'
                              : 'var(--color-muted-foreground)',
                          }}
                        >
                          <Icon className="h-3 w-3" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>

                  {/* 5. Text Color + Text Gradient */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 min-w-0">
                      <StudioColorPicker
                        ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.textColor')}`}
                        value={selectedCfg.textColor ?? '#FFFFFF'}
                        onChange={(hex) => commitElementPatch(selectedEl, { textColor: hex })}
                        renderTrigger={({ open, toggle, triggerRef }) => (
                          <button
                            ref={triggerRef}
                            type="button"
                            aria-label={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.textColor')}`}
                            aria-expanded={open}
                            onClick={toggle}
                            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center border overflow-hidden"
                            style={{
                              borderColor: open ? 'var(--color-accent)' : 'var(--color-border)',
                              backgroundColor: selectedCfg.textColor ?? 'var(--color-input-bg)',
                            }}
                          >
                            {!selectedCfg.textColor && (
                              <span
                                className="font-mono-code text-[10px] font-semibold"
                                style={{ color: 'var(--color-muted-foreground)' }}
                              >
                                A
                              </span>
                            )}
                          </button>
                        )}
                      />
                      <span
                        className="truncate font-mono-code text-[11px]"
                        style={{
                          color: selectedCfg.textColor
                            ? 'var(--color-foreground)'
                            : 'var(--color-muted-foreground)',
                        }}
                      >
                        {selectedCfg.textColor
                          ? selectedCfg.textColor.toUpperCase()
                          : t('composer.textColorAuto')}
                      </span>
                      {selectedCfg.textColor && (
                        <button
                          type="button"
                          aria-label={`Clear ${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.textColor')}`}
                          title={t('composer.textColorAuto')}
                          onClick={() =>
                            commitElementPatch(selectedEl, { textColor: undefined })
                          }
                          className="inline-flex h-5 w-5 items-center justify-center text-[var(--color-muted-foreground)] transition-colors hover:bg-white/[0.08] hover:text-[var(--color-foreground)]"
                        >
                          <X className="h-2.5 w-2.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {!selectedCfg.box?.enabled && (
                      <div className="inline-flex items-center gap-1 shrink-0">
                        <span
                          className="text-xs font-medium"
                          style={{ color: 'var(--color-muted-foreground)' }}
                        >
                          {t('composer.textGradient')}
                        </span>
                        <button
                          type="button"
                          aria-pressed={Boolean(selectedCfg.textGradient)}
                          onClick={() =>
                            commitElementPatch(selectedEl, {
                              textGradient: !selectedCfg.textGradient,
                              textColor: selectedCfg.textColor ?? '#FEF08A',
                              textGradientColor2: selectedCfg.textGradientColor2 ?? '#5EEAD4',
                              textGradientAngle: selectedCfg.textGradientAngle ?? 90,
                            })
                          }
                          className="inline-flex h-6 items-center border px-2 font-mono-code text-[10px] font-semibold transition-colors hover:bg-white/[0.07]"
                          style={{
                            backgroundColor: selectedCfg.textGradient
                              ? 'var(--color-secondary-subtle)'
                              : 'var(--color-background)',
                            borderColor: selectedCfg.textGradient
                              ? 'var(--color-secondary)'
                              : 'var(--color-border)',
                            color: selectedCfg.textGradient
                              ? 'var(--color-secondary)'
                              : 'var(--color-muted-foreground)',
                          }}
                        >
                          {selectedCfg.textGradient ? t('composer.boxOn') : t('composer.boxOff')}
                        </button>
                      </div>
                    )}
                  </div>

                  {!selectedCfg.box?.enabled && selectedCfg.textGradient && (
                    <div className="grid grid-cols-2 gap-1">
                      <StudioColorPicker
                        ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.textGradient')} Color 2`}
                        value={selectedCfg.textGradientColor2 ?? '#5EEAD4'}
                        onChange={(hex) =>
                          commitElementPatch(selectedEl, {
                            textGradient: true,
                            textGradientColor2: hex,
                          })
                        }
                        renderTrigger={({ open, toggle, triggerRef, safeHex }) => (
                          <button
                            ref={triggerRef}
                            type="button"
                            aria-label={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.textGradient')} Color 2`}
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
                        key={`${activeCard}-${selectedEl}-textGradAngle`}
                        label={t('composer.boxGradAngle')}
                        ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.textGradient')} Angle`}
                        value={selectedCfg.textGradientAngle ?? 90}
                        min={0}
                        max={360}
                        step={15}
                        onCommit={(v) =>
                          commitElementPatch(selectedEl, { textGradientAngle: v })
                        }
                      />
                    </div>
                  )}

                  {/* 6. Outline & Glow (matches TypographyTab 1:1) */}
                  <div className="grid grid-cols-2 gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <div className="flex-1 min-w-0">
                        <CompactNumberCell
                          key={`${activeCard}-${selectedEl}-textOutline`}
                          label={t('composer.textFxOutline')}
                          ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.textFxOutline')}`}
                          value={selectedCfg.textOutlineWidth ?? 0}
                          min={0}
                          max={4}
                          step={1}
                          onCommit={(v) =>
                            commitElementPatch(selectedEl, {
                              textOutlineWidth: v <= 0 ? undefined : v,
                              textOutlineColor:
                                v <= 0 ? undefined : (selectedCfg.textOutlineColor ?? '#000000'),
                            })
                          }
                        />
                      </div>
                      {(selectedCfg.textOutlineWidth ?? 0) > 0 && (
                        <StudioColorPicker
                          ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.textFxOutline')} Color`}
                          value={selectedCfg.textOutlineColor ?? '#000000'}
                          onChange={(hex) =>
                            commitElementPatch(selectedEl, { textOutlineColor: hex })
                          }
                          triggerClassName="inline-flex h-7 w-7 shrink-0 cursor-pointer border p-0"
                        />
                      )}
                    </div>

                    <div
                      className="flex h-7 items-center justify-between gap-1 border px-1.5"
                      style={{
                        backgroundColor: 'var(--color-background)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      <span
                        className="text-[10px] font-medium truncate"
                        style={{ color: 'var(--color-muted-foreground)' }}
                      >
                        {t('composer.textFxGlow')}
                      </span>
                      <div className="inline-flex items-center gap-1 shrink-0">
                        {selectedCfg.textGlowEnabled && (
                          <StudioColorPicker
                            ariaLabel={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.textFxGlow')} Color`}
                            value={selectedCfg.textGlowColor ?? '#5EEAD4'}
                            onChange={(hex) =>
                              commitElementPatch(selectedEl, { textGlowColor: hex })
                            }
                            triggerClassName="inline-flex h-4 w-4 shrink-0 cursor-pointer border p-0"
                          />
                        )}
                        <button
                          type="button"
                          aria-pressed={Boolean(selectedCfg.textGlowEnabled)}
                          onClick={() =>
                            commitElementPatch(selectedEl, {
                              textGlowEnabled: selectedCfg.textGlowEnabled ? undefined : true,
                              textGlowColor: selectedCfg.textGlowEnabled
                                ? undefined
                                : (selectedCfg.textGlowColor ?? '#5EEAD4'),
                            })
                          }
                          className="font-mono-code text-[10px] font-semibold"
                          style={{
                            color: selectedCfg.textGlowEnabled
                              ? 'var(--color-secondary)'
                              : 'var(--color-muted-foreground)',
                          }}
                        >
                          {selectedCfg.textGlowEnabled ? t('composer.boxOn') : t('composer.boxOff')}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 7. Prefix & Suffix (component-specific) */}
                  <div className="grid grid-cols-2 gap-1">
                    <label
                      className="flex h-7 min-w-0 items-center justify-between gap-1 border px-1.5 focus-within:border-[var(--color-secondary)]"
                      style={{
                        backgroundColor: 'var(--color-input-bg)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      <span
                        className="font-mono-code text-[10px] shrink-0"
                        style={{ color: 'var(--color-muted-foreground)' }}
                      >
                        {t('composer.prefix')}
                      </span>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="["
                        aria-label={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.prefix')}`}
                        value={selectedCfg.prefix ?? ''}
                        onChange={(e) =>
                          commitElementPatch(selectedEl, {
                            prefix: e.target.value || undefined,
                          })
                        }
                        className="w-full min-w-0 bg-transparent text-right font-mono-code text-[11px] outline-none"
                        style={{ color: 'var(--color-foreground)' }}
                      />
                    </label>
                    <label
                      className="flex h-7 min-w-0 items-center justify-between gap-1 border px-1.5 focus-within:border-[var(--color-secondary)]"
                      style={{
                        backgroundColor: 'var(--color-input-bg)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      <span
                        className="font-mono-code text-[10px] shrink-0"
                        style={{ color: 'var(--color-muted-foreground)' }}
                      >
                        {t('composer.suffix')}
                      </span>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="]"
                        aria-label={`${t(selectedMeta.labelKey as TranslationKey)} ${t('composer.suffix')}`}
                        value={selectedCfg.suffix ?? ''}
                        onChange={(e) =>
                          commitElementPatch(selectedEl, {
                            suffix: e.target.value || undefined,
                          })
                        }
                        className="w-full min-w-0 bg-transparent text-right font-mono-code text-[11px] outline-none"
                        style={{ color: 'var(--color-foreground)' }}
                      />
                    </label>
                  </div>
                </InspectorAccordion>
              );
};
