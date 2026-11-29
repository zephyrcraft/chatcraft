import React from 'react';
import { useI18n } from '../../i18n/I18nContext';

export interface CustomCssTabProps {
  value: string;
  onChange: (next: string) => void;
}

export const CustomCssTab: React.FC<CustomCssTabProps> = ({ value, onChange }) => {
  const { t } = useI18n();

  return (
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
        value={value}
        onChange={(e) => onChange(e.target.value)}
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
  );
};
