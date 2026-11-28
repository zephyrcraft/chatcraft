import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { CssOutputPanel } from './components/CssOutputPanel';
import { DonationModal } from './components/DonationModal';
import { HeaderBar } from './components/HeaderBar';
import { ObsGuideModal } from './components/ObsGuideModal';
import { LivePreviewPanel } from './components/preview/LivePreviewPanel';
import { Toast, type ToastState } from './components/Toast';
import { DEFAULT_PRESET_ID, DEFAULT_THEME_CONFIG } from './data/presets';
import { generateYouTubeChatCss } from './engine/cssGenerator';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import {
  deleteCustomPreset,
  exportAllPresetsToJson,
  exportConfigToJson,
  importAllPresetsFromJson,
  loadActiveConfig,
  loadSavedPresets,
  parseImportedJson,
  saveActiveConfig,
  saveCustomPreset,
} from './lib/storage';
import { buildShareableUrl, decodeConfigFromHash } from './lib/urlCodec';
import type { ChatThemeConfig, SavedPreset } from './types/theme';

const ChatCraftWorkspace: React.FC = () => {
  const { t } = useI18n();
  const [config, setConfig] = useState<ChatThemeConfig>(() => loadActiveConfig());
  const [past, setPast] = useState<ChatThemeConfig[]>([]);
  const [future, setFuture] = useState<ChatThemeConfig[]>([]);
  const lastHistoryPushRef = useRef<number>(0);
  const [activePresetId, setActivePresetId] = useState<string | null>(DEFAULT_PRESET_ID);
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(() => loadSavedPresets());
  const [guideOpen, setGuideOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const [testMessageSignal, setTestMessageSignal] = useState(0);
  const [testExitSignal, setTestExitSignal] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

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
    const hash = window.location.hash;
    if (!hash || !hash.includes('config=')) return;
    const decoded = decodeConfigFromHash(hash);
    if (decoded.ok) {
      setConfig(decoded.config);
      setActivePresetId(null);
      saveActiveConfig(decoded.config);
      showToast(t('toast.urlLoaded'), 'success');
    } else {
      showToast(t('toast.urlError'), 'error');
    }
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveActiveConfig(config);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [config]);

  const generatedCss = useMemo(() => generateYouTubeChatCss(config), [config]);
  const deferredCss = useDeferredValue(generatedCss);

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
    setPast((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setFuture((f) => [structuredClone(config), ...f.slice(0, 39)]);
      setConfig(previous);
      setActivePresetId(null);
      return prev.slice(0, -1);
    });
  }, [config]);

  const handleRedo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      setPast((p) => [...p.slice(-39), structuredClone(config)]);
      setConfig(next);
      setActivePresetId(null);
      return prev.slice(1);
    });
  }, [config]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          (target.tagName === 'INPUT' &&
            ['text', 'number', 'search', 'url'].includes((target as HTMLInputElement).type)))
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleConfigChange = (next: ChatThemeConfig) => {
    commitConfig(next);
    setActivePresetId(null);
  };

  const handleSelectPreset = (presetId: string, presetConfig: ChatThemeConfig) => {
    commitConfig(presetConfig, true);
    setActivePresetId(presetId);
  };

  const handleSaveCustomPreset = (name: string) => {
    const updated = saveCustomPreset(name, config);
    setSavedPresets(updated);
    const saved = updated.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
    if (saved) setActivePresetId(saved.id);
    showToast(t('toast.presetSaved'), 'success');
  };

  const handleDeleteCustomPreset = (id: string) => {
    const updated = deleteCustomPreset(id);
    setSavedPresets(updated);
    if (activePresetId === id) setActivePresetId(null);
    showToast(t('toast.presetDeleted'), 'success');
  };

  const handleReset = () => {
    commitConfig(structuredClone(DEFAULT_THEME_CONFIG), true);
    setActivePresetId(DEFAULT_PRESET_ID);
    showToast(t('toast.resetDone'), 'success');
  };

  const handleExportAllPresets = () => {
    const json = exportAllPresetsToJson(savedPresets);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'chatcraft-presets-backup.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(t('toast.presetsExported'), 'success');
  };

  const handleImportAllPresetsFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = importAllPresetsFromJson(text);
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
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'chatcraft-theme.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(t('toast.jsonExported'), 'success');
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseImportedJson(text);
      if (!parsed.ok) {
        showToast(t('toast.jsonError'), 'error');
        return;
      }
      setConfig(parsed.config);
      setActivePresetId(null);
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
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      showToast(t('toast.shareCopied'), 'success');
    } catch {
      showToast(t('toast.shareCopied'), 'success');
    }
  };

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
      />

      <main className="flex-1 min-h-0 flex flex-col xl:flex-row">
        <div className="flex flex-col md:flex-row flex-1 min-w-0 min-h-0">
          <div className="w-full md:w-auto shrink-0 md:h-[640px] xl:h-full min-h-0">
            <ControlPanel
              config={config}
              activePresetId={activePresetId}
              savedPresets={savedPresets}
              onChange={handleConfigChange}
              onSelectPreset={handleSelectPreset}
              onSaveCustomPreset={handleSaveCustomPreset}
              onDeleteCustomPreset={handleDeleteCustomPreset}
              onImportJsonFile={handleImportJsonFile}
              onExportJson={handleExportJson}
              onExportAllPresets={handleExportAllPresets}
              onImportAllPresetsFile={handleImportAllPresetsFile}
              onPaletteMatched={(ok) =>
                showToast(ok ? t('toast.paletteMatched') : t('toast.paletteError'), ok ? 'success' : 'error')
              }
              onOpenDonate={() => setDonateOpen(true)}
              onTestAnimation={() => setTestMessageSignal((n) => n + 1)}
              onTestExitAnimation={() => setTestExitSignal((n) => n + 1)}
            />
          </div>

          <div className="flex-1 min-w-0 md:h-[640px] xl:h-full min-h-0">
            <LivePreviewPanel
              css={generatedCss}
              messageLayout={config.layout.messageLayout}
              testMessageSignal={testMessageSignal}
              testExitSignal={testExitSignal}
              exitDurationMs={config.animation.autoHideFadeMs}
            />
          </div>
        </div>

        <CssOutputPanel
          css={deferredCss}
          onCopySuccess={useCallback(() => showToast(t('toast.cssCopied'), 'success'), [showToast, t])}
          onDownloadSuccess={useCallback(() => showToast(t('toast.cssDownloaded'), 'success'), [showToast, t])}
        />
      </main>

      <ObsGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onCopyTemplate={() => showToast(t('toast.templateCopied'), 'success')}
      />

      <DonationModal open={donateOpen} onClose={() => setDonateOpen(false)} />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
};

export const App: React.FC = () => (
  <I18nProvider>
    <ChatCraftWorkspace />
  </I18nProvider>
);

export default App;
