import React, { useState } from 'react';
import { Bug, MessageSquarePlus, Send, Trash2 } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import type { PreviewMessageKind } from '../../types/theme';

const TRIGGER_STYLES: Record<PreviewMessageKind, string> = {
  regular: 'text-slate-200',
  member: 'text-emerald-400',
  moderator: 'text-sky-400',
  owner: 'text-amber-300',
  superchat: 'text-rose-400',
  supersticker: 'text-violet-400',
  membership: 'text-green-400',
  gift: 'text-pink-400',
};

export interface PreviewMessageBarProps {
  onAppendMessage: (kind: PreviewMessageKind) => void;
  onStressTest: () => void;
  onSendCustomMessage: (role: 'regular' | 'member' | 'moderator' | 'owner', text: string) => void;
  onClearMessages: () => void;
}

export const PreviewMessageBar: React.FC<PreviewMessageBarProps> = ({
  onAppendMessage,
  onStressTest,
  onSendCustomMessage,
  onClearMessages,
}) => {
  const { t } = useI18n();
  const [customComposerOpen, setCustomComposerOpen] = useState(false);
  const [customMsgRole, setCustomMsgRole] = useState<'regular' | 'member' | 'moderator' | 'owner'>('regular');
  const [customMsgText, setCustomMsgText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = customMsgText.trim();
    if (!text) return;
    onSendCustomMessage(customMsgRole, text);
    setCustomMsgText('');
  };

  return (
    <>
      {customComposerOpen && (
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t p-3 shrink-0 animate-panel-in"
          style={{
            backgroundColor: 'var(--color-background)',
            borderColor: 'var(--color-border)',
          }}
        >
          <select
            aria-label={t('preview.customMsgRole')}
            value={customMsgRole}
            onChange={(e) =>
              setCustomMsgRole(e.target.value as 'regular' | 'member' | 'moderator' | 'owner')
            }
            className="h-8 shrink-0 border px-2 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          >
            <option value="regular">{t('preview.triggerRegular')}</option>
            <option value="member">{t('preview.triggerMember')}</option>
            <option value="moderator">{t('preview.triggerMod')}</option>
            <option value="owner">{t('preview.triggerOwner')}</option>
          </select>
          <input
            type="text"
            value={customMsgText}
            onChange={(e) => setCustomMsgText(e.target.value)}
            placeholder={t('preview.customMsgPlaceholder')}
            className="h-8 min-w-0 flex-1 border px-2.5 text-xs"
            style={{
              backgroundColor: 'var(--color-input-bg)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          />
          <button
            type="submit"
            disabled={!customMsgText.trim()}
            className="inline-flex h-8 shrink-0 items-center gap-1 px-3 text-[11px] font-bold transition-opacity hover:opacity-90 disabled:opacity-40"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
            }}
          >
            <Send className="h-3 w-3" aria-hidden="true" />
            {t('preview.customMsgSend')}
          </button>
        </form>
      )}

      <div
        onWheel={(e) => {
          const el = e.currentTarget;
          if (el.scrollWidth <= el.clientWidth) return;
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            el.scrollLeft += e.deltaY;
          }
        }}
        className="no-scrollbar flex h-14 flex-nowrap items-center gap-2 overflow-x-auto overflow-y-hidden border-t p-3 shrink-0"
        style={{
          backgroundColor: 'var(--color-card)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="flex flex-1 min-w-max items-center gap-2">
          <span className="text-[11px] font-medium shrink-0 hidden 2xl:inline" style={{ color: 'var(--color-muted-foreground)' }}>
            {t('preview.triggersLabel')}
          </span>
          {(
            [
              ['regular', t('preview.triggerRegular')],
              ['member', t('preview.triggerMember')],
              ['moderator', t('preview.triggerMod')],
              ['owner', t('preview.triggerOwner')],
              ['superchat', t('preview.triggerSuperChat')],
              ['supersticker', t('preview.triggerSticker')],
              ['membership', t('preview.triggerMembership')],
              ['gift', t('preview.triggerGift')],
            ] as Array<[PreviewMessageKind, string]>
          ).map(([kind, label]) => (
            <button
              key={kind}
              type="button"
              onClick={() => onAppendMessage(kind)}
              className={`inline-flex h-8 shrink-0 items-center whitespace-nowrap border px-2 text-[11px] font-medium transition-colors hover:brightness-125 ${TRIGGER_STYLES[kind]}`}
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
              }}
            >
              + {label}
            </button>
          ))}
          <button
            type="button"
            onClick={onStressTest}
            title={t('preview.stressTestHint')}
            className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap border px-2 text-[11px] font-semibold text-amber-300 transition-colors hover:brightness-125"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
            }}
          >
            <Bug className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{t('preview.stressTest')}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCustomComposerOpen((v) => !v)}
          aria-pressed={customComposerOpen}
          title={t('preview.customMsgPlaceholder')}
          className={`shrink-0 inline-flex h-8 items-center gap-1 border px-2.5 text-[11px] font-medium transition-colors duration-150 ${
            customComposerOpen
              ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-on-accent)] font-bold'
              : 'border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-foreground)] hover:bg-white/10'
          }`}
        >
          <MessageSquarePlus className="h-3 w-3" aria-hidden="true" />
          {t('preview.customMsgToggle')}
        </button>

        <button
          type="button"
          onClick={onClearMessages}
          className="shrink-0 inline-flex h-8 items-center gap-1 border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 text-[11px] font-medium text-[var(--color-muted-foreground)] transition-colors duration-150 hover:border-[var(--color-destructive)] hover:bg-red-500/15 hover:text-[var(--color-destructive)]"
        >
          <Trash2 className="h-3 w-3" aria-hidden="true" />
          {t('preview.clear')}
        </button>
      </div>
    </>
  );
};
