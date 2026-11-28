import { DEFAULT_THEME_CONFIG } from '../data/presets';
import type { ChatThemeConfig, RoleStyleConfig, SavedPreset, SpecialEventConfig } from '../types/theme';

const ACTIVE_CONFIG_KEY = 'chatcraft_active_config_v3';
const SAVED_PRESETS_KEY = 'chatcraft_saved_presets';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeRole(base: RoleStyleConfig, incoming: unknown): RoleStyleConfig {
  if (!isRecord(incoming)) return { ...base };
  return {
    authorColor: typeof incoming.authorColor === 'string' ? incoming.authorColor : base.authorColor,
    usePill: typeof incoming.usePill === 'boolean' ? incoming.usePill : base.usePill,
    pillBgColor: typeof incoming.pillBgColor === 'string' ? incoming.pillBgColor : base.pillBgColor,
    useMessageOverride:
      typeof incoming.useMessageOverride === 'boolean'
        ? incoming.useMessageOverride
        : base.useMessageOverride,
    messageColorOverride:
      typeof incoming.messageColorOverride === 'string'
        ? incoming.messageColorOverride
        : base.messageColorOverride,
    useCardHighlight:
      typeof incoming.useCardHighlight === 'boolean'
        ? incoming.useCardHighlight
        : (base.useCardHighlight ?? false),
    cardBgColor:
      typeof incoming.cardBgColor === 'string'
        ? incoming.cardBgColor
        : (base.cardBgColor ?? '#181A1F'),
    cardBorderColor:
      typeof incoming.cardBorderColor === 'string'
        ? incoming.cardBorderColor
        : (base.cardBorderColor ?? '#34D399'),
  };
}

function mergeEvent(base: SpecialEventConfig, incoming: unknown): SpecialEventConfig {
  if (!isRecord(incoming)) return { ...base };
  return {
    show: typeof incoming.show === 'boolean' ? incoming.show : base.show,
    borderRadius:
      typeof incoming.borderRadius === 'number' && Number.isFinite(incoming.borderRadius)
        ? incoming.borderRadius
        : base.borderRadius,
    scale:
      typeof incoming.scale === 'number' && Number.isFinite(incoming.scale)
        ? incoming.scale
        : base.scale,
    useCustomBg: typeof incoming.useCustomBg === 'boolean' ? incoming.useCustomBg : base.useCustomBg,
    customBgColor:
      typeof incoming.customBgColor === 'string' ? incoming.customBgColor : base.customBgColor,
    customTextColor:
      typeof incoming.customTextColor === 'string' ? incoming.customTextColor : base.customTextColor,
  };
}

export function isLikelyConfigObject(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value)) return false;
  return (
    value.version === 1 ||
    isRecord(value.layout) ||
    isRecord(value.typography) ||
    isRecord(value.roles)
  );
}

export function mergeWithDefaults(partial: unknown): ChatThemeConfig {
  if (!isRecord(partial)) {
    return structuredClone(DEFAULT_THEME_CONFIG);
  }
  const base = DEFAULT_THEME_CONFIG;
  const layoutIn = isRecord(partial.layout) ? partial.layout : {};
  const typoIn = isRecord(partial.typography) ? partial.typography : {};
  const metaIn = isRecord(partial.avatarAndMeta) ? partial.avatarAndMeta : {};
  const rolesIn = isRecord(partial.roles) ? partial.roles : {};
  const eventsIn = isRecord(partial.events) ? partial.events : {};
  const animIn = isRecord(partial.animation) ? partial.animation : {};

  return {
    version: 1,
    layout: {
      ...base.layout,
      ...(layoutIn as Partial<ChatThemeConfig['layout']>),
    },
    typography: {
      ...base.typography,
      ...(typoIn as Partial<ChatThemeConfig['typography']>),
    },
    avatarAndMeta: {
      ...base.avatarAndMeta,
      ...(metaIn as Partial<ChatThemeConfig['avatarAndMeta']>),
    },
    roles: {
      regular: mergeRole(base.roles.regular, rolesIn.regular),
      member: mergeRole(base.roles.member, rolesIn.member),
      moderator: mergeRole(base.roles.moderator, rolesIn.moderator),
      owner: mergeRole(base.roles.owner, rolesIn.owner),
    },
    events: {
      superChat: mergeEvent(base.events.superChat, eventsIn.superChat),
      superSticker: mergeEvent(base.events.superSticker, eventsIn.superSticker),
      membership: mergeEvent(base.events.membership, eventsIn.membership),
      gift: mergeEvent(base.events.gift, eventsIn.gift),
    },
    animation: {
      ...base.animation,
      ...(animIn as Partial<ChatThemeConfig['animation']>),
    },
    customCss: typeof partial.customCss === 'string' ? partial.customCss : base.customCss,
  };
}

export function loadActiveConfig(): ChatThemeConfig {
  try {
    const raw = localStorage.getItem(ACTIVE_CONFIG_KEY);
    if (!raw) return structuredClone(DEFAULT_THEME_CONFIG);
    const parsed: unknown = JSON.parse(raw);
    if (!isLikelyConfigObject(parsed)) {
      return structuredClone(DEFAULT_THEME_CONFIG);
    }
    return mergeWithDefaults(parsed);
  } catch {
    return structuredClone(DEFAULT_THEME_CONFIG);
  }
}

export function saveActiveConfig(config: ChatThemeConfig): void {
  try {
    localStorage.setItem(ACTIVE_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota or private mode errors gracefully
  }
}

export function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(SAVED_PRESETS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => isRecord(item) && typeof item.id === 'string' && typeof item.name === 'string')
      .map((item) => ({
        id: item.id as string,
        name: item.name as string,
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
        config: mergeWithDefaults(item.config),
      }));
  } catch {
    return [];
  }
}

export function saveCustomPreset(name: string, config: ChatThemeConfig): SavedPreset[] {
  const trimmed = name.trim() || 'Untitled Preset';
  const existing = loadSavedPresets();
  const matchIdx = existing.findIndex((p) => p.name.toLowerCase() === trimmed.toLowerCase());
  const entry: SavedPreset = {
    id: matchIdx >= 0 ? existing[matchIdx].id : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed,
    updatedAt: new Date().toISOString(),
    config: mergeWithDefaults(config),
  };

  const next =
    matchIdx >= 0
      ? existing.map((item, idx) => (idx === matchIdx ? entry : item))
      : [entry, ...existing];

  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function deleteCustomPreset(id: string): SavedPreset[] {
  const next = loadSavedPresets().filter((p) => p.id !== id);
  try {
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function exportAllPresetsToJson(presets: SavedPreset[]): string {
  return JSON.stringify(
    {
      app: 'ChatCraft',
      type: 'presets-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      presets,
    },
    null,
    2
  );
}

export function importAllPresetsFromJson(
  raw: string
): { ok: true; presets: SavedPreset[]; importedCount: number } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(raw);
    const list = Array.isArray(parsed)
      ? parsed
      : isRecord(parsed) && Array.isArray(parsed.presets)
        ? parsed.presets
        : null;
    if (!list) {
      return { ok: false, error: 'Backup file does not contain a presets array.' };
    }

    const incoming: SavedPreset[] = list
      .filter(
        (item): item is Record<string, unknown> =>
          isRecord(item) && typeof item.name === 'string' && isLikelyConfigObject(item.config)
      )
      .map((item) => ({
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: (item.name as string).trim() || 'Imported Preset',
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
        config: mergeWithDefaults(item.config),
      }));

    if (incoming.length === 0) {
      return { ok: false, error: 'No valid presets found in backup file.' };
    }

    const existing = loadSavedPresets();
    const byName = new Map<string, SavedPreset>();
    for (const p of existing) {
      byName.set(p.name.toLowerCase(), p);
    }
    for (const p of incoming) {
      byName.set(p.name.toLowerCase(), p);
    }
    const merged = Array.from(byName.values());
    try {
      localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage quota errors
    }
    return { ok: true, presets: merged, importedCount: incoming.length };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }
}

export function exportConfigToJson(config: ChatThemeConfig, name?: string): string {
  const payload = {
    app: 'ChatCraft',
    version: 1,
    name: name?.trim() || 'ChatCraft Theme',
    exportedAt: new Date().toISOString(),
    config,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedJson(
  raw: string
): { ok: true; config: ChatThemeConfig; name?: string } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return { ok: false, error: 'JSON root must be an object.' };
    }

    const candidate = isRecord(parsed.config) ? parsed.config : parsed;
    if (!isLikelyConfigObject(candidate)) {
      return { ok: false, error: 'Missing required ChatCraft theme configuration fields.' };
    }

    return {
      ok: true,
      config: mergeWithDefaults(candidate),
      name: typeof parsed.name === 'string' ? parsed.name : undefined,
    };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }
}
