import React, { useRef, useState } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { BUILT_IN_PRESETS } from '../data/presets';
import { useI18n } from '../i18n/I18nContext';
import type { TranslationKey } from '../i18n/translations';
import type { ChatThemeConfig, SavedPreset } from '../types/theme';

interface PresetGalleryProps {
  activePresetId: string | null;
  savedPresets: SavedPreset[];
  onSelectPreset: (presetId: string, config: ChatThemeConfig) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  onExportAllPresets?: () => void;
  onImportAllPresetsFile?: (file: File) => void;
}

export const PresetGallery: React.FC<PresetGalleryProps> = ({
  activePresetId,
  savedPresets,
  onSelectPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onExportAllPresets,
  onImportAllPresetsFile,
}) => {
  const { t } = useI18n();
  const [presetName, setPresetName] = useState('');
  const [subTab, setSubTab] = useState<'builtIn' | 'saved'>('builtIn');
  const importAllInputRef = useRef<HTMLInputElement | null>(null);

  const activeBuiltIn = BUILT_IN_PRESETS.find((p) => p.id === activePresetId);
  const activeSaved = savedPresets.find((p) => p.id === activePresetId);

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
          className={`inline-flex h-8 items-center justify-center gap-1.5 text-xs transition-colors duration-150 ${
            subTab === 'builtIn'
              ? 'font-semibold'
              : 'font-medium hover:bg-white/[0.06] hover:text-slate-100'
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
          className={`inline-flex h-8 items-center justify-center gap-1.5 text-xs transition-colors duration-150 ${
            subTab === 'saved'
              ? 'font-semibold'
              : 'font-medium hover:bg-white/[0.06] hover:text-slate-100'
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
          <div className="flex items-baseline justify-between gap-2">
            <h3
              className="text-xs font-semibold tracking-tight"
              style={{ color: 'var(--color-foreground)' }}
            >
              {t('presets.builtInTitle')}
            </h3>
            {activeBuiltIn && (
              <span
                className="text-[11px] font-semibold truncate"
                style={{ color: activeBuiltIn.previewColors.accent }}
              >
                {t(activeBuiltIn.nameKey as TranslationKey)}
              </span>
            )}
          </div>
          <p className="text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>
            {t('presets.builtInHint')}
          </p>

          <div className="grid grid-cols-2 gap-2">
            {BUILT_IN_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-pet-curious="preset"
                  data-pet-ledge={preset.id === 'cozy-cafe' ? 'preset-espresso' : undefined}
                  aria-pressed={isActive}
                  onClick={() => onSelectPreset(preset.id, structuredClone(preset.config))}
                  className={`group flex cursor-pointer flex-col gap-2 text-left border p-2 transition-colors duration-150 ${
                    isActive
                      ? 'bg-[var(--color-card)]'
                      : 'bg-[var(--color-background)] border-[var(--color-border)] hover:bg-white/[0.06] hover:border-white/25'
                  }`}
                  style={
                    isActive
                      ? {
                          borderColor: preset.previewColors.accent,
                          boxShadow: `0 0 0 1px ${preset.previewColors.accent}`,
                        }
                      : undefined
                  }
                >
                  <div
                    className="p-1.5 border border-white/10"
                    style={{ backgroundColor: preset.previewColors.bg }}
                  >
                    <div
                      className="px-1.5 py-1 text-[10px] font-semibold flex items-center gap-1.5 border-l-2"
                      style={{
                        backgroundColor: preset.previewColors.card,
                        color: preset.previewColors.text,
                        borderLeftColor: preset.previewColors.accent,
                      }}
                    >
                      <span
                        className="inline-block h-1.5 w-1.5 shrink-0"
                        style={{ backgroundColor: preset.previewColors.accent }}
                      />
                      <span className="truncate">Username : jadi gini ...</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold truncate" style={{ color: 'var(--color-foreground)' }}>
                      {t(preset.nameKey as TranslationKey)}
                    </span>
                    <p
                      title={t(preset.descriptionKey as TranslationKey)}
                      className="text-[10px] leading-snug line-clamp-2"
                      style={{ color: 'var(--color-muted-foreground)' }}
                    >
                      {t(preset.descriptionKey as TranslationKey)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'saved' && (
        <div key="saved" className="flex flex-col gap-2 animate-panel-in">
          <div className="flex items-baseline justify-between gap-2">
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
          </div>

          <form onSubmit={handleSave} className="flex gap-2">
            <input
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
                    className="inline-flex h-8 items-center justify-center gap-1.5 border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-medium text-[var(--color-foreground)] transition-colors hover:bg-white/10"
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
                  className="inline-flex h-8 items-center justify-center gap-1.5 border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-medium text-[var(--color-foreground)] transition-colors hover:bg-white/10 disabled:opacity-40"
                >
                  <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('presets.exportAll')}</span>
                </button>
              )}
            </div>
          )}

          {savedPresets.length === 0 ? (
            <div
              className="border border-dashed p-8 text-center text-[11px] leading-relaxed"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-muted-foreground)',
              }}
            >
              {t('presets.emptySaved')}
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-2">
              {savedPresets.map((item) => {
                const isActive = activePresetId === item.id;
                const accent =
                  item.config.layout.accentBorderLeftColor || item.config.roles.owner.authorColor || '#5EEAD4';
                const cardBg = item.config.layout.containerBgColor || '#111316';
                const textColor = item.config.typography.messageColor || '#F4F4F5';
                return (
                  <li
                    key={item.id}
                    className={`flex min-w-0 flex-col gap-2 border p-2 transition-colors duration-150 animate-panel-in ${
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
                    <button
                      type="button"
                      onClick={() => onSelectPreset(item.id, structuredClone(item.config))}
                      className="flex flex-col gap-2 text-left w-full min-w-0"
                    >
                      <div
                        className="p-1.5 border border-white/10"
                        style={{ backgroundColor: '#0B0C0E' }}
                      >
                        <div
                          className="px-1.5 py-1 text-[10px] font-semibold flex items-center gap-1.5 border-l-2"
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
                    </button>
                    <div className="flex items-center justify-between gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectPreset(item.id, structuredClone(item.config))}
                        title={item.name}
                        className="min-w-0 flex-1 text-left text-[11px] font-semibold truncate"
                        style={{ color: 'var(--color-foreground)' }}
                      >
                        {item.name}
                      </button>
                      <button
                        type="button"
                        aria-label={`${t('presets.delete')} ${item.name}`}
                        title={`${t('presets.delete')} ${item.name}`}
                        onClick={() => onDeleteCustomPreset(item.id)}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-transparent text-[var(--color-destructive)] transition-colors hover:border-red-500/40 hover:bg-red-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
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
