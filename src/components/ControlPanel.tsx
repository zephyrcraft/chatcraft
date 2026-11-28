import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Code2,
  Download,
  Gift,
  ImagePlus,
  LayoutTemplate,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Trash2,
  Type,
  Upload,
  UserCircle2,
  Users,
  Wand2,
} from 'lucide-react';
import { GOOGLE_FONTS } from '../data/fonts';
import { useI18n } from '../i18n/I18nContext';
import type { TranslationKey } from '../i18n/translations';
import { compressImageFileToDataUrl, estimateDataUrlKb } from '../lib/imageCodec';
import { extractPaletteFromImage } from '../lib/paletteExtractor';
import type {
  ChatThemeConfig,
  RoleStyleConfig,
  SavedPreset,
  SpecialEventConfig,
} from '../types/theme';
import {
  ColorControl,
  SectionCard,
  SelectControl,
  SliderControl,
  ToggleControl,
} from './controls/ControlPrimitives';
import { PresetGallery } from './PresetGallery';

type TabId =
  | 'presets'
  | 'layout'
  | 'typography'
  | 'avatarMeta'
  | 'roles'
  | 'events'
  | 'animation'
  | 'customCss';

interface ControlPanelProps {
  config: ChatThemeConfig;
  activePresetId: string | null;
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
  activePresetId,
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
}) => {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<TabId>('presets');
  const [collapsed, setCollapsed] = useState(false);
  const [cardImageError, setCardImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cardImageInputRef = useRef<HTMLInputElement | null>(null);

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

  const handleMatchColorsFromImage = async () => {
    const src = config.layout.cardImageUrl?.trim();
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
            ? 'sm:w-14 overflow-x-auto sm:overflow-hidden'
            : 'sm:border-r sm:w-[180px] overflow-x-auto sm:overflow-hidden'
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
          className={`flex sm:flex-col flex-1 gap-2 p-3 sm:overflow-y-auto ${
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
                className={`inline-flex h-8 items-center whitespace-nowrap text-xs font-medium transition-colors duration-150 ${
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
                {!collapsed && <span>{label}</span>}
              </button>
            );
          })}
        </div>

        {(onImportJsonFile || onExportJson) && (
          <>
            <div
              className="hidden sm:block my-1 h-px w-full shrink-0"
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
              className={`inline-flex h-8 items-center justify-center whitespace-nowrap border border-dashed text-xs font-bold transition-colors duration-150 hover:bg-red-500/15 ${
                collapsed ? 'w-8 px-0' : 'w-full gap-2 px-2 text-left'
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
              activeTab === 'customCss' ? 'h-full overflow-hidden' : 'md:overflow-y-auto'
            }`}
          >
        <div
          key={activeTab}
          className={`flex flex-col gap-2 p-3 animate-panel-in ${
            activeTab === 'customCss' ? 'flex-1 min-h-0' : ''
          }`}
        >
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
              <SelectControl
                label={t('layout.alignment')}
                value={config.layout.alignment}
                options={[
                  { value: 'left', label: t('layout.alignLeft') },
                  { value: 'right', label: t('layout.alignRight') },
                ]}
                onChange={(v) => updateLayout('alignment', v as 'left' | 'right')}
              />
              <SelectControl
                label={t('layout.messageLayout')}
                value={config.layout.messageLayout}
                options={[
                  { value: 'inline', label: t('layout.flowInline') },
                  { value: 'stacked', label: t('layout.flowStacked') },
                  { value: 'horizontal', label: t('layout.flowHorizontal') },
                ]}
                onChange={(v) => updateLayout('messageLayout', v as ChatThemeConfig['layout']['messageLayout'])}
              />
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
                  <SelectControl
                    label={t('layout.cardImageMode')}
                    value={config.layout.cardImageMode ?? 'fill'}
                    options={[
                      { value: 'fill', label: t('layout.cardImageFill') },
                      { value: 'frame', label: t('layout.cardImageFrame') },
                    ]}
                    onChange={(v) => updateLayout('cardImageMode', v as 'fill' | 'frame')}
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
                    {config.layout.cardImageUrl && (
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

                  {config.layout.cardImageUrl?.startsWith('data:') ? (
                    <div
                      className="flex items-center gap-2 border p-1.5"
                      style={{
                        backgroundColor: 'var(--color-card)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      <img
                        src={config.layout.cardImageUrl}
                        alt="Card image preview"
                        className="h-8 w-12 shrink-0 border border-white/10 object-cover"
                      />
                      <span
                        className="font-mono-code text-[11px] truncate"
                        style={{ color: 'var(--color-muted-foreground)' }}
                      >
                        {t('layout.cardImageEmbedded')} ({estimateDataUrlKb(config.layout.cardImageUrl)} KB)
                      </span>
                    </div>
                  ) : (
                    <input
                      type="url"
                      value={config.layout.cardImageUrl ?? ''}
                      onChange={(e) => {
                        setCardImageError(null);
                        updateLayout('cardImageUrl', e.target.value);
                      }}
                      placeholder={t('layout.cardImageUrlPlaceholder')}
                      className="h-8 w-full border px-2.5 text-xs"
                      style={{
                        backgroundColor: 'var(--color-input-bg)',
                        borderColor: 'var(--color-border)',
                        color: 'var(--color-foreground)',
                      }}
                    />
                  )}

                  <p className="text-[10px] leading-snug" style={{ color: 'var(--color-muted-foreground)' }}>
                    {t('layout.cardImageHint')}
                  </p>

                  {cardImageError && (
                    <p className="text-[11px] font-medium" style={{ color: 'var(--color-destructive)' }}>
                      {cardImageError}
                    </p>
                  )}

                  {config.layout.cardImageUrl && (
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
                onChange={(v) => updateLayout('borderRadius', v)}
              />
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
              <SelectControl
                label={t('layout.shadowPreset')}
                value={config.layout.shadowPreset}
                options={[
                  { value: 'none', label: t('layout.shadowNone') },
                  { value: 'soft', label: t('layout.shadowSoft') },
                  { value: 'hard', label: t('layout.shadowHard') },
                  { value: 'neon', label: t('layout.shadowNeon') },
                ]}
                onChange={(v) =>
                  updateLayout('shadowPreset', v as ChatThemeConfig['layout']['shadowPreset'])
                }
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
              <SelectControl
                label={t('typo.fontSource')}
                value={config.typography.fontSource}
                options={[
                  { value: 'google', label: t('typo.sourceGoogle') },
                  { value: 'custom', label: t('typo.sourceCustom') },
                ]}
                onChange={(v) => updateTypography('fontSource', v as 'google' | 'custom')}
              />
              {config.typography.fontSource === 'google' ? (
                <SelectControl
                  label={t('typo.googleFont')}
                  value={config.typography.fontFamily}
                  options={GOOGLE_FONTS.map((f) => ({ value: f.family, label: f.family }))}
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
                  <SelectControl
                    label={t('typo.authorFontSource')}
                    value={config.typography.authorFontSource ?? 'google'}
                    options={[
                      { value: 'google', label: t('typo.sourceGoogle') },
                      { value: 'custom', label: t('typo.sourceCustom') },
                    ]}
                    onChange={(v) => updateTypography('authorFontSource', v as 'google' | 'custom')}
                  />
                  {(config.typography.authorFontSource ?? 'google') === 'google' ? (
                    <SelectControl
                      label={t('typo.authorGoogleFont')}
                      value={config.typography.authorFontFamily ?? 'Space Grotesk'}
                      options={GOOGLE_FONTS.map((f) => ({ value: f.family, label: f.family }))}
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
              <ColorControl
                label={t('typo.messageColor')}
                value={config.typography.messageColor}
                onChange={(v) => updateTypography('messageColor', v)}
              />
            </SectionCard>

            <SectionCard title={t('typo.outlineTitle')}>
              <SliderControl
                label={t('typo.outlineWidth')}
                value={config.typography.textOutlineWidth}
                min={0}
                max={4}
                step={0.5}
                onChange={(v) => updateTypography('textOutlineWidth', v)}
              />
              <ColorControl
                label={t('typo.outlineColor')}
                value={config.typography.textOutlineColor}
                onChange={(v) => updateTypography('textOutlineColor', v)}
              />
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
              <SelectControl
                label={t('meta.avatarShape')}
                value={config.avatarAndMeta.avatarShape}
                options={[
                  { value: 'circle', label: t('meta.shapeCircle') },
                  { value: 'rounded', label: t('meta.shapeRounded') },
                  { value: 'square', label: t('meta.shapeSquare') },
                ]}
                onChange={(v) =>
                  updateMeta('avatarShape', v as ChatThemeConfig['avatarAndMeta']['avatarShape'])
                }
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
                  <ToggleControl
                    label={t('events.useCustomBg')}
                    checked={evt.useCustomBg}
                    onChange={(v) => updateEvent(eventKey, { useCustomBg: v })}
                  />
                  {evt.useCustomBg && (
                    <>
                      <ColorControl
                        label={t('events.customBgColor')}
                        value={evt.customBgColor}
                        onChange={(v) => updateEvent(eventKey, { customBgColor: v })}
                      />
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
          <>
            <SectionCard title={t('anim.entranceTitle')}>
              <SelectControl
                label={t('anim.entranceType')}
                value={config.animation.entrance}
                options={[
                  { value: 'none', label: t('anim.none') },
                  { value: 'fade', label: t('anim.fade') },
                  { value: 'slide-up', label: t('anim.slideUp') },
                  { value: 'slide-down', label: t('anim.slideDown') },
                  { value: 'slide-left', label: t('anim.slideLeft') },
                  { value: 'slide-right', label: t('anim.slideRight') },
                  { value: 'pop', label: t('anim.pop') },
                  { value: 'zoom-in', label: t('anim.zoomIn') },
                  { value: 'zoom-out', label: t('anim.zoomOut') },
                  { value: 'blur-in', label: t('anim.blurIn') },
                  { value: 'flip-x', label: t('anim.flipX') },
                  { value: 'wipe-right', label: t('anim.wipeRight') },
                ]}
                onChange={(v) => {
                  updateAnimation('entrance', v as ChatThemeConfig['animation']['entrance']);
                  onTestAnimation?.();
                }}
              />
              <SliderControl
                label={t('anim.durationMs')}
                value={config.animation.durationMs}
                min={100}
                max={1000}
                step={25}
                unit="ms"
                onChange={(v) => updateAnimation('durationMs', v)}
              />
            </SectionCard>

            <SectionCard title={t('anim.autoHideTitle')}>
              <ToggleControl
                label={t('anim.autoHideEnabled')}
                checked={config.animation.autoHideEnabled}
                onChange={(v) => updateAnimation('autoHideEnabled', v)}
              />
              <SelectControl
                label={t('anim.exitType')}
                value={config.animation.exitStyle ?? 'fade'}
                options={[
                  { value: 'fade', label: t('anim.exitFade') },
                  { value: 'slide-up', label: t('anim.exitSlideUp') },
                  { value: 'slide-down', label: t('anim.exitSlideDown') },
                  { value: 'slide-left', label: t('anim.exitSlideLeft') },
                  { value: 'slide-right', label: t('anim.exitSlideRight') },
                  { value: 'zoom-out', label: t('anim.exitZoomOut') },
                  { value: 'blur-out', label: t('anim.exitBlurOut') },
                  { value: 'flip-x', label: t('anim.exitFlipX') },
                  { value: 'wipe-left', label: t('anim.exitWipeLeft') },
                ]}
                onChange={(v) => {
                  updateAnimation(
                    'exitStyle',
                    v as NonNullable<ChatThemeConfig['animation']['exitStyle']>
                  );
                  if (config.animation.autoHideEnabled) {
                    onTestExitAnimation?.();
                  }
                }}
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
            </SectionCard>
          </>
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
