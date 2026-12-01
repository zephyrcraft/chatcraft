import React from 'react';
import { useI18n } from '../../i18n/I18nContext';
import type { ChatThemeConfig } from '../../types/theme';
import {
  CardSelectControl,
  ColorControl,
  SectionCard,
  SegmentedControl,
  SliderControl,
  ToggleControl,
} from '../controls/ControlPrimitives';

export interface AvatarMetaTabProps {
  avatarAndMeta: ChatThemeConfig['avatarAndMeta'];
  cardBgColor?: string;
  onChangeMeta: (patch: Partial<ChatThemeConfig['avatarAndMeta']>) => void;
}

export const AvatarMetaTab: React.FC<AvatarMetaTabProps> = ({
  avatarAndMeta,
  cardBgColor,
  onChangeMeta,
}) => {
  const { t } = useI18n();

  const updateMeta = <K extends keyof ChatThemeConfig['avatarAndMeta']>(
    key: K,
    value: ChatThemeConfig['avatarAndMeta'][K]
  ) => onChangeMeta({ [key]: value } as Partial<ChatThemeConfig['avatarAndMeta']>);

  return (
    <>
      <SectionCard title={t('meta.avatarTitle')}>
        <ToggleControl
          label={t('meta.showAvatar')}
          checked={avatarAndMeta.showAvatar}
          onChange={(v) => updateMeta('showAvatar', v)}
        />
        <SliderControl
          label={t('meta.avatarSize')}
          value={avatarAndMeta.avatarSize}
          min={16}
          max={48}
          onChange={(v) => updateMeta('avatarSize', v)}
        />
        <CardSelectControl
          label={t('meta.avatarShape')}
          value={avatarAndMeta.avatarShape}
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
                        avatarAndMeta.avatarShape === 'circle'
                          ? 'var(--color-secondary)'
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
                        avatarAndMeta.avatarShape === 'rounded'
                          ? 'var(--color-secondary)'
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
                        avatarAndMeta.avatarShape === 'square'
                          ? 'var(--color-secondary)'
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
          value={avatarAndMeta.avatarBorderWidth}
          min={0}
          max={4}
          onChange={(v) => updateMeta('avatarBorderWidth', v)}
        />
        <ColorControl
          label={t('meta.avatarBorderColor')}
          value={avatarAndMeta.avatarBorderColor}
          onChange={(v) => updateMeta('avatarBorderColor', v)}
        />
      </SectionCard>

      <SectionCard title={t('meta.badgesTitle')}>
        <ToggleControl
          label={t('meta.showBadges')}
          checked={avatarAndMeta.showBadges}
          onChange={(v) => updateMeta('showBadges', v)}
        />
        <SliderControl
          label={t('meta.badgeSize')}
          value={avatarAndMeta.badgeSize}
          min={12}
          max={28}
          onChange={(v) => updateMeta('badgeSize', v)}
        />
        <SliderControl
          label={t('meta.badgeGap')}
          value={avatarAndMeta.badgeGap ?? 4}
          min={0}
          max={12}
          onChange={(v) => updateMeta('badgeGap', v)}
        />
        <ToggleControl
          label={t('meta.badgeGlow')}
          checked={Boolean(avatarAndMeta.badgeGlow)}
          onChange={(v) => updateMeta('badgeGlow', v)}
        />
        <SegmentedControl
          label={t('meta.emoteAnimation')}
          value={avatarAndMeta.emoteAnimation ?? 'none'}
          columns={4}
          options={[
            { value: 'none', label: t('meta.emoteAnimNone') },
            { value: 'pop', label: t('meta.emoteAnimPop') },
            { value: 'wiggle', label: t('meta.emoteAnimWiggle') },
            { value: 'float', label: t('meta.emoteAnimFloat') },
          ]}
          onChange={(v) => updateMeta('emoteAnimation', v)}
        />
        <ToggleControl
          label={t('meta.showTimestamp')}
          checked={avatarAndMeta.showTimestamp}
          onChange={(v) => updateMeta('showTimestamp', v)}
        />
        <ColorControl
          label={t('meta.timestampColor')}
          value={avatarAndMeta.timestampColor}
          contrastAgainst={cardBgColor}
          onChange={(v) => updateMeta('timestampColor', v)}
        />
        <SliderControl
          label={t('meta.timestampSize')}
          value={avatarAndMeta.timestampSize}
          min={10}
          max={18}
          onChange={(v) => updateMeta('timestampSize', v)}
        />
      </SectionCard>
    </>
  );
};
