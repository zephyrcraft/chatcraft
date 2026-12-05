import React, { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ControlPanel, type ControlTabId } from './components/ControlPanel';
import { CssOutputPanel } from './components/CssOutputPanel';
import { HeaderBar } from './components/HeaderBar';
import {
  LivePreviewPanel,
  type PreviewCommand,
  type PreviewCommandType,
} from './components/preview/LivePreviewPanel';
import { loadPetState } from './components/pet/petStorage';
import type { StudioPetEvent, StudioPetEventType } from './components/pet/StudioPetOverlay';
import type { TourStepId } from './components/OnboardingTour';
import { Toast, type ToastState } from './components/Toast';

const AiThemeModal = lazy(() =>
  import('./components/AiThemeModal').then((m) => ({ default: m.AiThemeModal }))
);
const ImportExportModal = lazy(() =>
  import('./components/ImportExportModal').then((m) => ({ default: m.ImportExportModal }))
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const DonationModal = lazy(() =>
  import('./components/DonationModal').then((m) => ({ default: m.DonationModal }))
);
const ObsGuideModal = lazy(() =>
  import('./components/ObsGuideModal').then((m) => ({ default: m.ObsGuideModal }))
);
const OnboardingTour = lazy(() =>
  import('./components/OnboardingTour').then((m) => ({ default: m.OnboardingTour }))
);
const StudioPetOverlay = lazy(() =>
  import('./components/pet/StudioPetOverlay').then((m) => ({ default: m.StudioPetOverlay }))
);
import { generateYouTubeChatCss } from './engine/cssGenerator';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { copyTextToClipboard, downloadBlob } from './lib/browserActions';
import { evaluateBrightReadability } from './lib/contrast';
import {
  exportAllPresetsToJson,
  exportConfigToJson,
  hasCompletedTour,
  importAllPresetsFromJson,
  markTourCompleted,
  parseImportedJson,
} from './lib/storage';
import {
  ThemeWorkspaceProvider,
  useThemeWorkspaceStore,
} from './workspace/ThemeWorkspaceContext';
import { matchStudioShortcut, type StudioCommandId } from './workspace/studioCommands';
import {
  applyStudioTheme,
  loadStudioTheme,
  saveStudioTheme,
  type StudioThemeConfig,
} from './lib/studioTheme';
import { buildShareableUrl, decodeConfigFromHash } from './lib/urlCodec';
import type {
  CardComposerElementId,
  ChatThemeConfig,
  PreviewMessageKind,
  ViewportSize,
} from './types/theme';

const ChatCraftWorkspace: React.FC = () => {
  const { locale, setLocale, t } = useI18n();
  const workspace = useThemeWorkspaceStore();
  const {
    config,
    baselineConfig,
    past,
    future,
    activePresetId,
    savedPresets,
    builtInOverrides,
  } = useSyncExternalStore(workspace.subscribe, workspace.getState, workspace.getState);
  const [pendingImportName, setPendingImportName] = useState<string | null>(null);
  const [pendingSavePresetName, setPendingSavePresetName] = useState<string | null>(null);

  const [guideOpen, setGuideOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [ioModalOpen, setIoModalOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStartAtWelcome, setTourStartAtWelcome] = useState(true);
  const [navigateTabSignal, setNavigateTabSignal] = useState<{
    tab: ControlTabId;
    nonce: number;
  } | null>(null);
  const [savePresetSignal, setSavePresetSignal] = useState(0);
  const [cssAutoCollapseSignal, setCssAutoCollapseSignal] = useState(0);
  const [previewViewport, setPreviewViewport] = useState<ViewportSize>({
    width: 400,
    height: 600,
    preset: 'standard',
  });
  const [previewCommand, setPreviewCommand] = useState<PreviewCommand | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [headerCopied, setHeaderCopied] = useState(false);
  const headerCopyTimerRef = useRef<number | null>(null);
  const [petEvent, setPetEvent] = useState<StudioPetEvent | null>(null);
  const [petHidden, setPetHidden] = useState<boolean>(() => loadPetState().hidden);
  const [pendingSharedConfig, setPendingSharedConfig] = useState<ChatThemeConfig | null>(null);
  const [activeControlTab, setActiveControlTab] = useState<ControlTabId>('presets');
  const [composerActiveCard, setComposerActiveCard] = useState<PreviewMessageKind>('regular');
  const [composerSelectedEl, setComposerSelectedEl] = useState<CardComposerElementId | null>(null);
  const [studioTheme, setStudioTheme] = useState<StudioThemeConfig>(() => loadStudioTheme());
  const quickImportInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    applyStudioTheme(studioTheme);
    saveStudioTheme(studioTheme);
  }, [studioTheme]);

  const emitPreviewCommand = useCallback((type: PreviewCommandType) => {
    setPreviewCommand((prev) => ({ type, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const emitPetEvent = useCallback((type: StudioPetEventType) => {
    setPetEvent((prev) => ({ type, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const showToast = useCallback(
    (
      message: string,
      tone: 'success' | 'error' = 'success',
      action?: { label: string; onAction: () => void }
    ) => {
      setToast({
        message,
        tone,
        ...(action ? { actionLabel: action.label, onAction: action.onAction } : {}),
      });
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, action ? 4200 : 3000);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (headerCopyTimerRef.current !== null) {
        window.clearTimeout(headerCopyTimerRef.current);
      }
    };
  }, []);

  const clearUrlHash = useCallback(() => {
    try {
      const cleanUrl = `${window.location.pathname}${window.location.search}`;
      window.history.replaceState(null, '', cleanUrl);
    } catch {
      // Ignore history API restrictions
    }
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || !hash.includes('config=')) return;
    const decoded = decodeConfigFromHash(hash);
    if (decoded.ok) {
      setPendingSharedConfig(decoded.config);
    } else {
      clearUrlHash();
      showToast(t('toast.urlError'), 'error');
    }
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (hasCompletedTour()) return;
    if (window.location.hash.includes('config=')) return;
    const timer = window.setTimeout(() => {
      setTourStartAtWelcome(true);
      setTourOpen(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, []);

  const handleOpenTour = useCallback(() => {
    setGuideOpen(false);
    setAiModalOpen(false);
    setIoModalOpen(false);
    setDonateOpen(false);
    setCommandOpen(false);
    setTourStartAtWelcome(false);
    setTourOpen(true);
  }, []);

  const handleCloseTour = useCallback(() => {
    markTourCompleted();
    setTourOpen(false);
  }, []);

  useEffect(() => {
    if (tourOpen && (guideOpen || aiModalOpen || ioModalOpen || donateOpen || commandOpen)) {
      handleCloseTour();
    }
  }, [tourOpen, guideOpen, aiModalOpen, ioModalOpen, donateOpen, commandOpen, handleCloseTour]);

  const handleTourBeforeStep = useCallback((stepId: TourStepId) => {
    if (stepId === 'component-panel') {
      setNavigateTabSignal((prev) => ({ tab: 'component', nonce: (prev?.nonce ?? 0) + 1 }));
    } else if (
      stepId === 'control-panel' ||
      stepId === 'component-composer' ||
      stepId === 'preview-toolbar'
    ) {
      setNavigateTabSignal((prev) => ({ tab: 'presets', nonce: (prev?.nonce ?? 0) + 1 }));
    }
  }, []);

  const generatedCss = useMemo(() => generateYouTubeChatCss(config), [config]);
  const deferredCss = useDeferredValue(generatedCss);
  const brightReadability = useMemo(() => evaluateBrightReadability(config), [config]);
  const prevReadableRef = useRef<boolean>(brightReadability.readable);
  const lastLowContrastPetAtRef = useRef<number>(0);

  useEffect(() => {
    const wasReadable = prevReadableRef.current;
    prevReadableRef.current = brightReadability.readable;
    if (!wasReadable || brightReadability.readable || activePresetId === 'youtube-default') {
      return;
    }
    const timer = window.setTimeout(() => {
      const now = Date.now();
      if (now - lastLowContrastPetAtRef.current < 15_000) return;
      lastLowContrastPetAtRef.current = now;
      emitPetEvent('low-contrast');
    }, 700);
    return () => window.clearTimeout(timer);
  }, [brightReadability.readable, activePresetId, emitPetEvent]);

  const handleCopyCss = useCallback(async () => {
    const ok = await copyTextToClipboard(generatedCss);
    if (ok) {
      setHeaderCopied(true);
      showToast(t('toast.cssCopied'), 'success');
      emitPetEvent('copy-success');
      if (headerCopyTimerRef.current !== null) {
        window.clearTimeout(headerCopyTimerRef.current);
      }
      headerCopyTimerRef.current = window.setTimeout(() => setHeaderCopied(false), 1800);
    } else {
      emitPetEvent('copy-error');
    }
  }, [generatedCss, showToast, t, emitPetEvent]);

  const handleUndo = useCallback(() => {
    workspace.undo();
  }, [workspace]);

  const handleRedo = useCallback(() => {
    workspace.redo();
  }, [workspace]);

  const handleConfigChange = (next: ChatThemeConfig) => {
    workspace.commitConfig(next);
  };

  const handleSelectPreset = (presetId: string, presetConfig: ChatThemeConfig) => {
    workspace.selectPreset(presetId, presetConfig);
    emitPetEvent('preset-change');
  };

  const handleSaveCustomPreset = (name: string) => {
    workspace.saveCustomPreset(name);
    showToast(t('toast.presetSaved'), 'success');
  };

  const handleDeleteCustomPreset = (id: string) => {
    workspace.deleteCustomPreset(id);
    showToast(t('toast.presetDeleted'), 'success');
  };

  const handleReset = () => {
    workspace.resetToDefault();
    showToast(t('toast.resetDone'), 'success');
    emitPetEvent('reset');
  };

  const handleExportAllPresets = () => {
    const json = exportAllPresetsToJson(savedPresets);
    downloadBlob(json, 'chatcraft-presets-backup.json', 'application/json;charset=utf-8');
    showToast(t('toast.presetsExported'), 'success');
  };

  const handleUpdateSavedPreset = (id: string) => {
    workspace.updateSavedPreset(id);
    showToast(t('toast.presetUpdated'), 'success');
  };

  const handleRenameSavedPreset = (id: string, name: string) => {
    workspace.renameSavedPreset(id, name);
    showToast(t('toast.presetRenamed'), 'success');
  };

  const handleUpdateBuiltInPreset = (id: string) => {
    if (id === 'youtube-default') return;
    workspace.updateBuiltInPreset(id);
    showToast(t('toast.presetUpdated'), 'success');
  };

  const handleRestoreBuiltInPreset = (id: string) => {
    workspace.restoreBuiltInPreset(id);
    showToast(t('toast.presetRestored'), 'success');
  };

  const handleRestoreAllBuiltInPresets = () => {
    workspace.restoreAllBuiltInPresets();
    showToast(t('toast.allPresetsRestored'), 'success');
  };

  const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024;

  const handleExportJson = () => {
    const json = exportConfigToJson(config, activePresetId ?? 'ChatCraft Theme');
    downloadBlob(json, 'chatcraft-theme.json', 'application/json;charset=utf-8');
    showToast(t('toast.jsonExported'), 'success');
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      if (file.size > MAX_IMPORT_FILE_BYTES) {
        showToast(t('toast.jsonError'), 'error');
        return;
      }
      const text = await file.text();
      const parsed = parseImportedJson(text);
      if (!parsed.ok) {
        showToast(t('toast.jsonError'), 'error');
        return;
      }
      const sourceLabel = (parsed.name?.trim() || file.name.replace(/\.json$/i, '')).slice(0, 48);
      if (parsed.config.customCss.trim().length > 0) {
        setPendingSavePresetName(null);
        setPendingImportName(sourceLabel);
        setPendingSharedConfig(parsed.config);
        return;
      }
      workspace.applyImportedConfig(parsed.config, sourceLabel);
      showToast(t('toast.jsonImported'), 'success');
    } catch {
      showToast(t('toast.jsonError'), 'error');
    }
  };

  const handleImportPresetsRaw = (raw: string, fallbackName?: string): boolean => {
    const parsed = importAllPresetsFromJson(raw, fallbackName);
    if (!parsed.ok) {
      showToast(t('toast.jsonError'), 'error');
      return false;
    }
    workspace.setSavedPresets(parsed.presets);
    showToast(t('toast.presetsImported'), 'success');
    return true;
  };

  const handleApplyAiTheme = (nextConfig: ChatThemeConfig, name?: string) => {
    const sourceLabel = (name?.trim() || 'AI Theme').slice(0, 48);
    if (nextConfig.customCss.trim().length > 0) {
      setPendingSavePresetName(null);
      setPendingImportName(sourceLabel);
      setPendingSharedConfig(nextConfig);
      return;
    }
    workspace.applyImportedConfig(nextConfig, sourceLabel);
    showToast(t('toast.jsonImported'), 'success');
  };

  const handleSaveAiPreset = (nextConfig: ChatThemeConfig, name: string) => {
    const cleanName = name.trim().slice(0, 80) || 'AI Theme';
    if (nextConfig.customCss.trim().length > 0) {
      setPendingSavePresetName(cleanName);
      setPendingImportName(cleanName.slice(0, 48));
      setPendingSharedConfig(nextConfig);
      return;
    }
    workspace.applyImportedConfig(nextConfig, cleanName.slice(0, 48));
    workspace.saveCustomPreset(cleanName);
    showToast(t('toast.aiThemeSaved'), 'success');
  };

  const handleShareUrl = async () => {
    const shareUrl = buildShareableUrl(config);
    try {
      window.history.replaceState(null, '', shareUrl);
    } catch {
      // Ignore history API restrictions
    }
    await copyTextToClipboard(shareUrl);
    showToast(t('toast.shareCopied'), 'success');
  };

  const keyDownHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyDownHandlerRef.current = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    const isEditable = Boolean(
      target &&
        (target.isContentEditable ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          (target.tagName === 'INPUT' &&
            ['text', 'number', 'search', 'url'].includes((target as HTMLInputElement).type)))
    );
    const anyModalOpen = guideOpen || aiModalOpen || ioModalOpen || donateOpen || commandOpen || tourOpen;

    const cmdId = matchStudioShortcut(e, {
      isEditable,
      anyModalOpen,
      isButton: target?.tagName === 'BUTTON',
    });
    if (!cmdId) return;

    e.preventDefault();
    const handlers: Record<StudioCommandId, () => void> = {
      'toggle-command-palette': () => setCommandOpen((open) => !open),
      undo: handleUndo,
      redo: handleRedo,
      'copy-css': () => void handleCopyCss(),
      'save-preset': () => setSavePresetSignal((n) => n + 1),
      'reset-theme': handleReset,
      'toggle-language': () => setLocale(locale === 'en' ? 'id' : 'en'),
      'share-url': () => void handleShareUrl(),
      'export-json': handleExportJson,
      'import-json': () => setIoModalOpen(true),
      'open-ai-theme': () => setAiModalOpen(true),
      'test-all-tiers': () => emitPreviewCommand('test-all-tiers'),
      'toggle-flash': () => emitPreviewCommand('toggle-flash'),
      'cycle-scene': () => emitPreviewCommand('cycle-scene'),
      'export-png': () => emitPreviewCommand('export-png'),
      'clear-messages': () => emitPreviewCommand('clear-messages'),
      'toggle-pet': () => setPetHidden((prev) => !prev),
      'open-tour': handleOpenTour,
      'open-guide': () => setGuideOpen(true),
      'toggle-raid': () => emitPreviewCommand('toggle-raid'),
      'test-message': () => emitPreviewCommand('test-message'),
      'toggle-stream': () => emitPreviewCommand('toggle-stream'),
    };
    handlers[cmdId]();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => keyDownHandlerRef.current(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleApplySharedConfig = useCallback(
    (stripCustomCss: boolean) => {
      if (!pendingSharedConfig) return;
      const next = stripCustomCss
        ? { ...pendingSharedConfig, customCss: '' }
        : pendingSharedConfig;
      workspace.applyImportedConfig(next, pendingImportName);
      if (pendingSavePresetName) {
        workspace.saveCustomPreset(pendingSavePresetName);
      }
      const savedPreset = Boolean(pendingSavePresetName);
      setPendingSavePresetName(null);
      setPendingImportName(null);
      setPendingSharedConfig(null);
      clearUrlHash();
      showToast(
        savedPreset
          ? t('toast.aiThemeSaved')
          : pendingImportName
            ? t('toast.jsonImported')
            : t('toast.urlLoaded'),
        'success'
      );
    },
    [pendingSharedConfig, pendingImportName, pendingSavePresetName, workspace, clearUrlHash, showToast, t]
  );

  const handleDiscardSharedConfig = useCallback(() => {
    setPendingSharedConfig(null);
    setPendingImportName(null);
    setPendingSavePresetName(null);
    clearUrlHash();
  }, [clearUrlHash]);

  return (
    <div
      className="min-h-screen xl:h-screen xl:overflow-hidden flex flex-col"
      style={{
        backgroundColor: 'var(--color-background)',
        color: 'var(--color-foreground)',
      }}
    >
      <HeaderBar
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onReset={handleReset}
        onShareUrl={handleShareUrl}
        onOpenGuide={() => setGuideOpen(true)}
        onOpenTour={handleOpenTour}
        onCopyCss={() => void handleCopyCss()}
        copiedCss={headerCopied}
        studioTheme={studioTheme}
        onStudioThemeChange={setStudioTheme}
      />

      {pendingSharedConfig && (
        <div
          role="alert"
          data-testid="shared-theme-banner"
          className="flex flex-wrap items-center justify-between gap-2 border-b p-3 text-xs shrink-0"
          style={{
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-accent)',
            color: 'var(--color-foreground)',
          }}
        >
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-semibold">{t('sharedBanner.title')}</span>
            {pendingSharedConfig.customCss.trim().length > 0 && (
              <span className="text-[11px] font-medium text-amber-300">
                {t('sharedBanner.customCssWarning')}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {pendingSharedConfig.customCss.trim().length > 0 && (
              <button
                type="button"
                onClick={() => handleApplySharedConfig(true)}
                className="h-7 px-3 text-[11px] font-bold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--color-accent)',
                  color: 'var(--color-on-accent)',
                }}
              >
                {t('sharedBanner.applyWithoutCss')}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleApplySharedConfig(false)}
              className="h-7 border px-3 text-[11px] font-bold transition-colors hover:bg-white/10"
              style={
                pendingSharedConfig.customCss.trim().length > 0
                  ? {
                      backgroundColor: 'var(--color-background)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-foreground)',
                    }
                  : {
                      backgroundColor: 'var(--color-accent)',
                      borderColor: 'transparent',
                      color: 'var(--color-on-accent)',
                    }
              }
            >
              {t('sharedBanner.apply')}
            </button>
            <button
              type="button"
              onClick={handleDiscardSharedConfig}
              className="h-7 border px-3 text-[11px] font-medium transition-colors hover:bg-white/10"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-muted-foreground)',
              }}
            >
              {t('sharedBanner.discard')}
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 min-h-0 flex flex-col xl:flex-row">
        <div className="flex flex-col md:flex-row flex-1 min-w-0 min-h-0">
          <div className="w-full md:w-auto shrink-0 md:h-[640px] xl:h-full min-h-0">
            <ControlPanel
              config={config}
              baselineConfig={baselineConfig}
              navigateTabSignal={navigateTabSignal}
              savePresetSignal={savePresetSignal}
              onChange={handleConfigChange}
              onSelectPreset={handleSelectPreset}
              onSaveCustomPreset={handleSaveCustomPreset}
              onUpdateSavedPreset={handleUpdateSavedPreset}
              onRenameSavedPreset={handleRenameSavedPreset}
              onUpdateBuiltInPreset={handleUpdateBuiltInPreset}
              onRestoreBuiltInPreset={handleRestoreBuiltInPreset}
              onRestoreAllBuiltInPresets={handleRestoreAllBuiltInPresets}
              onDeleteCustomPreset={handleDeleteCustomPreset}
              onOpenImportExport={() => setIoModalOpen(true)}
              onPaletteMatched={(ok) =>
                showToast(
                  ok ? t('toast.paletteMatched') : t('toast.paletteError'),
                  ok ? 'success' : 'error',
                  ok ? { label: t('toast.undo'), onAction: handleUndo } : undefined
                )
              }
              onOpenAiTheme={() => setAiModalOpen(true)}
              onOpenDonate={() => setDonateOpen(true)}
              petHidden={petHidden}
              onTogglePet={() => setPetHidden((prev) => !prev)}
              onTestAnimation={() => emitPreviewCommand('test-message')}
              onTestExitAnimation={() => emitPreviewCommand('test-exit')}
              onTestSuperChatTiers={() => emitPreviewCommand('test-all-tiers')}
              onOpenCommandPalette={() => setCommandOpen(true)}
              composerActiveCard={composerActiveCard}
              composerSelectedEl={composerSelectedEl}
              onComposerSelectCard={setComposerActiveCard}
              onComposerSelectEl={setComposerSelectedEl}
              onActiveTabChange={(tab) => {
                setActiveControlTab(tab);
                if (tab === 'component' && typeof window !== 'undefined' && window.innerWidth < 1440) {
                  setCssAutoCollapseSignal((n) => n + 1);
                }
              }}
            />
          </div>

          <div className="flex-1 min-w-0 md:h-[640px] xl:h-full min-h-0">
            <LivePreviewPanel
              css={generatedCss}
              config={config}
              splitComposer={activeControlTab === 'component'}
              composerActiveCard={composerActiveCard}
              composerSelectedEl={composerSelectedEl}
              onComposerSelectEl={setComposerSelectedEl}
              onCardComposerChange={(nextComposer) =>
                handleConfigChange({
                  ...config,
                  ...(nextComposer ? { cardComposer: nextComposer } : { cardComposer: undefined }),
                })
              }
              messageLayout={config.layout.messageLayout}
              chatDirection={config.layout.chatDirection}
              previewCommand={previewCommand}
              readability={brightReadability}
              exitDurationMs={config.animation.autoHideFadeMs}
              onViewportChange={setPreviewViewport}
              onExportPng={(ok) =>
                showToast(ok ? t('toast.pngExported') : t('toast.pngError'), ok ? 'success' : 'error')
              }
            />
          </div>
        </div>

        <CssOutputPanel
          css={deferredCss}
          autoCollapseSignal={cssAutoCollapseSignal}
          onCopySuccess={useCallback(() => {
            showToast(t('toast.cssCopied'), 'success');
            emitPetEvent('copy-success');
          }, [showToast, t, emitPetEvent])}
          onCopyError={useCallback(() => emitPetEvent('copy-error'), [emitPetEvent])}
          onDownloadSuccess={useCallback(() => showToast(t('toast.cssDownloaded'), 'success'), [showToast, t])}
        />
      </main>

      <Suspense fallback={null}>
        {guideOpen && (
          <ObsGuideModal
            open={guideOpen}
            viewport={previewViewport}
            onClose={() => setGuideOpen(false)}
            onCopyTemplate={() => showToast(t('toast.templateCopied'), 'success')}
          />
        )}

        {donateOpen && (
          <DonationModal open={donateOpen} onClose={() => setDonateOpen(false)} />
        )}

        {aiModalOpen && (
          <AiThemeModal
            open={aiModalOpen}
            currentConfig={config}
            currentPresetName={
              savedPresets.find((p) => p.id === activePresetId)?.name ?? activePresetId ?? undefined
            }
            onClose={() => setAiModalOpen(false)}
            onOpenImport={() => setIoModalOpen(true)}
            onPromptCopied={() => showToast(t('toast.aiPromptCopied'), 'success')}
          />
        )}

        {ioModalOpen && (
          <ImportExportModal
            open={ioModalOpen}
            currentConfig={config}
            currentPresetName={
              savedPresets.find((p) => p.id === activePresetId)?.name ?? activePresetId ?? undefined
            }
            savedPresets={savedPresets}
            onClose={() => setIoModalOpen(false)}
            onExportCurrentJson={handleExportJson}
            onExportAllPresets={handleExportAllPresets}
            onCopyCurrentJson={() => showToast(t('toast.jsonCopied'), 'success')}
            onFixPromptCopied={() => showToast(t('toast.aiFixPromptCopied'), 'success')}
            onApplyTheme={handleApplyAiTheme}
            onSaveAsPreset={handleSaveAiPreset}
            onImportPresetsRaw={handleImportPresetsRaw}
          />
        )}

        {commandOpen && (
          <CommandPalette
            open={commandOpen}
            savedPresets={savedPresets}
            builtInOverrides={builtInOverrides}
            canUndo={past.length > 0}
            canRedo={future.length > 0}
            onClose={() => setCommandOpen(false)}
            onNavigateTab={(tab) => setNavigateTabSignal((prev) => ({ tab, nonce: (prev?.nonce ?? 0) + 1 }))}
            onSelectPreset={handleSelectPreset}
            onCopyCss={() => {
              void handleCopyCss();
            }}
            onToggleStream={() => emitPreviewCommand('toggle-stream')}
            onToggleRaid={() => emitPreviewCommand('toggle-raid')}
            onSendTestMessage={() => emitPreviewCommand('test-message')}
            onTestSuperChatTiers={() => emitPreviewCommand('test-all-tiers')}
            onToggleFlashCheck={() => emitPreviewCommand('toggle-flash')}
            onCycleSceneMode={() => emitPreviewCommand('cycle-scene')}
            onExportPng={() => emitPreviewCommand('export-png')}
            onClearMessages={() => emitPreviewCommand('clear-messages')}
            onToggleMascot={() => setPetHidden((prev) => !prev)}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onReset={handleReset}
            onSavePreset={() => setSavePresetSignal((n) => n + 1)}
            onShareUrl={handleShareUrl}
            onExportJson={handleExportJson}
            onImportJson={() => quickImportInputRef.current?.click()}
            onOpenAiTheme={() => setAiModalOpen(true)}
            onOpenGuide={() => setGuideOpen(true)}
            onOpenTour={handleOpenTour}
          />
        )}

        <input
          ref={quickImportInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImportJsonFile(file);
            e.target.value = '';
          }}
        />

        {tourOpen && (
          <OnboardingTour
            open={tourOpen}
            startAtWelcome={tourStartAtWelcome}
            onClose={handleCloseTour}
            onBeforeStep={handleTourBeforeStep}
          />
        )}
      </Suspense>

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {/* Studio-only mascot overlay — strictly isolated from OBS CSS export */}
      <Suspense fallback={null}>
        <StudioPetOverlay
          suppressed={tourOpen}
          petEvent={petEvent}
          hidden={petHidden}
          onHiddenChange={setPetHidden}
        />
      </Suspense>
    </div>
  );
};

export const App: React.FC = () => (
  <I18nProvider>
    <ThemeWorkspaceProvider>
      <ChatCraftWorkspace />
    </ThemeWorkspaceProvider>
  </I18nProvider>
);

export default App;
