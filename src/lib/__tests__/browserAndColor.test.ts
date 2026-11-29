import { describe, expect, it, vi } from 'vitest';
import { sanitizeCssColor, sanitizeOptionalCssColor } from '../colorValidation';
import { copyTextToClipboard, downloadBlob } from '../browserActions';

describe('colorValidation', () => {
  it('accepts valid hex, rgb, rgba, and transparent values and rejects injection payloads', () => {
    expect(sanitizeCssColor('#D4F92A', '#000')).toBe('#D4F92A');
    expect(sanitizeCssColor('#fff', '#000')).toBe('#fff');
    expect(sanitizeCssColor('rgba(10, 20, 30, 0.5)', '#000')).toBe('rgba(10, 20, 30, 0.5)');
    expect(sanitizeCssColor('transparent', '#000')).toBe('transparent');
    expect(sanitizeCssColor('red; } @import url(https://evil.example);', '#000')).toBe('#000');
    expect(sanitizeOptionalCssColor(undefined, undefined)).toBeUndefined();
    expect(sanitizeOptionalCssColor('bad-color', undefined)).toBeUndefined();
    expect(sanitizeOptionalCssColor('#38BDF8', undefined)).toBe('#38BDF8');
  });
});

describe('browserActions', () => {
  it('downloads a blob and revokes its object URL', () => {
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    const createUrl = vi.fn().mockReturnValue('blob:mock');
    const revokeUrl = vi.fn();
    URL.createObjectURL = createUrl;
    URL.revokeObjectURL = revokeUrl;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    try {
      downloadBlob('hello', 'test.txt', 'text/plain;charset=utf-8');
      expect(createUrl).toHaveBeenCalledTimes(1);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(revokeUrl).toHaveBeenCalledWith('blob:mock');
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
      clickSpy.mockRestore();
    }
  });

  it('copies text using navigator.clipboard when available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    expect(await copyTextToClipboard('css-text')).toBe(true);
    expect(writeText).toHaveBeenCalledWith('css-text');
  });
});
