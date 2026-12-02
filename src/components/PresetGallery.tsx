import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { BUILT_IN_PRESETS } from '../data/presets';
import { useI18n } from '../i18n/I18nContext';
import type { TranslationKey } from '../i18n/translations';
import { extractPaletteFromImage, type ExtractedPalette } from '../lib/paletteExtractor';
import { loadFavoritePresets, toggleFavoritePreset } from '../lib/storage';
import { useOptionalThemeWorkspace } from '../workspace/ThemeWorkspaceContext';
import type { ChatThemeConfig, SavedPreset } from '../types/theme';
import { BuiltInPresetsTab } from './presets/BuiltInPresetsTab';
import { SavedPresetsTab } from './presets/SavedPresetsTab';

interface PresetGalleryProps {
  activePresetId?: string | null;
  importedJsonName?: string | null;
  savedPresets?: SavedPreset[];
  builtInOverrides?: Record<string, ChatThemeConfig>;
  onSelectPreset: (presetId: string, config: ChatThemeConfig) => void;
  onSaveCustomPreset: (name: string) => void;
  onUpdateSavedPreset?: (id: string) => void;
  onRenameSavedPreset?: (id: string, name: string) => void;
  onUpdateBuiltInPreset?: (id: string) => void;
  onRestoreBuiltInPreset?: (id: string) => void;
  onRestoreAllBuiltInPresets?: () => void;
  onDeleteCustomPreset: (id: string) => void;
  onExportAllPresets?: () => void;
  onImportAllPresetsFile?: (file: File) => void;
  onStartFromBlank?: () => void;
  onPaletteExtracted?: (palette: ExtractedPalette) => void;
  onPaletteError?: () => void;
  focusSaveSignal?: number;
}

export const PresetGallery: React.FC<PresetGalleryProps> = ({
  activePresetId: activePresetIdProp,
  importedJsonName: importedJsonNameProp,
  savedPresets: savedPresetsProp,
  builtInOverrides: builtInOverridesProp,
  onSelectPreset,
  onSaveCustomPreset,
  onUpdateSavedPreset,
  onRenameSavedPreset,
  onUpdateBuiltInPreset,
  onRestoreBuiltInPreset,
  onRestoreAllBuiltInPresets,
  onDeleteCustomPreset,
  onExportAllPresets,
  onImportAllPresetsFile,
  onStartFromBlank,
  onPaletteExtracted,
  onPaletteError,
  focusSaveSignal = 0,
}) => {
  const { t } = useI18n();
  const workspace = useOptionalThemeWorkspace();
  const activePresetId =
    activePresetIdProp !== undefined ? activePresetIdProp : (workspace?.state.activePresetId ?? null);
  const importedJsonName =
    importedJsonNameProp !== undefined ? importedJsonNameProp : (workspace?.state.importedJsonName ?? null);
  const savedPresets = savedPresetsProp ?? workspace?.state.savedPresets ?? [];
  const builtInOverrides = builtInOverridesProp ?? workspace?.state.builtInOverrides ?? {};
  const [presetName, setPresetName] = useState('');
  const [subTab, setSubTab] = useState<'builtIn' | 'saved'>('builtIn');
  const [localFavoriteIds, setLocalFavoriteIds] = useState<string[]>(() =>
    workspace ? [] : loadFavoritePresets()
  );
  const favoriteIds = workspace ? workspace.state.favoriteIds : localFavoriteIds;
  const saveInputRef = useRef<HTMLInputElement | null>(null);
  const autoThemeInputRef = useRef<HTMLInputElement | null>(null);
  const lastFocusSaveSignalRef = useRef(focusSaveSignal);

  const handleAutoThemeImage = (file: File) => {
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
      onPaletteError?.();
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        onPaletteError?.();
        return;
      }
      const palette = await extractPaletteFromImage(dataUrl);
      if (!palette) {
        onPaletteError?.();
        return;
      }
      onPaletteExtracted?.(palette);
    };
    reader.onerror = () => onPaletteError?.();
    reader.readAsDataURL(file);
  };

  const activeBuiltIn = BUILT_IN_PRESETS.find((p) => p.id === activePresetId);
  const activeSaved = savedPresets.find((p) => p.id === activePresetId);
  const hasAnyBuiltInOverrides = Object.keys(builtInOverrides).length > 0;

  const openSaveAsNew = () => {
    const existingNames = new Set(savedPresets.map((p) => p.name.trim().toLowerCase()));
    let suggested = '';
    if (activeBuiltIn && activeBuiltIn.id !== 'youtube-default') {
      const base = t('presets.defaultCopyFormat').replace(
        '{name}',
        t(activeBuiltIn.nameKey as TranslationKey)
      );
      suggested = base;
      let idx = 2;
      while (existingNames.has(suggested.toLowerCase())) {
        suggested = `${base} ${idx}`;
        idx += 1;
      }
    } else {
      const prefix = t('presets.defaultCustomPrefix');
      let idx = 1;
      suggested = `${prefix} ${idx}`;
      while (existingNames.has(suggested.toLowerCase())) {
        idx += 1;
        suggested = `${prefix} ${idx}`;
      }
    }
    setPresetName(suggested);
    setSubTab('saved');
    window.requestAnimationFrame(() => {
      const input = saveInputRef.current;
      if (input) {
        input.focus();
        input.select();
      }
    });
  };

  useEffect(() => {
    if (focusSaveSignal > lastFocusSaveSignalRef.current) {
      lastFocusSaveSignalRef.current = focusSaveSignal;
      openSaveAsNew();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSaveSignal]);

  const handleToggleFavorite = (presetId: string) => {
    if (workspace) {
      workspace.store.toggleFavorite(presetId);
    } else {
      setLocalFavoriteIds(toggleFavoritePreset(presetId));
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed);
    setPresetName('');
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        role="tablist"
        aria-label={t('tab.presets')}
        className="grid grid-cols-2 border p-1 gap-1"
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'builtIn'}
          onClick={() => setSubTab('builtIn')}
          className={`inline-flex h-8 items-center justify-center gap-2 text-xs transition-colors duration-150 ${
            subTab === 'builtIn'
              ? 'font-semibold'
              : 'font-medium hover:bg-white/[0.06] hover:text-[var(--color-foreground)]'
          }`}
          style={{
            backgroundColor: subTab === 'builtIn' ? 'var(--color-secondary-subtle)' : undefined,
            color: subTab === 'builtIn' ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
            borderBottom: subTab === 'builtIn' ? '2px solid var(--color-secondary)' : '2px solid transparent',
          }}
        >
          <span>{t('presets.tabBuiltIn')}</span>
          <span
            className="font-mono-code px-1 text-[10px]"
            style={{
              backgroundColor: 'var(--color-background)',
              color: subTab === 'builtIn' ? 'var(--color-accent)' : 'var(--color-muted-foreground)',
            }}
          >
            {BUILT_IN_PRESETS.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'saved'}
          onClick={() => setSubTab('saved')}
          className={`inline-flex h-8 items-center justify-center gap-2 text-xs transition-colors duration-150 ${
            subTab === 'saved'
              ? 'font-semibold'
              : 'font-medium hover:bg-white/[0.06] hover:text-[var(--color-foreground)]'
          }`}
          style={{
            backgroundColor: subTab === 'saved' ? 'var(--color-secondary-subtle)' : undefined,
            color: subTab === 'saved' ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
            borderBottom: subTab === 'saved' ? '2px solid var(--color-secondary)' : '2px solid transparent',
          }}
        >
          <span>{t('presets.tabSaved')}</span>
          <span
            className="font-mono-code px-1 text-[10px]"
            style={{
              backgroundColor: 'var(--color-background)',
              color: subTab === 'saved' ? 'var(--color-accent)' : 'var(--color-muted-foreground)',
            }}
          >
            {savedPresets.length}
          </span>
        </button>
      </div>

      {onPaletteExtracted && (
        <>
          <input
            ref={autoThemeInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleAutoThemeImage(file);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => autoThemeInputRef.current?.click()}
            title={t('presets.autoThemeHint')}
            className="inline-flex h-8 w-full items-center justify-center gap-2 whitespace-nowrap border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-subtle)] hover:text-[var(--color-accent)]"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t('presets.autoThemeBtn')}</span>
          </button>
        </>
      )}

      {subTab === 'builtIn' && (
        <BuiltInPresetsTab
          activePresetId={activePresetId}
          importedJsonName={importedJsonName}
          activeBuiltIn={activeBuiltIn}
          builtInOverrides={builtInOverrides}
          hasAnyBuiltInOverrides={hasAnyBuiltInOverrides}
          favoriteIds={favoriteIds}
          onToggleFavorite={handleToggleFavorite}
          onSelectPreset={onSelectPreset}
          onUpdateBuiltInPreset={onUpdateBuiltInPreset}
          onRestoreBuiltInPreset={onRestoreBuiltInPreset}
          onRestoreAllBuiltInPresets={onRestoreAllBuiltInPresets}
          onOpenSaveAsNew={openSaveAsNew}
        />
      )}

      {subTab === 'saved' && (
        <SavedPresetsTab
          activePresetId={activePresetId}
          importedJsonName={importedJsonName}
          activeSaved={activeSaved}
          savedPresets={savedPresets}
          presetName={presetName}
          onPresetNameChange={setPresetName}
          saveInputRef={saveInputRef}
          onSaveSubmit={handleSave}
          onSelectPreset={onSelectPreset}
          onUpdateSavedPreset={onUpdateSavedPreset}
          onRenameSavedPreset={onRenameSavedPreset}
          onDeleteCustomPreset={onDeleteCustomPreset}
          onExportAllPresets={onExportAllPresets}
          onImportAllPresetsFile={onImportAllPresetsFile}
          onStartFromBlank={onStartFromBlank}
        />
      )}
    </div>
  );
};
