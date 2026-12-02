import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  ExternalLink,
  X,
} from 'lucide-react';
import { useNativeDialog } from '../hooks/useNativeDialog';
import { useI18n } from '../i18n/I18nContext';
import { copyTextToClipboard } from '../lib/browserActions';
import { buildAiThemePrompt } from '../lib/llmPrompt';
import type { ChatThemeConfig } from '../types/theme';

export interface AiThemeModalProps {
  open: boolean;
  currentConfig: ChatThemeConfig;
  currentPresetName?: string;
  onClose: () => void;
  onOpenImport?: () => void;
  onPromptCopied?: () => void;
}

const STARTER_CHIPS: ReadonlyArray<{
  label: string;
  briefEn: string;
  briefId: string;
}> = [
  {
    label: 'Cozy Lo-Fi',
    briefEn: 'Warm lo-fi cafe chat with dark espresso cards, amber accents, rounded corners, and soft slide-up animation.',
    briefId: 'Tema kafe lo-fi hangat dengan kartu kopi gelap, aksen amber, sudut membulat, dan animasi slide-up lembut.',
  },
  {
    label: 'Cute VTuber',
    briefEn: 'Pastel VTuber chat with soft cream bubbles, Fredoka author names, sparkles ornament, and bouncy pop emotes.',
    briefId: 'Tema VTuber pastel dengan gelembung krem lembut, nama penulis Fredoka, ornamen kilap, dan emote memantul.',
  },
  {
    label: 'Minimal FPS',
    briefEn: 'Ultra-compact inline frosted dark chat with thin cyan left accent, no timestamp, and blur-in/out auto-hide.',
    briefId: 'Chat inline gelap buram super ringkas dengan garis aksen cyan tipis, tanpa timestamp, dan auto-hide blur.',
  },
  {
    label: 'Retro Arcade',
    briefEn: 'Neon 80s arcade chat with JetBrains Mono, scanline texture, glowing magenta text, and snappy slide-right motion.',
    briefId: 'Chat arcade 80-an dengan JetBrains Mono, tekstur scanline, teks magenta berpendar, dan animasi geser cepat.',
  },
  {
    label: 'Dark Fantasy',
    briefEn: 'RPG grimoire dialogue cards in deep indigo with gold-shimmer border, crown ornament, and crisp parchment text.',
    briefId: 'Kartu dialog RPG berwarna indigo gelap dengan border emas berkilau, ornamen mahkota, dan teks krem tegas.',
  },
];

const AI_PROVIDER_LINKS = [
  { name: 'ChatGPT', url: 'https://chatgpt.com/' },
  { name: 'Claude', url: 'https://claude.ai/' },
  { name: 'Gemini', url: 'https://gemini.google.com/' },
] as const;

export const AiThemeModal: React.FC<AiThemeModalProps> = ({
  open,
  currentConfig,
  currentPresetName,
  onClose,
  onOpenImport,
  onPromptCopied,
}) => {
  const { locale, t } = useI18n();
  const titleId = useId();
  const briefId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [userBrief, setUserBrief] = useState('');
  const [includeCurrent, setIncludeCurrent] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useNativeDialog(dialogRef, open, onClose);

  useEffect(() => {
    if (!open) {
      setCopiedPrompt(false);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyPrompt = async () => {
    const prompt = buildAiThemePrompt({
      userBrief,
      ...(includeCurrent ? { baseConfig: currentConfig, baseName: currentPresetName } : {}),
    });
    const ok = await copyTextToClipboard(prompt);
    if (ok) {
      setCopiedPrompt(true);
      onPromptCopied?.();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedPrompt(false), 1800);
    }
  };

  if (!open) return null;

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
            <Bot className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 id={titleId} className="text-sm font-bold tracking-tight" style={{ color: 'var(--color-foreground)' }}>
              {t('aiTheme.title')}
            </h1>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
              {t('aiTheme.subtitle')}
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

      {/* 3-Step Visual Guide */}
      <ol
        className="grid grid-cols-3 border-b text-[11px]"
        style={{
          backgroundColor: 'var(--color-background)',
          borderColor: 'var(--color-border)',
        }}
      >
        {[
          { num: '1', label: t('aiTheme.howStep1') },
          { num: '2', label: t('aiTheme.howStep2') },
          { num: '3', label: t('aiTheme.howStep3') },
        ].map((step, idx) => (
          <li
            key={step.num}
            className={`flex items-center gap-2 p-3 ${idx > 0 ? 'border-l' : ''}`}
            style={{ borderColor: 'var(--color-border)' }}
          >
            <span
              className="font-mono-code inline-flex h-4 w-4 shrink-0 items-center justify-center text-[10px] font-bold"
              style={{
                backgroundColor: idx === 0 ? 'var(--color-accent)' : 'var(--color-secondary-subtle)',
                color: idx === 0 ? 'var(--color-on-accent)' : 'var(--color-secondary)',
              }}
            >
              {step.num}
            </span>
            <span className="truncate font-medium" style={{ color: 'var(--color-foreground)' }}>
              {step.label}
            </span>
          </li>
        ))}
      </ol>

      {/* Body */}
      <div className="p-3 flex flex-col gap-2" style={{ backgroundColor: 'var(--color-card)' }}>
        <div className="flex flex-col gap-2">
          <span
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            {t('aiTheme.starterLabel')}
          </span>
          <div className="grid grid-cols-5 gap-1.5">
            {STARTER_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => setUserBrief(locale === 'id' ? chip.briefId : chip.briefEn)}
                className="inline-flex h-7 items-center justify-center truncate border border-[var(--color-border)] bg-[var(--color-background)] px-1.5 text-[11px] font-medium text-[var(--color-foreground)] transition-colors hover:bg-white/10"
              >
                <span className="truncate">{chip.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor={briefId}
            className="text-[11px] font-semibold"
            style={{ color: 'var(--color-foreground)' }}
          >
            {t('aiTheme.briefLabel')}
          </label>
          <textarea
            id={briefId}
            rows={2}
            value={userBrief}
            onChange={(e) => setUserBrief(e.target.value)}
            placeholder={t('aiTheme.briefPlaceholder')}
            className="w-full h-16 overflow-y-auto resize-none border px-2.5 py-2 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--color-input-bg)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          />
        </div>

        <label
          className="inline-flex items-center gap-2 text-xs cursor-pointer select-none"
          style={{ color: 'var(--color-muted-foreground)' }}
        >
          <input
            type="checkbox"
            checked={includeCurrent}
            onChange={(e) => setIncludeCurrent(e.target.checked)}
            className="h-3.5 w-3.5 accent-[var(--color-accent)]"
          />
          <span>{t('aiTheme.includeCurrent')}</span>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyPrompt()}
            className="inline-flex h-8 flex-1 items-center justify-center gap-2 px-3 text-xs font-bold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            {copiedPrompt ? (
              <>
                <Check className="h-3.5 w-3.5 animate-pop-in" aria-hidden="true" />
                <span>{t('aiTheme.copiedPrompt')}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('aiTheme.copyPrompt')}</span>
              </>
            )}
          </button>

          <a
            href="/llms.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center justify-center gap-2 border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 text-xs font-medium text-[var(--color-foreground)] transition-colors hover:bg-white/10"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('aiTheme.openLlmsTxt')}</span>
          </a>
        </div>

        <div
          className="flex flex-wrap items-center gap-2 text-[11px]"
          style={{ color: 'var(--color-muted-foreground)' }}
        >
          <span>{t('aiTheme.openInAi')}</span>
          {AI_PROVIDER_LINKS.map((provider) => (
            <a
              key={provider.name}
              href={provider.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-[var(--color-border)] bg-[var(--color-background)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-foreground)] transition-colors hover:bg-white/10"
            >
              <span>{provider.name}</span>
              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>

      {onOpenImport && (
        <div
          className="flex items-center justify-between gap-2 border-t px-3 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
          }}
        >
          <span style={{ color: 'var(--color-muted-foreground)' }}>{t('aiTheme.haveJsonHint')}</span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenImport();
            }}
            className="inline-flex h-7 items-center gap-2 border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 text-[11px] font-semibold text-[var(--color-foreground)] transition-colors hover:bg-white/10"
          >
            <span>{t('aiTheme.openImport')}</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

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
