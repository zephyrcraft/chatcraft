import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  Camera,
  Code2,
  Compass,
  Copy,
  Download,
  Eye,
  Flame,
  Gift,
  Globe,
  Layers,
  LayoutTemplate,
  MessageSquarePlus,
  Monitor,
  Palette,
  Play,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Share2,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Undo2,
  Upload,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { BUILT_IN_PRESETS } from '../data/presets';
import { useI18n } from '../i18n/I18nContext';
import { enTranslations, type TranslationKey } from '../i18n/translations';
import { getStudioShortcutBadge } from '../workspace/studioCommands';
import type { ChatThemeConfig, SavedPreset } from '../types/theme';
import type { ControlTabId } from './ControlPanel';

interface CommandPaletteProps {
  open: boolean;
  savedPresets: SavedPreset[];
  builtInOverrides?: Record<string, ChatThemeConfig>;
  canUndo: boolean;
  canRedo: boolean;
  onClose: () => void;
  onNavigateTab: (tab: ControlTabId) => void;
  onSelectPreset: (presetId: string, config: ChatThemeConfig) => void;
  onCopyCss: () => void;
  onToggleStream: () => void;
  onToggleRaid: () => void;
  onSendTestMessage?: () => void;
  onTestSuperChatTiers?: () => void;
  onToggleFlashCheck?: () => void;
  onCycleSceneMode?: () => void;
  onExportPng?: () => void;
  onClearMessages?: () => void;
  onToggleMascot?: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onSavePreset?: () => void;
  onShareUrl: () => void;
  onExportJson: () => void;
  onImportJson?: () => void;
  onOpenAiTheme?: () => void;
  onOpenGuide: () => void;
  onOpenTour?: () => void;
}

type CommandGroup = 'settings' | 'presets' | 'actions';

interface CommandItem {
  id: string;
  group: CommandGroup;
  label: string;
  subtitle?: string;
  shortcut?: string;
  keywords: string;
  icon: React.ReactNode;
  accentColor?: string;
  run: () => void;
}

const SETTING_ENTRIES: ReadonlyArray<{
  id: string;
  tab: ControlTabId;
  labelKey: TranslationKey;
  extraKeywords: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'set-alignment',
    tab: 'layout',
    labelKey: 'layout.alignment',
    extraKeywords: 'left right align posisi kiri kanan',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-flow',
    tab: 'layout',
    labelKey: 'layout.messageLayout',
    extraKeywords: 'inline stacked horizontal bottom bar ticker flow',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-chat-direction',
    tab: 'layout',
    labelKey: 'layout.chatDirection',
    extraKeywords: 'top down bottom up reverse scroll arah aliran chat',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-inline-separator',
    tab: 'layout',
    labelKey: 'layout.inlineSeparator',
    extraKeywords: 'colon dash arrow dot separator pemisah nama pesan',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-corner-style',
    tab: 'layout',
    labelKey: 'layout.cornerStyle',
    extraKeywords: 'border radius bubble asymmetric diagonal custom corners sudut kartu',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-border-style',
    tab: 'layout',
    labelKey: 'layout.borderStyle',
    extraKeywords: 'solid dashed dotted border garis tepi kartu',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-bg',
    tab: 'layout',
    labelKey: 'layout.bgColor',
    extraKeywords: 'background opacity gradient blur transparent latar transparan',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-card-image',
    tab: 'layout',
    labelKey: 'layout.cardImageEnabled',
    extraKeywords: '9-slice frame fill upload image gambar kartu',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-accent-bar',
    tab: 'layout',
    labelKey: 'layout.accentLeftWidth',
    extraKeywords: 'border left right accent bar garis aksen kiri kanan',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-shadow',
    tab: 'layout',
    labelKey: 'layout.shadowPreset',
    extraKeywords: 'drop shadow soft hard neon glow bayangan',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-surface-pattern',
    tab: 'layout',
    labelKey: 'composer.pattern',
    extraKeywords: 'surface pattern dots grid stripes scanline crt pola tekstur',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-edge-fade',
    tab: 'layout',
    labelKey: 'layout.edgeFadeEnabled',
    extraKeywords: 'fade mask top left pudar tepi',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-hide-chrome',
    tab: 'layout',
    labelKey: 'layout.chromeTitle',
    extraKeywords: 'hide header input ticker pinned system youtube ui sembunyikan',
    icon: <LayoutTemplate className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-font',
    tab: 'typography',
    labelKey: 'typo.fontTitle',
    extraKeywords: 'google font custom system family huruf jenis tulisan',
    icon: <Type className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-author-font',
    tab: 'typography',
    labelKey: 'typo.separateAuthorFont',
    extraKeywords: 'author username font pairing nama pengirim',
    icon: <Type className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-outline',
    tab: 'typography',
    labelKey: 'typo.outlineTitle',
    extraKeywords: 'stroke outline glow neon text shadow author message border teks',
    icon: <Type className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-author-transform',
    tab: 'typography',
    labelKey: 'typo.authorTransform',
    extraKeywords: 'uppercase lowercase capitalize italic letter spacing kapitalisasi miring jarak huruf',
    icon: <Type className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-text-align',
    tab: 'typography',
    labelKey: 'composer.textAlign',
    extraKeywords: 'text align left center right rata kiri tengah kanan',
    icon: <Type className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-text-gradient',
    tab: 'typography',
    labelKey: 'composer.textGradient',
    extraKeywords: 'text gradient color gradasi warna teks',
    icon: <Type className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-component-composer',
    tab: 'component',
    labelKey: 'tab.component',
    extraKeywords: 'component composer freeform transform element surface media fx motion delay komposer elemen',
    icon: <Layers className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-avatar',
    tab: 'avatarMeta',
    labelKey: 'meta.avatarShape',
    extraKeywords: 'avatar circle rounded square photo profile foto profil',
    icon: <UserCircle2 className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-badges',
    tab: 'avatarMeta',
    labelKey: 'meta.badgesTitle',
    extraKeywords: 'badge timestamp time jam waktu lencana',
    icon: <UserCircle2 className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-roles',
    tab: 'roles',
    labelKey: 'tab.roles',
    extraKeywords: 'regular member moderator owner pill tag highlight hide avatar badges peran sembunyikan',
    icon: <Users className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-events',
    tab: 'events',
    labelKey: 'tab.events',
    extraKeywords: 'super chat superchat sticker membership live gift shimmer header body color donasi warna',
    icon: <Gift className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-entrance',
    tab: 'animation',
    labelKey: 'anim.entranceTitle',
    extraKeywords: 'animation entrance fade slide pop zoom blur flip wipe easing smooth snappy bouncy linear masuk',
    icon: <Sparkles className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-exit',
    tab: 'animation',
    labelKey: 'anim.autoHideTitle',
    extraKeywords: 'auto hide exit fade out delay duration keluar hilang',
    icon: <Sparkles className="h-3.5 w-3.5" />,
  },
  {
    id: 'set-custom-css',
    tab: 'customCss',
    labelKey: 'customCss.title',
    extraKeywords: 'custom css overrides code kode tambahan',
    icon: <Code2 className="h-3.5 w-3.5" />,
  },
];

function bilingualKeywords(key: TranslationKey, localized?: string): string {
  const enVal = enTranslations[key];
  return localized && localized !== enVal ? `${enVal} ${localized}` : enVal;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  savedPresets,
  builtInOverrides = {},
  canUndo,
  canRedo,
  onClose,
  onNavigateTab,
  onSelectPreset,
  onCopyCss,
  onToggleStream,
  onToggleRaid,
  onSendTestMessage,
  onTestSuperChatTiers,
  onToggleFlashCheck,
  onCycleSceneMode,
  onExportPng,
  onClearMessages,
  onToggleMascot,
  onUndo,
  onRedo,
  onReset,
  onSavePreset,
  onShareUrl,
  onExportJson,
  onImportJson,
  onOpenAiTheme,
  onOpenGuide,
  onOpenTour,
}) => {
  const { locale, setLocale, t } = useI18n();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, [open]);

  const allItems = useMemo<CommandItem[]>(() => {
    const tabLabels: Record<ControlTabId, string> = {
      presets: t('tab.presets'),
      layout: t('tab.layout'),
      component: t('tab.component'),
      typography: t('tab.typography'),
      avatarMeta: t('tab.avatarMeta'),
      roles: t('tab.roles'),
      events: t('tab.events'),
      animation: t('tab.animation'),
      customCss: t('tab.customCss'),
    };

    const settingItems: CommandItem[] = SETTING_ENTRIES.map((entry) => ({
      id: entry.id,
      group: 'settings',
      label: t(entry.labelKey),
      subtitle: tabLabels[entry.tab],
      keywords: `${bilingualKeywords(entry.labelKey)} ${entry.extraKeywords}`.toLowerCase(),
      icon: entry.icon,
      run: () => onNavigateTab(entry.tab),
    }));

    const builtInPresetItems: CommandItem[] = BUILT_IN_PRESETS.map((preset) => {
      const nameKey = preset.nameKey as TranslationKey;
      const descKey = preset.descriptionKey as TranslationKey;
      const overridden = preset.id !== 'youtube-default' ? builtInOverrides[preset.id] : undefined;
      const effectiveConfig = overridden ?? preset.config;
      return {
        id: `preset-${preset.id}`,
        group: 'presets',
        label: t(nameKey),
        subtitle: t(descKey),
        keywords: `preset ${preset.id} ${bilingualKeywords(nameKey)} ${bilingualKeywords(descKey)}`.toLowerCase(),
        icon: <Palette className="h-3.5 w-3.5" />,
        accentColor: overridden
          ? effectiveConfig.layout.accentBorderLeftColor || preset.previewColors.accent
          : preset.previewColors.accent,
        run: () => onSelectPreset(preset.id, structuredClone(effectiveConfig)),
      };
    });

    const savedPresetItems: CommandItem[] = savedPresets.map((saved) => ({
      id: `saved-${saved.id}`,
      group: 'presets',
      label: saved.name,
      subtitle: t('presets.tabSaved'),
      keywords: `preset saved tersimpan ${saved.name}`.toLowerCase(),
      icon: <Palette className="h-3.5 w-3.5" />,
      accentColor: saved.config.layout.accentBorderLeftColor || '#5EEAD4',
      run: () => onSelectPreset(saved.id, structuredClone(saved.config)),
    }));

    const actionItems: CommandItem[] = [
      // 1. Primary action
      {
        id: 'act-copy-css',
        group: 'actions',
        label: t('cmd.actionCopyCss'),
        shortcut: getStudioShortcutBadge('copy-css'),
        keywords: `${bilingualKeywords('cmd.actionCopyCss')} copy salin css clipboard`.toLowerCase(),
        icon: <Copy className="h-3.5 w-3.5" />,
        run: onCopyCss,
      },
      // 2. Preview & testing controls
      {
        id: 'act-toggle-stream',
        group: 'actions',
        label: t('cmd.actionToggleStream'),
        shortcut: getStudioShortcutBadge('toggle-stream'),
        keywords: `${bilingualKeywords('cmd.actionToggleStream')} play pause auto stream preview`.toLowerCase(),
        icon: <Play className="h-3.5 w-3.5" />,
        run: onToggleStream,
      },
      ...(onSendTestMessage
        ? [
            {
              id: 'act-send-test',
              group: 'actions' as const,
              label: t('cmd.actionSendTest'),
              shortcut: getStudioShortcutBadge('test-message'),
              keywords: `${bilingualKeywords('cmd.actionSendTest')} test message sample kirim pesan tes`.toLowerCase(),
              icon: <MessageSquarePlus className="h-3.5 w-3.5" />,
              run: onSendTestMessage,
            },
          ]
        : []),
      {
        id: 'act-raid',
        group: 'actions',
        label: t('cmd.actionTriggerRaid'),
        shortcut: getStudioShortcutBadge('toggle-raid'),
        keywords: `${bilingualKeywords('cmd.actionTriggerRaid')} raid hype flood preview`.toLowerCase(),
        icon: <Flame className="h-3.5 w-3.5" />,
        run: onToggleRaid,
      },
      ...(onTestSuperChatTiers
        ? [
            {
              id: 'act-superchat-tiers',
              group: 'actions' as const,
              label: t('cmd.actionTestSuperChat'),
              shortcut: getStudioShortcutBadge('test-all-tiers'),
              keywords: `${bilingualKeywords('cmd.actionTestSuperChat')} superchat super chat tiers donasi`.toLowerCase(),
              icon: <Sparkles className="h-3.5 w-3.5" />,
              run: onTestSuperChatTiers,
            },
          ]
        : []),
      ...(onToggleFlashCheck
        ? [
            {
              id: 'act-flash-check',
              group: 'actions' as const,
              label: t('cmd.actionToggleFlash'),
              shortcut: getStudioShortcutBadge('toggle-flash'),
              keywords: `${bilingualKeywords('cmd.actionToggleFlash')} flash bright white contrast wcag latar terang`.toLowerCase(),
              icon: <Sun className="h-3.5 w-3.5" />,
              run: onToggleFlashCheck,
            },
          ]
        : []),
      ...(onCycleSceneMode
        ? [
            {
              id: 'act-cycle-scene',
              group: 'actions' as const,
              label: t('cmd.actionCycleScene'),
              shortcut: getStudioShortcutBadge('cycle-scene'),
              keywords: `${bilingualKeywords('cmd.actionCycleScene')} scene mode 16:9 9:16 vertical mockup kanvas`.toLowerCase(),
              icon: <Monitor className="h-3.5 w-3.5" />,
              run: onCycleSceneMode,
            },
          ]
        : []),
      ...(onExportPng
        ? [
            {
              id: 'act-export-png',
              group: 'actions' as const,
              label: t('cmd.actionExportPng'),
              shortcut: getStudioShortcutBadge('export-png'),
              keywords: `${bilingualKeywords('cmd.actionExportPng')} screenshot png image export gambar`.toLowerCase(),
              icon: <Camera className="h-3.5 w-3.5" />,
              run: onExportPng,
            },
          ]
        : []),
      ...(onClearMessages
        ? [
            {
              id: 'act-clear-messages',
              group: 'actions' as const,
              label: t('cmd.actionClearMessages'),
              shortcut: getStudioShortcutBadge('clear-messages'),
              keywords: `${bilingualKeywords('cmd.actionClearMessages')} clear empty messages bersihkan pesan`.toLowerCase(),
              icon: <Trash2 className="h-3.5 w-3.5" />,
              run: onClearMessages,
            },
          ]
        : []),
      // 3. Save, share, file I/O, studio preferences & help
      ...(onSavePreset
        ? [
            {
              id: 'act-save-preset',
              group: 'actions' as const,
              label: t('cmd.actionSavePreset'),
              shortcut: getStudioShortcutBadge('save-preset'),
              keywords: `${bilingualKeywords('cmd.actionSavePreset')} save preset new custom simpan baru`.toLowerCase(),
              icon: <Save className="h-3.5 w-3.5" />,
              run: onSavePreset,
            },
          ]
        : []),
      {
        id: 'act-share',
        group: 'actions',
        label: t('header.shareUrl'),
        shortcut: getStudioShortcutBadge('share-url'),
        keywords: `${bilingualKeywords('header.shareUrl')} share link bagikan url`.toLowerCase(),
        icon: <Share2 className="h-3.5 w-3.5" />,
        run: onShareUrl,
      },
      ...(onImportJson
        ? [
            {
              id: 'act-import',
              group: 'actions' as const,
              label: t('header.importJson'),
              shortcut: getStudioShortcutBadge('import-json'),
              keywords: `${bilingualKeywords('header.importJson')} import json file load muat`.toLowerCase(),
              icon: <Download className="h-3.5 w-3.5" />,
              run: onImportJson,
            },
          ]
        : []),
      ...(onOpenAiTheme
        ? [
            {
              id: 'act-ai-theme',
              group: 'actions' as const,
              label: t('command.openAiTheme'),
              shortcut: getStudioShortcutBadge('open-ai-theme'),
              keywords: `${bilingualKeywords('command.openAiTheme')} ai llm llms.txt prompt json generate chatgpt claude gemini`.toLowerCase(),
              icon: <Bot className="h-3.5 w-3.5" />,
              run: onOpenAiTheme,
            },
          ]
        : []),
      {
        id: 'act-export',
        group: 'actions',
        label: t('header.exportJson'),
        shortcut: getStudioShortcutBadge('export-json'),
        keywords: `${bilingualKeywords('header.exportJson')} export backup json download`.toLowerCase(),
        icon: <Upload className="h-3.5 w-3.5" />,
        run: onExportJson,
      },
      {
        id: 'act-lang',
        group: 'actions',
        label: `${t('header.switchLang')} (${locale === 'en' ? 'ID' : 'EN'})`,
        shortcut: getStudioShortcutBadge('toggle-language'),
        keywords: `${bilingualKeywords('header.switchLang')} language bahasa english indonesia en id`.toLowerCase(),
        icon: <Globe className="h-3.5 w-3.5" />,
        run: () => setLocale(locale === 'en' ? 'id' : 'en'),
      },
      ...(onToggleMascot
        ? [
            {
              id: 'act-toggle-mascot',
              group: 'actions' as const,
              label: t('cmd.actionToggleMascot'),
              shortcut: getStudioShortcutBadge('toggle-pet'),
              keywords: `${bilingualKeywords('cmd.actionToggleMascot')} pet mascot hide show maskot kucing rubah`.toLowerCase(),
              icon: <Eye className="h-3.5 w-3.5" />,
              run: onToggleMascot,
            },
          ]
        : []),
      {
        id: 'act-guide',
        group: 'actions',
        label: t('header.obsGuide'),
        shortcut: getStudioShortcutBadge('open-guide'),
        keywords: `${bilingualKeywords('header.obsGuide')} obs setup help panduan cara pasang`.toLowerCase(),
        icon: <BookOpen className="h-3.5 w-3.5" />,
        run: onOpenGuide,
      },
      ...(onOpenTour
        ? [
            {
              id: 'act-tour',
              group: 'actions' as const,
              label: t('header.tour'),
              shortcut: getStudioShortcutBadge('open-tour'),
              keywords: `${bilingualKeywords('header.tour')} tour walkthrough onboarding guide tur panduan kenalan`.toLowerCase(),
              icon: <Compass className="h-3.5 w-3.5" />,
              run: onOpenTour,
            },
          ]
        : []),
      // 4. History & destructive actions
      ...(canUndo
        ? [
            {
              id: 'act-undo',
              group: 'actions' as const,
              label: t('header.undo'),
              shortcut: getStudioShortcutBadge('undo'),
              keywords: `${bilingualKeywords('header.undo')} undo batal`.toLowerCase(),
              icon: <Undo2 className="h-3.5 w-3.5" />,
              run: onUndo,
            },
          ]
        : []),
      ...(canRedo
        ? [
            {
              id: 'act-redo',
              group: 'actions' as const,
              label: t('header.redo'),
              shortcut: getStudioShortcutBadge('redo'),
              keywords: `${bilingualKeywords('header.redo')} redo ulang`.toLowerCase(),
              icon: <Redo2 className="h-3.5 w-3.5" />,
              run: onRedo,
            },
          ]
        : []),
      {
        id: 'act-reset',
        group: 'actions',
        label: t('header.reset'),
        shortcut: getStudioShortcutBadge('reset-theme'),
        keywords: `${bilingualKeywords('header.reset')} reset default awal`.toLowerCase(),
        icon: <RotateCcw className="h-3.5 w-3.5" />,
        run: onReset,
      },
    ];

    return [...actionItems, ...settingItems, ...savedPresetItems, ...builtInPresetItems];
  }, [
    t,
    locale,
    setLocale,
    savedPresets,
    builtInOverrides,
    canUndo,
    canRedo,
    onNavigateTab,
    onSelectPreset,
    onCopyCss,
    onToggleStream,
    onToggleRaid,
    onSendTestMessage,
    onTestSuperChatTiers,
    onToggleFlashCheck,
    onCycleSceneMode,
    onExportPng,
    onClearMessages,
    onToggleMascot,
    onUndo,
    onRedo,
    onReset,
    onSavePreset,
    onShareUrl,
    onExportJson,
    onImportJson,
    onOpenAiTheme,
    onOpenGuide,
    onOpenTour,
  ]);

  const filteredItems = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return allItems;
    return allItems.filter((item) => {
      const hay = `${item.label.toLowerCase()} ${(item.subtitle ?? '').toLowerCase()} ${item.keywords}`;
      return terms.every((term) => hay.includes(term));
    });
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-cmd-idx="${activeIndex}"]`);
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, open]);

  if (!open) return null;

  const executeItem = (item: CommandItem | undefined) => {
    if (!item) return;
    onClose();
    item.run();
  };

  const groupLabels: Record<CommandGroup, string> = {
    actions: t('cmd.groupActions'),
    settings: t('cmd.groupSettings'),
    presets: t('cmd.groupPresets'),
  };

  const groupsOrder: CommandGroup[] = ['actions', 'settings', 'presets'];

  let flatIndex = -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('cmd.buttonLabel')}
      className="animate-backdrop-in fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh] backdrop-blur-[4px]"
      style={{ backgroundColor: 'rgba(8, 9, 12, 0.72)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (filteredItems.length > 0) {
            setActiveIndex((i) => (i + 1) % filteredItems.length);
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (filteredItems.length > 0) {
            setActiveIndex((i) => (i - 1 + filteredItems.length) % filteredItems.length);
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          executeItem(filteredItems[activeIndex]);
        }
      }}
    >
      <div
        className="w-full max-w-lg border shadow-2xl flex flex-col overflow-hidden animate-panel-in"
        style={{
          backgroundColor: 'var(--color-card)',
          borderColor: 'var(--color-border)',
          color: 'var(--color-foreground)',
        }}
      >
        <div
          className="flex items-center gap-3 border-b p-3"
          style={{
            backgroundColor: 'var(--color-background)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('cmd.open')}
            aria-label={t('cmd.open')}
            className="h-8 w-full bg-transparent text-xs outline-none"
            style={{ color: 'var(--color-foreground)' }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t('guide.close')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--color-border)] text-[var(--color-muted-foreground)] transition-colors hover:bg-white/10 hover:text-[var(--color-foreground)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div ref={listRef} role="listbox" className="max-h-[52vh] overflow-y-auto p-3 flex flex-col gap-2">
          {filteredItems.length === 0 ? (
            <p
              className="py-8 text-center text-xs"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              {t('cmd.empty')}
            </p>
          ) : (
            groupsOrder.map((group) => {
              const items = filteredItems.filter((item) => item.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="flex flex-col gap-1">
                  <div
                    className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--color-muted-foreground)' }}
                  >
                    {groupLabels[group]}
                  </div>
                  {items.map((item) => {
                    flatIndex += 1;
                    const idx = flatIndex;
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        data-cmd-idx={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeItem(item)}
                        className="flex w-full items-center justify-between gap-2 p-2 text-left transition-colors"
                        style={{
                          backgroundColor: isActive ? 'var(--color-secondary-subtle)' : undefined,
                          color: isActive
                            ? 'var(--color-foreground)'
                            : 'var(--color-muted-foreground)',
                          borderLeft: isActive ? '2px solid var(--color-secondary)' : '2px solid transparent',
                        }}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="shrink-0"
                            style={{
                              color: isActive
                                ? 'var(--color-secondary)'
                                : item.accentColor ?? 'var(--color-muted-foreground)',
                            }}
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                          <span className="flex flex-col min-w-0">
                            <span className="truncate text-xs font-semibold">{item.label}</span>
                            {item.subtitle && (
                              <span
                                className="truncate text-[10px]"
                                style={{
                                  color: 'var(--color-muted-foreground)',
                                  opacity: isActive ? 0.9 : 0.75,
                                }}
                              >
                                {item.subtitle}
                              </span>
                            )}
                          </span>
                        </span>
                        {item.shortcut && (
                          <kbd
                            className="font-mono-code shrink-0 border px-1.5 py-0.5 text-[10px]"
                            style={{
                              borderColor: isActive
                                ? 'rgba(234, 231, 223, 0.28)'
                                : 'var(--color-border)',
                              backgroundColor: 'var(--color-background)',
                              color: isActive
                                ? 'var(--color-secondary)'
                                : 'var(--color-muted-foreground)',
                            }}
                          >
                            {item.shortcut}
                          </kbd>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div
          className="flex items-center justify-between gap-3 border-t p-3"
          style={{
            backgroundColor: 'var(--color-background)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-muted-foreground)',
          }}
        >
          <span className="font-mono-code text-[10px] uppercase tracking-wider">{t('cmd.hintNavigate')}</span>
          <button
            type="button"
            onClick={onClose}
            className="h-8 shrink-0 px-4 text-xs font-bold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            {t('guide.close')}
          </button>
        </div>
      </div>
    </div>
  );
};
