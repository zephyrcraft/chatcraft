import React, { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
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
import { BUILT_IN_PRESETS, DEFAULT_PRESET_ID, DEFAULT_THEME_CONFIG } from './data/presets';
import { generateYouTubeChatCss } from './engine/cssGenerator';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { copyTextToClipboard, downloadBlob } from './lib/browserActions';
import { evaluateBrightReadability } from './lib/contrast';
import {
  deleteCustomPreset,
  exportAllPresetsToJson,
  exportConfigToJson,
  hasCompletedTour,
  importAllPresetsFromJson,
  renameSavedPreset,
  loadActiveConfig,
  loadActivePresetId,
  loadBuiltInOverrides,
  loadSavedPresets,
  markTourCompleted,
  mergeWithDefaults,
  parseImportedJson,
  restoreAllBuiltInOverrides,
  restoreBuiltInOverride,
  saveActiveConfig,
  saveActivePresetId,
  saveBuiltInOverride,
  saveCustomPreset,
  updateSavedPreset,
} from './lib/storage';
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
  SavedPreset,
  ViewportSize,
} from './types/theme';

const ChatCraftWorkspace: React.FC = () => {
  const { locale, setLocale, t } = useI18n();
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(() => loadSavedPresets());
  const [builtInOverrides, setBuiltInOverrides] = useState<Record<string, ChatThemeConfig>>(() =>
    loadBuiltInOverrides()
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(() => {
    const stored = loadActivePresetId(DEFAULT_PRESET_ID);
    if (stored === null) return null;
    const isBuiltIn = BUILT_IN_PRESETS.some((p) => p.id === stored);
    if (isBuiltIn) return stored;
    const initialSaved = loadSavedPresets();
    if (initialSaved.some((p) => p.id === stored)) return stored;
    return DEFAULT_PRESET_ID;
  });
  const [config, setConfig] = useState<ChatThemeConfig>(() => loadActiveConfig());
  const [baselineConfig, setBaselineConfig] = useState<ChatThemeConfig>(() => {
    const stored = loadActivePresetId(DEFAULT_PRESET_ID);
    if (stored) {
      const overrides = loadBuiltInOverrides();
      if (overrides[stored]) return mergeWithDefaults(overrides[stored]);
      const builtIn = BUILT_IN_PRESETS.find((p) => p.id === stored);
      if (builtIn) return mergeWithDefaults(builtIn.config);
      const saved = loadSavedPresets().find((p) => p.id === stored);
      if (saved) return mergeWithDefaults(saved.config);
    }
    return mergeWithDefaults(DEFAULT_THEME_CONFIG);
  });
  const [past, setPast] = useState<ChatThemeConfig[]>([]);
  const [future, setFuture] = useState<ChatThemeConfig[]>([]);
  const lastHistoryPushRef = useRef<number>(0);
  const [importedJsonName, setImportedJsonName] = useState<string | null>(null);
  const [pendingImportName, setPendingImportName] = useState<string | null>(null);
  useEffect(() => {
    saveActivePresetId(activePresetId);
  }, [activePresetId]);

  const [guideOpen, setGuideOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStartAtWelcome, setTourStartAtWelcome] = useState(true);
  const [navigateTabSignal, setNavigateTabSignal] = useState<{
    tab: ControlTabId;
    nonce: number;
  } | null>(null);
  const [savePresetSignal, setSavePresetSignal] = useState(0);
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

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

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
    if (tourOpen && (guideOpen || donateOpen || commandOpen)) {
      handleCloseTour();
    }
  }, [tourOpen, guideOpen, donateOpen, commandOpen, handleCloseTour]);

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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveActiveConfig(config);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [config]);

  const generatedCss = useMemo(() => generateYouTubeChatCss(config), [config]);
  const deferredCss = useDeferredValue(generatedCss);
  const brightReadability = useMemo(() => evaluateBrightReadability(config), [config]);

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

  const commitConfig = useCallback((next: ChatThemeConfig, forceSnapshot = false) => {
    const now = Date.now();
    const shouldPush = forceSnapshot || now - lastHistoryPushRef.current > 350;
    if (shouldPush) {
      lastHistoryPushRef.current = now;
      setPast((prev) => [...prev.slice(-39), structuredClone(config)]);
      setFuture([]);
    }
    setConfig(next);
  }, [config]);

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((f) => [structuredClone(config), ...f.slice(0, 39)]);
    setConfig(previous);
  }, [past, config]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((prev) => prev.slice(1));
    setPast((p) => [...p.slice(-39), structuredClone(config)]);
    setConfig(next);
  }, [future, config]);

  const handleConfigChange = (next: ChatThemeConfig) => {
    commitConfig(next);
  };

  const handleSelectPreset = (presetId: string, presetConfig: ChatThemeConfig) => {
    const normalized = mergeWithDefaults(presetConfig);
    commitConfig(normalized, true);
    setBaselineConfig(structuredClone(normalized));
    setActivePresetId(presetId);
    setImportedJsonName(null);
    emitPetEvent('preset-change');
  };

  const handleSaveCustomPreset = (name: string) => {
    const updated = saveCustomPreset(name, config);
    setSavedPresets(updated);
    const saved = updated.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
    if (saved) setActivePresetId(saved.id);
    setImportedJsonName(null);
    setBaselineConfig(structuredClone(config));
    showToast(t('toast.presetSaved'), 'success');
  };

  const handleDeleteCustomPreset = (id: string) => {
    const updated = deleteCustomPreset(id);
    setSavedPresets(updated);
    if (activePresetId === id) setActivePresetId(null);
    showToast(t('toast.presetDeleted'), 'success');
  };

  const handleReset = () => {
    const normalized = mergeWithDefaults(DEFAULT_THEME_CONFIG);
    commitConfig(normalized, true);
    setBaselineConfig(structuredClone(normalized));
    setActivePresetId(DEFAULT_PRESET_ID);
    setImportedJsonName(null);
    showToast(t('toast.resetDone'), 'success');
    emitPetEvent('reset');
  };

  const handleExportAllPresets = () => {
    const json = exportAllPresetsToJson(savedPresets);
    downloadBlob(json, 'chatcraft-presets-backup.json', 'application/json;charset=utf-8');
    showToast(t('toast.presetsExported'), 'success');
  };

  const handleUpdateSavedPreset = (id: string) => {
    const updated = updateSavedPreset(id, config);
    setSavedPresets(updated);
    setBaselineConfig(structuredClone(config));
    showToast(t('toast.presetUpdated'), 'success');
  };

  const handleRenameSavedPreset = (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const updated = renameSavedPreset(id, trimmed);
    setSavedPresets(updated);
    showToast(t('toast.presetRenamed'), 'success');
  };

  const handleUpdateBuiltInPreset = (id: string) => {
    if (id === 'youtube-default') return;
    const nextOverrides = saveBuiltInOverride(id, config);
    setBuiltInOverrides(nextOverrides);
    setBaselineConfig(structuredClone(config));
    showToast(t('toast.presetUpdated'), 'success');
  };

  const handleRestoreBuiltInPreset = (id: string) => {
    const nextOverrides = restoreBuiltInOverride(id);
    setBuiltInOverrides(nextOverrides);
    if (activePresetId === id) {
      const original = BUILT_IN_PRESETS.find((p) => p.id === id);
      if (original) {
        const normalized = mergeWithDefaults(original.config);
        handleConfigChange(normalized);
        setBaselineConfig(structuredClone(normalized));
      }
    }
    showToast(t('toast.presetRestored'), 'success');
  };

  const handleRestoreAllBuiltInPresets = () => {
    const hadActiveOverride = Boolean(activePresetId && builtInOverrides[activePresetId]);
    setBuiltInOverrides(restoreAllBuiltInOverrides());
    if (hadActiveOverride && activePresetId) {
      const original = BUILT_IN_PRESETS.find((p) => p.id === activePresetId);
      if (original) {
        const normalized = mergeWithDefaults(original.config);
        handleConfigChange(normalized);
        setBaselineConfig(structuredClone(normalized));
      }
    }
    showToast(t('toast.allPresetsRestored'), 'success');
  };

  const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024;

  const handleImportAllPresetsFile = async (file: File) => {
    try {
      if (file.size > MAX_IMPORT_FILE_BYTES) {
        showToast(t('toast.jsonError'), 'error');
        return;
      }
      const text = await file.text();
      const fallbackName = file.name.replace(/\.json$/i, '').trim() || undefined;
      const parsed = importAllPresetsFromJson(text, fallbackName);
      if (!parsed.ok) {
        showToast(t('toast.jsonError'), 'error');
        return;
      }
      setSavedPresets(parsed.presets);
      showToast(t('toast.presetsImported'), 'success');
    } catch {
      showToast(t('toast.jsonError'), 'error');
    }
  };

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
        setPendingImportName(sourceLabel);
        setPendingSharedConfig(parsed.config);
        return;
      }
      commitConfig(parsed.config, true);
      setActivePresetId(null);
      setImportedJsonName(sourceLabel);
      showToast(t('toast.jsonImported'), 'success');
    } catch {
      showToast(t('toast.jsonError'), 'error');
    }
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
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    const anyModalOpen = guideOpen || donateOpen || commandOpen || tourOpen;

    if (mod && key === 'k') {
      e.preventDefault();
      setCommandOpen((open) => !open);
      return;
    }

    if (isEditable) return;

    if (mod && key === 'z' && !e.shiftKey) {
      e.preventDefault();
      handleUndo();
    } else if (mod && (key === 'y' || (key === 'z' && e.shiftKey))) {
      e.preventDefault();
      handleRedo();
    } else if (mod && e.shiftKey && key === 'c') {
      e.preventDefault();
      void handleCopyCss();
    } else if (mod && e.shiftKey && key === 's') {
      e.preventDefault();
      setSavePresetSignal((n) => n + 1);
    } else if (e.altKey && e.shiftKey && !mod && key === 'r') {
      e.preventDefault();
      handleReset();
    } else if (e.altKey && !e.shiftKey && !mod && key === 'l') {
      e.preventDefault();
      setLocale(locale === 'en' ? 'id' : 'en');
    } else if (e.altKey && !e.shiftKey && !mod && key === 's') {
      e.preventDefault();
      void handleShareUrl();
    } else if (e.altKey && !e.shiftKey && !mod && key === 'e') {
      e.preventDefault();
      handleExportJson();
    } else if (e.altKey && !e.shiftKey && !mod && key === 'i') {
      e.preventDefault();
      quickImportInputRef.current?.click();
    } else if (e.altKey && !e.shiftKey && !mod && key === 't') {
      e.preventDefault();
      emitPreviewCommand('test-all-tiers');
    } else if (e.altKey && !e.shiftKey && !mod && key === 'b') {
      e.preventDefault();
      emitPreviewCommand('toggle-flash');
    } else if (e.altKey && !e.shiftKey && !mod && key === 'v') {
      e.preventDefault();
      emitPreviewCommand('cycle-scene');
    } else if (e.altKey && !e.shiftKey && !mod && key === 'p') {
      e.preventDefault();
      emitPreviewCommand('export-png');
    } else if (e.altKey && !e.shiftKey && !mod && key === 'c') {
      e.preventDefault();
      emitPreviewCommand('clear-messages');
    } else if (e.altKey && !e.shiftKey && !mod && key === 'm') {
      e.preventDefault();
      setPetHidden((prev) => !prev);
    } else if (e.altKey && !e.shiftKey && !mod && key === 'g') {
      e.preventDefault();
      handleOpenTour();
    } else if (!mod && !e.altKey && !anyModalOpen && e.key === '?') {
      e.preventDefault();
      setGuideOpen(true);
    } else if (!mod && !e.altKey && e.shiftKey && !anyModalOpen && key === 'r') {
      e.preventDefault();
      emitPreviewCommand('toggle-raid');
    } else if (!mod && !e.altKey && e.shiftKey && !anyModalOpen && key === 't') {
      e.preventDefault();
      emitPreviewCommand('test-message');
    } else if (
      !mod &&
      !e.altKey &&
      !e.shiftKey &&
      !anyModalOpen &&
      e.code === 'Space' &&
      target?.tagName !== 'BUTTON'
    ) {
      e.preventDefault();
      emitPreviewCommand('toggle-stream');
    }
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
      commitConfig(next, true);
      setActivePresetId(null);
      setImportedJsonName(pendingImportName);
      setPendingImportName(null);
      saveActiveConfig(next);
      setPendingSharedConfig(null);
      clearUrlHash();
      showToast(pendingImportName ? t('toast.jsonImported') : t('toast.urlLoaded'), 'success');
    },
    [pendingSharedConfig, pendingImportName, commitConfig, clearUrlHash, showToast, t]
  );

  const handleDiscardSharedConfig = useCallback(() => {
    setPendingSharedConfig(null);
    setPendingImportName(null);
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
              activePresetId={activePresetId}
              importedJsonName={importedJsonName}
              navigateTabSignal={navigateTabSignal}
              savePresetSignal={savePresetSignal}
              savedPresets={savedPresets}
              builtInOverrides={builtInOverrides}
              onChange={handleConfigChange}
              onSelectPreset={handleSelectPreset}
              onSaveCustomPreset={handleSaveCustomPreset}
              onUpdateSavedPreset={handleUpdateSavedPreset}
              onRenameSavedPreset={handleRenameSavedPreset}
              onUpdateBuiltInPreset={handleUpdateBuiltInPreset}
              onRestoreBuiltInPreset={handleRestoreBuiltInPreset}
              onRestoreAllBuiltInPresets={handleRestoreAllBuiltInPresets}
              onDeleteCustomPreset={handleDeleteCustomPreset}
              onImportJsonFile={handleImportJsonFile}
              onExportJson={handleExportJson}
              onExportAllPresets={handleExportAllPresets}
              onImportAllPresetsFile={handleImportAllPresetsFile}
              onPaletteMatched={(ok) =>
                showToast(ok ? t('toast.paletteMatched') : t('toast.paletteError'), ok ? 'success' : 'error')
              }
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
              onActiveTabChange={setActiveControlTab}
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
    <ChatCraftWorkspace />
  </I18nProvider>
);

export default App;
