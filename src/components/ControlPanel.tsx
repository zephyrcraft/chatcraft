import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bot,
  Code2,
  Download,
  Eye,
  EyeOff,
  Gift,
  Layers,
  LayoutTemplate,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Sparkles,
  Type,
  Upload,
  UserCircle2,
  Users,
} from 'lucide-react';
import { DEFAULT_THEME_CONFIG } from '../data/presets';
import {
  clearComposerOverridesForTab,
  hasComposerOverridesForTab,
  syncComposerWithAvatarMetaPatch,
  syncComposerWithEventPatch,
  syncComposerWithLayoutPatch,
  syncComposerWithRolePatch,
  syncComposerWithTypographyPatch,
  type ComposerSyncTabId,
} from '../engine/css/cardComposer';
import { useI18n } from '../i18n/I18nContext';
import type { TranslationKey } from '../i18n/translations';
import type { ExtractedPalette } from '../lib/paletteExtractor';
import type {
  CardComposerElementId,
  ChatThemeConfig,
  PreviewMessageKind,
  RoleStyleConfig,
  SavedPreset,
  SpecialEventConfig,
} from '../types/theme';
import { PresetGallery } from './PresetGallery';
import { AnimationTab } from './tabs/AnimationTab';
import { AvatarMetaTab } from './tabs/AvatarMetaTab';
import { CustomCssTab } from './tabs/CustomCssTab';
import { EventsTab } from './tabs/EventsTab';
import { LayoutTab } from './tabs/LayoutTab';
import { RolesTab } from './tabs/RolesTab';
import { TypographyTab } from './tabs/TypographyTab';

const ComponentTab = React.lazy(() =>
  import('./tabs/ComponentTab').then((m) => ({ default: m.ComponentTab }))
);

export type ControlTabId =
  | 'presets'
  | 'layout'
  | 'component'
  | 'typography'
  | 'avatarMeta'
  | 'roles'
  | 'events'
  | 'animation'
  | 'customCss';

type TabId = ControlTabId;

interface ControlPanelProps {
  config: ChatThemeConfig;
  baselineConfig?: ChatThemeConfig;
  activePresetId?: string | null;
  importedJsonName?: string | null;
  navigateTabSignal?: { tab: ControlTabId; nonce: number } | null;
  savePresetSignal?: number;
  savedPresets?: SavedPreset[];
  builtInOverrides?: Record<string, ChatThemeConfig>;
  onChange: (next: ChatThemeConfig) => void;
  onSelectPreset: (presetId: string, config: ChatThemeConfig) => void;
  onSaveCustomPreset: (name: string) => void;
  onUpdateSavedPreset?: (id: string) => void;
  onRenameSavedPreset?: (id: string, name: string) => void;
  onUpdateBuiltInPreset?: (id: string) => void;
  onRestoreBuiltInPreset?: (id: string) => void;
  onRestoreAllBuiltInPresets?: () => void;
  onDeleteCustomPreset: (id: string) => void;
  onImportJsonFile?: (file: File) => void;
  onExportJson?: () => void;
  onExportAllPresets?: () => void;
  onImportAllPresetsFile?: (file: File) => void;
  onPaletteMatched?: (ok: boolean) => void;
  onOpenAiTheme?: () => void;
  onOpenImportExport?: () => void;
  onOpenDonate?: () => void;
  petHidden?: boolean;
  onTogglePet?: () => void;
  onTestAnimation?: () => void;
  onTestExitAnimation?: () => void;
  onTestSuperChatTiers?: () => void;
  onOpenCommandPalette?: () => void;
  composerActiveCard?: PreviewMessageKind;
  composerSelectedEl?: CardComposerElementId | null;
  onComposerSelectCard?: (card: PreviewMessageKind) => void;
  onComposerSelectEl?: (el: CardComposerElementId | null) => void;
  onActiveTabChange?: (tab: ControlTabId) => void;
}

const TABS: Array<{ id: TabId; labelKey: TranslationKey; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'presets', labelKey: 'tab.presets', icon: Palette },
  { id: 'layout', labelKey: 'tab.layout', icon: LayoutTemplate },
  { id: 'typography', labelKey: 'tab.typography', icon: Type },
  { id: 'avatarMeta', labelKey: 'tab.avatarMeta', icon: UserCircle2 },
  { id: 'roles', labelKey: 'tab.roles', icon: Users },
  { id: 'events', labelKey: 'tab.events', icon: Gift },
  { id: 'component', labelKey: 'tab.component', icon: Layers },
  { id: 'animation', labelKey: 'tab.animation', icon: Sparkles },
  { id: 'customCss', labelKey: 'tab.customCss', icon: Code2 },
];

export const ControlPanel: React.FC<ControlPanelProps> = ({
  config,
  baselineConfig = DEFAULT_THEME_CONFIG,
  activePresetId,
  importedJsonName,
  navigateTabSignal,
  savePresetSignal = 0,
  savedPresets,
  builtInOverrides,
  onChange,
  onSelectPreset,
  onSaveCustomPreset,
  onUpdateSavedPreset,
  onRenameSavedPreset,
  onUpdateBuiltInPreset,
  onRestoreBuiltInPreset,
  onRestoreAllBuiltInPresets,
  onDeleteCustomPreset,
  onImportJsonFile,
  onExportJson,
  onExportAllPresets,
  onImportAllPresetsFile,
  onPaletteMatched,
  onOpenAiTheme,
  onOpenImportExport,
  onOpenDonate,
  petHidden = false,
  onTogglePet,
  onTestAnimation,
  onTestExitAnimation,
  onTestSuperChatTiers,
  onOpenCommandPalette,
  composerActiveCard = 'regular',
  composerSelectedEl = null,
  onComposerSelectCard,
  onComposerSelectEl,
  onActiveTabChange,
}) => {
  const { locale, t } = useI18n();
  const [activeTab, setActiveTab] = useState<TabId>('presets');
  const [animSubTab, setAnimSubTab] = useState<'entrance' | 'exit'>('entrance');
  const [collapsed, setCollapsed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    onActiveTabChange?.(activeTab);
  }, [activeTab, onActiveTabChange]);

  useEffect(() => {
    if (!navigateTabSignal) return;
    setActiveTab(navigateTabSignal.tab);
    setCollapsed(false);
  }, [navigateTabSignal]);

  useEffect(() => {
    if (!savePresetSignal) return;
    setActiveTab('presets');
    setCollapsed(false);
  }, [savePresetSignal]);

  const modifiedTabs = useMemo<Record<TabId, boolean>>(
    () => ({
      presets: false,
      layout: JSON.stringify(config.layout) !== JSON.stringify(baselineConfig.layout),
      component:
        JSON.stringify(config.cardComposer ?? null) !==
        JSON.stringify(baselineConfig.cardComposer ?? null),
      typography: JSON.stringify(config.typography) !== JSON.stringify(baselineConfig.typography),
      avatarMeta:
        JSON.stringify(config.avatarAndMeta) !== JSON.stringify(baselineConfig.avatarAndMeta),
      roles: JSON.stringify(config.roles) !== JSON.stringify(baselineConfig.roles),
      events: JSON.stringify(config.events) !== JSON.stringify(baselineConfig.events),
      animation: JSON.stringify(config.animation) !== JSON.stringify(baselineConfig.animation),
      customCss: config.customCss !== baselineConfig.customCss,
    }),
    [config, baselineConfig]
  );

  const handleResetActiveTab = () => {
    switch (activeTab) {
      case 'layout':
        onChange({ ...config, layout: structuredClone(baselineConfig.layout) });
        break;
      case 'component':
        onChange({
          ...config,
          cardComposer: baselineConfig.cardComposer
            ? structuredClone(baselineConfig.cardComposer)
            : undefined,
        });
        break;
      case 'typography':
        onChange({ ...config, typography: structuredClone(baselineConfig.typography) });
        break;
      case 'avatarMeta':
        onChange({ ...config, avatarAndMeta: structuredClone(baselineConfig.avatarAndMeta) });
        break;
      case 'roles':
        onChange({ ...config, roles: structuredClone(baselineConfig.roles) });
        break;
      case 'events':
        onChange({ ...config, events: structuredClone(baselineConfig.events) });
        break;
      case 'animation':
        onChange({ ...config, animation: structuredClone(baselineConfig.animation) });
        break;
      case 'customCss':
        onChange({ ...config, customCss: baselineConfig.customCss });
        break;
      default:
        break;
    }
  };

  const handlePaletteExtracted = (palette: ExtractedPalette) => {
    const layoutPatch: Partial<ChatThemeConfig['layout']> = {
      containerBgColor: palette.cardBg,
      containerBgOpacity: Math.max(88, config.layout.containerBgOpacity),
      useGradientBg: false,
      paletteCycleEnabled: false,
      borderWidth: Math.max(1, config.layout.borderWidth),
      borderColor: palette.borderColor,
      accentBorderLeftWidth: Math.max(3, config.layout.accentBorderLeftWidth),
      accentBorderLeftColor: palette.accentColor,
      accentBorderRightColor: palette.accentColor,
      shadowColor: palette.accentColor,
    };
    onChange({
      ...config,
      layout: {
        ...config.layout,
        ...layoutPatch,
      },
      typography: {
        ...config.typography,
        messageColor: palette.textColor,
      },
      roles: {
        ...config.roles,
        regular: {
          ...config.roles.regular,
          authorColor: palette.accentColor,
          useCardHighlight: false,
        },
        member: {
          ...config.roles.member,
          authorColor: palette.accentColor,
          pillBgColor: palette.borderColor,
          useCardHighlight: false,
        },
      },
      cardComposer: syncComposerWithLayoutPatch(config.cardComposer, layoutPatch),
    });
    onPaletteMatched?.(true);
  };

  const updateRole = (
    roleKey: keyof ChatThemeConfig['roles'],
    patch: Partial<RoleStyleConfig>
  ) =>
    onChange({
      ...config,
      roles: {
        ...config.roles,
        [roleKey]: { ...config.roles[roleKey], ...patch },
      },
      cardComposer: syncComposerWithRolePatch(config.cardComposer, roleKey, patch),
    });

  const updateEvent = (
    eventKey: keyof ChatThemeConfig['events'],
    patch: Partial<SpecialEventConfig>
  ) =>
    onChange({
      ...config,
      events: {
        ...config.events,
        [eventKey]: { ...config.events[eventKey], ...patch },
      },
      cardComposer: syncComposerWithEventPatch(config.cardComposer, eventKey, patch),
    });

  const isSyncableTab = (tab: TabId): tab is ComposerSyncTabId =>
    tab === 'layout' ||
    tab === 'typography' ||
    tab === 'avatarMeta' ||
    tab === 'roles' ||
    tab === 'events';

  const activeTabHasComposerOverride =
    isSyncableTab(activeTab) && hasComposerOverridesForTab(config.cardComposer, activeTab);

  return (
    <aside
      data-tour="control-panel"
      className="flex flex-col sm:flex-row h-full border-b md:border-b-0 md:border-r overflow-hidden"
      style={{
        backgroundColor: 'var(--color-card)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div
        className={`flex sm:flex-col border-b sm:border-b-0 shrink-0 transition-[width] duration-200 ease-out ${
          collapsed
            ? 'sm:w-14 overflow-x-auto no-scrollbar sm:overflow-hidden'
            : 'sm:border-r sm:w-[160px] overflow-x-auto no-scrollbar sm:overflow-hidden'
        }`}
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div
          className={`hidden sm:flex items-center shrink-0 ${
            collapsed
              ? 'justify-center p-3 sm:h-14 sm:w-full sm:border-b'
              : 'justify-between p-3 sm:h-14 sm:border-b'
          }`}
          style={{ borderColor: 'var(--color-border)' }}
        >
          {!collapsed && (
            <span
              className="hidden sm:inline text-xs font-semibold"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              Menu
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? t('controls.expand') : t('controls.collapse')}
            title={collapsed ? t('controls.expand') : t('controls.collapse')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)] transition-colors hover:bg-white/10 hover:text-[var(--color-foreground)]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <div
          className={`flex sm:flex-col flex-1 items-center sm:items-stretch gap-2 p-3 sm:overflow-y-auto no-scrollbar ${
            collapsed ? 'sm:items-center' : ''
          }`}
        >
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label={t('cmd.buttonLabel')}
              title={`${t('cmd.buttonLabel')} (Ctrl+K)`}
              className={`inline-flex h-8 shrink-0 items-center border transition-colors hover:bg-white/[0.07] hover:border-white/25 ${
                collapsed ? 'w-8 justify-center px-0' : 'justify-between gap-2 px-2.5 text-left'
              }`}
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-muted-foreground)',
              }}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate text-xs font-medium">{t('cmd.buttonLabel')}</span>}
              </span>
              {!collapsed && (
                <kbd
                  className="hidden sm:inline-flex font-mono-code text-[10px] shrink-0"
                  style={{ color: 'var(--color-muted-foreground)' }}
                >
                  Ctrl+K
                </kbd>
              )}
            </button>
          )}
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label="Customization categories"
            onKeyDown={(e) => {
              if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') {
                return;
              }
              const idx = TABS.findIndex((tab) => tab.id === activeTab);
              if (idx < 0) return;
              const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
              const next = TABS[(idx + dir + TABS.length) % TABS.length];
              e.preventDefault();
              setActiveTab(next.id);
              if (collapsed) setCollapsed(false);
              document.getElementById(`tab-${next.id}`)?.focus();
            }}
            className={`flex sm:flex-col gap-2 ${collapsed ? 'items-center' : ''}`}
          >
            {TABS.map(({ id, labelKey, icon: Icon }) => {
              const selected = activeTab === id;
              const isModified = modifiedTabs[id];
              const label = t(labelKey);
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`tab-${id}`}
                  aria-selected={selected}
                  aria-controls={`panel-${id}`}
                  aria-label={collapsed ? label : undefined}
                  title={collapsed ? label : undefined}
                  onClick={() => {
                    setActiveTab(id);
                    if (collapsed) setCollapsed(false);
                  }}
                  className={`relative inline-flex h-8 items-center whitespace-nowrap text-xs font-medium transition-colors duration-150 ${
                    collapsed ? 'w-8 justify-center px-0' : 'gap-2 px-2.5 text-left'
                  } ${
                    selected
                      ? `font-semibold${!collapsed ? ' border-b-2 sm:border-b-0 sm:border-l-2' : ''}`
                      : 'hover:bg-white/[0.07] hover:text-[var(--color-foreground)]'
                  }`}
                  style={{
                    backgroundColor: selected ? 'var(--color-secondary-subtle)' : undefined,
                    color: selected ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                    borderColor: !collapsed && selected ? 'var(--color-secondary)' : undefined,
                  }}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="flex-1 truncate">{label}</span>}
                  {isModified && (
                    <span
                      className={`animate-pop-in ${
                        collapsed
                          ? 'absolute top-1.5 right-1.5 h-1.5 w-1.5'
                          : 'inline-block h-1.5 w-1.5 shrink-0'
                      }`}
                      style={{
                        borderRadius: '9999px',
                        backgroundColor: 'var(--color-accent)',
                      }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {onOpenAiTheme && (
            <div className={`flex sm:flex-col gap-2 ${collapsed ? 'items-center' : ''}`}>
              <button
                type="button"
                aria-label={collapsed ? t('presets.aiThemeBtn') : undefined}
                title={t('presets.aiThemeHint')}
                onClick={onOpenAiTheme}
                className={`inline-flex h-8 items-center whitespace-nowrap text-xs font-medium transition-colors duration-150 hover:bg-white/[0.07] hover:text-[var(--color-foreground)] ${
                  collapsed ? 'w-8 justify-center px-0' : 'gap-2 px-2.5 text-left'
                }`}
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                <Bot className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="flex-1 truncate">{t('presets.aiThemeBtn')}</span>}
              </button>
            </div>
          )}

          {(onOpenImportExport || onImportJsonFile || onExportJson || onTogglePet) && (
            <>
              <div
                data-pet-ledge="sidebar-divider"
                className="hidden sm:block -mx-3 my-1 h-px w-[calc(100%+1.5rem)] self-stretch shrink-0"
                style={{ backgroundColor: 'var(--color-border)' }}
              />
              <div className={`flex sm:flex-col gap-2 ${collapsed ? 'items-center' : ''}`}>
                {onOpenImportExport ? (
                  <button
                    type="button"
                    aria-label={collapsed ? t('io.button') : undefined}
                    title={collapsed ? t('io.button') : undefined}
                    onClick={onOpenImportExport}
                    className={`inline-flex h-8 items-center whitespace-nowrap text-xs font-medium transition-colors duration-150 hover:bg-white/[0.07] hover:text-[var(--color-foreground)] ${
                      collapsed ? 'w-8 justify-center px-0' : 'gap-2 px-2.5 text-left'
                    }`}
                    style={{ color: 'var(--color-muted-foreground)' }}
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {!collapsed && <span className="flex-1 truncate">{t('io.button')}</span>}
                  </button>
                ) : (
                  <>
                    {onImportJsonFile && (
                      <>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="application/json,.json"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) onImportJsonFile(file);
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          aria-label={collapsed ? t('header.importJson') : undefined}
                          title={collapsed ? t('header.importJson') : undefined}
                          onClick={() => fileInputRef.current?.click()}
                          className={`inline-flex h-8 items-center whitespace-nowrap text-xs font-medium transition-colors duration-150 hover:bg-white/[0.07] hover:text-[var(--color-foreground)] ${
                            collapsed ? 'w-8 justify-center px-0' : 'gap-2 px-2.5 text-left'
                          }`}
                          style={{ color: 'var(--color-muted-foreground)' }}
                        >
                          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {!collapsed && <span>{t('header.importJson')}</span>}
                        </button>
                      </>
                    )}
                    {onExportJson && (
                      <button
                        type="button"
                        aria-label={collapsed ? t('header.exportJson') : undefined}
                        title={collapsed ? t('header.exportJson') : undefined}
                        onClick={onExportJson}
                        className={`inline-flex h-8 items-center whitespace-nowrap text-xs font-medium transition-colors duration-150 hover:bg-white/[0.07] hover:text-[var(--color-foreground)] ${
                          collapsed ? 'w-8 justify-center px-0' : 'gap-2 px-2.5 text-left'
                        }`}
                        style={{ color: 'var(--color-muted-foreground)' }}
                      >
                        <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {!collapsed && <span>{t('header.exportJson')}</span>}
                      </button>
                    )}
                  </>
                )}
                {onTogglePet && (
                  <button
                    type="button"
                    onClick={onTogglePet}
                    aria-pressed={!petHidden}
                    aria-label={
                      petHidden
                        ? locale === 'id'
                          ? 'Panggil Onyx'
                          : 'Summon Onyx'
                        : locale === 'id'
                          ? 'Sembunyikan Onyx'
                          : 'Hide Onyx'
                    }
                    title={
                      petHidden
                        ? locale === 'id'
                          ? 'Panggil Onyx'
                          : 'Summon Onyx'
                        : locale === 'id'
                          ? 'Sembunyikan Onyx'
                          : 'Hide Onyx'
                    }
                    className={`inline-flex h-8 items-center whitespace-nowrap text-xs font-medium transition-colors duration-150 hover:bg-white/[0.07] hover:text-[var(--color-foreground)] ${
                      collapsed ? 'w-8 justify-center px-0' : 'gap-2 px-2.5 text-left'
                    }`}
                    style={{
                      color: petHidden ? 'var(--color-muted-foreground)' : 'var(--color-foreground)',
                    }}
                  >
                    {petHidden ? (
                      <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {!collapsed && <span>Onyx</span>}
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {onOpenDonate && (
          <div
            data-pet-bed="true"
            data-pet-ledge="pet-bed"
            className={`flex items-center shrink-0 py-3 pr-3 pl-0 sm:p-3 sm:h-14 sm:border-t ${
              collapsed ? 'justify-center sm:w-full' : ''
            }`}
            style={{ borderColor: 'var(--color-border)' }}
          >
            <button
              type="button"
              onClick={onOpenDonate}
              aria-label={collapsed ? t('donate.trigger') : undefined}
              title={t('donate.trigger')}
              className={`inline-flex h-8 items-center justify-center whitespace-nowrap border border-dashed text-[11px] font-bold transition-colors duration-150 hover:bg-red-500/15 ${
                collapsed ? 'w-8 px-0' : 'w-full gap-2 px-2.5 text-left'
              }`}
              style={{
                borderColor: 'var(--color-destructive)',
                color: 'var(--color-destructive)',
              }}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {!collapsed && <span>{t('donate.trigger')}</span>}
            </button>
          </div>
        )}
      </div>

      <div
        aria-hidden={collapsed}
        className={`min-w-0 flex flex-col overflow-hidden transition-[width,opacity] duration-200 ease-out ${
          collapsed
            ? 'w-0 opacity-0 pointer-events-none'
            : 'flex-1 md:flex-none md:w-[300px] lg:w-[340px] xl:w-[400px] opacity-100'
        }`}
      >
        {!collapsed && (
          <div
            role="tabpanel"
            id={`panel-${activeTab}`}
            aria-labelledby={`tab-${activeTab}`}
            className={`w-full md:w-[300px] lg:w-[340px] xl:w-[400px] flex-1 min-h-0 flex flex-col animate-panel-in ${
              activeTab === 'customCss' ? 'h-full overflow-hidden' : 'md:overflow-y-auto no-scrollbar'
            }`}
          >
            <div
              key={activeTab}
              className={`flex flex-col gap-3 p-3 animate-panel-in ${
                activeTab === 'customCss' ? 'flex-1 min-h-0' : ''
              }`}
            >
              {activeTab !== 'presets' && modifiedTabs[activeTab] && (
                <div
                  className="animate-panel-in flex items-center justify-between gap-2 border px-3 py-3 shrink-0"
                  style={{
                    backgroundColor: 'var(--color-background)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  <span className="flex items-center gap-1 text-[11px] font-medium" style={{ color: 'var(--color-muted-foreground)' }}>
                    <span
                      className="inline-block h-1.5 w-1.5 shrink-0"
                      style={{ borderRadius: '9999px', backgroundColor: 'var(--color-accent)' }}
                      aria-hidden="true"
                    />
                    <span>{t('controls.modified')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleResetActiveTab}
                    className="inline-flex h-6 items-center gap-1 border border-[var(--color-border)] bg-[var(--color-card)] px-2 text-[11px] font-semibold transition-colors hover:bg-white/10"
                    style={{ color: 'var(--color-foreground)' }}
                  >
                    <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{t('controls.resetTab')}</span>
                  </button>
                </div>
              )}

              {activeTabHasComposerOverride && isSyncableTab(activeTab) && (() => {
                const overrideCopy: Record<
                  ComposerSyncTabId,
                  { notice: TranslationKey; action: TranslationKey }
                > = {
                  layout: {
                    notice: 'composer.overrideLayout',
                    action: 'composer.overrideLayoutAction',
                  },
                  typography: {
                    notice: 'composer.overrideTypography',
                    action: 'composer.overrideTypographyAction',
                  },
                  avatarMeta: {
                    notice: 'composer.overrideAvatarMeta',
                    action: 'composer.overrideAvatarMetaAction',
                  },
                  roles: {
                    notice: 'composer.overrideRoles',
                    action: 'composer.overrideRolesAction',
                  },
                  events: {
                    notice: 'composer.overrideEvents',
                    action: 'composer.overrideEventsAction',
                  },
                };
                const copy = overrideCopy[activeTab];
                return (
                  <div
                    className="animate-panel-in flex items-center justify-between gap-2 border p-3 shrink-0"
                    style={{
                      backgroundColor: 'var(--color-accent-subtle)',
                      borderColor: 'var(--color-accent)',
                    }}
                  >
                    <span
                      className="flex min-w-0 items-center gap-1 text-[11px] font-medium leading-snug"
                      style={{ color: 'var(--color-accent)' }}
                    >
                      <span
                        className="inline-block h-1.5 w-1.5 shrink-0"
                        style={{ borderRadius: '9999px', backgroundColor: 'var(--color-accent)' }}
                        aria-hidden="true"
                      />
                      <span>{t(copy.notice)}</span>
                    </span>
                    <button
                      type="button"
                      title={t('composer.overrideSafeHint')}
                      onClick={() =>
                        onChange({
                          ...config,
                          cardComposer: clearComposerOverridesForTab(config.cardComposer, activeTab),
                        })
                      }
                      className="inline-flex h-6 shrink-0 items-center whitespace-nowrap border px-2 text-[11px] font-semibold transition-colors hover:bg-white/10"
                      style={{
                        backgroundColor: 'var(--color-card)',
                        borderColor: 'var(--color-accent)',
                        color: 'var(--color-accent)',
                      }}
                    >
                      {t(copy.action)}
                    </button>
                  </div>
                );
              })()}

              {activeTab === 'presets' && (
                <PresetGallery
                  activePresetId={activePresetId}
                  importedJsonName={importedJsonName}
                  savedPresets={savedPresets}
                  builtInOverrides={builtInOverrides}
                  onSelectPreset={onSelectPreset}
                  onSaveCustomPreset={onSaveCustomPreset}
                  onUpdateSavedPreset={onUpdateSavedPreset}
                  onRenameSavedPreset={onRenameSavedPreset}
                  onUpdateBuiltInPreset={onUpdateBuiltInPreset}
                  onRestoreBuiltInPreset={onRestoreBuiltInPreset}
                  onRestoreAllBuiltInPresets={onRestoreAllBuiltInPresets}
                  onDeleteCustomPreset={onDeleteCustomPreset}
                  onExportAllPresets={onExportAllPresets}
                  onImportAllPresetsFile={onImportAllPresetsFile}
                  focusSaveSignal={savePresetSignal}
                  onStartFromBlank={() => {
                    onSelectPreset('youtube-default', structuredClone(DEFAULT_THEME_CONFIG));
                    setActiveTab('layout');
                  }}
                  onPaletteExtracted={handlePaletteExtracted}
                  onPaletteError={() => onPaletteMatched?.(false)}
                />
              )}

              {activeTab === 'layout' && (
                <LayoutTab
                  layout={config.layout}
                  onChangeLayout={(patch) =>
                    onChange({
                      ...config,
                      layout: { ...config.layout, ...patch },
                      cardComposer: syncComposerWithLayoutPatch(config.cardComposer, patch),
                    })
                  }
                  onPaletteExtracted={handlePaletteExtracted}
                  onPaletteError={() => onPaletteMatched?.(false)}
                />
              )}

              {activeTab === 'component' && (
                <React.Suspense
                  fallback={
                    <div
                      className="flex h-32 items-center justify-center font-mono-code text-[11px] font-medium tracking-tight animate-pulse"
                      style={{ color: 'var(--color-muted-foreground)' }}
                    >
                      {t('loading.component')}
                    </div>
                  }
                >
                  <ComponentTab
                    config={config}
                    activeCard={composerActiveCard}
                    selectedEl={composerSelectedEl}
                    onSelectCard={(card) => onComposerSelectCard?.(card)}
                    onSelectEl={(el) => onComposerSelectEl?.(el)}
                    onCardComposerChange={(nextComposer) =>
                      onChange({
                        ...config,
                        cardComposer: nextComposer,
                      })
                    }
                  />
                </React.Suspense>
              )}

              {activeTab === 'typography' && (
                <TypographyTab
                  typography={config.typography}
                  cardBgColor={config.layout.containerBgColor}
                  onChangeTypography={(patch) =>
                    onChange({
                      ...config,
                      typography: { ...config.typography, ...patch },
                      cardComposer: syncComposerWithTypographyPatch(config.cardComposer, patch),
                    })
                  }
                />
              )}

              {activeTab === 'avatarMeta' && (
                <AvatarMetaTab
                  avatarAndMeta={config.avatarAndMeta}
                  cardBgColor={config.layout.containerBgColor}
                  onChangeMeta={(patch) =>
                    onChange({
                      ...config,
                      avatarAndMeta: { ...config.avatarAndMeta, ...patch },
                      cardComposer: syncComposerWithAvatarMetaPatch(config.cardComposer, patch),
                    })
                  }
                />
              )}

              {activeTab === 'roles' && (
                <RolesTab
                  roles={config.roles}
                  cardBgColor={config.layout.containerBgColor}
                  onUpdateRole={updateRole}
                />
              )}

              {activeTab === 'events' && (
                <EventsTab
                  events={config.events}
                  onUpdateEvent={updateEvent}
                  onTestSuperChatTiers={onTestSuperChatTiers}
                />
              )}

              {activeTab === 'animation' && (
                <AnimationTab
                  animation={config.animation}
                  subTab={animSubTab}
                  onSubTabChange={setAnimSubTab}
                  onChangeAnimation={(patch) =>
                    onChange({ ...config, animation: { ...config.animation, ...patch } })
                  }
                  onTestAnimation={onTestAnimation}
                  onTestExitAnimation={onTestExitAnimation}
                />
              )}

              {activeTab === 'customCss' && (
                <CustomCssTab
                  value={config.customCss}
                  onChange={(nextCss) => onChange({ ...config, customCss: nextCss })}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
