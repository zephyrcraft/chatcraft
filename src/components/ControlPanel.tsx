import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Ban,
  Cloud,
  Code2,
  Contrast,
  Download,
  FlipVertical2,
  Gift,
  Globe,
  ImagePlus,
  LayoutTemplate,
  Monitor,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Upload,
  UserCircle2,
  Users,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DEFAULT_THEME_CONFIG } from '../data/presets';
import { resolveCornerRadii } from '../engine/cssGenerator';
import { useI18n } from '../i18n/I18nContext';
import type { TranslationKey } from '../i18n/translations';
import { compressImageFileToDataUrl, estimateDataUrlKb, sanitizeCssImageUrl } from '../lib/imageCodec';
import { extractPaletteFromImage } from '../lib/paletteExtractor';
import type {
  ChatThemeConfig,
  RoleStyleConfig,
  SavedPreset,
  SpecialEventConfig,
} from '../types/theme';
import {
  CardSelectControl,
  ColorControl,
  SectionCard,
  SegmentedControl,
  SliderControl,
  ToggleControl,
} from './controls/ControlPrimitives';
import { FontPickerControl } from './controls/FontPickerControl';
import { PresetGallery } from './PresetGallery';

export type ControlTabId =
  | 'presets'
  | 'layout'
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
  activePresetId: string | null;
  navigateTabSignal?: { tab: ControlTabId; nonce: number } | null;
  savedPresets: SavedPreset[];
  onChange: (next: ChatThemeConfig) => void;
  onSelectPreset: (presetId: string, config: ChatThemeConfig) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  onImportJsonFile?: (file: File) => void;
  onExportJson?: () => void;
  onExportAllPresets?: () => void;
  onImportAllPresetsFile?: (file: File) => void;
  onPaletteMatched?: (ok: boolean) => void;
  onOpenDonate?: () => void;
  onTestAnimation?: () => void;
  onTestExitAnimation?: () => void;
  onTestSuperChatTiers?: () => void;
}

const TABS: Array<{ id: TabId; labelKey: TranslationKey; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'presets', labelKey: 'tab.presets', icon: Palette },
  { id: 'layout', labelKey: 'tab.layout', icon: LayoutTemplate },
  { id: 'typography', labelKey: 'tab.typography', icon: Type },
  { id: 'avatarMeta', labelKey: 'tab.avatarMeta', icon: UserCircle2 },
  { id: 'roles', labelKey: 'tab.roles', icon: Users },
  { id: 'events', labelKey: 'tab.events', icon: Gift },
  { id: 'animation', labelKey: 'tab.animation', icon: Sparkles },
  { id: 'customCss', labelKey: 'tab.customCss', icon: Code2 },
];

export const ControlPanel: React.FC<ControlPanelProps> = ({
  config,
  baselineConfig = DEFAULT_THEME_CONFIG,
  activePresetId,
  navigateTabSignal,
  savedPresets,
  onChange,
  onSelectPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onImportJsonFile,
  onExportJson,
  onExportAllPresets,
  onImportAllPresetsFile,
  onPaletteMatched,
  onOpenDonate,
  onTestAnimation,
  onTestExitAnimation,
  onTestSuperChatTiers,
}) => {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<TabId>('presets');
  const [animSubTab, setAnimSubTab] = useState<'entrance' | 'exit'>('entrance');
  const [advancedCornersOpen, setAdvancedCornersOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!navigateTabSignal) return;
    setActiveTab(navigateTabSignal.tab);
    setCollapsed(false);
  }, [navigateTabSignal]);
  const [cardImageError, setCardImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cardImageInputRef = useRef<HTMLInputElement | null>(null);

  const modifiedTabs = useMemo<Record<TabId, boolean>>(
    () => ({
      presets: false,
      layout: JSON.stringify(config.layout) !== JSON.stringify(baselineConfig.layout),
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

  const handleCardImageUpload = async (file: File) => {
    setCardImageError(null);
    const result = await compressImageFileToDataUrl(file);
    if (!result.ok) {
      setCardImageError(t('layout.cardImageError'));
      return;
    }
    onChange({
      ...config,
      layout: {
        ...config.layout,
        cardImageEnabled: true,
        cardImageUrl: result.dataUrl,
      },
    });
  };

  const safeCardImageUrl = sanitizeCssImageUrl(config.layout.cardImageUrl);

  const handleMatchColorsFromImage = async () => {
    const src = safeCardImageUrl;
    if (!src) return;
    const palette = await extractPaletteFromImage(src);
    if (!palette) {
      onPaletteMatched?.(false);
      return;
    }
    onChange({
      ...config,
      layout: {
        ...config.layout,
        containerBgColor: palette.cardBg,
        borderColor: palette.borderColor,
        accentBorderLeftColor: palette.accentColor,
        accentBorderRightColor: palette.accentColor,
      },
      typography: {
        ...config.typography,
        messageColor: palette.textColor,
      },
    });
    onPaletteMatched?.(true);
  };

  const updateLayout = <K extends keyof ChatThemeConfig['layout']>(
    key: K,
    value: ChatThemeConfig['layout'][K]
  ) => onChange({ ...config, layout: { ...config.layout, [key]: value } });

  const updateTypography = <K extends keyof ChatThemeConfig['typography']>(
    key: K,
    value: ChatThemeConfig['typography'][K]
  ) => onChange({ ...config, typography: { ...config.typography, [key]: value } });

  const updateMeta = <K extends keyof ChatThemeConfig['avatarAndMeta']>(
    key: K,
    value: ChatThemeConfig['avatarAndMeta'][K]
  ) => onChange({ ...config, avatarAndMeta: { ...config.avatarAndMeta, [key]: value } });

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
    });

  const updateAnimation = <K extends keyof ChatThemeConfig['animation']>(
    key: K,
    value: ChatThemeConfig['animation'][K]
  ) => onChange({ ...config, animation: { ...config.animation, [key]: value } });

  return (
    <aside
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
            : 'sm:border-r sm:w-[170px] overflow-x-auto no-scrollbar sm:overflow-hidden'
        }`}
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div
          className={`flex items-center shrink-0 ${
            collapsed
              ? 'justify-center p-3 sm:h-14 sm:w-full sm:border-b'
              : 'justify-between p-3 sm:h-14 sm:border-b'
          }`}
          style={{ borderColor: 'var(--color-border)' }}
        >
          {!collapsed && (
            <span
              className="hidden sm:inline text-xs font-bold uppercase tracking-wider"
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
          className={`flex sm:flex-col flex-1 gap-2 p-3 sm:overflow-y-auto no-scrollbar ${
            collapsed ? 'items-center' : ''
          }`}
        >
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
                  selected ? 'font-semibold' : 'hover:bg-white/[0.07] hover:text-slate-100'
                }`}
                style={{
                  backgroundColor: selected ? 'var(--color-secondary)' : undefined,
                  color: selected ? 'var(--color-on-secondary)' : 'var(--color-muted-foreground)',
                }}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="flex-1 truncate">{label}</span>}
                {isModified && (
                  <span
                    className={
                      collapsed
                        ? 'absolute top-1.5 right-1.5 h-1.5 w-1.5'
                        : 'inline-block h-1.5 w-1.5 shrink-0'
                    }
                    style={{
                      borderRadius: '9999px',
                      backgroundColor: selected ? 'var(--color-on-secondary)' : 'var(--color-accent)',
                    }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {(onImportJsonFile || onExportJson) && (
          <>
            <div
              data-pet-ledge="sidebar-divider"
              className="hidden sm:block -mx-3 my-1 h-px w-[calc(100%+1.5rem)] self-stretch shrink-0"
              style={{ backgroundColor: 'var(--color-border)' }}
            />
            <div className={`flex sm:flex-col gap-2 ${collapsed ? 'items-center' : ''}`}>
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
                    className={`inline-flex h-8 items-center whitespace-nowrap text-xs font-medium transition-colors duration-150 hover:bg-white/[0.07] hover:text-slate-100 ${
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
                  className={`inline-flex h-8 items-center whitespace-nowrap text-xs font-medium transition-colors duration-150 hover:bg-white/[0.07] hover:text-slate-100 ${
                    collapsed ? 'w-8 justify-center px-0' : 'gap-2 px-2.5 text-left'
                  }`}
                  style={{ color: 'var(--color-muted-foreground)' }}
                >
                  <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{t('header.exportJson')}</span>}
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
            className={`flex items-center shrink-0 p-3 sm:h-14 sm:border-t ${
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
            : 'flex-1 md:flex-none md:w-[290px] lg:w-[320px] xl:w-[380px] opacity-100'
        }`}
      >
        {!collapsed && (
          <div
            role="tabpanel"
            id={`panel-${activeTab}`}
            aria-labelledby={`tab-${activeTab}`}
            className={`w-full md:w-[290px] lg:w-[320px] xl:w-[380px] flex-1 min-h-0 flex flex-col animate-panel-in ${
              activeTab === 'customCss' ? 'h-full overflow-hidden' : 'md:overflow-y-auto no-scrollbar'
            }`}
          >
        <div
          key={activeTab}
          className={`flex flex-col gap-2 p-3 animate-panel-in ${
            activeTab === 'customCss' ? 'flex-1 min-h-0' : ''
          }`}
        >
        {activeTab !== 'presets' && modifiedTabs[activeTab] && (
          <div
            className="flex items-center justify-between gap-2 border px-3 py-3 shrink-0"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
            }}
          >
            <span className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--color-muted-foreground)' }}>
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
        {activeTab === 'presets' && (
          <PresetGallery
            activePresetId={activePresetId}
            savedPresets={savedPresets}
            onSelectPreset={onSelectPreset}
            onSaveCustomPreset={onSaveCustomPreset}
            onDeleteCustomPreset={onDeleteCustomPreset}
            onExportAllPresets={onExportAllPresets}
            onImportAllPresetsFile={onImportAllPresetsFile}
          />
        )}

        {activeTab === 'layout' && (
          <>
            <SectionCard title={t('layout.structureTitle')}>
              <SegmentedControl
                label={t('layout.alignment')}
                value={config.layout.alignment}
                options={[
                  { value: 'left', label: t('layout.alignLeft'), icon: <AlignLeft className="h-3.5 w-3.5" /> },
                  { value: 'right', label: t('layout.alignRight'), icon: <AlignRight className="h-3.5 w-3.5" /> },
                ]}
                onChange={(v) => updateLayout('alignment', v)}
              />
              <CardSelectControl
                label={t('layout.messageLayout')}
                value={config.layout.messageLayout}
                columns={3}
                options={[
                  {
                    value: 'inline',
                    label: t('layout.flowInline'),
                    preview: (
                      <div
                        className="flex h-10 w-full flex-col justify-center gap-1 border px-1.5"
                        style={{
                          backgroundColor: 'var(--color-input-bg)',
                          borderColor: 'var(--color-border)',
                        }}
                      >
                        <div className="flex items-center gap-1">
                          <span className="h-2 w-2 shrink-0" style={{ backgroundColor: 'var(--color-accent)', borderRadius: '9999px' }} />
                          <span className="h-1.5 w-4 shrink-0" style={{ backgroundColor: 'var(--color-foreground)', opacity: 0.7 }} />
                          <span className="h-1.5 flex-1" style={{ backgroundColor: 'var(--color-muted-foreground)', opacity: 0.45 }} />
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="h-2 w-2 shrink-0" style={{ backgroundColor: 'var(--color-muted-foreground)', opacity: 0.6, borderRadius: '9999px' }} />
                          <span className="h-1.5 w-3 shrink-0" style={{ backgroundColor: 'var(--color-foreground)', opacity: 0.55 }} />
                          <span className="h-1.5 flex-1" style={{ backgroundColor: 'var(--color-muted-foreground)', opacity: 0.35 }} />
                        </div>
                      </div>
                    ),
                  },
                  {
                    value: 'stacked',
                    label: t('layout.flowStacked'),
                    preview: (
                      <div
                        className="flex h-10 w-full flex-col justify-center gap-1 border px-1.5"
                        style={{
                          backgroundColor: 'var(--color-input-bg)',
                          borderColor: 'var(--color-border)',
                        }}
                      >
                        <div className="flex items-center gap-1">
                          <span className="h-2 w-2 shrink-0" style={{ backgroundColor: 'var(--color-accent)', borderRadius: '9999px' }} />
                          <span className="h-1.5 w-6" style={{ backgroundColor: 'var(--color-foreground)', opacity: 0.75 }} />
                        </div>
                        <div className="h-1.5 w-full" style={{ backgroundColor: 'var(--color-muted-foreground)', opacity: 0.45 }} />
                        <div className="h-1.5 w-3/4" style={{ backgroundColor: 'var(--color-muted-foreground)', opacity: 0.3 }} />
                      </div>
                    ),
                  },
                  {
                    value: 'horizontal',
                    label: t('layout.flowHorizontal'),
                    preview: (
                      <div
                        className="flex h-10 w-full items-end gap-1 border p-1.5"
                        style={{
                          backgroundColor: 'var(--color-input-bg)',
                          borderColor: 'var(--color-border)',
                        }}
                      >
                        <div
                          className="flex flex-1 items-center gap-1 border px-1 py-1"
                          style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-card)' }}
                        >
                          <span className="h-1.5 w-1.5 shrink-0" style={{ backgroundColor: 'var(--color-accent)', borderRadius: '9999px' }} />
                          <span className="h-1 flex-1" style={{ backgroundColor: 'var(--color-foreground)', opacity: 0.6 }} />
                        </div>
                        <div
                          className="flex flex-1 items-center gap-1 border px-1 py-1"
                          style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-card)' }}
                        >
                          <span className="h-1.5 w-1.5 shrink-0" style={{ backgroundColor: 'var(--color-muted-foreground)', opacity: 0.7, borderRadius: '9999px' }} />
                          <span className="h-1 flex-1" style={{ backgroundColor: 'var(--color-muted-foreground)', opacity: 0.45 }} />
                        </div>
                      </div>
                    ),
                  },
                ]}
                onChange={(v) => updateLayout('messageLayout', v)}
              />
              {config.layout.messageLayout !== 'horizontal' && (
                <SegmentedControl
                  label={t('layout.chatDirection')}
                  value={config.layout.chatDirection ?? 'bottom-up'}
                  options={[
                    { value: 'bottom-up', label: t('layout.dirBottomUp'), icon: <ArrowUp className="h-3.5 w-3.5" /> },
                    { value: 'top-down', label: t('layout.dirTopDown'), icon: <ArrowDown className="h-3.5 w-3.5" /> },
                  ]}
                  onChange={(v) => updateLayout('chatDirection', v)}
                />
              )}
              {config.layout.messageLayout === 'inline' && (
                <SegmentedControl
                  label={t('layout.inlineSeparator')}
                  value={config.layout.inlineSeparator ?? 'none'}
                  options={[
                    { value: 'none', label: t('layout.sepNone') },
                    { value: 'colon', label: ':' },
                    { value: 'dash', label: '—' },
                    { value: 'arrow', label: '›' },
                    { value: 'dot', label: '·' },
                  ]}
                  onChange={(v) => updateLayout('inlineSeparator', v)}
                />
              )}
              <SliderControl
                label={t('layout.messageGap')}
                value={config.layout.messageGap}
                min={0}
                max={28}
                onChange={(v) => updateLayout('messageGap', v)}
              />
              <SliderControl
                label={t('layout.paddingX')}
                value={config.layout.paddingX}
                min={0}
                max={28}
                onChange={(v) => updateLayout('paddingX', v)}
              />
              <SliderControl
                label={t('layout.paddingY')}
                value={config.layout.paddingY}
                min={0}
                max={24}
                onChange={(v) => updateLayout('paddingY', v)}
              />
              <SliderControl
                label={t('layout.maxWidth')}
                value={config.layout.maxWidth}
                min={50}
                max={100}
                unit="%"
                onChange={(v) => updateLayout('maxWidth', v)}
              />
              <SliderControl
                label={t('layout.maxMessageLines')}
                value={config.layout.maxMessageLines ?? 0}
                min={0}
                max={6}
                unit=""
                onChange={(v) => updateLayout('maxMessageLines', v)}
              />
            </SectionCard>

            <SectionCard title={t('layout.containerTitle')}>
              <ColorControl
                label={t('layout.bgColor')}
                value={config.layout.containerBgColor}
                onChange={(v) => updateLayout('containerBgColor', v)}
              />
              <SliderControl
                label={t('layout.bgOpacity')}
                value={config.layout.containerBgOpacity}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => updateLayout('containerBgOpacity', v)}
              />
              <ToggleControl
                label={t('layout.useGradientBg')}
                checked={Boolean(config.layout.useGradientBg)}
                onChange={(v) => updateLayout('useGradientBg', v)}
              />
              {config.layout.useGradientBg && (
                <>
                  <ColorControl
                    label={t('layout.gradientColor2')}
                    value={config.layout.gradientColor2 ?? '#132A27'}
                    onChange={(v) => updateLayout('gradientColor2', v)}
                  />
                  <SliderControl
                    label={t('layout.gradientAngle')}
                    value={config.layout.gradientAngle ?? 135}
                    min={0}
                    max={360}
                    step={15}
                    unit="°"
                    onChange={(v) => updateLayout('gradientAngle', v)}
                  />
                </>
              )}
              <ToggleControl
                label={t('layout.cardImageEnabled')}
                checked={Boolean(config.layout.cardImageEnabled)}
                onChange={(v) => {
                  setCardImageError(null);
                  updateLayout('cardImageEnabled', v);
                }}
              />
              {config.layout.cardImageEnabled && (
                <div
                  className="flex flex-col gap-2 border p-2.5"
                  style={{
                    backgroundColor: 'var(--color-background)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  <CardSelectControl
                    label={t('layout.cardImageMode')}
                    value={config.layout.cardImageMode ?? 'fill'}
                    columns={2}
                    options={[
                      {
                        value: 'fill',
                        label: t('layout.cardImageFill'),
                        preview: (
                          <div
                            className="flex h-10 w-full flex-col justify-center gap-1 border px-2"
                            style={{
                              borderColor: 'var(--color-border)',
                              background:
                                'linear-gradient(135deg, rgba(212,249,42,0.28) 0%, rgba(56,189,248,0.22) 100%)',
                            }}
                          >
                            <span className="h-1.5 w-8" style={{ backgroundColor: 'var(--color-foreground)', opacity: 0.85 }} />
                            <span className="h-1.5 w-12" style={{ backgroundColor: 'var(--color-foreground)', opacity: 0.45 }} />
                          </div>
                        ),
                      },
                      {
                        value: 'frame',
                        label: t('layout.cardImageFrame'),
                        preview: (
                          <div
                            className="relative flex h-10 w-full items-center justify-center p-1.5"
                            style={{
                              border: '3px solid var(--color-accent)',
                              backgroundColor: 'var(--color-input-bg)',
                            }}
                          >
                            <div className="flex w-full flex-col gap-1">
                              <span className="h-1.5 w-7" style={{ backgroundColor: 'var(--color-foreground)', opacity: 0.8 }} />
                              <span className="h-1.5 w-11" style={{ backgroundColor: 'var(--color-muted-foreground)', opacity: 0.5 }} />
                            </div>
                          </div>
                        ),
                      },
                    ]}
                    onChange={(v) => updateLayout('cardImageMode', v)}
                  />

                  <div className="flex items-center gap-2">
                    <input
                      ref={cardImageInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleCardImageUpload(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => cardImageInputRef.current?.click()}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 text-[11px] font-semibold text-[var(--color-foreground)] transition-colors hover:bg-white/10"
                    >
                      <ImagePlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t('layout.cardImageUpload')}</span>
                    </button>
                    {safeCardImageUrl && (
                      <button
                        type="button"
                        aria-label={t('layout.cardImageRemove')}
                        title={t('layout.cardImageRemove')}
                        onClick={() => {
                          setCardImageError(null);
                          updateLayout('cardImageUrl', '');
                        }}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-destructive)] transition-colors hover:border-[var(--color-destructive)] hover:bg-red-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {safeCardImageUrl && (
                    <div
                      className="flex items-center gap-2 border p-1.5"
                      style={{
                        backgroundColor: 'var(--color-card)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      <img
                        src={safeCardImageUrl}
                        alt="Card image preview"
                        className="h-8 w-12 shrink-0 border border-white/10 object-cover"
                      />
                      <span
                        className="font-mono-code text-[11px] truncate"
                        style={{ color: 'var(--color-muted-foreground)' }}
                      >
                        {t('layout.cardImageEmbedded')} ({estimateDataUrlKb(safeCardImageUrl)} KB)
                      </span>
                    </div>
                  )}

                  <p className="text-[10px] leading-snug" style={{ color: 'var(--color-muted-foreground)' }}>
                    {t('layout.cardImageHint')}
                  </p>

                  {cardImageError && (
                    <p className="text-[11px] font-medium" style={{ color: 'var(--color-destructive)' }}>
                      {cardImageError}
                    </p>
                  )}

                  {safeCardImageUrl && (
                    <button
                      type="button"
                      onClick={() => void handleMatchColorsFromImage()}
                      className="inline-flex h-8 w-full items-center justify-center gap-1.5 border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 text-[11px] font-semibold text-[var(--color-accent)] transition-colors hover:bg-white/10"
                    >
                      <Wand2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t('layout.matchColors')}</span>
                    </button>
                  )}

                  {(config.layout.cardImageMode ?? 'fill') === 'frame' && (
                    <>
                      <SliderControl
                        label={t('layout.cardImageFrameWidth')}
                        value={config.layout.cardImageBorderWidth ?? 14}
                        min={4}
                        max={36}
                        onChange={(v) => updateLayout('cardImageBorderWidth', v)}
                      />
                      <SliderControl
                        label={t('layout.cardImageSlice')}
                        value={config.layout.cardImageSlice ?? 24}
                        min={4}
                        max={64}
                        onChange={(v) => updateLayout('cardImageSlice', v)}
                      />
                    </>
                  )}
                </div>
              )}
              <SliderControl
                label={t('layout.backdropBlur')}
                value={config.layout.backdropBlur}
                min={0}
                max={24}
                onChange={(v) => updateLayout('backdropBlur', v)}
              />
              <SliderControl
                label={t('layout.borderRadius')}
                value={config.layout.borderRadius}
                min={0}
                max={28}
                onChange={(v) => {
                  const nextLayout: ChatThemeConfig['layout'] = {
                    ...config.layout,
                    borderRadius: v,
                  };
                  if ((config.layout.borderRadiusStyle ?? 'uniform') !== 'custom') {
                    nextLayout.borderRadiusCorners = resolveCornerRadii(nextLayout);
                  }
                  onChange({ ...config, layout: nextLayout });
                }}
              />
              <CardSelectControl
                label={t('layout.cornerStyle')}
                value={config.layout.borderRadiusStyle ?? 'uniform'}
                columns={3}
                options={[
                  {
                    value: 'uniform',
                    label: t('layout.cornerUniform'),
                    preview: (
                      <div className="flex h-7 w-full items-center justify-center">
                        <div
                          className="h-5 w-10 border-2"
                          style={{
                            borderRadius: '8px',
                            borderColor:
                              (config.layout.borderRadiusStyle ?? 'uniform') === 'uniform'
                                ? 'var(--color-accent)'
                                : 'var(--color-muted-foreground)',
                            backgroundColor: 'var(--color-muted)',
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'bubble-bl',
                    label: t('layout.cornerBubbleBL'),
                    preview: (
                      <div className="flex h-7 w-full items-center justify-center">
                        <div
                          className="h-5 w-10 border-2"
                          style={{
                            borderRadius: '8px 8px 8px 1px',
                            borderColor:
                              config.layout.borderRadiusStyle === 'bubble-bl'
                                ? 'var(--color-accent)'
                                : 'var(--color-muted-foreground)',
                            backgroundColor: 'var(--color-muted)',
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'bubble-br',
                    label: t('layout.cornerBubbleBR'),
                    preview: (
                      <div className="flex h-7 w-full items-center justify-center">
                        <div
                          className="h-5 w-10 border-2"
                          style={{
                            borderRadius: '8px 8px 1px 8px',
                            borderColor:
                              config.layout.borderRadiusStyle === 'bubble-br'
                                ? 'var(--color-accent)'
                                : 'var(--color-muted-foreground)',
                            backgroundColor: 'var(--color-muted)',
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'bubble-tl',
                    label: t('layout.cornerBubbleTL'),
                    preview: (
                      <div className="flex h-7 w-full items-center justify-center">
                        <div
                          className="h-5 w-10 border-2"
                          style={{
                            borderRadius: '1px 8px 8px 8px',
                            borderColor:
                              config.layout.borderRadiusStyle === 'bubble-tl'
                                ? 'var(--color-accent)'
                                : 'var(--color-muted-foreground)',
                            backgroundColor: 'var(--color-muted)',
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'diagonal',
                    label: t('layout.cornerDiagonal'),
                    preview: (
                      <div className="flex h-7 w-full items-center justify-center">
                        <div
                          className="h-5 w-10 border-2"
                          style={{
                            borderRadius: '8px 1px 8px 1px',
                            borderColor:
                              config.layout.borderRadiusStyle === 'diagonal'
                                ? 'var(--color-accent)'
                                : 'var(--color-muted-foreground)',
                            backgroundColor: 'var(--color-muted)',
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'custom',
                    label: t('layout.cornerCustom'),
                    preview: (
                      <div className="flex h-7 w-full items-center justify-center">
                        <div
                          className="h-5 w-10 border-2 border-dashed"
                          style={{
                            borderRadius: '10px 3px 10px 1px',
                            borderColor:
                              config.layout.borderRadiusStyle === 'custom'
                                ? 'var(--color-accent)'
                                : 'var(--color-muted-foreground)',
                            backgroundColor: 'var(--color-muted)',
                          }}
                        />
                      </div>
                    ),
                  },
                ]}
                onChange={(v) => {
                  const nextLayout: ChatThemeConfig['layout'] = {
                    ...config.layout,
                    borderRadiusStyle: v,
                  };
                  if (v === 'custom') {
                    nextLayout.borderRadiusCorners = resolveCornerRadii(config.layout);
                    setAdvancedCornersOpen(true);
                  } else {
                    nextLayout.borderRadiusCorners = resolveCornerRadii(nextLayout);
                  }
                  onChange({ ...config, layout: nextLayout });
                }}
              />
              <ToggleControl
                label={t('layout.cornerAdvanced')}
                checked={advancedCornersOpen || config.layout.borderRadiusStyle === 'custom'}
                onChange={(v) => setAdvancedCornersOpen(v)}
              />
              {(advancedCornersOpen || config.layout.borderRadiusStyle === 'custom') && (() => {
                const corners = resolveCornerRadii(config.layout);
                const updateCorner = (corner: 'tl' | 'tr' | 'br' | 'bl', val: number) => {
                  onChange({
                    ...config,
                    layout: {
                      ...config.layout,
                      borderRadiusStyle: 'custom',
                      borderRadiusCorners: { ...corners, [corner]: val },
                    },
                  });
                };
                return (
                  <div
                    className="flex flex-col gap-2 border p-2.5"
                    style={{
                      backgroundColor: 'var(--color-background)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    <SliderControl
                      label={t('layout.cornerTL')}
                      value={corners.tl}
                      min={0}
                      max={28}
                      onChange={(v) => updateCorner('tl', v)}
                    />
                    <SliderControl
                      label={t('layout.cornerTR')}
                      value={corners.tr}
                      min={0}
                      max={28}
                      onChange={(v) => updateCorner('tr', v)}
                    />
                    <SliderControl
                      label={t('layout.cornerBR')}
                      value={corners.br}
                      min={0}
                      max={28}
                      onChange={(v) => updateCorner('br', v)}
                    />
                    <SliderControl
                      label={t('layout.cornerBL')}
                      value={corners.bl}
                      min={0}
                      max={28}
                      onChange={(v) => updateCorner('bl', v)}
                    />
                  </div>
                );
              })()}
              <SliderControl
                label={t('layout.borderWidth')}
                value={config.layout.borderWidth}
                min={0}
                max={6}
                onChange={(v) => updateLayout('borderWidth', v)}
              />
              <ColorControl
                label={t('layout.borderColor')}
                value={config.layout.borderColor}
                onChange={(v) => updateLayout('borderColor', v)}
              />
              <CardSelectControl
                label={t('layout.borderStyle')}
                value={config.layout.borderStyle}
                columns={3}
                options={[
                  {
                    value: 'solid',
                    label: t('layout.borderSolid'),
                    preview: (
                      <div className="flex h-6 w-full items-center justify-center px-1">
                        <div
                          className="w-full"
                          style={{
                            borderTop: `2px solid ${config.layout.borderStyle === 'solid' ? 'var(--color-accent)' : 'var(--color-muted-foreground)'}`,
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'dashed',
                    label: t('layout.borderDashed'),
                    preview: (
                      <div className="flex h-6 w-full items-center justify-center px-1">
                        <div
                          className="w-full"
                          style={{
                            borderTop: `2px dashed ${config.layout.borderStyle === 'dashed' ? 'var(--color-accent)' : 'var(--color-muted-foreground)'}`,
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'dotted',
                    label: t('layout.borderDotted'),
                    preview: (
                      <div className="flex h-6 w-full items-center justify-center px-1">
                        <div
                          className="w-full"
                          style={{
                            borderTop: `2px dotted ${config.layout.borderStyle === 'dotted' ? 'var(--color-accent)' : 'var(--color-muted-foreground)'}`,
                          }}
                        />
                      </div>
                    ),
                  },
                ]}
                onChange={(v) => updateLayout('borderStyle', v)}
              />
              <SliderControl
                label={t('layout.accentLeftWidth')}
                value={config.layout.accentBorderLeftWidth}
                min={0}
                max={8}
                onChange={(v) => updateLayout('accentBorderLeftWidth', v)}
              />
              <ColorControl
                label={t('layout.accentLeftColor')}
                value={config.layout.accentBorderLeftColor}
                onChange={(v) => updateLayout('accentBorderLeftColor', v)}
              />
              <SliderControl
                label={t('layout.accentRightWidth')}
                value={config.layout.accentBorderRightWidth ?? 0}
                min={0}
                max={8}
                onChange={(v) => updateLayout('accentBorderRightWidth', v)}
              />
              <ColorControl
                label={t('layout.accentRightColor')}
                value={config.layout.accentBorderRightColor ?? config.layout.accentBorderLeftColor}
                onChange={(v) => updateLayout('accentBorderRightColor', v)}
              />
              <CardSelectControl
                label={t('layout.shadowPreset')}
                value={config.layout.shadowPreset}
                columns={2}
                options={[
                  {
                    value: 'none',
                    label: t('layout.shadowNone'),
                    preview: (
                      <div
                        className="flex h-10 w-full items-center justify-center"
                        style={{ backgroundColor: 'var(--color-muted)' }}
                      >
                        <div
                          className="h-5 w-12 border"
                          style={{
                            backgroundColor: 'var(--color-card)',
                            borderColor: 'var(--color-border)',
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'soft',
                    label: t('layout.shadowSoft'),
                    preview: (
                      <div
                        className="flex h-10 w-full items-center justify-center"
                        style={{ backgroundColor: 'var(--color-muted)' }}
                      >
                        <div
                          className="h-5 w-12 border"
                          style={{
                            backgroundColor: 'var(--color-card)',
                            borderColor: 'var(--color-border)',
                            boxShadow: '0 4px 10px rgba(0, 0, 0, 0.7)',
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'hard',
                    label: t('layout.shadowHard'),
                    preview: (
                      <div
                        className="flex h-10 w-full items-center justify-center"
                        style={{ backgroundColor: 'var(--color-muted)' }}
                      >
                        <div
                          className="h-5 w-12 border"
                          style={{
                            backgroundColor: 'var(--color-card)',
                            borderColor: 'var(--color-border)',
                            boxShadow: `3px 3px 0px ${config.layout.shadowColor || '#000000'}`,
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'neon',
                    label: t('layout.shadowNeon'),
                    preview: (
                      <div
                        className="flex h-10 w-full items-center justify-center"
                        style={{ backgroundColor: 'var(--color-muted)' }}
                      >
                        <div
                          className="h-5 w-12 border"
                          style={{
                            backgroundColor: 'var(--color-card)',
                            borderColor: 'var(--color-border)',
                            boxShadow: `0 0 10px ${config.layout.shadowColor || '#D4F92A'}`,
                          }}
                        />
                      </div>
                    ),
                  },
                ]}
                onChange={(v) => updateLayout('shadowPreset', v)}
              />
              <ColorControl
                label={t('layout.shadowColor')}
                value={config.layout.shadowColor}
                onChange={(v) => updateLayout('shadowColor', v)}
              />
              <ToggleControl
                label={t('layout.edgeFadeEnabled')}
                checked={Boolean(config.layout.edgeFadeEnabled)}
                onChange={(v) => updateLayout('edgeFadeEnabled', v)}
              />
              {config.layout.edgeFadeEnabled && (
                <SliderControl
                  label={t('layout.edgeFadeSize')}
                  value={config.layout.edgeFadeSize ?? 18}
                  min={5}
                  max={40}
                  unit="%"
                  onChange={(v) => updateLayout('edgeFadeSize', v)}
                />
              )}
            </SectionCard>

            <SectionCard title={t('layout.chromeTitle')}>
              <ToggleControl
                label={t('layout.hideHeader')}
                checked={config.layout.hideHeader}
                onChange={(v) => updateLayout('hideHeader', v)}
              />
              <ToggleControl
                label={t('layout.hideInput')}
                checked={config.layout.hideInput}
                onChange={(v) => updateLayout('hideInput', v)}
              />
              <ToggleControl
                label={t('layout.hideTicker')}
                checked={config.layout.hideTicker}
                onChange={(v) => updateLayout('hideTicker', v)}
              />
              <ToggleControl
                label={t('layout.hidePinned')}
                checked={config.layout.hidePinned}
                onChange={(v) => updateLayout('hidePinned', v)}
              />
              <ToggleControl
                label={t('layout.hideSystemMessages')}
                checked={config.layout.hideSystemMessages !== false}
                onChange={(v) => updateLayout('hideSystemMessages', v)}
              />
            </SectionCard>
          </>
        )}

        {activeTab === 'typography' && (
          <>
            <SectionCard title={t('typo.fontTitle')}>
              <SegmentedControl
                label={t('typo.fontSource')}
                value={config.typography.fontSource}
                options={[
                  { value: 'google', label: t('typo.sourceGoogle'), icon: <Globe className="h-3.5 w-3.5" /> },
                  { value: 'custom', label: t('typo.sourceCustom'), icon: <Monitor className="h-3.5 w-3.5" /> },
                ]}
                onChange={(v) => updateTypography('fontSource', v)}
              />
              {config.typography.fontSource === 'google' ? (
                <FontPickerControl
                  label={t('typo.googleFont')}
                  value={config.typography.fontFamily}
                  searchPlaceholder={t('typo.fontSearchPlaceholder')}
                  useCustomLabel={t('typo.useCustomGoogleFont')}
                  onChange={(v) => updateTypography('fontFamily', v)}
                />
              ) : (
                <div className="flex flex-col gap-1.5">
                  <span id="custom-font-label" className="block text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
                    {t('typo.customFont')}
                  </span>
                  <input
                    type="text"
                    aria-labelledby="custom-font-label"
                    value={config.typography.fontFamily}
                    onChange={(e) => updateTypography('fontFamily', e.target.value)}
                    placeholder={t('typo.customFontPlaceholder')}
                    className="h-8 w-full border px-2.5 text-xs"
                    style={{
                      backgroundColor: 'var(--color-input-bg)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-foreground)',
                    }}
                  />
                </div>
              )}

              <ToggleControl
                label={t('typo.separateAuthorFont')}
                checked={Boolean(config.typography.useSeparateAuthorFont)}
                onChange={(v) => {
                  onChange({
                    ...config,
                    typography: {
                      ...config.typography,
                      useSeparateAuthorFont: v,
                      authorFontSource: config.typography.authorFontSource ?? 'google',
                      authorFontFamily: config.typography.authorFontFamily ?? 'Space Grotesk',
                    },
                  });
                }}
              />
              {config.typography.useSeparateAuthorFont && (
                <>
                  <SegmentedControl
                    label={t('typo.authorFontSource')}
                    value={config.typography.authorFontSource ?? 'google'}
                    options={[
                      { value: 'google', label: t('typo.sourceGoogle'), icon: <Globe className="h-3.5 w-3.5" /> },
                      { value: 'custom', label: t('typo.sourceCustom'), icon: <Monitor className="h-3.5 w-3.5" /> },
                    ]}
                    onChange={(v) => updateTypography('authorFontSource', v)}
                  />
                  {(config.typography.authorFontSource ?? 'google') === 'google' ? (
                    <FontPickerControl
                      label={t('typo.authorGoogleFont')}
                      value={config.typography.authorFontFamily ?? 'Space Grotesk'}
                      searchPlaceholder={t('typo.fontSearchPlaceholder')}
                      useCustomLabel={t('typo.useCustomGoogleFont')}
                      onChange={(v) => updateTypography('authorFontFamily', v)}
                    />
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      <span id="custom-author-font-label" className="block text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
                        {t('typo.authorCustomFont')}
                      </span>
                      <input
                        type="text"
                        aria-labelledby="custom-author-font-label"
                        value={config.typography.authorFontFamily ?? ''}
                        onChange={(e) => updateTypography('authorFontFamily', e.target.value)}
                        placeholder={t('typo.customFontPlaceholder')}
                        className="h-8 w-full border px-2.5 text-xs"
                        style={{
                          backgroundColor: 'var(--color-input-bg)',
                          borderColor: 'var(--color-border)',
                          color: 'var(--color-foreground)',
                        }}
                      />
                    </div>
                  )}
                </>
              )}
            </SectionCard>

            <SectionCard title={t('typo.sizingTitle')}>
              <SliderControl
                label={t('typo.authorSize')}
                value={config.typography.authorSize}
                min={11}
                max={32}
                onChange={(v) => updateTypography('authorSize', v)}
              />
              <SliderControl
                label={t('typo.authorWeight')}
                value={config.typography.authorWeight}
                min={400}
                max={800}
                step={100}
                unit=""
                onChange={(v) => updateTypography('authorWeight', v)}
              />
              <SliderControl
                label={t('typo.messageSize')}
                value={config.typography.messageSize}
                min={11}
                max={32}
                onChange={(v) => updateTypography('messageSize', v)}
              />
              <SliderControl
                label={t('typo.messageWeight')}
                value={config.typography.messageWeight}
                min={400}
                max={800}
                step={100}
                unit=""
                onChange={(v) => updateTypography('messageWeight', v)}
              />
              <SliderControl
                label={t('typo.emoteSize')}
                value={config.typography.emoteSize ?? 20}
                min={14}
                max={40}
                onChange={(v) => updateTypography('emoteSize', v)}
              />
              <SliderControl
                label={t('typo.lineHeight')}
                value={config.typography.lineHeight}
                min={1.1}
                max={2.0}
                step={0.05}
                unit=""
                onChange={(v) => updateTypography('lineHeight', v)}
              />
              <SliderControl
                label={t('typo.letterSpacing')}
                value={config.typography.letterSpacing ?? 0}
                min={-1}
                max={4}
                step={0.25}
                unit="px"
                onChange={(v) => updateTypography('letterSpacing', v)}
              />
              <SegmentedControl
                label={t('typo.authorTransform')}
                value={config.typography.authorTransform ?? 'none'}
                options={[
                  { value: 'none', label: t('typo.transformNone') },
                  { value: 'uppercase', label: t('typo.transformUpper') },
                  { value: 'lowercase', label: t('typo.transformLower') },
                  { value: 'capitalize', label: t('typo.transformCap') },
                ]}
                onChange={(v) => updateTypography('authorTransform', v)}
              />
              <ToggleControl
                label={t('typo.authorItalic')}
                checked={config.typography.authorItalic ?? false}
                onChange={(v) => updateTypography('authorItalic', v)}
              />
              <ToggleControl
                label={t('typo.messageItalic')}
                checked={config.typography.messageItalic ?? false}
                onChange={(v) => updateTypography('messageItalic', v)}
              />
              <ColorControl
                label={t('typo.messageColor')}
                value={config.typography.messageColor}
                onChange={(v) => updateTypography('messageColor', v)}
              />
            </SectionCard>

            <SectionCard title={t('typo.outlineTitle')}>
              <SliderControl
                label={t('typo.authorOutlineWidth')}
                value={config.typography.authorOutlineWidth ?? config.typography.textOutlineWidth}
                min={0}
                max={4}
                step={0.5}
                onChange={(v) => updateTypography('authorOutlineWidth', v)}
              />
              <SliderControl
                label={t('typo.messageOutlineWidth')}
                value={config.typography.textOutlineWidth}
                min={0}
                max={4}
                step={0.5}
                onChange={(v) => {
                  const nextAuthor =
                    config.typography.authorOutlineWidth ?? config.typography.textOutlineWidth;
                  onChange({
                    ...config,
                    typography: {
                      ...config.typography,
                      authorOutlineWidth: nextAuthor,
                      textOutlineWidth: v,
                    },
                  });
                }}
              />
              <ColorControl
                label={t('typo.outlineColor')}
                value={config.typography.textOutlineColor}
                onChange={(v) => updateTypography('textOutlineColor', v)}
              />
              <ToggleControl
                label={t('typo.glowEnabled')}
                checked={config.typography.textGlowEnabled ?? false}
                onChange={(v) => updateTypography('textGlowEnabled', v)}
              />
              {config.typography.textGlowEnabled && (
                <>
                  <SliderControl
                    label={t('typo.glowBlur')}
                    value={config.typography.textGlowBlur ?? 8}
                    min={2}
                    max={20}
                    step={1}
                    onChange={(v) => updateTypography('textGlowBlur', v)}
                  />
                  <ColorControl
                    label={t('typo.glowColor')}
                    value={config.typography.textGlowColor ?? '#38BDF8'}
                    onChange={(v) => updateTypography('textGlowColor', v)}
                  />
                </>
              )}
            </SectionCard>
          </>
        )}

        {activeTab === 'avatarMeta' && (
          <>
            <SectionCard title={t('meta.avatarTitle')}>
              <ToggleControl
                label={t('meta.showAvatar')}
                checked={config.avatarAndMeta.showAvatar}
                onChange={(v) => updateMeta('showAvatar', v)}
              />
              <SliderControl
                label={t('meta.avatarSize')}
                value={config.avatarAndMeta.avatarSize}
                min={16}
                max={48}
                onChange={(v) => updateMeta('avatarSize', v)}
              />
              <CardSelectControl
                label={t('meta.avatarShape')}
                value={config.avatarAndMeta.avatarShape}
                columns={3}
                options={[
                  {
                    value: 'circle',
                    label: t('meta.shapeCircle'),
                    preview: (
                      <div className="flex h-9 w-full items-center justify-center">
                        <div
                          className="h-7 w-7 border-2"
                          style={{
                            borderRadius: '9999px',
                            backgroundColor: 'var(--color-muted)',
                            borderColor:
                              config.avatarAndMeta.avatarShape === 'circle'
                                ? 'var(--color-accent)'
                                : 'var(--color-muted-foreground)',
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'rounded',
                    label: t('meta.shapeRounded'),
                    preview: (
                      <div className="flex h-9 w-full items-center justify-center">
                        <div
                          className="h-7 w-7 border-2"
                          style={{
                            borderRadius: '6px',
                            backgroundColor: 'var(--color-muted)',
                            borderColor:
                              config.avatarAndMeta.avatarShape === 'rounded'
                                ? 'var(--color-accent)'
                                : 'var(--color-muted-foreground)',
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    value: 'square',
                    label: t('meta.shapeSquare'),
                    preview: (
                      <div className="flex h-9 w-full items-center justify-center">
                        <div
                          className="h-7 w-7 border-2"
                          style={{
                            borderRadius: '0px',
                            backgroundColor: 'var(--color-muted)',
                            borderColor:
                              config.avatarAndMeta.avatarShape === 'square'
                                ? 'var(--color-accent)'
                                : 'var(--color-muted-foreground)',
                          }}
                        />
                      </div>
                    ),
                  },
                ]}
                onChange={(v) => updateMeta('avatarShape', v)}
              />
              <SliderControl
                label={t('meta.avatarBorderWidth')}
                value={config.avatarAndMeta.avatarBorderWidth}
                min={0}
                max={4}
                onChange={(v) => updateMeta('avatarBorderWidth', v)}
              />
              <ColorControl
                label={t('meta.avatarBorderColor')}
                value={config.avatarAndMeta.avatarBorderColor}
                onChange={(v) => updateMeta('avatarBorderColor', v)}
              />
            </SectionCard>

            <SectionCard title={t('meta.badgesTitle')}>
              <ToggleControl
                label={t('meta.showBadges')}
                checked={config.avatarAndMeta.showBadges}
                onChange={(v) => updateMeta('showBadges', v)}
              />
              <SliderControl
                label={t('meta.badgeSize')}
                value={config.avatarAndMeta.badgeSize}
                min={12}
                max={28}
                onChange={(v) => updateMeta('badgeSize', v)}
              />
              <ToggleControl
                label={t('meta.showTimestamp')}
                checked={config.avatarAndMeta.showTimestamp}
                onChange={(v) => updateMeta('showTimestamp', v)}
              />
              <ColorControl
                label={t('meta.timestampColor')}
                value={config.avatarAndMeta.timestampColor}
                onChange={(v) => updateMeta('timestampColor', v)}
              />
              <SliderControl
                label={t('meta.timestampSize')}
                value={config.avatarAndMeta.timestampSize}
                min={10}
                max={18}
                onChange={(v) => updateMeta('timestampSize', v)}
              />
            </SectionCard>
          </>
        )}

        {activeTab === 'roles' && (
          <>
            {(
              [
                ['owner', 'roles.owner'],
                ['moderator', 'roles.moderator'],
                ['member', 'roles.member'],
                ['regular', 'roles.regular'],
              ] as Array<[keyof ChatThemeConfig['roles'], TranslationKey]>
            ).map(([roleKey, titleKey]) => {
              const role = config.roles[roleKey];
              return (
                <SectionCard key={roleKey} title={t(titleKey)}>
                  <ColorControl
                    label={t('roles.authorColor')}
                    value={role.authorColor}
                    onChange={(v) => updateRole(roleKey, { authorColor: v })}
                  />
                  <ToggleControl
                    label={t('roles.usePill')}
                    checked={role.usePill}
                    onChange={(v) => updateRole(roleKey, { usePill: v })}
                  />
                  {role.usePill && (
                    <ColorControl
                      label={t('roles.pillBgColor')}
                      value={role.pillBgColor}
                      onChange={(v) => updateRole(roleKey, { pillBgColor: v })}
                    />
                  )}
                  <ToggleControl
                    label={t('roles.useMessageOverride')}
                    checked={role.useMessageOverride}
                    onChange={(v) => updateRole(roleKey, { useMessageOverride: v })}
                  />
                  {role.useMessageOverride && (
                    <ColorControl
                      label={t('roles.messageColorOverride')}
                      value={role.messageColorOverride}
                      onChange={(v) => updateRole(roleKey, { messageColorOverride: v })}
                    />
                  )}
                  <ToggleControl
                    label={t('roles.useCardHighlight')}
                    checked={Boolean(role.useCardHighlight)}
                    onChange={(v) => updateRole(roleKey, { useCardHighlight: v })}
                  />
                  {role.useCardHighlight && (
                    <>
                      <ColorControl
                        label={t('roles.cardBgColor')}
                        value={role.cardBgColor ?? '#181A1F'}
                        onChange={(v) => updateRole(roleKey, { cardBgColor: v })}
                      />
                      <ColorControl
                        label={t('roles.cardBorderColor')}
                        value={role.cardBorderColor ?? '#34D399'}
                        onChange={(v) => updateRole(roleKey, { cardBorderColor: v })}
                      />
                    </>
                  )}
                  <div className="flex flex-col gap-1.5">
                    <span id={`role-tag-${roleKey}-label`} className="block text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
                      {t('roles.tagText')}
                    </span>
                    <input
                      type="text"
                      aria-labelledby={`role-tag-${roleKey}-label`}
                      maxLength={12}
                      value={role.tagText ?? ''}
                      onChange={(e) => updateRole(roleKey, { tagText: e.target.value })}
                      placeholder={roleKey === 'owner' ? 'HOST' : roleKey === 'moderator' ? 'MOD' : ''}
                      className="h-8 w-full border px-2.5 text-xs"
                      style={{
                        backgroundColor: 'var(--color-input-bg)',
                        borderColor: 'var(--color-border)',
                        color: 'var(--color-foreground)',
                      }}
                    />
                  </div>
                  {Boolean(role.tagText?.trim()) && (
                    <>
                      <ColorControl
                        label={t('roles.tagTextColor')}
                        value={role.tagTextColor ?? role.authorColor}
                        onChange={(v) => updateRole(roleKey, { tagTextColor: v })}
                      />
                      <ColorControl
                        label={t('roles.tagBgColor')}
                        value={role.tagBgColor ?? role.pillBgColor}
                        onChange={(v) => updateRole(roleKey, { tagBgColor: v })}
                      />
                    </>
                  )}
                  <ToggleControl
                    label={t('roles.hideAvatar')}
                    checked={Boolean(role.hideAvatar)}
                    onChange={(v) => updateRole(roleKey, { hideAvatar: v })}
                  />
                  <ToggleControl
                    label={t('roles.hideBadges')}
                    checked={Boolean(role.hideBadges)}
                    onChange={(v) => updateRole(roleKey, { hideBadges: v })}
                  />
                </SectionCard>
              );
            })}
          </>
        )}

        {activeTab === 'events' && (
          <>
            {(
              [
                ['superChat', 'events.superChat'],
                ['superSticker', 'events.superSticker'],
                ['membership', 'events.membership'],
                ['gift', 'events.gift'],
              ] as Array<[keyof ChatThemeConfig['events'], TranslationKey]>
            ).map(([eventKey, titleKey]) => {
              const evt = config.events[eventKey];
              return (
                <SectionCard key={eventKey} title={t(titleKey)}>
                  <ToggleControl
                    label={t('events.show')}
                    checked={evt.show}
                    onChange={(v) => updateEvent(eventKey, { show: v })}
                  />
                  <SliderControl
                    label={t('events.borderRadius')}
                    value={evt.borderRadius}
                    min={0}
                    max={24}
                    onChange={(v) => updateEvent(eventKey, { borderRadius: v })}
                  />
                  <SliderControl
                    label={t('events.scale')}
                    value={evt.scale}
                    min={0.75}
                    max={1.25}
                    step={0.05}
                    unit="x"
                    onChange={(v) => updateEvent(eventKey, { scale: v })}
                  />
                  <ToggleControl
                    label={t('events.shimmer')}
                    checked={Boolean(evt.shimmer)}
                    onChange={(v) => updateEvent(eventKey, { shimmer: v })}
                  />
                  {eventKey === 'superChat' ? (
                    <>
                      <SegmentedControl
                        label={t('events.colorMode')}
                        value={evt.useCustomBg ? 'custom' : 'native'}
                        options={[
                          { value: 'native', label: t('events.nativeTiers') },
                          { value: 'custom', label: t('events.customColors') },
                        ]}
                        onChange={(v) => updateEvent(eventKey, { useCustomBg: v === 'custom' })}
                      />
                      {onTestSuperChatTiers && (
                        <button
                          type="button"
                          onClick={onTestSuperChatTiers}
                          className="inline-flex h-8 w-full items-center justify-center gap-1.5 border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 text-[11px] font-semibold transition-colors hover:bg-white/10"
                          style={{ color: 'var(--color-accent)' }}
                        >
                          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{t('events.testAllTiers')}</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <ToggleControl
                      label={t('events.useCustomBg')}
                      checked={evt.useCustomBg}
                      onChange={(v) => updateEvent(eventKey, { useCustomBg: v })}
                    />
                  )}
                  {evt.useCustomBg && (
                    <>
                      {eventKey === 'superChat' || eventKey === 'membership' ? (
                        <>
                          <ColorControl
                            label={t('events.customHeaderBgColor')}
                            value={evt.customHeaderBgColor ?? evt.customBgColor}
                            onChange={(v) => updateEvent(eventKey, { customHeaderBgColor: v })}
                          />
                          <ColorControl
                            label={t('events.customBodyBgColor')}
                            value={evt.customBgColor}
                            onChange={(v) =>
                              updateEvent(eventKey, {
                                customHeaderBgColor: evt.customHeaderBgColor ?? evt.customBgColor,
                                customBgColor: v,
                              })
                            }
                          />
                        </>
                      ) : (
                        <ColorControl
                          label={t('events.customBgColor')}
                          value={evt.customBgColor}
                          onChange={(v) => updateEvent(eventKey, { customBgColor: v })}
                        />
                      )}
                      <ColorControl
                        label={t('events.customTextColor')}
                        value={evt.customTextColor}
                        onChange={(v) => updateEvent(eventKey, { customTextColor: v })}
                      />
                    </>
                  )}
                </SectionCard>
              );
            })}
          </>
        )}

        {activeTab === 'animation' && (
          <div className="flex flex-col gap-3">
            <div
              role="tablist"
              aria-label={t('tab.animation')}
              className="grid grid-cols-2 border p-1 gap-1"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
              }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={animSubTab === 'entrance'}
                onClick={() => setAnimSubTab('entrance')}
                className={`inline-flex h-8 items-center justify-center gap-1.5 text-xs transition-colors duration-150 ${
                  animSubTab === 'entrance'
                    ? 'font-semibold'
                    : 'font-medium hover:bg-white/[0.06] hover:text-slate-100'
                }`}
                style={{
                  backgroundColor: animSubTab === 'entrance' ? 'var(--color-secondary)' : undefined,
                  color:
                    animSubTab === 'entrance'
                      ? 'var(--color-on-secondary)'
                      : 'var(--color-muted-foreground)',
                }}
              >
                <span>{t('anim.tabEntrance')}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={animSubTab === 'exit'}
                onClick={() => setAnimSubTab('exit')}
                className={`inline-flex h-8 items-center justify-center gap-1.5 text-xs transition-colors duration-150 ${
                  animSubTab === 'exit'
                    ? 'font-semibold'
                    : 'font-medium hover:bg-white/[0.06] hover:text-slate-100'
                }`}
                style={{
                  backgroundColor: animSubTab === 'exit' ? 'var(--color-secondary)' : undefined,
                  color:
                    animSubTab === 'exit'
                      ? 'var(--color-on-secondary)'
                      : 'var(--color-muted-foreground)',
                }}
              >
                <span>{t('anim.tabExit')}</span>
                {config.animation.autoHideEnabled && (
                  <span
                    className="inline-block h-1.5 w-1.5 shrink-0"
                    style={{
                      borderRadius: '9999px',
                      backgroundColor:
                        animSubTab === 'exit' ? 'var(--color-on-secondary)' : 'var(--color-accent)',
                    }}
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            {animSubTab === 'entrance' && (
              <SectionCard title={t('anim.entranceTitle')}>
                <SliderControl
                  label={t('anim.durationMs')}
                  value={config.animation.durationMs}
                  min={100}
                  max={1000}
                  step={25}
                  unit="ms"
                  onChange={(v) => updateAnimation('durationMs', v)}
                />
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
                    {t('anim.easing')}
                  </span>
                  <div
                    role="radiogroup"
                    aria-label={t('anim.easing')}
                    className="grid grid-cols-2 gap-1 border p-1"
                    style={{
                      backgroundColor: 'var(--color-background)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    {(
                      [
                        { value: 'auto', label: t('anim.easingAuto'), full: true },
                        { value: 'smooth', label: t('anim.easingSmooth'), full: false },
                        { value: 'snappy', label: t('anim.easingSnappy'), full: false },
                        { value: 'bouncy', label: t('anim.easingBouncy'), full: false },
                        { value: 'linear', label: t('anim.easingLinear'), full: false },
                      ] as const
                    ).map((opt) => {
                      const active = (config.animation.easing ?? 'auto') === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            updateAnimation('easing', opt.value);
                            if (config.animation.entrance !== 'none') {
                              onTestAnimation?.();
                            }
                          }}
                          className={`${opt.full ? 'col-span-2 ' : ''}inline-flex h-7 items-center justify-center px-2 text-xs transition-colors duration-150 ${
                            active
                              ? 'font-bold'
                              : 'font-medium hover:bg-white/[0.06] hover:text-slate-100'
                          }`}
                          style={{
                            backgroundColor: active ? 'var(--color-accent)' : undefined,
                            color: active
                              ? 'var(--color-on-accent)'
                              : 'var(--color-muted-foreground)',
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <CardSelectControl
                  label={t('anim.entranceType')}
                  value={config.animation.entrance}
                  columns={2}
                  options={[
                    {
                      value: 'none',
                      label: t('anim.none'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex">
                            <Ban className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'fade',
                      label: t('anim.fade'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-in-fade">
                            <Contrast className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'slide-up',
                      label: t('anim.slideUp'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-in-slide-up">
                            <ArrowUp className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'slide-down',
                      label: t('anim.slideDown'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-in-slide-down">
                            <ArrowDown className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'slide-left',
                      label: t('anim.slideLeft'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-in-slide-left">
                            <ArrowLeft className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'slide-right',
                      label: t('anim.slideRight'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-in-slide-right">
                            <ArrowRight className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'zoom-out',
                      label: t('anim.zoomOut'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-in-zoom-out">
                            <ZoomOut className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'zoom-in',
                      label: t('anim.zoomIn'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-in-zoom-in">
                            <ZoomIn className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'pop',
                      label: t('anim.pop'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-in-pop">
                            <Sparkles className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'blur-in',
                      label: t('anim.blurIn'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-in-blur-in">
                            <Cloud className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'flip-x',
                      label: t('anim.flipX'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-in-flip-x">
                            <FlipVertical2 className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'wipe-right',
                      label: t('anim.wipeRight'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-in-wipe-right">
                            <PanelLeftOpen className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                  ]}
                  onChange={(v) => {
                    updateAnimation('entrance', v);
                    onTestAnimation?.();
                  }}
                />
              </SectionCard>
            )}

            {animSubTab === 'exit' && (
              <SectionCard title={t('anim.autoHideTitle')}>
                <ToggleControl
                  label={t('anim.autoHideEnabled')}
                  checked={config.animation.autoHideEnabled}
                  onChange={(v) => updateAnimation('autoHideEnabled', v)}
                />
                <SliderControl
                  label={t('anim.autoHideDelaySec')}
                  value={config.animation.autoHideDelaySec}
                  min={5}
                  max={120}
                  unit="s"
                  onChange={(v) => updateAnimation('autoHideDelaySec', v)}
                />
                <SliderControl
                  label={t('anim.autoHideFadeMs')}
                  value={config.animation.autoHideFadeMs}
                  min={200}
                  max={2000}
                  step={50}
                  unit="ms"
                  onChange={(v) => updateAnimation('autoHideFadeMs', v)}
                />
                <CardSelectControl
                  label={t('anim.exitType')}
                  value={config.animation.exitStyle ?? 'fade'}
                  columns={2}
                  options={[
                    {
                      value: 'none',
                      label: t('anim.exitNone'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-none">
                            <Ban className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'fade',
                      label: t('anim.exitFade'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-fade">
                            <Contrast className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'slide-up',
                      label: t('anim.exitSlideUp'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-slide-up">
                            <ArrowUp className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'slide-down',
                      label: t('anim.exitSlideDown'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-slide-down">
                            <ArrowDown className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'slide-left',
                      label: t('anim.exitSlideLeft'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-slide-left">
                            <ArrowLeft className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'slide-right',
                      label: t('anim.exitSlideRight'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-slide-right">
                            <ArrowRight className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'zoom-out',
                      label: t('anim.exitZoomOut'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-zoom-out">
                            <ZoomOut className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'zoom-in',
                      label: t('anim.exitZoomIn'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-zoom-in">
                            <ZoomIn className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'pop',
                      label: t('anim.exitPop'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-pop">
                            <Sparkles className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'blur-out',
                      label: t('anim.exitBlurOut'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-blur-out">
                            <Cloud className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'flip-x',
                      label: t('anim.exitFlipX'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-flip-x">
                            <FlipVertical2 className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'wipe-left',
                      label: t('anim.exitWipeLeft'),
                      preview: (
                        <div className="flex h-6 w-full items-center justify-center text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-accent)]">
                          <span className="inline-flex anim-preview-out-wipe-left">
                            <PanelLeftClose className="h-4 w-4" />
                          </span>
                        </div>
                      ),
                    },
                  ]}
                  onChange={(v) => {
                    updateAnimation('exitStyle', v);
                    if (config.animation.autoHideEnabled) {
                      onTestExitAnimation?.();
                    }
                  }}
                />
              </SectionCard>
            )}
          </div>
        )}

        {activeTab === 'customCss' && (
          <section
            className="flex flex-col flex-1 min-h-[420px] lg:min-h-0 border p-3 gap-3"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
            }}
          >
            <h3
              className="text-xs font-semibold uppercase tracking-wider shrink-0"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              {t('customCss.title')}
            </h3>
            <p className="text-xs shrink-0" style={{ color: 'var(--color-muted-foreground)' }}>
              {t('customCss.hint')}
            </p>
            <textarea
              value={config.customCss}
              onChange={(e) => onChange({ ...config, customCss: e.target.value })}
              placeholder={t('customCss.placeholder')}
              spellCheck={false}
              className="font-mono-code w-full flex-1 min-h-0 resize-none border p-3 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--color-input-bg)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            />
          </section>
        )}
        </div>
      </div>
        )}
      </div>
    </aside>
  );
};
