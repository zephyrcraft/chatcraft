import { describe, expect, it } from 'vitest';
import { translations } from '../translations';

describe('i18n translations', () => {
  it('has identical key sets for EN and ID with no empty values', () => {
    const enKeys = Object.keys(translations.en).sort();
    const idKeys = Object.keys(translations.id).sort();
    expect(enKeys).toEqual(idKeys);
    expect(enKeys.length).toBeGreaterThan(40);
    for (const key of enKeys) {
      expect(translations.en[key as keyof typeof translations.en].trim()).not.toBe('');
      expect(translations.id[key as keyof typeof translations.id].trim()).not.toBe('');
    }
  });
});
