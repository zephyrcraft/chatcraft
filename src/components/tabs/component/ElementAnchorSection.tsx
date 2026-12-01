import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, Check, ChevronDown, Link2 } from 'lucide-react';
import {
  isAnchorBlockedByDomOrder,
  wouldCreateAttachCycle,
  type CardComposerCardMeta,
} from '../../../engine/css/cardComposer';
import { useI18n } from '../../../i18n/I18nContext';
import type { TranslationKey } from '../../../i18n/translations';
import type {
  CardComposerAnchorX,
  CardComposerAnchorY,
  CardComposerAttachAlign,
  CardComposerAttachSide,
  CardComposerCardConfig,
  CardComposerElementConfig,
  CardComposerElementId,
  PreviewMessageKind,
} from '../../../types/theme';
import { CompactNumberCell } from './composerPrimitives';

export interface ElementAnchorSectionProps {
  activeCard: PreviewMessageKind;
  cardMeta: CardComposerCardMeta;
  activeCardCfg?: CardComposerCardConfig;
  selectedEl: CardComposerElementId;
  selectedCfg: CardComposerElementConfig;
  commitElementPatch: (
    elId: CardComposerElementId,
    patch: Partial<CardComposerElementConfig>
  ) => void;
}

const CARD_ANCHOR_POINTS: Array<[CardComposerAnchorX, CardComposerAnchorY]> = [
  ['left', 'top'],
  ['center', 'top'],
  ['right', 'top'],
  ['left', 'bottom'],
  ['center', 'bottom'],
  ['right', 'bottom'],
];

const ATTACH_SIDES: Array<[CardComposerAttachSide, TranslationKey]> = [
  ['left', 'composer.attachSideLeft'],
  ['right', 'composer.attachSideRight'],
  ['top', 'composer.attachSideTop'],
  ['bottom', 'composer.attachSideBottom'],
];

const ATTACH_ALIGNS: Array<[CardComposerAttachAlign, TranslationKey]> = [
  ['start', 'composer.attachAlignStart'],
  ['center', 'composer.attachAlignCenter'],
  ['end', 'composer.attachAlignEnd'],
];

export const ElementAnchorSection: React.FC<ElementAnchorSectionProps> = ({
  activeCard,
  cardMeta,
  activeCardCfg,
  selectedEl,
  selectedCfg,
  commitElementPatch,
}) => {
  const { t } = useI18n();
  const labelId = useId();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [dropdownOpen]);

  // Reset dropdown when switching card or element
  useEffect(() => {
    setDropdownOpen(false);
  }, [activeCard, selectedEl]);

  const attachOptions: Array<{
    value: 'card' | CardComposerElementId;
    label: string;
    blockedByDom?: boolean;
  }> = [
    { value: 'card', label: t('composer.anchorCard') },
    ...cardMeta.elements
      .filter(
        (el) =>
          el.id !== selectedEl &&
          !wouldCreateAttachCycle(activeCardCfg?.elements, selectedEl, el.id)
      )
      .map((el) => ({
        value: el.id,
        label: t(el.labelKey as TranslationKey),
        blockedByDom: isAnchorBlockedByDomOrder(
          activeCard,
          activeCardCfg?.elements,
          selectedEl,
          el.id
        ),
      })),
  ];

  const currentTarget = selectedCfg.attachTo ?? 'card';
  const currentOption = attachOptions.find((o) => o.value === currentTarget) ?? attachOptions[0];
  const isCurrentBlockedByDom = Boolean(
    selectedCfg.attachTo &&
      isAnchorBlockedByDomOrder(activeCard, activeCardCfg?.elements, selectedEl, selectedCfg.attachTo)
  );
  const isElementAttached = Boolean(selectedCfg.attachTo);
  const activeSide: CardComposerAttachSide = selectedCfg.attachSide ?? 'right';
  const activeAlign: CardComposerAttachAlign = selectedCfg.attachAlign ?? 'center';
  const activeGap = selectedCfg.attachGap ?? 6;

  const handleSelectTarget = (nextTarget: 'card' | CardComposerElementId) => {
    setDropdownOpen(false);
    if (nextTarget === 'card') {
      commitElementPatch(selectedEl, {
        attachTo: undefined,
        attachSide: undefined,
        attachAlign: undefined,
        attachGap: undefined,
      });
    } else {
      commitElementPatch(selectedEl, {
        attachTo: nextTarget,
        attachSide: selectedCfg.attachSide ?? 'right',
        attachAlign: selectedCfg.attachAlign ?? 'center',
        attachGap: selectedCfg.attachGap ?? 6,
        x: 0,
        y: 0,
      });
    }
  };

  return (
    <div
      className="flex flex-col gap-2 border-t p-3"
      style={{ borderColor: 'var(--color-border)' }}
    >
      {/* Row 1: Anchor Target Selector + Card 6-Point Grid (when Card is selected) */}
      <div className="flex items-center justify-between gap-2">
        <div ref={dropdownRef} className="relative flex flex-1 min-w-0 items-center gap-2">
          <span
            id={labelId}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            {isElementAttached && (
              <Link2
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--color-secondary)' }}
                aria-hidden="true"
              />
            )}
            <span>{t('composer.anchorTo')}</span>
          </span>
          <button
            type="button"
            aria-labelledby={labelId}
            aria-expanded={dropdownOpen}
            aria-haspopup="listbox"
            onClick={() => setDropdownOpen((v) => !v)}
            className="flex h-8 flex-1 min-w-0 items-center justify-between gap-1.5 border bg-[var(--color-input-bg)] px-2.5 text-xs font-medium transition-colors duration-150 hover:bg-white/[0.06]"
            style={{
              borderColor: dropdownOpen
                ? 'var(--color-secondary)'
                : isElementAttached
                  ? 'var(--color-secondary)'
                  : 'var(--color-border)',
              color: isElementAttached ? 'var(--color-secondary)' : 'var(--color-foreground)',
            }}
          >
            <span className="truncate">{currentOption.label}</span>
            <ChevronDown
              className={`h-3 w-3 shrink-0 transition-transform duration-150 ${dropdownOpen ? 'rotate-180' : ''}`}
              style={{ color: 'var(--color-muted-foreground)' }}
              aria-hidden="true"
            />
          </button>

          {dropdownOpen && (
            <div
              role="listbox"
              aria-labelledby={labelId}
              className="absolute top-full left-0 right-0 z-40 mt-2 border p-2 shadow-2xl flex flex-col gap-1 max-h-48 overflow-y-auto"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
              }}
            >
              {attachOptions.map((opt) => {
                const active = opt.value === currentTarget;
                const blocked = Boolean(opt.blockedByDom);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={active}
                    disabled={blocked}
                    title={blocked ? t('composer.anchorDomBlockedHint') : undefined}
                    onClick={() => handleSelectTarget(opt.value)}
                    className={`flex h-7 w-full items-center justify-between gap-2 px-2 text-[11px] transition-colors ${
                      blocked
                        ? 'cursor-not-allowed opacity-45'
                        : 'hover:bg-white/[0.06]'
                    }`}
                    style={{
                      backgroundColor: active ? 'var(--color-muted)' : undefined,
                      color: active ? 'var(--color-accent)' : 'var(--color-foreground)',
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    <span className="truncate">{opt.label}</span>
                    {blocked ? (
                      <span
                        className="font-mono-code shrink-0 text-[9px] uppercase"
                        style={{ color: 'var(--color-muted-foreground)' }}
                      >
                        {t('composer.anchorDomOrderTag')}
                      </span>
                    ) : (
                      active && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {!isElementAttached && (
          <div
            className="grid shrink-0 grid-cols-3 gap-1 border p-1"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
            }}
          >
            {CARD_ANCHOR_POINTS.map(([ax, ay]) => {
              const active = selectedCfg.anchorX === ax && selectedCfg.anchorY === ay;
              return (
                <button
                  key={`${ax}-${ay}`}
                  type="button"
                  aria-label={`Anchor ${ay}-${ax}`}
                  title={`${ay}-${ax}`}
                  onClick={() => commitElementPatch(selectedEl, { anchorX: ax, anchorY: ay })}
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
        )}
      </div>

      {/* Inline warning if an existing attachTo became blocked after target was positioned */}
      {isCurrentBlockedByDom && (
        <div
          role="status"
          className="flex items-start justify-between gap-2 border px-2 py-1.5 text-[11px] leading-snug"
          style={{
            backgroundColor: 'rgba(245,158,11,0.1)',
            borderColor: 'rgba(245,158,11,0.35)',
            color: '#FBBF24',
          }}
        >
          <span className="inline-flex items-start gap-1.5">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t('composer.anchorDomBlockedHint')}</span>
          </span>
          <button
            type="button"
            onClick={() => handleSelectTarget('card')}
            className="shrink-0 border border-amber-400/40 px-1.5 py-0.5 text-[10px] font-semibold transition-colors hover:bg-amber-400/15"
          >
            {t('composer.anchorCard')}
          </button>
        </div>
      )}

      {/* Row 2 & 3: Relative Side, Alignment & Gap (only when attached to another element) */}
      {isElementAttached && !isCurrentBlockedByDom && (
        <>
          <div
            className="grid h-8 grid-cols-4 border"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
            }}
          >
            {ATTACH_SIDES.map(([sideVal, sideKey]) => {
              const active = activeSide === sideVal;
              return (
                <button
                  key={sideVal}
                  type="button"
                  aria-pressed={active}
                  onClick={() => commitElementPatch(selectedEl, { attachSide: sideVal })}
                  className="h-full text-[11px] font-medium transition-colors duration-150 hover:bg-white/[0.07]"
                  style={{
                    backgroundColor: active ? 'var(--color-secondary-subtle)' : undefined,
                    color: active ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {t(sideKey)}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-1">
            <div
              className="col-span-2 grid h-8 grid-cols-3 border"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
              }}
            >
              {ATTACH_ALIGNS.map(([alignVal, alignKey]) => {
                const active = activeAlign === alignVal;
                return (
                  <button
                    key={alignVal}
                    type="button"
                    aria-pressed={active}
                    onClick={() => commitElementPatch(selectedEl, { attachAlign: alignVal })}
                    className="h-full text-[11px] font-medium transition-colors duration-150 hover:bg-white/[0.07]"
                    style={{
                      backgroundColor: active ? 'var(--color-secondary-subtle)' : undefined,
                      color: active ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    {t(alignKey)}
                  </button>
                );
              })}
            </div>

            <CompactNumberCell
              key={`${activeCard}-${selectedEl}-attachGap`}
              label={t('composer.attachGap')}
              ariaLabel={`${t('composer.attachGap')} px`}
              value={activeGap}
              min={-40}
              max={120}
              step={1}
              unit="px"
              onCommit={(v) => commitElementPatch(selectedEl, { attachGap: v })}
            />
          </div>
        </>
      )}
    </div>
  );
};
