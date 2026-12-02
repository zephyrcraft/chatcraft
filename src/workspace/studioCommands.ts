/**
 * Declarative Studio Command & Keyboard Shortcut Registry.
 * Single source of truth for global keybinding dispatch (App.tsx)
 * and shortcut badge labels (CommandPalette.tsx).
 */

export type StudioCommandId =
  | 'toggle-command-palette'
  | 'undo'
  | 'redo'
  | 'copy-css'
  | 'save-preset'
  | 'reset-theme'
  | 'toggle-language'
  | 'share-url'
  | 'export-json'
  | 'import-json'
  | 'open-ai-theme'
  | 'test-all-tiers'
  | 'toggle-flash'
  | 'cycle-scene'
  | 'export-png'
  | 'clear-messages'
  | 'toggle-pet'
  | 'open-tour'
  | 'open-guide'
  | 'toggle-raid'
  | 'test-message'
  | 'toggle-stream';

export interface ShortcutBinding {
  id: StudioCommandId;
  badge: string;
  key?: string;
  code?: string;
  mod?: boolean;
  shift?: boolean;
  alt?: boolean;
  allowInEditable?: boolean;
  requireNoModal?: boolean;
  ignoreOnButton?: boolean;
}

export const STUDIO_SHORTCUTS: readonly ShortcutBinding[] = [
  { id: 'toggle-command-palette', badge: 'Ctrl+K', key: 'k', mod: true, allowInEditable: true },
  { id: 'undo', badge: 'Ctrl+Z', key: 'z', mod: true, shift: false },
  { id: 'redo', badge: 'Ctrl+Y', key: 'y', mod: true },
  { id: 'redo', badge: 'Ctrl+Shift+Z', key: 'z', mod: true, shift: true },
  { id: 'copy-css', badge: 'Ctrl+Shift+C', key: 'c', mod: true, shift: true },
  { id: 'save-preset', badge: 'Ctrl+Shift+S', key: 's', mod: true, shift: true },
  { id: 'reset-theme', badge: 'Alt+Shift+R', key: 'r', alt: true, shift: true, mod: false },
  { id: 'toggle-language', badge: 'Alt+L', key: 'l', alt: true, shift: false, mod: false },
  { id: 'share-url', badge: 'Alt+S', key: 's', alt: true, shift: false, mod: false },
  { id: 'export-json', badge: 'Alt+E', key: 'e', alt: true, shift: false, mod: false },
  { id: 'import-json', badge: 'Alt+I', key: 'i', alt: true, shift: false, mod: false },
  { id: 'open-ai-theme', badge: 'Alt+A', key: 'a', alt: true, shift: false, mod: false },
  { id: 'test-all-tiers', badge: 'Alt+T', key: 't', alt: true, shift: false, mod: false },
  { id: 'toggle-flash', badge: 'Alt+B', key: 'b', alt: true, shift: false, mod: false },
  { id: 'cycle-scene', badge: 'Alt+V', key: 'v', alt: true, shift: false, mod: false },
  { id: 'export-png', badge: 'Alt+P', key: 'p', alt: true, shift: false, mod: false },
  { id: 'clear-messages', badge: 'Alt+C', key: 'c', alt: true, shift: false, mod: false },
  { id: 'toggle-pet', badge: 'Alt+M', key: 'm', alt: true, shift: false, mod: false },
  { id: 'open-tour', badge: 'Alt+G', key: 'g', alt: true, shift: false, mod: false },
  { id: 'open-guide', badge: '?', key: '?', mod: false, alt: false, requireNoModal: true },
  { id: 'toggle-raid', badge: 'Shift+R', key: 'r', mod: false, alt: false, shift: true, requireNoModal: true },
  { id: 'test-message', badge: 'Shift+T', key: 't', mod: false, alt: false, shift: true, requireNoModal: true },
  { id: 'toggle-stream', badge: 'Space', code: 'Space', mod: false, alt: false, shift: false, requireNoModal: true, ignoreOnButton: true },
];

export interface ShortcutEventLike {
  key: string;
  code?: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

export interface ShortcutGuardContext {
  isEditable: boolean;
  anyModalOpen: boolean;
  isButton: boolean;
}

export function matchStudioShortcut(
  event: ShortcutEventLike,
  ctx: ShortcutGuardContext
): StudioCommandId | null {
  const mod = event.ctrlKey || event.metaKey;
  const key = event.key.toLowerCase();

  for (const binding of STUDIO_SHORTCUTS) {
    if (ctx.isEditable && !binding.allowInEditable) continue;
    if (binding.requireNoModal && ctx.anyModalOpen) continue;
    if (binding.ignoreOnButton && ctx.isButton) continue;

    if (binding.mod !== undefined && mod !== binding.mod) continue;
    if (binding.shift !== undefined && event.shiftKey !== binding.shift) continue;
    if (binding.alt !== undefined && event.altKey !== binding.alt) continue;

    if (binding.code !== undefined) {
      if (event.code !== binding.code) continue;
    } else if (binding.key !== undefined) {
      if (binding.key === '?' ? event.key !== '?' : key !== binding.key) continue;
    } else {
      continue;
    }

    return binding.id;
  }

  return null;
}

const BADGE_MAP = new Map<StudioCommandId, string>();
for (const binding of STUDIO_SHORTCUTS) {
  if (!BADGE_MAP.has(binding.id)) {
    BADGE_MAP.set(binding.id, binding.badge);
  }
}

export function getStudioShortcutBadge(id: StudioCommandId): string {
  return BADGE_MAP.get(id) ?? '';
}
