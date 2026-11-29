import React from 'react';
import { Sparkles } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import type { TranslationKey } from '../../i18n/translations';
import type { ChatThemeConfig, SpecialEventConfig } from '../../types/theme';
import {
  ColorControl,
  SectionCard,
  SegmentedControl,
  SliderControl,
  ToggleControl,
} from '../controls/ControlPrimitives';

export interface EventsTabProps {
  events: ChatThemeConfig['events'];
  onUpdateEvent: (
    eventKey: keyof ChatThemeConfig['events'],
    patch: Partial<SpecialEventConfig>
  ) => void;
  onTestSuperChatTiers?: () => void;
}

const EVENT_ENTRIES: Array<[keyof ChatThemeConfig['events'], TranslationKey]> = [
  ['superChat', 'events.superChat'],
  ['superSticker', 'events.superSticker'],
  ['membership', 'events.membership'],
  ['gift', 'events.gift'],
];

export const EventsTab: React.FC<EventsTabProps> = ({
  events,
  onUpdateEvent,
  onTestSuperChatTiers,
}) => {
  const { t } = useI18n();

  return (
    <>
      {EVENT_ENTRIES.map(([eventKey, titleKey]) => {
        const evt = events[eventKey];
        return (
          <SectionCard key={eventKey} title={t(titleKey)}>
            <ToggleControl
              label={t('events.show')}
              checked={evt.show}
              onChange={(v) => onUpdateEvent(eventKey, { show: v })}
            />
            <SliderControl
              label={t('events.borderRadius')}
              value={evt.borderRadius}
              min={0}
              max={24}
              onChange={(v) => onUpdateEvent(eventKey, { borderRadius: v })}
            />
            <SliderControl
              label={t('events.scale')}
              value={evt.scale}
              min={0.75}
              max={1.25}
              step={0.05}
              unit="x"
              onChange={(v) => onUpdateEvent(eventKey, { scale: v })}
            />
            <ToggleControl
              label={t('events.shimmer')}
              checked={Boolean(evt.shimmer)}
              onChange={(v) => onUpdateEvent(eventKey, { shimmer: v })}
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
                  onChange={(v) => onUpdateEvent(eventKey, { useCustomBg: v === 'custom' })}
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
                onChange={(v) => onUpdateEvent(eventKey, { useCustomBg: v })}
              />
            )}
            {evt.useCustomBg && (
              <>
                {eventKey === 'superChat' || eventKey === 'membership' ? (
                  <>
                    <ColorControl
                      label={t('events.customHeaderBgColor')}
                      value={evt.customHeaderBgColor ?? evt.customBgColor}
                      onChange={(v) => onUpdateEvent(eventKey, { customHeaderBgColor: v })}
                    />
                    <ColorControl
                      label={t('events.customBodyBgColor')}
                      value={evt.customBgColor}
                      onChange={(v) =>
                        onUpdateEvent(eventKey, {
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
                    onChange={(v) => onUpdateEvent(eventKey, { customBgColor: v })}
                  />
                )}
                <ColorControl
                  label={t('events.customTextColor')}
                  value={evt.customTextColor}
                  onChange={(v) => onUpdateEvent(eventKey, { customTextColor: v })}
                />
              </>
            )}
          </SectionCard>
        );
      })}
    </>
  );
};
