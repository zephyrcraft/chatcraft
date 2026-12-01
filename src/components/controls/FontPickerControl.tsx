import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Search } from 'lucide-react';
import { buildGoogleFontImportUrl, GOOGLE_FONTS } from '../../data/fonts';

const loadedFonts = new Set<string>();

function ensureGoogleFontLoaded(family: string): void {
  const clean = family.trim();
  if (!clean || loadedFonts.has(clean) || typeof document === 'undefined') return;
  loadedFonts.add(clean);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = buildGoogleFontImportUrl(clean);
  link.dataset.chatcraftFont = clean;
  document.head.appendChild(link);
}

interface FontPickerControlProps {
  label: string;
  value: string;
  searchPlaceholder: string;
  useCustomLabel: string;
  onChange: (family: string) => void;
}

export const FontPickerControl: React.FC<FontPickerControlProps> = ({
  label,
  value,
  searchPlaceholder,
  useCustomLabel,
  onChange,
}) => {
  const labelId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    ensureGoogleFontLoaded(value);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    for (const f of GOOGLE_FONTS) {
      ensureGoogleFontLoaded(f.family);
    }
    inputRef.current?.focus();

    const onDocPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onDocKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocPointerDown);
    document.addEventListener('keydown', onDocKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocPointerDown);
      document.removeEventListener('keydown', onDocKeyDown);
    };
  }, [open]);

  const trimmedQuery = query.trim();
  const normalizedQuery = trimmedQuery.toLowerCase();
  const filtered = GOOGLE_FONTS.filter(
    (f) =>
      f.family.toLowerCase().includes(normalizedQuery) ||
      f.category.toLowerCase().includes(normalizedQuery)
  );
  const exactMatch = GOOGLE_FONTS.some(
    (f) => f.family.toLowerCase() === normalizedQuery
  );

  const selectFont = (family: string) => {
    const clean = family.trim();
    if (!clean) return;
    ensureGoogleFontLoaded(clean);
    onChange(clean);
    setQuery('');
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      <span
        id={labelId}
        className="block text-xs font-medium"
        style={{ color: 'var(--color-foreground)' }}
      >
        {label}
      </span>

      <button
        type="button"
        aria-labelledby={labelId}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-full items-center justify-between gap-2 border px-2.5 text-xs transition-colors hover:border-white/30"
        style={{
          backgroundColor: 'var(--color-input-bg)',
          borderColor: open ? 'var(--color-secondary)' : 'var(--color-border)',
          color: 'var(--color-foreground)',
        }}
      >
        <span
          className="truncate"
          style={{ fontFamily: `'${value}', 'Inter', system-ui, sans-serif` }}
        >
          {value}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          style={{ color: 'var(--color-muted-foreground)' }}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className="z-30 flex flex-col border shadow-lg"
          style={{
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div
            className="flex items-center gap-1.5 border-b px-2 py-1.5"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
            }}
          >
            <Search
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--color-muted-foreground)' }}
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && trimmedQuery) {
                  e.preventDefault();
                  selectFont(filtered[0]?.family && exactMatch ? filtered[0].family : trimmedQuery);
                }
              }}
              placeholder={searchPlaceholder}
              className="h-6 w-full bg-transparent text-xs outline-none"
              style={{ color: 'var(--color-foreground)' }}
            />
          </div>

          <div role="listbox" aria-labelledby={labelId} className="max-h-52 overflow-y-auto p-1 flex flex-col gap-1">
            {trimmedQuery && !exactMatch && (
              <button
                type="button"
                role="option"
                aria-selected={value.toLowerCase() === normalizedQuery}
                onClick={() => selectFont(trimmedQuery)}
                className="flex w-full items-center justify-between gap-2 border border-dashed px-2 py-1.5 text-left text-xs transition-colors hover:bg-white/[0.06]"
                style={{
                  borderColor: 'var(--color-secondary)',
                  color: 'var(--color-secondary)',
                }}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate font-semibold">
                    {useCustomLabel} &ldquo;{trimmedQuery}&rdquo;
                  </span>
                </span>
              </button>
            )}

            {filtered.map((font) => {
              const isSelected = value.toLowerCase() === font.family.toLowerCase();
              return (
                <button
                  key={font.family}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => selectFont(font.family)}
                  className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left transition-colors hover:bg-white/[0.06]"
                  style={{
                    backgroundColor: isSelected ? 'var(--color-muted)' : undefined,
                    color: isSelected ? 'var(--color-secondary)' : 'var(--color-foreground)',
                  }}
                >
                  <span
                    className="truncate text-xs"
                    style={{ fontFamily: `'${font.family}', 'Inter', system-ui, sans-serif` }}
                  >
                    {font.family}
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span
                      className="font-mono-code text-[10px] uppercase"
                      style={{ color: 'var(--color-muted-foreground)' }}
                    >
                      {font.category}
                    </span>
                    {isSelected && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
