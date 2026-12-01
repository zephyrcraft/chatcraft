import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Locale } from '../types/theme';
import { enTranslations, type TranslationKey } from './translations';

const LOCALE_STORAGE_KEY = 'chatcraft_locale';

let cachedIdTranslations: Record<TranslationKey, string> | null = null;

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function detectInitialLocale(initialLocale?: Locale): Locale {
  if (initialLocale) return initialLocale;
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'en' || saved === 'id') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export const I18nProvider: React.FC<{ initialLocale?: Locale; children: React.ReactNode }> = ({
  initialLocale,
  children,
}) => {
  const [locale, setLocaleState] = useState<Locale>(() => detectInitialLocale(initialLocale));
  const [idDict, setIdDict] = useState<Record<TranslationKey, string> | null>(
    () => cachedIdTranslations
  );

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (locale !== 'id' || idDict) return;
    let cancelled = false;
    void import('./translationsId').then((mod) => {
      cachedIdTranslations = mod.idTranslations;
      if (!cancelled) {
        setIdDict(mod.idTranslations);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [locale, idDict]);

  const t = useCallback(
    (key: TranslationKey): string =>
      (locale === 'id' ? idDict?.[key] : undefined) ?? enTranslations[key] ?? key,
    [locale, idDict]
  );

  return <I18nContext.Provider value={{ locale, setLocale, t }}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}
