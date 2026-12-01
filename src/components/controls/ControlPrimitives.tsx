import React, { useEffect, useId, useRef, useState } from 'react';
import { StudioColorPicker } from './StudioColorPicker';
import { Check, ChevronDown } from 'lucide-react';

export const SectionCard: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <section
    className="flex flex-col gap-3 border p-3"
    style={{
      backgroundColor: 'var(--color-card)',
      borderColor: 'var(--color-border)',
    }}
  >
    <h3
      className="text-xs font-semibold tracking-tight"
      style={{ color: 'var(--color-muted-foreground)' }}
    >
      {title}
    </h3>
    <div className="flex flex-col gap-2">{children}</div>
  </section>
);

export const SliderControl: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}> = ({ label, value, min, max, step = 1, unit = 'px', onChange }) => {
  const labelId = useId();
  const [localValue, setLocalValue] = useState(value);
  const timerRef = useRef<number | null>(null);
  const lastEmitRef = useRef<number>(0);
  const latestOnChangeRef = useRef(onChange);
  latestOnChangeRef.current = onChange;

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleSliderChange = (next: number) => {
    setLocalValue(next);
    const now = performance.now();
    const elapsed = now - lastEmitRef.current;
    if (elapsed >= 32) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      lastEmitRef.current = now;
      latestOnChangeRef.current(next);
    } else {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        lastEmitRef.current = performance.now();
        latestOnChangeRef.current(next);
      }, 32 - elapsed);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span id={labelId} className="font-medium" style={{ color: 'var(--color-foreground)' }}>
          {label}
        </span>
        <span
          className="font-mono-code px-1.5 py-0.5 text-[11px]"
          style={{
            backgroundColor: 'var(--color-muted)',
            color: 'var(--color-foreground)',
          }}
        >
          {localValue}
          {unit}
        </span>
      </div>
      <input
        type="range"
        aria-labelledby={labelId}
        min={min}
        max={max}
        step={step}
        value={localValue}
        onChange={(e) => handleSliderChange(Number(e.target.value))}
        className="w-full h-1.5"
      />
    </div>
  );
};

export const ColorControl: React.FC<{
  label: string;
  value: string;
  contrastAgainst?: string;
  onChange: (value: string) => void;
}> = ({ label, value, contrastAgainst, onChange }) => {
  const labelId = useId();
  const [localValue, setLocalValue] = useState(value);
  const timerRef = useRef<number | null>(null);
  const lastEmitRef = useRef<number>(0);
  const latestOnChangeRef = useRef(onChange);
  latestOnChangeRef.current = onChange;

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handlePickerChange = (next: string) => {
    setLocalValue(next);
    const now = performance.now();
    const elapsed = now - lastEmitRef.current;
    if (elapsed >= 64) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      lastEmitRef.current = now;
      latestOnChangeRef.current(next);
    } else {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        lastEmitRef.current = performance.now();
        latestOnChangeRef.current(next);
      }, 64 - elapsed);
    }
  };

  const handleTextChange = (next: string) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setLocalValue(next);
    lastEmitRef.current = performance.now();
    onChange(next);
  };

  const isValidHex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(localValue.trim());
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(localValue) ? localValue : '#000000';
  return (
    <div className="flex items-center justify-between gap-2">
      <span id={labelId} className="text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
        {label}
      </span>
      <div className="flex items-center gap-2">
        <StudioColorPicker
          ariaLabel={label}
          title={label}
          value={safeHex}
          contrastAgainst={contrastAgainst}
          onChange={handlePickerChange}
        />
        <input
          type="text"
          aria-labelledby={labelId}
          value={localValue}
          aria-invalid={!isValidHex}
          onChange={(e) => handleTextChange(e.target.value)}
          className="font-mono-code h-8 w-20 border px-2 text-xs transition-colors"
          style={{
            backgroundColor: 'var(--color-input-bg)',
            borderColor: isValidHex ? 'var(--color-border)' : 'var(--color-destructive)',
            color: 'var(--color-foreground)',
          }}
        />
      </div>
    </div>
  );
};

export const ToggleControl: React.FC<{
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ label, checked, onChange }) => {
  const labelId = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <span id={labelId} className="text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-labelledby={labelId}
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative inline-flex h-5 w-9 shrink-0 items-center transition-colors duration-200"
        style={{
          backgroundColor: checked ? 'var(--color-secondary)' : 'var(--color-muted)',
        }}
      >
        <span
          className="inline-block h-3.5 w-3.5 shadow transition-transform duration-200"
          style={{
            backgroundColor: checked ? 'var(--color-on-secondary)' : '#FFFFFF',
            transform: checked ? 'translateX(18px)' : 'translateX(3px)',
          }}
        />
      </button>
    </div>
  );
};

export const SelectControl: React.FC<{
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}> = ({ label, value, options, onChange }) => {
  const labelId = useId();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const selected = options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1">
      <span id={labelId} className="block text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
        {label}
      </span>
      <button
        type="button"
        aria-labelledby={labelId}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-full items-center justify-between gap-2 border px-2.5 text-xs transition-colors hover:bg-white/[0.06] hover:border-white/25"
        style={{
          backgroundColor: 'var(--color-input-bg)',
          borderColor: open ? 'var(--color-secondary)' : 'var(--color-border)',
          color: 'var(--color-foreground)',
        }}
      >
        <span className="truncate">{selected?.label ?? value}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          style={{ color: 'var(--color-muted-foreground)' }}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          role="listbox"
          aria-labelledby={labelId}
          className="absolute top-full left-0 right-0 z-40 mt-2 border p-2 shadow-2xl flex flex-col gap-1 max-h-56 overflow-y-auto animate-panel-in"
          style={{
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
          }}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="flex h-8 w-full items-center justify-between gap-2 px-2 text-xs transition-colors hover:bg-white/[0.06]"
                style={{
                  backgroundColor: active ? 'var(--color-muted)' : undefined,
                  color: active ? 'var(--color-accent)' : 'var(--color-foreground)',
                  fontWeight: active ? 600 : 500,
                }}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

export function SegmentedControl<T extends string = string>({
  label,
  value,
  options,
  columns,
  onChange,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<SegmentedOption<T>>;
  columns?: number;
  onChange: (value: T) => void;
}) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-1">
      <span id={labelId} className="block text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="grid gap-1 border p-1"
        style={{
          gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))`,
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        {options.map((opt) => {
          const isActive = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              title={opt.label}
              onClick={() => onChange(opt.value)}
              className={`inline-flex h-8 min-w-0 items-center justify-center gap-2 px-2 text-[11px] transition-colors duration-150 ${
                isActive
                  ? 'font-semibold'
                  : 'font-medium hover:bg-white/[0.06] hover:text-[var(--color-foreground)]'
              }`}
              style={{
                backgroundColor: isActive ? 'var(--color-muted)' : undefined,
                color: isActive ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                borderBottom: isActive ? '2px solid var(--color-secondary)' : '2px solid transparent',
              }}
            >
              {opt.icon && <span className="shrink-0" aria-hidden="true">{opt.icon}</span>}
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface CardSelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  preview?: React.ReactNode;
}

export function CardSelectControl<T extends string = string>({
  label,
  value,
  options,
  columns = 2,
  onChange,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<CardSelectOption<T>>;
  columns?: 2 | 3;
  onChange: (value: T) => void;
}) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-1">
      <span id={labelId} className="block text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className={`grid gap-2 ${columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
      >
        {options.map((opt) => {
          const isActive = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              title={opt.label}
              onClick={() => onChange(opt.value)}
              className={`group flex flex-col items-center gap-1 border p-2 text-center transition-colors duration-150 ${
                isActive
                  ? 'bg-[var(--color-card)]'
                  : 'bg-[var(--color-background)] border-[var(--color-border)] hover:bg-white/[0.06] hover:border-white/25'
              }`}
              style={
                isActive
                  ? {
                      borderColor: 'var(--color-secondary)',
                      boxShadow: '0 0 0 1px var(--color-secondary)',
                    }
                  : undefined
              }
            >
              {opt.preview && <div className="w-full" aria-hidden="true">{opt.preview}</div>}
              <span
                className="w-full text-[11px] font-semibold leading-tight"
                style={{ color: isActive ? 'var(--color-secondary)' : 'var(--color-foreground)' }}
              >
                {opt.label}
              </span>
              {opt.description && (
                <span
                  className="w-full text-[10px] leading-snug"
                  style={{ color: 'var(--color-muted-foreground)' }}
                >
                  {opt.description}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
