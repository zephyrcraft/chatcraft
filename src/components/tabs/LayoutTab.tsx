import React from 'react';
import { useI18n } from '../../i18n/I18nContext';
import type { ExtractedPalette } from '../../lib/paletteExtractor';
import type { ChatThemeConfig } from '../../types/theme';
import { SectionCard, ToggleControl } from '../controls/ControlPrimitives';
import { CardSurfaceSection } from './layout/CardSurfaceSection';
import { StructureSection } from './layout/StructureSection';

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

  const updateLayout = <K extends keyof ChatThemeConfig['layout']>(
    key: K,
    value: ChatThemeConfig['layout'][K]
  ) => onChangeLayout({ [key]: value } as Partial<ChatThemeConfig['layout']>);

  return (
    <>
      <StructureSection layout={layout} updateLayout={updateLayout} />

      <CardSurfaceSection
        layout={layout}
        onChangeLayout={onChangeLayout}
        updateLayout={updateLayout}
        onPaletteExtracted={onPaletteExtracted}
        onPaletteError={onPaletteError}
      />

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
