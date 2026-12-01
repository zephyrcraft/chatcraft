import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Pencil, Plus, RotateCcw, Save, Search, Star, Trash2, Upload, X } from 'lucide-react';
import { BUILT_IN_PRESETS } from '../data/presets';
import { useI18n } from '../i18n/I18nContext';
import type { TranslationKey } from '../i18n/translations';
import { loadFavoritePresets, toggleFavoritePreset } from '../lib/storage';
import type { ChatThemeConfig, PresetDefinition, SavedPreset } from '../types/theme';

type PresetFilterTag = 'all' | 'compact' | 'light' | 'dark' | 'horizontal' | 'favorites';

const PRESET_TAGS: Record<PresetDefinition['id'], ReadonlyArray<'compact' | 'light' | 'dark' | 'horizontal'>> = {
  'youtube-default': ['dark', 'compact'],
  'cozy-talk': ['dark'],
  'risograph-zine': ['light'],
  'crt-terminal': ['dark'],
  'cyber-ticker': ['dark', 'horizontal', 'compact'],
  'manga-panel': ['light'],
  'matcha-bento': ['light'],
  'synth-cassette': ['dark'],
  'receipt-tape': ['light', 'compact'],
  'obsidian-pill': ['dark', 'compact'],
  'carbon-apex': ['dark'],
  'velvet-petal': ['light'],
};

interface PresetGalleryProps {
  activePresetId: string | null;
  importedJsonName?: string | null;
  savedPresets: SavedPreset[];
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
  focusSaveSignal?: number;
}

export const PresetGallery: React.FC<PresetGalleryProps> = ({
  activePresetId,
  importedJsonName = null,
  savedPresets,
  builtInOverrides = {},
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
  focusSaveSignal = 0,
}) => {
  const { t } = useI18n();
  const [presetName, setPresetName] = useState('');
  const [subTab, setSubTab] = useState<'builtIn' | 'saved'>('builtIn');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<PresetFilterTag>('all');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoritePresets());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const importAllInputRef = useRef<HTMLInputElement | null>(null);
  const saveInputRef = useRef<HTMLInputElement | null>(null);
  const lastFocusSaveSignalRef = useRef(focusSaveSignal);
  const skipBlurCommitRef = useRef(false);
  const activeRenameRef = useRef<{ id: string; originalName: string; draft: string } | null>(null);
  const onRenameRef = useRef(onRenameSavedPreset);
  onRenameRef.current = onRenameSavedPreset;

  const startRename = (item: SavedPreset) => {
    skipBlurCommitRef.current = false;
    activeRenameRef.current = { id: item.id, originalName: item.name, draft: item.name };
    setEditingId(item.id);
    setEditingName(item.name);
  };

  const cancelRename = () => {
    skipBlurCommitRef.current = true;
    activeRenameRef.current = null;
    setEditingId(null);
    setEditingName('');
  };

  const commitRename = (item: SavedPreset) => {
    skipBlurCommitRef.current = true;
    const trimmed = (activeRenameRef.current?.draft ?? editingName).trim();
    activeRenameRef.current = null;
    if (trimmed && trimmed !== item.name) {
      onRenameRef.current?.(item.id, trimmed);
    }
    setEditingId(null);
    setEditingName('');
  };

  useEffect(() => {
    return () => {
      const pending = activeRenameRef.current;
      if (!pending || skipBlurCommitRef.current) return;
      const trimmed = pending.draft.trim();
      if (trimmed && trimmed !== pending.originalName) {
        onRenameRef.current?.(pending.id, trimmed);
      }
      activeRenameRef.current = null;
    };
  }, []);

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

  const filteredBuiltInPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BUILT_IN_PRESETS.filter((preset) => {
      if (activeFilter === 'favorites' && !favoriteIds.includes(preset.id)) {
        return false;
      }
      if (
        activeFilter !== 'all' &&
        activeFilter !== 'favorites' &&
        !PRESET_TAGS[preset.id].includes(activeFilter)
      ) {
        return false;
      }
      if (!q) return true;
      const name = t(preset.nameKey as TranslationKey).toLowerCase();
      const desc = t(preset.descriptionKey as TranslationKey).toLowerCase();
      const tags = PRESET_TAGS[preset.id].join(' ');
      return name.includes(q) || desc.includes(q) || preset.id.includes(q) || tags.includes(q);
    });
  }, [searchQuery, activeFilter, favoriteIds, t]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    onSaveCustomPreset(presetName.trim());
    setPresetName('');
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Sub-Tab Switcher: Built-in | Saved */}
      <div
        role="tablist"
        aria-label="Preset categories"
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

      {subTab === 'builtIn' && (
        <div key="builtIn" className="flex flex-col gap-2 animate-panel-in">
          <div className="flex flex-col gap-1">
            <div className="flex h-6 items-center justify-between gap-2">
              <h3
                className="shrink-0 whitespace-nowrap text-xs font-semibold tracking-tight"
                style={{ color: 'var(--color-foreground)' }}
              >
                {t('presets.builtInTitle')}
              </h3>
              <div className="inline-flex items-center gap-1 min-w-0">
                {activeBuiltIn && (
                  <span
                    className="text-[11px] font-semibold truncate"
                    style={{ color: activeBuiltIn.previewColors.accent }}
                  >
                    {t(activeBuiltIn.nameKey as TranslationKey)}
                  </span>
                )}
                {!activePresetId && importedJsonName && (
                  <span
                    title={`${t('presets.importedFrom')}: ${importedJsonName}`}
                    className="max-w-[160px] truncate px-1.5 py-0.5 font-mono-code text-[10px] font-semibold"
                    style={{
                      backgroundColor: 'var(--color-accent-subtle)',
                      color: 'var(--color-accent)',
                    }}
                  >
                    {t('presets.imported')}: {importedJsonName}
                  </span>
                )}
              </div>
            </div>
            <p className="text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>
              {t('presets.builtInHint')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openSaveAsNew}
              className="inline-flex h-7 flex-1 items-center justify-center gap-2 whitespace-nowrap border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-subtle)] hover:text-[var(--color-accent)]"
            >
              <Save className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{t('presets.saveAsNew')}</span>
            </button>
            {hasAnyBuiltInOverrides && onRestoreAllBuiltInPresets && (
              <button
                type="button"
                onClick={onRestoreAllBuiltInPresets}
                className="inline-flex h-7 flex-1 items-center justify-center gap-2 whitespace-nowrap border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-subtle)] hover:text-[var(--color-accent)]"
              >
                <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{t('presets.restoreAll')}</span>
              </button>
            )}
          </div>

          {/* Search & Tag Filter Bar */}
          <div className="flex flex-col gap-1">
            <div
              className="flex h-7 items-center gap-1 border px-2"
              style={{
                backgroundColor: 'var(--color-input-bg)',
                borderColor: 'var(--color-border)',
              }}
            >
              <Search
                className="h-3 w-3 shrink-0"
                style={{ color: 'var(--color-muted-foreground)' }}
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('presets.searchPlaceholder')}
                aria-label={t('presets.searchPlaceholder')}
                className="min-w-0 flex-1 bg-transparent text-[11px] outline-none"
                style={{ color: 'var(--color-foreground)' }}
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear preset search"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex h-4 w-4 items-center justify-center text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['all', t('presets.filterAll')],
                  ['compact', t('presets.filterCompact')],
                  ['light', t('presets.filterLight')],
                  ['dark', t('presets.filterDark')],
                  ['horizontal', t('presets.filterHorizontal')],
                  ['favorites', t('presets.filterFavorites')],
                ] as Array<[PresetFilterTag, string]>
              ).map(([tag, label]) => {
                const active = activeFilter === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveFilter(tag)}
                    className="inline-flex h-6 items-center justify-center gap-1 whitespace-nowrap border px-1.5 text-[10px] font-semibold transition-colors hover:bg-white/[0.06]"
                    style={{
                      backgroundColor: active
                        ? 'var(--color-secondary-subtle)'
                        : 'var(--color-background)',
                      borderColor: active ? 'var(--color-secondary)' : 'var(--color-border)',
                      color: active ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                    }}
                  >
                    {tag === 'favorites' && (
                      <Star
                        className="h-2.5 w-2.5"
                        fill={active ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    )}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredBuiltInPresets.length === 0 ? (
            <div
              className="border border-dashed p-4 text-center text-[11px]"
              style={{
                borderColor: 'var(--color-border)',
                color: 'var(--color-muted-foreground)',
              }}
            >
              {t('presets.noMatches')}
            </div>
          ) : (
          <div className="flex flex-col gap-2">
            {filteredBuiltInPresets.map((preset) => {
              const isActive = activePresetId === preset.id;
              const isFavorite = favoriteIds.includes(preset.id);
              const isLockedBaseline = preset.id === 'youtube-default';
              const overriddenConfig = !isLockedBaseline ? builtInOverrides[preset.id] : undefined;
              const isEdited = Boolean(overriddenConfig);
              const effectiveConfig = overriddenConfig ?? preset.config;
              const selectPreset = () => {
                if (isActive) return;
                onSelectPreset(preset.id, structuredClone(effectiveConfig));
              };
              const composerMsg = effectiveConfig.cardComposer?.regular?.elements?.message;
              const previewCardBg = isEdited
                ? composerMsg?.box?.enabled && (composerMsg.box.bgOpacity ?? 0) > 0
                  ? composerMsg.box.bgColor || preset.previewColors.card
                  : effectiveConfig.layout.containerBgColor || preset.previewColors.card
                : preset.previewColors.card;
              const previewText = isEdited
                ? composerMsg?.textColor || effectiveConfig.typography.messageColor || preset.previewColors.text
                : preset.previewColors.text;
              const previewAccent = isEdited
                ? effectiveConfig.layout.accentBorderLeftColor ||
                  effectiveConfig.roles.regular.authorColor ||
                  preset.previewColors.accent
                : preset.previewColors.accent;
              return (
                <div
                  key={preset.id}
                  data-pet-curious="preset"
                  data-pet-ledge={preset.id === 'cozy-talk' ? 'preset-espresso' : undefined}
                  onClick={selectPreset}
                  className={`group flex cursor-pointer flex-col gap-2 border p-2 transition-colors duration-150 ${
                    isActive
                      ? 'bg-[var(--color-card)]'
                      : 'bg-[var(--color-background)] border-[var(--color-border)] hover:bg-white/[0.06] hover:border-white/25'
                  }`}
                  style={
                    isActive
                      ? {
                          borderColor: previewAccent,
                          boxShadow: `0 0 0 1px ${previewAccent}`,
                        }
                      : undefined
                  }
                >
                  <div
                    className="p-2 border border-white/10"
                    style={{ backgroundColor: preset.previewColors.bg }}
                  >
                    <div
                      className="px-2 py-1 text-[11px] font-semibold flex items-center gap-1 border-l-2"
                      style={{
                        backgroundColor: previewCardBg,
                        color: previewText,
                        borderLeftColor: previewAccent,
                      }}
                    >
                      <span
                        className="inline-block h-1.5 w-1.5 shrink-0"
                        style={{ backgroundColor: previewAccent }}
                      />
                      <span className="truncate">Username : jadi gini ...</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex h-6 items-center justify-between gap-1 min-w-0">
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={(e) => {
                          e.stopPropagation();
                          selectPreset();
                        }}
                        className="inline-flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left active:!transform-none"
                      >
                        <span
                          className="text-xs font-semibold truncate"
                          style={{ color: 'var(--color-foreground)' }}
                        >
                          {t(preset.nameKey as TranslationKey)}
                        </span>
                        {isEdited && (
                          <span
                            className="shrink-0 px-1 py-0.5 font-mono-code text-[10px] font-semibold"
                            style={{
                              backgroundColor: 'var(--color-accent-subtle)',
                              color: 'var(--color-accent)',
                            }}
                          >
                            {t('presets.edited')}
                          </span>
                        )}
                      </button>

                      <div className="inline-flex items-center gap-1 shrink-0">
                        {!isLockedBaseline && isActive && onUpdateBuiltInPreset && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateBuiltInPreset(preset.id);
                            }}
                            className="inline-flex h-6 items-center justify-center gap-1 border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[10px] font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-subtle)] hover:text-[var(--color-accent)]"
                          >
                            <Save className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                            <span>{t('presets.update')}</span>
                          </button>
                        )}
                        {!isLockedBaseline && isEdited && onRestoreBuiltInPreset && (
                          <button
                            type="button"
                            title={t('presets.restore')}
                            aria-label={`${t('presets.restore')} ${t(preset.nameKey as TranslationKey)}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onRestoreBuiltInPreset(preset.id);
                            }}
                            className="inline-flex h-6 items-center justify-center gap-1 border border-[var(--color-border)] bg-[var(--color-background)] px-1.5 text-[10px] font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-subtle)] hover:text-[var(--color-accent)]"
                          >
                            <RotateCcw className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                            {!isActive && <span>{t('presets.restore')}</span>}
                          </button>
                        )}
                        <button
                          type="button"
                          aria-pressed={isFavorite}
                          aria-label={t('presets.favoriteToggle')}
                          title={t('presets.favoriteToggle')}
                          onClick={(e) => {
                            e.stopPropagation();
                            setFavoriteIds(toggleFavoritePreset(preset.id));
                          }}
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-transparent transition-colors hover:bg-white/[0.08]"
                          style={{
                            color: isFavorite ? '#FBBF24' : 'var(--color-muted-foreground)',
                          }}
                        >
                          <Star
                            className="h-3 w-3"
                            fill={isFavorite ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    <p
                      className="text-[11px] leading-snug"
                      style={{ color: 'var(--color-muted-foreground)' }}
                    >
                      {t(preset.descriptionKey as TranslationKey)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {subTab === 'saved' && (
        <div key="saved" className="flex flex-col gap-2 animate-panel-in">
          <div className="flex h-6 items-center justify-between gap-2">
            <h3
              className="text-xs font-semibold tracking-tight"
              style={{ color: 'var(--color-foreground)' }}
            >
              {t('presets.savedTitle')}
            </h3>
            {activeSaved && (
              <span
                className="text-[11px] font-semibold truncate"
                style={{ color: 'var(--color-accent)' }}
              >
                {activeSaved.name}
              </span>
            )}
            {!activePresetId && importedJsonName && (
              <span
                title={`${t('presets.importedFrom')}: ${importedJsonName}`}
                className="max-w-[160px] truncate px-1.5 py-0.5 font-mono-code text-[10px] font-semibold"
                style={{
                  backgroundColor: 'var(--color-accent-subtle)',
                  color: 'var(--color-accent)',
                }}
              >
                {t('presets.imported')}: {importedJsonName}
              </span>
            )}
          </div>

          <form onSubmit={handleSave} className="flex gap-2">
            <input
              ref={saveInputRef}
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder={t('presets.savePlaceholder')}
              className="h-8 min-w-0 flex-1 border px-2.5 text-xs"
              style={{
                backgroundColor: 'var(--color-input-bg)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            />
            <button
              type="submit"
              disabled={!presetName.trim()}
              className="h-8 shrink-0 px-3 text-[11px] font-bold transition-opacity disabled:opacity-45"
              style={{
                backgroundColor: 'var(--color-accent)',
                color: 'var(--color-on-accent)',
              }}
            >
              {t('presets.saveButton')}
            </button>
          </form>

          {onStartFromBlank && (
            <button
              type="button"
              onClick={onStartFromBlank}
              className="inline-flex h-8 w-full items-center justify-center gap-2 border border-dashed border-[var(--color-border)] bg-[var(--color-background)] px-2.5 text-[11px] font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-subtle)] hover:text-[var(--color-accent)]"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('presets.startFromBlank')}</span>
            </button>
          )}

          {(onExportAllPresets || onImportAllPresetsFile) && (
            <div className="grid grid-cols-2 gap-2">
              {onImportAllPresetsFile && (
                <>
                  <input
                    ref={importAllInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onImportAllPresetsFile(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => importAllInputRef.current?.click()}
                    className="inline-flex h-8 items-center justify-center gap-2 border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-medium text-[var(--color-foreground)] transition-colors hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t('presets.importAll')}</span>
                  </button>
                </>
              )}
              {onExportAllPresets && (
                <button
                  type="button"
                  disabled={savedPresets.length === 0}
                  onClick={onExportAllPresets}
                  className="inline-flex h-8 items-center justify-center gap-2 border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-medium text-[var(--color-foreground)] transition-colors hover:bg-white/10 disabled:opacity-40"
                >
                  <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('presets.exportAll')}</span>
                </button>
              )}
            </div>
          )}

          {savedPresets.length === 0 ? (
            <div
              className="whitespace-pre-line border border-dashed p-8 text-center text-[11px] leading-relaxed"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-muted-foreground)',
              }}
            >
              {t('presets.emptySaved')}
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {savedPresets.map((item) => {
                const isActive = activePresetId === item.id;
                const accent =
                  item.config.layout.accentBorderLeftColor || item.config.roles.owner.authorColor || '#5EEAD4';
                const cardBg = item.config.layout.containerBgColor || '#111316';
                const textColor = item.config.typography.messageColor || '#F4F4F5';
                const selectSaved = () => {
                  if (isActive) return;
                  onSelectPreset(item.id, structuredClone(item.config));
                };
                return (
                  <li
                    key={item.id}
                    onClick={selectSaved}
                    className={`flex min-w-0 cursor-pointer flex-col gap-2 border p-2 transition-colors duration-150 animate-panel-in ${
                      isActive
                        ? 'bg-[var(--color-card)]'
                        : 'bg-[var(--color-background)] border-[var(--color-border)] hover:bg-white/[0.06] hover:border-white/25'
                    }`}
                    style={
                      isActive
                        ? {
                            borderColor: accent,
                            boxShadow: `0 0 0 1px ${accent}`,
                          }
                        : undefined
                    }
                  >
                    <div
                      className="p-2 border border-white/10"
                      style={{ backgroundColor: '#0B0C0E' }}
                    >
                      <div
                        className="px-2 py-1 text-[11px] font-semibold flex items-center gap-1 border-l-2"
                        style={{
                          backgroundColor: cardBg,
                          color: textColor,
                          borderLeftColor: accent,
                        }}
                      >
                        <span
                          className="inline-block h-1.5 w-1.5 shrink-0"
                          style={{ backgroundColor: accent }}
                        />
                        <span className="truncate">Username : jadi gini ...</span>
                      </div>
                    </div>
                    <div className="flex h-6 items-center justify-between gap-1 min-w-0">
                      {editingId === item.id ? (
                        <div
                          className="flex min-w-0 flex-1 items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="text"
                            autoFocus
                            value={editingName}
                            aria-label={t('presets.rename')}
                            onFocus={(e) => e.currentTarget.select()}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setEditingName(nextVal);
                              if (activeRenameRef.current) {
                                activeRenameRef.current.draft = nextVal;
                              }
                            }}
                            onBlur={() => {
                              if (!skipBlurCommitRef.current) {
                                commitRename(item);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitRename(item);
                              } else if (e.key === 'Escape') {
                                e.preventDefault();
                                cancelRename();
                              }
                            }}
                            className="h-6 min-w-0 flex-1 border px-1.5 text-xs font-semibold outline-none focus:border-[var(--color-accent)]"
                            style={{
                              backgroundColor: 'var(--color-input-bg)',
                              borderColor: 'var(--color-border)',
                              color: 'var(--color-foreground)',
                            }}
                          />
                          <button
                            type="button"
                            aria-label={`${t('presets.saveButton')} ${item.name}`}
                            title={t('presets.saveButton')}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => commitRename(item)}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-foreground)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-subtle)] hover:text-[var(--color-accent)]"
                          >
                            <Check className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label="Cancel rename"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={cancelRename}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-transparent text-[var(--color-muted-foreground)] transition-colors hover:bg-white/10 hover:text-[var(--color-foreground)]"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            aria-pressed={isActive}
                            onClick={(e) => {
                              e.stopPropagation();
                              selectSaved();
                            }}
                            title={item.name}
                            className="inline-flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left active:!transform-none"
                          >
                            <span
                              className="text-xs font-semibold truncate"
                              style={{ color: 'var(--color-foreground)' }}
                            >
                              {item.name}
                            </span>
                            {item.source === 'imported' && (
                              <span
                                className="shrink-0 px-1 py-0.5 font-mono-code text-[10px] font-semibold"
                                style={{
                                  backgroundColor: 'var(--color-accent-subtle)',
                                  color: 'var(--color-accent)',
                                }}
                              >
                                {t('presets.imported')}
                              </span>
                            )}
                          </button>
                          <div className="inline-flex items-center gap-1 shrink-0">
                            {isActive && onUpdateSavedPreset && (
                              <button
                                type="button"
                                aria-label={`${t('presets.update')} ${item.name}`}
                                title={`${t('presets.update')} ${item.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateSavedPreset(item.id);
                                }}
                                className="inline-flex h-6 items-center gap-1 border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[10px] font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-subtle)] hover:text-[var(--color-accent)]"
                              >
                                <Save className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                <span>{t('presets.update')}</span>
                              </button>
                            )}
                            {onRenameSavedPreset && (
                              <button
                                type="button"
                                aria-label={`${t('presets.rename')} ${item.name}`}
                                title={t('presets.rename')}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startRename(item);
                                }}
                                className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-transparent text-[var(--color-muted-foreground)] transition-colors hover:border-[var(--color-border)] hover:bg-white/[0.08] hover:text-[var(--color-foreground)]"
                              >
                                <Pencil className="h-3 w-3" aria-hidden="true" />
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label={`${t('presets.delete')} ${item.name}`}
                              title={`${t('presets.delete')} ${item.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteCustomPreset(item.id);
                              }}
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-transparent text-[var(--color-destructive)] transition-colors hover:border-red-500/40 hover:bg-red-500/15"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
