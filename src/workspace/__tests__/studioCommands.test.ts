import { describe, expect, it } from 'vitest';
import { getStudioShortcutBadge, matchStudioShortcut } from '../studioCommands';

const cleanCtx = { isEditable: false, anyModalOpen: false, isButton: false };

describe('Studio Command Registry', () => {
  it('matches primary shortcuts and respects modifier precedence', () => {
    expect(
      matchStudioShortcut({ key: 'k', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false }, cleanCtx)
    ).toBe('toggle-command-palette');

    expect(
      matchStudioShortcut({ key: 'z', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false }, cleanCtx)
    ).toBe('undo');

    expect(
      matchStudioShortcut({ key: 'z', ctrlKey: true, metaKey: false, shiftKey: true, altKey: false }, cleanCtx)
    ).toBe('redo');

    expect(
      matchStudioShortcut({ key: 's', ctrlKey: true, metaKey: false, shiftKey: true, altKey: false }, cleanCtx)
    ).toBe('save-preset');

    expect(
      matchStudioShortcut({ key: 's', ctrlKey: false, metaKey: false, shiftKey: false, altKey: true }, cleanCtx)
    ).toBe('share-url');

    expect(
      matchStudioShortcut({ key: 'r', ctrlKey: false, metaKey: false, shiftKey: true, altKey: true }, cleanCtx)
    ).toBe('reset-theme');

    expect(
      matchStudioShortcut({ key: 'r', ctrlKey: false, metaKey: false, shiftKey: true, altKey: false }, cleanCtx)
    ).toBe('toggle-raid');
  });

  it('enforces editable-field, modal, and button guards', () => {
    // Ctrl+K works inside inputs
    expect(
      matchStudioShortcut(
        { key: 'k', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false },
        { isEditable: true, anyModalOpen: false, isButton: false }
      )
    ).toBe('toggle-command-palette');

    // Alt+L is suppressed inside inputs
    expect(
      matchStudioShortcut(
        { key: 'l', ctrlKey: false, metaKey: false, shiftKey: false, altKey: true },
        { isEditable: true, anyModalOpen: false, isButton: false }
      )
    ).toBeNull();

    // Space is suppressed on buttons and when a modal is open
    expect(
      matchStudioShortcut(
        { key: ' ', code: 'Space', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false },
        { isEditable: false, anyModalOpen: false, isButton: true }
      )
    ).toBeNull();

    expect(
      matchStudioShortcut(
        { key: ' ', code: 'Space', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false },
        { isEditable: false, anyModalOpen: true, isButton: false }
      )
    ).toBeNull();

    expect(
      matchStudioShortcut(
        { key: ' ', code: 'Space', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false },
        cleanCtx
      )
    ).toBe('toggle-stream');
  });

  it('exposes consistent badge strings for CommandPalette', () => {
    expect(getStudioShortcutBadge('save-preset')).toBe('Ctrl+Shift+S');
    expect(getStudioShortcutBadge('copy-css')).toBe('Ctrl+Shift+C');
    expect(getStudioShortcutBadge('toggle-stream')).toBe('Space');
  });
});
