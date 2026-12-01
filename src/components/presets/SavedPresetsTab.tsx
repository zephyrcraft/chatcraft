import React, { useEffect, useRef, useState } from 'react';
import { Check, Download, Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import type { ChatThemeConfig, SavedPreset } from '../../types/theme';

export interface SavedPresetsTabProps {
  activePresetId: string | null;
  importedJsonName: string | null;
  activeSaved: SavedPreset | undefined;
  savedPresets: SavedPreset[];
  presetName: string;
  onPresetNameChange: (name: string) => void;
  saveInputRef: React.RefObject<HTMLInputElement | null>;
  onSaveSubmit: (e: React.FormEvent) => void;
  onSelectPreset: (presetId: string, config: ChatThemeConfig) => void;
  onUpdateSavedPreset?: (id: string) => void;
  onRenameSavedPreset?: (id: string, name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  onExportAllPresets?: () => void;
  onImportAllPresetsFile?: (file: File) => void;
  onStartFromBlank?: () => void;
}

export const SavedPresetsTab: React.FC<SavedPresetsTabProps> = ({
  activePresetId,
  importedJsonName,
  activeSaved,
  savedPresets,
  presetName,
  onPresetNameChange,
  saveInputRef,
  onSaveSubmit,
  onSelectPreset,
  onUpdateSavedPreset,
  onRenameSavedPreset,
  onDeleteCustomPreset,
  onExportAllPresets,
  onImportAllPresetsFile,
  onStartFromBlank,
}) => {
  const { t } = useI18n();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const importAllInputRef = useRef<HTMLInputElement | null>(null);
  const skipBlurCommitRef = useRef(false);
  const activeRenameRef = useRef<{ id: string; originalName: string; draft: string } | null>(null);
  const onRenameRef = useRef(onRenameSavedPreset);
  onRenameRef.current = onRenameSavedPreset;

  const setPresetName = onPresetNameChange;
  const handleSave = onSaveSubmit;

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

  return (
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
  );
};
