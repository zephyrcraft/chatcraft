import React, { useRef, useState } from 'react';
import {
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Plus,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { resolveCornerRadii } from '../../engine/cssGenerator';
import { useI18n } from '../../i18n/I18nContext';
import { compressImageFileToDataUrl, estimateDataUrlKb, sanitizeCssImageUrl } from '../../lib/imageCodec';
import { extractPaletteFromImage, type ExtractedPalette } from '../../lib/paletteExtractor';
import type { ChatThemeConfig } from '../../types/theme';
import {
  CardSelectControl,
  ColorControl,
  SectionCard,
  SegmentedControl,
  SliderControl,
  ToggleControl,
} from '../controls/ControlPrimitives';
import { StudioColorPicker } from '../controls/StudioColorPicker';

export interface LayoutTabProps {
  layout: ChatThemeConfig['layout'];
  onChangeLayout: (patch: Partial<ChatThemeConfig['layout']>) => void;
  onPaletteExtracted: (palette: ExtractedPalette) => void;
  onPaletteError: () => void;
}

export const LayoutTab: React.FC<LayoutTabProps> = ({
  layout,
  onChangeLayout,
  onPaletteExtracted,
  onPaletteError,
}) => {
  const { t } = useI18n();
  const [cardImageError, setCardImageError] = useState<string | null>(null);
  const cardImageInputRef = useRef<HTMLInputElement | null>(null);

  const safeCardImageUrl = sanitizeCssImageUrl(layout.cardImageUrl);

  const updateLayout = <K extends keyof ChatThemeConfig['layout']>(
    key: K,
    value: ChatThemeConfig['layout'][K]
  ) => onChangeLayout({ [key]: value } as Partial<ChatThemeConfig['layout']>);

  const handleCardImageUpload = async (file: File) => {
    setCardImageError(null);
    const result = await compressImageFileToDataUrl(file);
    if (!result.ok) {
      setCardImageError(t('layout.cardImageError'));
      return;
    }
    onChangeLayout({
      cardImageEnabled: true,
      cardImageUrl: result.dataUrl,
    });
  };

  const handleMatchColorsFromImage = async () => {
    const src = safeCardImageUrl;
    if (!src) return;
    const palette = await extractPaletteFromImage(src);
    if (!palette) {
      onPaletteError();
      return;
    }
    onPaletteExtracted(palette);
  };

  return (
    <>
      <SectionCard title={t('layout.structureTitle')}>
        <SegmentedControl
          label={t('layout.alignment')}
          value={layout.alignment}
          options={[
            { value: 'left', label: t('layout.alignLeft'), icon: <AlignLeft className="h-3.5 w-3.5" /> },
            { value: 'right', label: t('layout.alignRight'), icon: <AlignRight className="h-3.5 w-3.5" /> },
          ]}
          onChange={(v) => updateLayout('alignment', v)}
        />
        <CardSelectControl
          label={t('layout.messageLayout')}
          value={layout.messageLayout}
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
        {layout.messageLayout !== 'horizontal' && (
          <SegmentedControl
            label={t('layout.chatDirection')}
            value={layout.chatDirection ?? 'bottom-up'}
            options={[
              { value: 'bottom-up', label: t('layout.dirBottomUp'), icon: <ArrowUp className="h-3.5 w-3.5" /> },
              { value: 'top-down', label: t('layout.dirTopDown'), icon: <ArrowDown className="h-3.5 w-3.5" /> },
            ]}
            onChange={(v) => updateLayout('chatDirection', v)}
          />
        )}
        {layout.messageLayout === 'inline' && (
          <SegmentedControl
            label={t('layout.inlineSeparator')}
            value={layout.inlineSeparator ?? 'none'}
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
          value={layout.messageGap}
          min={0}
          max={28}
          onChange={(v) => updateLayout('messageGap', v)}
        />
        <SliderControl
          label={t('layout.paddingX')}
          value={layout.paddingX}
          min={0}
          max={28}
          onChange={(v) => updateLayout('paddingX', v)}
        />
        <SliderControl
          label={t('layout.paddingY')}
          value={layout.paddingY}
          min={0}
          max={24}
          onChange={(v) => updateLayout('paddingY', v)}
        />
        <SliderControl
          label={t('layout.maxWidth')}
          value={layout.maxWidth}
          min={50}
          max={100}
          unit="%"
          onChange={(v) => updateLayout('maxWidth', v)}
        />
        <SliderControl
          label={t('layout.maxMessageLines')}
          value={layout.maxMessageLines ?? 0}
          min={0}
          max={6}
          unit=""
          onChange={(v) => updateLayout('maxMessageLines', v)}
        />
      </SectionCard>

      <SectionCard title={t('layout.containerTitle')}>
        <ColorControl
          label={t('layout.bgColor')}
          value={layout.containerBgColor}
          onChange={(v) => updateLayout('containerBgColor', v)}
        />
        <SliderControl
          label={t('layout.bgOpacity')}
          value={layout.containerBgOpacity}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => updateLayout('containerBgOpacity', v)}
        />
        <ToggleControl
          label={t('layout.useGradientBg')}
          checked={Boolean(layout.useGradientBg)}
          onChange={(v) => updateLayout('useGradientBg', v)}
        />
        {layout.useGradientBg && (
          <>
            <ColorControl
              label={t('layout.gradientColor2')}
              value={layout.gradientColor2 ?? '#132A27'}
              onChange={(v) => updateLayout('gradientColor2', v)}
            />
            <SliderControl
              label={t('layout.gradientAngle')}
              value={layout.gradientAngle ?? 135}
              min={0}
              max={360}
              step={15}
              unit="°"
              onChange={(v) => updateLayout('gradientAngle', v)}
            />
          </>
        )}
        <ToggleControl
          label={t('layout.paletteCycle')}
          checked={Boolean(layout.paletteCycleEnabled)}
          onChange={(v) =>
            onChangeLayout({
              paletteCycleEnabled: v,
              paletteCycleColors:
                layout.paletteCycleColors && layout.paletteCycleColors.length >= 2
                  ? layout.paletteCycleColors
                  : ['#1B1726', '#132022', '#141B2D'],
            })
          }
        />
        {layout.paletteCycleEnabled && (() => {
          const colors =
            layout.paletteCycleColors && layout.paletteCycleColors.length >= 2
              ? layout.paletteCycleColors
              : ['#1B1726', '#132022', '#141B2D'];
          const fallbackPalette = ['#1B1726', '#132022', '#141B2D', '#231624', '#1E293B', '#271E16'];
          return (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {colors.map((hex, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-1 border px-1.5 py-1"
                    style={{
                      backgroundColor: 'var(--color-input-bg)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    <StudioColorPicker
                      ariaLabel={`${t('layout.paletteCycle')} #${idx + 1}`}
                      value={hex}
                      onChange={(nextHex) => {
                        const updated = colors.map((c, i) => (i === idx ? nextHex : c));
                        updateLayout('paletteCycleColors', updated);
                      }}
                      triggerClassName="h-5 w-5 shrink-0 border p-0"
                    />
                    <span
                      className="font-mono-code text-[10px] uppercase"
                      style={{ color: 'var(--color-foreground)' }}
                    >
                      {hex.toUpperCase()}
                    </span>
                    {colors.length > 2 && (
                      <button
                        type="button"
                        aria-label={`Remove cycle color ${idx + 1}`}
                        onClick={() =>
                          updateLayout(
                            'paletteCycleColors',
                            colors.filter((_, i) => i !== idx)
                          )
                        }
                        className="inline-flex h-4 w-4 items-center justify-center text-[var(--color-muted-foreground)] hover:text-[var(--color-destructive)]"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
                {colors.length < 6 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateLayout('paletteCycleColors', [
                        ...colors,
                        fallbackPalette[colors.length % fallbackPalette.length],
                      ])
                    }
                    className="inline-flex h-7 items-center gap-1 border border-dashed px-2 text-[10px] font-semibold transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                    style={{
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-muted-foreground)',
                    }}
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    <span>{t('layout.paletteCycleAdd')}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })()}
        <SegmentedControl
          label={t('composer.pattern')}
          value={layout.surfacePattern ?? 'none'}
          options={[
            { value: 'none', label: t('composer.patternNone') },
            { value: 'dots', label: t('composer.patternDots') },
            { value: 'grid', label: t('composer.patternGrid') },
            { value: 'stripes', label: t('composer.patternStripes') },
            { value: 'scanline', label: t('composer.patternScanline') },
          ]}
          onChange={(v) => updateLayout('surfacePattern', v)}
        />
        <ToggleControl
          label={t('layout.cardImageEnabled')}
          checked={Boolean(layout.cardImageEnabled)}
          onChange={(v) => {
            setCardImageError(null);
            updateLayout('cardImageEnabled', v);
          }}
        />
        {layout.cardImageEnabled && (
          <div
            className="flex flex-col gap-2 border p-2.5"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
            }}
          >
            <CardSelectControl
              label={t('layout.cardImageMode')}
              value={layout.cardImageMode ?? 'fill'}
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

            {(layout.cardImageMode ?? 'fill') === 'frame' && (
              <>
                <SliderControl
                  label={t('layout.cardImageFrameWidth')}
                  value={layout.cardImageBorderWidth ?? 14}
                  min={4}
                  max={36}
                  onChange={(v) => updateLayout('cardImageBorderWidth', v)}
                />
                <SliderControl
                  label={t('layout.cardImageSlice')}
                  value={layout.cardImageSlice ?? 24}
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
          value={layout.backdropBlur}
          min={0}
          max={24}
          onChange={(v) => updateLayout('backdropBlur', v)}
        />
        <SliderControl
          label={t('layout.borderRadius')}
          value={layout.borderRadius}
          min={0}
          max={28}
          onChange={(v) => {
            const currentStyle = layout.borderRadiusStyle ?? 'uniform';
            const nextStyle =
              v === 0 && currentStyle !== 'custom'
                ? 'square'
                : v > 0 && currentStyle === 'square'
                  ? 'uniform'
                  : currentStyle;
            const nextLayout: ChatThemeConfig['layout'] = {
              ...layout,
              borderRadius: v,
              borderRadiusStyle: nextStyle,
            };
            if (nextStyle !== 'custom') {
              nextLayout.borderRadiusCorners = resolveCornerRadii(nextLayout);
            }
            onChangeLayout(nextLayout);
          }}
        />
        <CardSelectControl
          label={t('layout.cornerStyle')}
          value={
            layout.borderRadius === 0 && (layout.borderRadiusStyle ?? 'uniform') === 'uniform'
              ? 'square'
              : (layout.borderRadiusStyle ?? 'uniform')
          }
          columns={3}
          options={[
            {
              value: 'square',
              label: t('layout.cornerSquare'),
              preview: (
                <div className="flex h-7 w-full items-center justify-center">
                  <div
                    className="h-5 w-10 border-2"
                    style={{
                      borderRadius: '0px',
                      borderColor:
                        layout.borderRadiusStyle === 'square' ||
                        (layout.borderRadius === 0 && (layout.borderRadiusStyle ?? 'uniform') === 'uniform')
                          ? 'var(--color-secondary)'
                          : 'var(--color-muted-foreground)',
                      backgroundColor: 'var(--color-muted)',
                    }}
                  />
                </div>
              ),
            },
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
                        (layout.borderRadiusStyle ?? 'uniform') === 'uniform' && layout.borderRadius > 0
                          ? 'var(--color-secondary)'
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
                        layout.borderRadiusStyle === 'bubble-bl'
                          ? 'var(--color-secondary)'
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
                        layout.borderRadiusStyle === 'bubble-br'
                          ? 'var(--color-secondary)'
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
                        layout.borderRadiusStyle === 'diagonal'
                          ? 'var(--color-secondary)'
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
                        layout.borderRadiusStyle === 'custom'
                          ? 'var(--color-secondary)'
                          : 'var(--color-muted-foreground)',
                      backgroundColor: 'var(--color-muted)',
                    }}
                  />
                </div>
              ),
            },
          ]}
          onChange={(v) => {
            const nextRadius =
              v === 'square'
                ? 0
                : layout.borderRadius === 0
                  ? 12
                  : layout.borderRadius;
            const nextLayout: ChatThemeConfig['layout'] = {
              ...layout,
              borderRadius: nextRadius,
              borderRadiusStyle: v,
            };
            nextLayout.borderRadiusCorners = resolveCornerRadii(
              v === 'custom' ? { ...layout, borderRadius: nextRadius } : nextLayout
            );
            onChangeLayout(nextLayout);
          }}
        />
        {layout.borderRadiusStyle === 'custom' && (() => {
          const corners = resolveCornerRadii(layout);
          const updateCorner = (corner: 'tl' | 'tr' | 'bl' | 'br', raw: string) => {
            const parsed = Number(raw);
            if (Number.isNaN(parsed)) return;
            const clamped = Math.max(0, Math.min(32, Math.round(parsed)));
            onChangeLayout({
              borderRadiusStyle: 'custom',
              borderRadiusCorners: { ...corners, [corner]: clamped },
            });
          };
          return (
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['tl', 'TL', corners.tl, t('layout.cornerTL')],
                  ['tr', 'TR', corners.tr, t('layout.cornerTR')],
                  ['bl', 'BL', corners.bl, t('layout.cornerBL')],
                  ['br', 'BR', corners.br, t('layout.cornerBR')],
                ] as Array<['tl' | 'tr' | 'bl' | 'br', string, number, string]>
              ).map(([cornerKey, shortLabel, val, fullLabel]) => (
                <label
                  key={cornerKey}
                  className="flex h-7 min-w-0 items-center justify-between gap-1 border px-1.5 transition-colors focus-within:border-[var(--color-secondary)]"
                  style={{
                    backgroundColor: 'var(--color-input-bg)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  <span
                    className="font-mono-code text-[10px] shrink-0 select-none"
                    style={{ color: 'var(--color-muted-foreground)' }}
                  >
                    {shortLabel}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={32}
                    step={1}
                    aria-label={fullLabel}
                    value={val}
                    onChange={(e) => updateCorner(cornerKey, e.target.value)}
                    className="w-full min-w-0 bg-transparent text-right font-mono-code text-[11px] outline-none"
                    style={{ color: 'var(--color-foreground)' }}
                  />
                </label>
              ))}
            </div>
          );
        })()}
        <SliderControl
          label={t('layout.borderWidth')}
          value={layout.borderWidth}
          min={0}
          max={6}
          onChange={(v) => updateLayout('borderWidth', v)}
        />
        <ColorControl
          label={t('layout.borderColor')}
          value={layout.borderColor}
          onChange={(v) => updateLayout('borderColor', v)}
        />
        <CardSelectControl
          label={t('layout.borderStyle')}
          value={layout.borderStyle}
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
                      borderTop: `2px solid ${layout.borderStyle === 'solid' ? 'var(--color-secondary)' : 'var(--color-muted-foreground)'}`,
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
                      borderTop: `2px dashed ${layout.borderStyle === 'dashed' ? 'var(--color-secondary)' : 'var(--color-muted-foreground)'}`,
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
                      borderTop: `2px dotted ${layout.borderStyle === 'dotted' ? 'var(--color-secondary)' : 'var(--color-muted-foreground)'}`,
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
          value={layout.accentBorderLeftWidth}
          min={0}
          max={8}
          onChange={(v) => updateLayout('accentBorderLeftWidth', v)}
        />
        <ColorControl
          label={t('layout.accentLeftColor')}
          value={layout.accentBorderLeftColor}
          onChange={(v) => updateLayout('accentBorderLeftColor', v)}
        />
        <SliderControl
          label={t('layout.accentRightWidth')}
          value={layout.accentBorderRightWidth ?? 0}
          min={0}
          max={8}
          onChange={(v) => updateLayout('accentBorderRightWidth', v)}
        />
        <ColorControl
          label={t('layout.accentRightColor')}
          value={layout.accentBorderRightColor ?? layout.accentBorderLeftColor}
          onChange={(v) => updateLayout('accentBorderRightColor', v)}
        />
        <CardSelectControl
          label={t('layout.shadowPreset')}
          value={layout.shadowPreset}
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
                      boxShadow: `0 4px 10px color-mix(in srgb, ${layout.shadowColor || '#000000'} 70%, transparent)`,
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
                      boxShadow: `3px 3px 0px ${layout.shadowColor || '#000000'}`,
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
                      boxShadow: `0 0 10px ${layout.shadowColor || '#5EEAD4'}`,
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
          value={layout.shadowColor}
          onChange={(v) => updateLayout('shadowColor', v)}
        />
        <ToggleControl
          label={t('layout.edgeFadeEnabled')}
          checked={Boolean(layout.edgeFadeEnabled)}
          onChange={(v) => updateLayout('edgeFadeEnabled', v)}
        />
        {layout.edgeFadeEnabled && (
          <SliderControl
            label={t('layout.edgeFadeSize')}
            value={layout.edgeFadeSize ?? 18}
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
          checked={layout.hideHeader}
          onChange={(v) => updateLayout('hideHeader', v)}
        />
        <ToggleControl
          label={t('layout.hideInput')}
          checked={layout.hideInput}
          onChange={(v) => updateLayout('hideInput', v)}
        />
        <ToggleControl
          label={t('layout.hideTicker')}
          checked={layout.hideTicker}
          onChange={(v) => updateLayout('hideTicker', v)}
        />
        <ToggleControl
          label={t('layout.hidePinned')}
          checked={layout.hidePinned}
          onChange={(v) => updateLayout('hidePinned', v)}
        />
        <ToggleControl
          label={t('layout.hideSystemMessages')}
          checked={layout.hideSystemMessages !== false}
          onChange={(v) => updateLayout('hideSystemMessages', v)}
        />
      </SectionCard>
    </>
  );
};
