import { describe, expect, it } from 'vitest';
import { enTranslations } from '../translations';
import { idTranslations } from '../translationsId';

describe('i18n translations', () => {
  it('has identical key sets for EN and ID with no empty values', () => {
    const enKeys = Object.keys(enTranslations).sort();
    const idKeys = Object.keys(idTranslations).sort();
    expect(enKeys).toEqual(idKeys);
    expect(enKeys.length).toBeGreaterThan(40);
    for (const key of enKeys) {
      expect(enTranslations[key as keyof typeof enTranslations].trim()).not.toBe('');
      expect(idTranslations[key as keyof typeof idTranslations].trim()).not.toBe('');
    }
  });
});
