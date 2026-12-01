import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type {
  CardComposerConfig,
  CardComposerElementBoxStyle,
  CardComposerElementId,
  ChatThemeConfig,
  PreviewMessageKind,
} from '../../../types/theme';

export const TEXT_KINDS: PreviewMessageKind[] = ['regular', 'member', 'moderator', 'owner'];

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function isCardHiddenByConfig(kind: PreviewMessageKind, config: ChatThemeConfig): boolean {
  if (kind === 'superchat') return !config.events.superChat.show;
  if (kind === 'supersticker') return !config.events.superSticker.show;
  if (kind === 'membership') return !config.events.membership.show;
  if (kind === 'gift') return !config.events.gift.show;
  return false;
}

export function isElementHiddenByConfig(
  kind: PreviewMessageKind,
  elId: CardComposerElementId,
  config: ChatThemeConfig
): boolean {
  if (elId === 'timestamp') return !config.avatarAndMeta.showTimestamp;
  if (elId === 'avatar') {
    if (!config.avatarAndMeta.showAvatar) return true;
    if (kind === 'regular' || kind === 'member' || kind === 'moderator' || kind === 'owner') {
      return Boolean(config.roles[kind].hideAvatar);
    }
    return false;
  }
  if (elId === 'badges') {
    if (!config.avatarAndMeta.showBadges) return true;
    if (kind === 'member' || kind === 'moderator' || kind === 'owner') {
      return Boolean(config.roles[kind].hideBadges);
    }
    return false;
  }
  return false;
}

export function resolveBoxCorners(box: CardComposerElementBoxStyle): {
  tl: number;
  tr: number;
  br: number;
  bl: number;
} {
  if (box.borderRadiusStyle === 'custom' && box.borderRadiusCorners) {
    return box.borderRadiusCorners;
  }
  const r = box.borderRadius;
  const sharp = r > 0 ? 2 : 0;
  switch (box.borderRadiusStyle) {
    case 'square':
      return { tl: 0, tr: 0, br: 0, bl: 0 };
    case 'bubble-bl':
      return { tl: r, tr: r, br: r, bl: sharp };
    case 'bubble-br':
      return { tl: r, tr: r, br: sharp, bl: r };
    case 'bubble-tl':
      return { tl: sharp, tr: r, br: r, bl: r };
    case 'diagonal':
      return { tl: r, tr: sharp, br: r, bl: sharp };
    default:
      return { tl: r, tr: r, br: r, bl: r };
  }
}

export function pruneComposerConfig(next: CardComposerConfig): CardComposerConfig | undefined {
  const cleaned: CardComposerConfig = {};
  let hasAny = false;
  for (const [kindKey, cardCfg] of Object.entries(next) as Array<
    [PreviewMessageKind, CardComposerConfig[PreviewMessageKind]]
  >) {
    if (!cardCfg) continue;
    const entries = Object.entries(cardCfg.elements ?? {}).filter(([, v]) => Boolean(v));
    if (
      entries.length > 0 ||
      cardCfg.cardWidth !== undefined ||
      cardCfg.cardMinHeight !== undefined ||
      cardCfg.headerMinHeight !== undefined
    ) {
      cleaned[kindKey] = {
        ...(cardCfg.cardWidth !== undefined ? { cardWidth: cardCfg.cardWidth } : {}),
        ...(cardCfg.cardMinHeight !== undefined ? { cardMinHeight: cardCfg.cardMinHeight } : {}),
        ...(cardCfg.headerMinHeight !== undefined ? { headerMinHeight: cardCfg.headerMinHeight } : {}),
        ...(cardCfg.allowOverflow !== undefined ? { allowOverflow: cardCfg.allowOverflow } : {}),
        elements: Object.fromEntries(entries),
      };
      hasAny = true;
    }
  }
  return hasAny ? cleaned : undefined;
}

export interface CompactNumberCellProps {
  label: string;
  ariaLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  isFloat?: boolean;
  placeholder?: string;
  onCommit: (next: number) => void;
}

/**
 * Figma-style compact inline input cell: label prefix + editable numeric field in one sharp border box.
 * Zero wasted horizontal space inside 3-col and 4-col studio grids.
 */
export const CompactNumberCell: React.FC<CompactNumberCellProps> = ({
  label,
  ariaLabel,
  value,
  min,
  max,
  step,
  isFloat = false,
  placeholder,
  onCommit,
}) => {
  const [text, setText] = useState(() => String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(String(value));
    }
  }, [value, focused]);

  return (
    <label
      className="flex h-7 min-w-0 items-center justify-between gap-1 border px-1.5 transition-colors focus-within:border-[var(--color-secondary)]"
      style={{
        backgroundColor: 'var(--color-input-bg)',
        borderColor: 'var(--color-border)',
      }}
    >
      <span
        className="font-mono-code text-[10px] shrink-0 select-none"
        style={{ color: 'var(--color-muted-foreground)' }}
      >
        {label}
      </span>
      <input
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={text}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          const parsed = Number(text);
          if (Number.isNaN(parsed) || text.trim() === '') {
            setText(String(value));
          } else {
            const clamped = isFloat
              ? Math.round(clamp(parsed, min, max) * 100) / 100
              : Math.round(clamp(parsed, min, max));
            setText(String(clamped));
            onCommit(clamped);
          }
        }}
        onChange={(e) => {
          const raw = e.target.value;
          setText(raw);
          if (raw === '' || raw === '-' || raw === '.' || raw === '-.') return;
          const parsed = Number(raw);
          if (Number.isNaN(parsed)) return;
          const clamped = isFloat
            ? Math.round(clamp(parsed, min, max) * 100) / 100
            : Math.round(clamp(parsed, min, max));
          onCommit(clamped);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            const dir = e.key === 'ArrowUp' ? 1 : -1;
            const delta = dir * (e.shiftKey ? step * 5 : step);
            const next = isFloat
              ? Math.round(clamp(value + delta, min, max) * 100) / 100
              : Math.round(clamp(value + delta, min, max));
            setText(String(next));
            onCommit(next);
          }
        }}
        className="w-full min-w-0 bg-transparent text-right font-mono-code text-[11px] outline-none"
        style={{ color: 'var(--color-foreground)' }}
      />
    </label>
  );
};

export interface InspectorAccordionProps {
  title: string;
  open: boolean;
  onToggle: () => void;
  hasChanges?: boolean;
  badge?: React.ReactNode;
  children: React.ReactNode;
}

export const InspectorAccordion: React.FC<InspectorAccordionProps> = ({
  title,
  open,
  onToggle,
  hasChanges = false,
  badge,
  children,
}) => (
  <div
    className="flex flex-col gap-2 border-t p-2"
    style={{ borderColor: 'var(--color-border)' }}
  >
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className="flex items-center justify-between gap-2 text-left transition-opacity hover:opacity-90"
    >
      <span className="inline-flex min-w-0 items-center gap-1.5">
        <span
          className="text-xs font-semibold tracking-tight truncate"
          style={{ color: open ? 'var(--color-foreground)' : 'var(--color-muted-foreground)' }}
        >
          {title}
        </span>
        {hasChanges && (
          <span
            className="inline-block h-1.5 w-1.5 shrink-0"
            style={{
              borderRadius: '9999px',
              backgroundColor: 'var(--color-accent)',
            }}
            aria-hidden="true"
          />
        )}
      </span>
      <span className="inline-flex items-center gap-1.5 shrink-0">
        {badge}
        <ChevronDown
          className={`h-3 w-3 transition-transform duration-150 ${open ? '' : '-rotate-90'}`}
          style={{ color: 'var(--color-muted-foreground)' }}
          aria-hidden="true"
        />
      </span>
    </button>
    {open && <div className="flex flex-col gap-2">{children}</div>}
  </div>
);
