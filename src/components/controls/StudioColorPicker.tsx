import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { contrastRatio, parseHexRgb } from '../../lib/contrast';

const HEX6_RE = /^#[0-9a-fA-F]{6}$/;

const QUICK_SWATCHES = [
  '#FFFFFF',
  '#FFFBEB',
  '#5EEAD4',
  '#38BDF8',
  '#F59E0B',
  '#F472B6',
  '#A78BFA',
  '#A3E635',
  '#34D399',
  '#EF4444',
  '#1E293B',
  '#0B0C0E',
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeHex(input: string, fallback = '#000000'): string {
  const trimmed = input.trim();
  if (HEX6_RE.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const clean = normalizeHex(hex).slice(1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s, v };
}

function hsvToHex(h: number, s: number, v: number): string {
  const hh = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (n: number) =>
    Math.round(clamp((n + m) * 255, 0, 255))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export interface StudioColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  ariaLabel: string;
  title?: string;
  /** Custom trigger element; receives { onClick, ref, open }. If omitted, renders a sharp swatch button. */
  renderTrigger?: (props: {
    open: boolean;
    toggle: () => void;
    triggerRef: React.RefObject<HTMLButtonElement | null>;
    safeHex: string;
  }) => React.ReactNode;
  triggerClassName?: string;
  triggerStyle?: React.CSSProperties;
  /** Optional background hex color to display a contextual WCAG contrast ratio badge inside the popover. */
  contrastAgainst?: string;
}

/**
 * Custom HSV color picker popover rendered via portal so it works reliably across
 * all browsers and embedded webviews (where native <input type="color"> dialogs may not open)
 * and never clips inside scrollable sidebar panels.
 */
export const StudioColorPicker: React.FC<StudioColorPickerProps> = ({
  value,
  onChange,
  ariaLabel,
  title,
  renderTrigger,
  triggerClassName,
  triggerStyle,
  contrastAgainst,
}) => {
  const safeHex = normalizeHex(value);
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState(() => hexToHsv(safeHex));
  const [hexDraft, setHexDraft] = useState(safeHex);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const svBoxRef = useRef<HTMLDivElement | null>(null);
  const hueBarRef = useRef<HTMLDivElement | null>(null);
  const draggingSvRef = useRef(false);
  const draggingHueRef = useRef(false);
  const latestOnChangeRef = useRef(onChange);
  latestOnChangeRef.current = onChange;

  // Sync internal HSV & draft when external value changes while not dragging
  useEffect(() => {
    if (draggingSvRef.current || draggingHueRef.current) return;
    setHexDraft(safeHex);
    setHsv((prev) => {
      const currentHex = hsvToHex(prev.h, prev.s, prev.v);
      return currentHex === safeHex ? prev : hexToHsv(safeHex);
    });
  }, [safeHex]);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popW = 224;
    const popH = 252;
    const margin = 8;

    let top = rect.bottom + 6;
    if (top + popH > window.innerHeight - margin) {
      top = Math.max(margin, rect.top - popH - 6);
    }
    let left = rect.left;
    if (left + popW > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - popW - margin);
    }
    setPos({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        (popoverRef.current && popoverRef.current.contains(target)) ||
        (triggerRef.current && triggerRef.current.contains(target))
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onScrollOrResize = () => updatePosition();

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open, updatePosition]);

  const commitHsv = useCallback((nextH: number, nextS: number, nextV: number) => {
    setHsv({ h: nextH, s: nextS, v: nextV });
    const nextHex = hsvToHex(nextH, nextS, nextV);
    setHexDraft(nextHex);
    latestOnChangeRef.current(nextHex);
  }, []);

  const updateSvFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const box = svBoxRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const s = clamp((clientX - rect.left) / rect.width, 0, 1);
      const v = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
      commitHsv(hsv.h, s, v);
    },
    [commitHsv, hsv.h]
  );

  const updateHueFromClient = useCallback(
    (clientX: number) => {
      const bar = hueBarRef.current;
      if (!bar) return;
      const rect = bar.getBoundingClientRect();
      if (rect.width <= 0) return;
      const h = clamp(((clientX - rect.left) / rect.width) * 360, 0, 360);
      commitHsv(h, hsv.s, hsv.v);
    },
    [commitHsv, hsv.s, hsv.v]
  );

  const toggle = useCallback(() => {
    setOpen((prev) => !prev);
  }, []);

  const pureHueHex = hsvToHex(hsv.h, 1, 1);
  const currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);

  const popover =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={ariaLabel}
            data-color-picker-popover="true"
            className="fixed z-[120] flex w-56 flex-col gap-2 border p-2 shadow-2xl select-none"
            style={{
              top: pos.top,
              left: pos.left,
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
            }}
          >
            {/* 2D Saturation / Value Canvas */}
            <div
              ref={svBoxRef}
              onPointerDown={(e) => {
                e.preventDefault();
                draggingSvRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateSvFromClient(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!draggingSvRef.current) return;
                updateSvFromClient(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                draggingSvRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              className="relative h-32 w-full cursor-crosshair border"
              style={{
                borderColor: 'var(--color-border)',
                backgroundColor: pureHueHex,
                backgroundImage:
                  'linear-gradient(to top, #000000, transparent), linear-gradient(to right, #FFFFFF, transparent)',
              }}
            >
              <span
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 border-2 border-white shadow"
                style={{
                  left: `${hsv.s * 100}%`,
                  top: `${(1 - hsv.v) * 100}%`,
                  backgroundColor: currentHex,
                  boxShadow: '0 0 0 1px rgba(0,0,0,0.75)',
                }}
              />
            </div>

            {/* Hue Spectrum Bar */}
            <div
              ref={hueBarRef}
              onPointerDown={(e) => {
                e.preventDefault();
                draggingHueRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateHueFromClient(e.clientX);
              }}
              onPointerMove={(e) => {
                if (!draggingHueRef.current) return;
                updateHueFromClient(e.clientX);
              }}
              onPointerUp={(e) => {
                draggingHueRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              className="relative h-3.5 w-full cursor-ew-resize border"
              style={{
                borderColor: 'var(--color-border)',
                backgroundImage:
                  'linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)',
              }}
            >
              <span
                className="pointer-events-none absolute top-1/2 h-4 w-2 -translate-x-1/2 -translate-y-1/2 border border-white"
                style={{
                  left: `${(hsv.h / 360) * 100}%`,
                  backgroundColor: pureHueHex,
                  boxShadow: '0 0 0 1px rgba(0,0,0,0.8)',
                }}
              />
            </div>

            {/* Quick Swatches */}
            <div className="grid grid-cols-6 gap-1">
              {QUICK_SWATCHES.map((swatch) => {
                const isSelected = swatch.toUpperCase() === currentHex.toUpperCase();
                return (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Select color ${swatch}`}
                    title={swatch}
                    onClick={() => {
                      const nextHsv = hexToHsv(swatch);
                      setHsv(nextHsv);
                      setHexDraft(swatch);
                      latestOnChangeRef.current(swatch);
                    }}
                    className="h-5 w-full border transition-transform hover:scale-105"
                    style={{
                      backgroundColor: swatch,
                      borderColor: isSelected ? 'var(--color-accent)' : 'rgba(255,255,255,0.2)',
                      boxShadow: isSelected ? '0 0 0 1px var(--color-accent)' : undefined,
                    }}
                  />
                );
              })}
            </div>

            {/* Hex Input Row */}
            <div className="flex items-center gap-1">
              <span
                className="h-7 w-7 shrink-0 border"
                style={{
                  backgroundColor: currentHex,
                  borderColor: 'var(--color-border)',
                }}
              />
              <input
                type="text"
                aria-label={`${ariaLabel} hex`}
                value={hexDraft}
                onChange={(e) => {
                  const raw = e.target.value.toUpperCase();
                  setHexDraft(raw);
                  const formatted = raw.startsWith('#') ? raw : `#${raw}`;
                  if (HEX6_RE.test(formatted)) {
                    setHsv(hexToHsv(formatted));
                    latestOnChangeRef.current(formatted);
                  }
                }}
                onBlur={() => {
                  const formatted = hexDraft.startsWith('#') ? hexDraft : `#${hexDraft}`;
                  if (HEX6_RE.test(formatted)) {
                    setHexDraft(formatted.toUpperCase());
                  } else {
                    setHexDraft(currentHex);
                  }
                }}
                className="font-mono-code h-7 min-w-0 flex-1 border px-2 text-[11px] uppercase outline-none focus:border-[var(--color-secondary)]"
                style={{
                  backgroundColor: 'var(--color-input-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-foreground)',
                }}
              />
            </div>

            {/* Contextual inline WCAG contrast ratio badge (only on text color pickers) */}
            {contrastAgainst &&
              (() => {
                const fgRgb = parseHexRgb(currentHex);
                const bgRgb = parseHexRgb(contrastAgainst);
                if (!fgRgb || !bgRgb) return null;
                const ratio = contrastRatio(fgRgb, bgRgb);
                const rounded = Math.round(ratio * 10) / 10;
                const grade = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Low';
                const ok = ratio >= 4.5;
                return (
                  <div
                    data-testid="wcag-contrast-badge"
                    className="flex items-center justify-between gap-2 border px-2 py-1 font-mono-code text-[10px]"
                    style={{
                      backgroundColor: ok ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)',
                      borderColor: ok ? 'rgba(16,185,129,0.35)' : 'rgba(245,158,11,0.35)',
                      color: ok ? '#34D399' : '#FBBF24',
                    }}
                  >
                    <span>WCAG {rounded.toFixed(1)}:1</span>
                    <span className="font-semibold">{grade}</span>
                  </div>
                );
              })()}
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {renderTrigger ? (
        renderTrigger({ open, toggle, triggerRef, safeHex })
      ) : (
        <button
          ref={triggerRef}
          type="button"
          aria-label={ariaLabel}
          title={title ?? ariaLabel}
          aria-expanded={open}
          onClick={toggle}
          className={
            triggerClassName ??
            'h-8 w-8 shrink-0 border p-1 transition-colors hover:border-white/30'
          }
          style={{
            borderColor: open ? 'var(--color-accent)' : 'var(--color-border)',
            backgroundColor: 'var(--color-input-bg)',
            ...triggerStyle,
          }}
        >
          <span
            className="block h-full w-full"
            style={{ backgroundColor: safeHex }}
          />
        </button>
      )}
      {popover}
    </>
  );
};
