import React from 'react';
import { AlignCenter, AlignLeft, AlignRight, Globe, Monitor } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import type { ChatThemeConfig } from '../../types/theme';
import {
  ColorControl,
  SectionCard,
  SegmentedControl,
  SliderControl,
  ToggleControl,
} from '../controls/ControlPrimitives';
import { FontPickerControl } from '../controls/FontPickerControl';

export interface TypographyTabProps {
  typography: ChatThemeConfig['typography'];
  cardBgColor?: string;
  onChangeTypography: (patch: Partial<ChatThemeConfig['typography']>) => void;
}

export const TypographyTab: React.FC<TypographyTabProps> = ({
  typography,
  cardBgColor,
  onChangeTypography,
}) => {
  const { t } = useI18n();

  const updateTypography = <K extends keyof ChatThemeConfig['typography']>(
    key: K,
    value: ChatThemeConfig['typography'][K]
  ) => onChangeTypography({ [key]: value } as Partial<ChatThemeConfig['typography']>);

  return (
    <>
      <SectionCard title={t('typo.fontTitle')}>
        <SegmentedControl
          label={t('typo.fontSource')}
          value={typography.fontSource}
          options={[
            { value: 'google', label: t('typo.sourceGoogle'), icon: <Globe className="h-3.5 w-3.5" /> },
            { value: 'custom', label: t('typo.sourceCustom'), icon: <Monitor className="h-3.5 w-3.5" /> },
          ]}
          onChange={(v) => updateTypography('fontSource', v)}
        />
        {typography.fontSource === 'google' ? (
          <FontPickerControl
            label={t('typo.googleFont')}
            value={typography.fontFamily}
            searchPlaceholder={t('typo.fontSearchPlaceholder')}
            useCustomLabel={t('typo.useCustomGoogleFont')}
            onChange={(v) => updateTypography('fontFamily', v)}
          />
        ) : (
          <div className="flex flex-col gap-1">
            <span id="custom-font-label" className="block text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
              {t('typo.customFont')}
            </span>
            <input
              type="text"
              aria-labelledby="custom-font-label"
              value={typography.fontFamily}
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
          checked={Boolean(typography.useSeparateAuthorFont)}
          onChange={(v) => {
            onChangeTypography({
              useSeparateAuthorFont: v,
              authorFontSource: typography.authorFontSource ?? 'google',
              authorFontFamily: typography.authorFontFamily ?? 'Space Grotesk',
            });
          }}
        />
        {typography.useSeparateAuthorFont && (
          <>
            <SegmentedControl
              label={t('typo.authorFontSource')}
              value={typography.authorFontSource ?? 'google'}
              options={[
                { value: 'google', label: t('typo.sourceGoogle'), icon: <Globe className="h-3.5 w-3.5" /> },
                { value: 'custom', label: t('typo.sourceCustom'), icon: <Monitor className="h-3.5 w-3.5" /> },
              ]}
              onChange={(v) => updateTypography('authorFontSource', v)}
            />
            {(typography.authorFontSource ?? 'google') === 'google' ? (
              <FontPickerControl
                label={t('typo.authorGoogleFont')}
                value={typography.authorFontFamily ?? 'Space Grotesk'}
                searchPlaceholder={t('typo.fontSearchPlaceholder')}
                useCustomLabel={t('typo.useCustomGoogleFont')}
                onChange={(v) => updateTypography('authorFontFamily', v)}
              />
            ) : (
              <div className="flex flex-col gap-1">
                <span id="custom-author-font-label" className="block text-xs font-medium" style={{ color: 'var(--color-foreground)' }}>
                  {t('typo.authorCustomFont')}
                </span>
                <input
                  type="text"
                  aria-labelledby="custom-author-font-label"
                  value={typography.authorFontFamily ?? ''}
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
          value={typography.authorSize}
          min={11}
          max={32}
          onChange={(v) => updateTypography('authorSize', v)}
        />
        <SliderControl
          label={t('typo.authorWeight')}
          value={typography.authorWeight}
          min={400}
          max={800}
          step={100}
          unit=""
          onChange={(v) => updateTypography('authorWeight', v)}
        />
        <SliderControl
          label={t('typo.messageSize')}
          value={typography.messageSize}
          min={11}
          max={32}
          onChange={(v) => updateTypography('messageSize', v)}
        />
        <SliderControl
          label={t('typo.messageWeight')}
          value={typography.messageWeight}
          min={400}
          max={800}
          step={100}
          unit=""
          onChange={(v) => updateTypography('messageWeight', v)}
        />
        <SliderControl
          label={t('typo.emoteSize')}
          value={typography.emoteSize ?? 20}
          min={14}
          max={40}
          onChange={(v) => updateTypography('emoteSize', v)}
        />
        <SliderControl
          label={t('typo.lineHeight')}
          value={typography.lineHeight}
          min={1.1}
          max={2.0}
          step={0.05}
          unit=""
          onChange={(v) => updateTypography('lineHeight', v)}
        />
        <SliderControl
          label={t('typo.letterSpacing')}
          value={typography.letterSpacing ?? 0}
          min={-1}
          max={4}
          step={0.25}
          unit="px"
          onChange={(v) => updateTypography('letterSpacing', v)}
        />
        <SegmentedControl
          label={t('typo.authorTransform')}
          value={typography.authorTransform ?? 'none'}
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
          checked={typography.authorItalic ?? false}
          onChange={(v) => updateTypography('authorItalic', v)}
        />
        <ToggleControl
          label={t('typo.messageItalic')}
          checked={typography.messageItalic ?? false}
          onChange={(v) => updateTypography('messageItalic', v)}
        />
        <SegmentedControl
          label={t('composer.textAlign')}
          value={typography.textAlign ?? 'left'}
          options={[
            { value: 'left', label: '', icon: <AlignLeft className="h-3.5 w-3.5" /> },
            { value: 'center', label: '', icon: <AlignCenter className="h-3.5 w-3.5" /> },
            { value: 'right', label: '', icon: <AlignRight className="h-3.5 w-3.5" /> },
          ]}
          onChange={(v) => updateTypography('textAlign', v)}
        />
        <ColorControl
          label={t('typo.messageColor')}
          value={typography.messageColor}
          contrastAgainst={cardBgColor}
          onChange={(v) => updateTypography('messageColor', v)}
        />
        <ToggleControl
          label={t('composer.textGradient')}
          checked={Boolean(typography.textGradientEnabled)}
          onChange={(v) =>
            onChangeTypography({
              textGradientEnabled: v,
              textGradientColor2: typography.textGradientColor2 ?? '#5EEAD4',
              textGradientAngle: typography.textGradientAngle ?? 90,
            })
          }
        />
        {typography.textGradientEnabled && (
          <>
            <ColorControl
              label={t('composer.boxGradColor2')}
              value={typography.textGradientColor2 ?? '#5EEAD4'}
              onChange={(v) => updateTypography('textGradientColor2', v)}
            />
            <SliderControl
              label={t('layout.gradientAngle')}
              value={typography.textGradientAngle ?? 90}
              min={0}
              max={360}
              step={15}
              unit="°"
              onChange={(v) => updateTypography('textGradientAngle', v)}
            />
          </>
        )}
      </SectionCard>

      <SectionCard title={t('typo.outlineTitle')}>
        <SliderControl
          label={t('typo.authorOutlineWidth')}
          value={typography.authorOutlineWidth ?? typography.textOutlineWidth}
          min={0}
          max={4}
          step={0.5}
          onChange={(v) => updateTypography('authorOutlineWidth', v)}
        />
        <SliderControl
          label={t('typo.messageOutlineWidth')}
          value={typography.textOutlineWidth}
          min={0}
          max={4}
          step={0.5}
          onChange={(v) => {
            const nextAuthor =
              typography.authorOutlineWidth ?? typography.textOutlineWidth;
            onChangeTypography({
              authorOutlineWidth: nextAuthor,
              textOutlineWidth: v,
            });
          }}
        />
        <ColorControl
          label={t('typo.outlineColor')}
          value={typography.textOutlineColor}
          onChange={(v) => updateTypography('textOutlineColor', v)}
        />
        <ToggleControl
          label={t('typo.glowEnabled')}
          checked={typography.textGlowEnabled ?? false}
          onChange={(v) => updateTypography('textGlowEnabled', v)}
        />
        {typography.textGlowEnabled && (
          <>
            <SliderControl
              label={t('typo.glowBlur')}
              value={typography.textGlowBlur ?? 8}
              min={2}
              max={20}
              step={1}
              onChange={(v) => updateTypography('textGlowBlur', v)}
            />
            <ColorControl
              label={t('typo.glowColor')}
              value={typography.textGlowColor ?? '#38BDF8'}
              onChange={(v) => updateTypography('textGlowColor', v)}
            />
          </>
        )}
      </SectionCard>
    </>
  );
};
