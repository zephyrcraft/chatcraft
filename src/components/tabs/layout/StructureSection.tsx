import React from 'react';
import { AlignLeft, AlignRight, ArrowDown, ArrowUp } from 'lucide-react';
import { useI18n } from '../../../i18n/I18nContext';
import type { ChatThemeConfig } from '../../../types/theme';
import {
  CardSelectControl,
  SectionCard,
  SegmentedControl,
  SliderControl,
} from '../../controls/ControlPrimitives';

export interface StructureSectionProps {
  layout: ChatThemeConfig['layout'];
  updateLayout: <K extends keyof ChatThemeConfig['layout']>(
    key: K,
    value: ChatThemeConfig['layout'][K]
  ) => void;
}

export const StructureSection: React.FC<StructureSectionProps> = ({ layout, updateLayout }) => {
  const { t } = useI18n();
  return (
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
                  className="flex h-10 w-full items-end gap-1 border p-2"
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
  );
};
