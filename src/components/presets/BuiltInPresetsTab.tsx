import React, { useMemo, useState } from 'react';
import { RotateCcw, Save, Search, Star, X } from 'lucide-react';
import { BUILT_IN_PRESETS } from '../../data/presets';
import { useI18n } from '../../i18n/I18nContext';
import type { TranslationKey } from '../../i18n/translations';
import type { ChatThemeConfig, PresetDefinition } from '../../types/theme';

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
  'frosted-studio': ['dark', 'compact'],
  'carbon-apex': ['dark'],
  'gilded-grimoire': ['dark'],
  'y2k-aqua': ['light'],
};

export interface BuiltInPresetsTabProps {
  activePresetId: string | null;
  importedJsonName: string | null;
  activeBuiltIn: PresetDefinition | undefined;
  builtInOverrides: Record<string, ChatThemeConfig>;
  hasAnyBuiltInOverrides: boolean;
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  onSelectPreset: (presetId: string, config: ChatThemeConfig) => void;
  onUpdateBuiltInPreset?: (id: string) => void;
  onRestoreBuiltInPreset?: (id: string) => void;
  onRestoreAllBuiltInPresets?: () => void;
  onOpenSaveAsNew: () => void;
}

export const BuiltInPresetsTab: React.FC<BuiltInPresetsTabProps> = ({
  activePresetId,
  importedJsonName,
  activeBuiltIn,
  builtInOverrides,
  hasAnyBuiltInOverrides,
  favoriteIds,
  onToggleFavorite,
  onSelectPreset,
  onUpdateBuiltInPreset,
  onRestoreBuiltInPreset,
  onRestoreAllBuiltInPresets,
  onOpenSaveAsNew,
}) => {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<PresetFilterTag>('all');
  const openSaveAsNew = onOpenSaveAsNew;
  const handleToggleFavorite = onToggleFavorite;

  const filteredBuiltInPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BUILT_IN_PRESETS.filter((preset) => {
      if (activeFilter === 'favorites' && !favoriteIds.includes(preset.id)) {
        return false;
      }
      if (
        activeFilter !== 'all' &&
        activeFilter !== 'favorites' &&
        !PRESET_TAGS[preset.id]?.includes(activeFilter)
      ) {
        return false;
      }
      if (!q) return true;
      const name = t(preset.nameKey as TranslationKey).toLowerCase();
      const desc = t(preset.descriptionKey as TranslationKey).toLowerCase();
      return name.includes(q) || desc.includes(q) || preset.id.includes(q);
    });
  }, [activeFilter, favoriteIds, searchQuery, t]);

  return (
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
              className="inline-flex h-8 flex-1 items-center justify-center gap-2 whitespace-nowrap border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-subtle)] hover:text-[var(--color-accent)]"
            >
              <Save className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('presets.saveAsNew')}</span>
            </button>
            {hasAnyBuiltInOverrides && onRestoreAllBuiltInPresets && (
              <button
                type="button"
                onClick={onRestoreAllBuiltInPresets}
                className="inline-flex h-8 flex-1 items-center justify-center gap-2 whitespace-nowrap border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-[11px] font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-subtle)] hover:text-[var(--color-accent)]"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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
              className="border border-dashed p-8 text-center text-[11px]"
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
                            handleToggleFavorite(preset.id);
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
  );
};
