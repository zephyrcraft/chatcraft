import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  ClipboardPaste,
  Copy,
  Download,
  FileUp,
  Save,
  Upload,
  X,
} from 'lucide-react';
import { useNativeDialog } from '../hooks/useNativeDialog';
import { useI18n } from '../i18n/I18nContext';
import { copyTextToClipboard } from '../lib/browserActions';
import { extractJsonFromAiResponse, parseAiThemeJson } from '../lib/llmPrompt';
import { exportConfigToJson, isLikelyConfigObject } from '../lib/storage';
import { isRecord } from '../lib/storage/configSanitizer';
import type { ChatThemeConfig, SavedPreset } from '../types/theme';

export interface ImportExportModalProps {
  open: boolean;
  currentConfig: ChatThemeConfig;
  currentPresetName?: string;
  savedPresets: SavedPreset[];
  onClose: () => void;
  onExportCurrentJson: () => void;
  onExportAllPresets: () => void;
  onCopyCurrentJson?: () => void;
  onFixPromptCopied?: () => void;
  onApplyTheme: (config: ChatThemeConfig, name?: string) => void;
  onSaveAsPreset: (config: ChatThemeConfig, name: string) => void;
  onImportPresetsRaw: (raw: string, fallbackName?: string) => boolean;
}

type DetectedImport =
  | { kind: 'empty' }
  | { kind: 'backup'; count: number; raw: string }
  | { kind: 'theme'; config: ChatThemeConfig; name?: string; warnings: string[] }
  | { kind: 'error'; message: string; fixPrompt?: string };

const MAX_IMPORT_CHARS = 2 * 1024 * 1024;

function detectImportPayload(raw: string): DetectedImport {
  if (!raw.trim()) return { kind: 'empty' };
  if (raw.length > MAX_IMPORT_CHARS) {
    return { kind: 'error', message: 'File or pasted JSON exceeds 2 MB limit.' };
  }

  try {
    const trimmed = raw.replace(/^\uFEFF/, '').trim();
    const parsed: unknown = JSON.parse(trimmed);
    const list = Array.isArray(parsed)
      ? parsed
      : isRecord(parsed) && Array.isArray(parsed.presets)
        ? parsed.presets
        : null;
    if (list) {
      const validCount = list.filter(
        (item) => isRecord(item) && typeof item.name === 'string' && isLikelyConfigObject(item.config)
      ).length;
      if (validCount > 0) {
        return { kind: 'backup', count: validCount, raw: trimmed };
      }
      return { kind: 'error', message: 'No valid presets found in backup JSON.' };
    }
  } catch {
    // Fall through to parseAiThemeJson which handles fenced/extracted single-theme JSON
  }

  const single = parseAiThemeJson(extractJsonFromAiResponse(raw) || raw);
  if (single.ok) {
    return {
      kind: 'theme',
      config: single.config,
      name: single.name,
      warnings: single.warnings,
    };
  }
  return { kind: 'error', message: single.error, fixPrompt: single.fixPrompt };
}

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
  open,
  currentConfig,
  currentPresetName,
  savedPresets,
  onClose,
  onExportCurrentJson,
  onExportAllPresets,
  onCopyCurrentJson,
  onFixPromptCopied,
  onApplyTheme,
  onSaveAsPreset,
  onImportPresetsRaw,
}) => {
  const { t } = useI18n();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const fixTimerRef = useRef<number | null>(null);

  const [activeTab, setActiveTab] = useState<'import' | 'export'>('import');
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedFix, setCopiedFix] = useState(false);
  const [rawInput, setRawInput] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | undefined>(undefined);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useNativeDialog(dialogRef, open, onClose);

  useEffect(() => {
    if (!open) {
      setCopiedJson(false);
      setCopiedFix(false);
      setSubmitError(null);
      setActiveTab('import');
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (fixTimerRef.current !== null) window.clearTimeout(fixTimerRef.current);
    };
  }, []);

  const detected = useMemo(() => detectImportPayload(rawInput), [rawInput]);

  const handleCopyJson = async () => {
    const json = exportConfigToJson(currentConfig, currentPresetName ?? 'ChatCraft Theme');
    const ok = await copyTextToClipboard(json);
    if (ok) {
      setCopiedJson(true);
      onCopyCurrentJson?.();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedJson(false), 1800);
    }
  };

  const handleCopyFixPrompt = async () => {
    if (detected.kind !== 'error' || !detected.fixPrompt) return;
    const ok = await copyTextToClipboard(detected.fixPrompt);
    if (ok) {
      setCopiedFix(true);
      onFixPromptCopied?.();
      if (fixTimerRef.current !== null) window.clearTimeout(fixTimerRef.current);
      fixTimerRef.current = window.setTimeout(() => setCopiedFix(false), 1800);
    }
  };

  const handlePasteClipboard = async () => {
    try {
      if (navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setRawInput(text);
          setUploadedFileName(undefined);
          setSubmitError(null);
        }
      }
    } catch {
      // Clipboard read permission denied; user can paste manually
    }
  };

  const handleFileChange = async (file: File) => {
    if (file.size > MAX_IMPORT_CHARS) {
      setSubmitError('File exceeds 2 MB limit.');
      return;
    }
    try {
      const text = await file.text();
      setUploadedFileName(file.name.replace(/\.json$/i, '').trim() || undefined);
      setRawInput(text);
      setSubmitError(null);
    } catch {
      setSubmitError('Unable to read file.');
    }
  };

  const handleApplyOrSave = (mode: 'apply' | 'save') => {
    if (detected.kind !== 'theme') {
      if (detected.kind === 'error') setSubmitError(detected.message);
      return;
    }
    const resolvedName = detected.name?.trim() || uploadedFileName;
    if (mode === 'save') {
      onSaveAsPreset(detected.config, resolvedName || 'Imported Theme');
    } else {
      onApplyTheme(detected.config, resolvedName);
    }
    setRawInput('');
    setUploadedFileName(undefined);
    onClose();
  };

  const handleImportBackup = () => {
    if (detected.kind !== 'backup') return;
    const ok = onImportPresetsRaw(detected.raw, uploadedFileName);
    if (ok) {
      setRawInput('');
      setUploadedFileName(undefined);
      onClose();
    } else {
      setSubmitError('Failed to import presets backup.');
    }
  };

  if (!open) return null;

  const errorMessage = submitError ?? (detected.kind === 'error' ? detected.message : null);
  const fixPrompt = detected.kind === 'error' ? detected.fixPrompt : undefined;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg border p-0 shadow-2xl backdrop:bg-black/75 animate-panel-in"
      style={{
        backgroundColor: 'var(--color-card)',
        borderColor: 'var(--color-border)',
        color: 'var(--color-foreground)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-start justify-between gap-3 border-b p-3"
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border"
            style={{
              backgroundColor: 'var(--color-accent-subtle)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-accent)',
            }}
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 id={titleId} className="text-sm font-bold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
              {t('io.title')}
            </h1>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
              {t('io.subtitle')}
            </p>
          </div>
        </div>
        <form method="dialog">
          <button
            type="submit"
            aria-label={t('guide.close')}
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)] transition-colors hover:bg-white/10 hover:text-[var(--color-foreground)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>

      {/* Mode Switcher Tabs */}
      <div
        role="tablist"
        aria-label={t('io.title')}
        className="grid grid-cols-2 border-b p-1 gap-1"
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        {(['import', 'export'] as const).map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab)}
              className={`inline-flex h-8 items-center justify-center gap-2 text-xs transition-colors duration-150 ${
                active
                  ? 'font-semibold'
                  : 'font-medium hover:bg-white/[0.06] hover:text-[var(--color-foreground)]'
              }`}
              style={{
                backgroundColor: active ? 'var(--color-secondary-subtle)' : undefined,
                color: active ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                borderBottom: active ? '2px solid var(--color-secondary)' : '2px solid transparent',
              }}
            >
              {tab === 'import' ? (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{tab === 'import' ? t('io.importTitle') : t('io.exportTitle')}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="p-3" style={{ backgroundColor: 'var(--color-card)' }}>
        {activeTab === 'import' ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-2">
              <p className="text-xs leading-relaxed" style={{ color: 'var(--color-muted-foreground)' }}>
                {t('io.importDesc')}
              </p>
              <div className="grid grid-cols-2 gap-2 w-full">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFileChange(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 text-xs font-semibold text-[var(--color-foreground)] transition-colors hover:bg-white/10"
                >
                  <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('io.uploadFile')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handlePasteClipboard()}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 text-xs font-semibold text-[var(--color-foreground)] transition-colors hover:bg-white/10"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('aiTheme.pasteFromClipboard')}</span>
                </button>
              </div>
            </div>

            <textarea
              aria-label={t('io.importTitle')}
              value={rawInput}
              onChange={(e) => {
                setRawInput(e.target.value);
                setUploadedFileName(undefined);
                if (submitError) setSubmitError(null);
              }}
              placeholder={t('io.pastePlaceholder')}
              className="font-mono-code w-full h-40 overflow-y-auto resize-none border p-2 text-[11px] leading-relaxed"
              style={{
                backgroundColor: 'var(--color-code-bg)',
                borderColor: errorMessage ? '#F87171' : 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            />

            {errorMessage && (
              <div
                role="alert"
                className="flex flex-col gap-2 border border-red-400/50 bg-red-500/10 p-2.5 text-xs text-red-200"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-300" aria-hidden="true" />
                  <span className="min-w-0 break-words">{errorMessage}</span>
                </div>
                {fixPrompt && (
                  <button
                    type="button"
                    onClick={() => void handleCopyFixPrompt()}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 border border-red-300/40 bg-red-500/20 px-2.5 text-xs font-semibold text-red-100 transition-colors hover:bg-red-500/30"
                  >
                    {copiedFix ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('aiTheme.copiedFixPrompt')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('aiTheme.copyFixPrompt')}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

            {detected.kind === 'theme' && (
              <>
                <div
                  data-testid="io-theme-preview-badge"
                  className="flex flex-wrap items-center justify-between gap-2 border p-2"
                  style={{
                    backgroundColor: 'var(--color-background)',
                    borderColor: 'var(--color-accent)',
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span className="text-xs font-semibold truncate" style={{ color: 'var(--color-foreground)' }}>
                      {detected.name || uploadedFileName || t('aiTheme.readyPreview')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                    {[
                      detected.config.layout.containerBgColor,
                      detected.config.layout.accentBorderLeftColor,
                      detected.config.typography.messageColor,
                      detected.config.roles.regular.authorColor,
                    ].map((col, idx) => (
                      <span
                        key={`${col}-${idx}`}
                        className="h-3.5 w-3.5 border border-white/20"
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>
                {detected.warnings.length > 0 && (
                  <p className="text-[11px] text-amber-300">
                    {t('aiTheme.unknownKeysWarning').replace('{keys}', detected.warnings.join(', '))}
                  </p>
                )}
              </>
            )}

            {detected.kind === 'backup' && (
              <div
                className="flex items-center gap-2 border p-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--color-background)',
                  borderColor: 'var(--color-accent)',
                  color: 'var(--color-foreground)',
                }}
              >
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>{t('io.detectedBackup').replace('{count}', String(detected.count))}</span>
              </div>
            )}

            <div className="w-full">
              {detected.kind === 'backup' ? (
                <button
                  type="button"
                  onClick={handleImportBackup}
                  className="inline-flex h-8 w-full items-center justify-center gap-2 px-3 text-xs font-bold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--color-accent)',
                    color: 'var(--color-on-accent)',
                  }}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('io.importPresets').replace('{count}', String(detected.count))}</span>
                </button>
              ) : (
                <div className="grid grid-cols-[1.6fr_1fr] gap-2 w-full">
                  <button
                    type="button"
                    disabled={detected.kind !== 'theme'}
                    onClick={() => handleApplyOrSave('apply')}
                    className="inline-flex h-8 w-full items-center justify-center gap-2 px-3 text-xs font-bold transition-opacity hover:opacity-90 disabled:opacity-40"
                    style={{
                      backgroundColor: 'var(--color-accent)',
                      color: 'var(--color-on-accent)',
                    }}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('aiTheme.applyTheme')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={detected.kind !== 'theme'}
                    onClick={() => handleApplyOrSave('save')}
                    className="inline-flex h-8 w-full items-center justify-center gap-2 border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-xs font-semibold text-[var(--color-foreground)] transition-colors hover:bg-white/10 disabled:opacity-40"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('aiTheme.saveAsPreset')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div
              className="flex flex-col gap-2 border p-3"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
              }}
            >
              <div>
                <h2 className="text-xs font-bold" style={{ color: 'var(--color-foreground)' }}>
                  {t('io.currentTheme')}
                </h2>
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>
                  {t('io.currentThemeDesc')}
                </p>
              </div>
              <div className="grid grid-cols-[1.6fr_1fr] gap-2 w-full">
                <button
                  type="button"
                  onClick={onExportCurrentJson}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 px-3 text-xs font-bold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--color-accent)',
                    color: 'var(--color-on-accent)',
                  }}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('io.downloadJson')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyJson()}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs font-semibold text-[var(--color-foreground)] transition-colors hover:bg-white/10"
                >
                  {copiedJson ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span>{t('io.copiedJson')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('io.copyJson')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div
              className="flex flex-col gap-2 border p-3"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
              }}
            >
              <div>
                <h2 className="text-xs font-bold" style={{ color: 'var(--color-foreground)' }}>
                  {t('io.allPresets').replace('{count}', String(savedPresets.length))}
                </h2>
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>
                  {t('io.allPresetsDesc')}
                </p>
              </div>
              <button
                type="button"
                disabled={savedPresets.length === 0}
                onClick={onExportAllPresets}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs font-semibold text-[var(--color-foreground)] transition-colors hover:bg-white/10 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('io.downloadBackup')}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        className="flex items-center justify-between border-t p-3"
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        <span
          className="font-mono-code text-[10px] uppercase tracking-wider"
          style={{ color: 'var(--color-muted-foreground)' }}
        >
          {t('modal.escToClose')}
        </span>
        <form method="dialog">
          <button
            type="submit"
            onClick={onClose}
            className="h-8 px-4 text-xs font-bold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            {t('guide.close')}
          </button>
        </form>
      </div>
    </dialog>
  );
};
