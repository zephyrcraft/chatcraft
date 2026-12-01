import React, { useEffect, useRef, useState } from 'react';
import { Bug, Check, ChevronDown, MessageSquarePlus, Send, Trash2, Zap } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import type { PreviewMessageKind } from '../../types/theme';

const TRIGGER_DOT_COLORS: Record<PreviewMessageKind, string> = {
  regular: '#A1A1AA',
  member: '#34D399',
  moderator: '#38BDF8',
  owner: '#FBBF24',
  superchat: '#FB7185',
  supersticker: '#A78BFA',
  membership: '#4ADE80',
  gift: '#F472B6',
};

export interface PreviewMessageBarProps {
  onAppendMessage: (kind: PreviewMessageKind) => void;
  onStressTest: () => void;
  onHypeBurst?: () => void;
  onSendCustomMessage: (
    role: 'regular' | 'member' | 'moderator' | 'owner',
    text: string,
    author?: string
  ) => void;
  onClearMessages: () => void;
}

export const PreviewMessageBar: React.FC<PreviewMessageBarProps> = ({
  onAppendMessage,
  onStressTest,
  onHypeBurst,
  onSendCustomMessage,
  onClearMessages,
}) => {
  const { t } = useI18n();
  const [customComposerOpen, setCustomComposerOpen] = useState(false);
  const [customMsgRole, setCustomMsgRole] = useState<'regular' | 'member' | 'moderator' | 'owner'>('regular');
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [customMsgAuthor, setCustomMsgAuthor] = useState('');
  const [customMsgText, setCustomMsgText] = useState('');
  const roleMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!roleMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRoleMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [roleMenuOpen]);

  const roleOptions: Array<{ value: 'regular' | 'member' | 'moderator' | 'owner'; label: string }> = [
    { value: 'regular', label: t('preview.triggerRegular') },
    { value: 'member', label: t('preview.triggerMember') },
    { value: 'moderator', label: t('preview.triggerMod') },
    { value: 'owner', label: t('preview.triggerOwner') },
  ];
  const activeRoleOption = roleOptions.find((r) => r.value === customMsgRole) ?? roleOptions[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = customMsgText.trim();
    if (!text) return;
    onSendCustomMessage(customMsgRole, text, customMsgAuthor.trim() || undefined);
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
          <div ref={roleMenuRef} className="relative shrink-0">
            <button
              type="button"
              aria-label={t('preview.customMsgRole')}
              aria-expanded={roleMenuOpen}
              aria-haspopup="menu"
              onClick={() => setRoleMenuOpen((v) => !v)}
              className="inline-flex h-8 min-w-[104px] items-center justify-between gap-2 border px-2.5 text-[11px] font-medium transition-colors hover:bg-white/[0.06] hover:border-white/25"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: roleMenuOpen ? 'var(--color-secondary)' : 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            >
              <span className="inline-flex items-center gap-1">
                <span
                  className="inline-block h-1.5 w-1.5 shrink-0"
                  style={{ backgroundColor: TRIGGER_DOT_COLORS[customMsgRole], borderRadius: '9999px' }}
                  aria-hidden="true"
                />
                <span>{activeRoleOption.label}</span>
              </span>
              <ChevronDown
                className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                  roleMenuOpen ? 'rotate-180' : ''
                }`}
                style={{ color: 'var(--color-muted-foreground)' }}
                aria-hidden="true"
              />
            </button>

            {roleMenuOpen && (
              <div
                role="menu"
                aria-label={t('preview.customMsgRole')}
                className="absolute bottom-full left-0 z-40 mb-6 w-36 border p-2 shadow-2xl flex flex-col gap-1 animate-panel-in"
                style={{
                  backgroundColor: 'var(--color-card)',
                  borderColor: 'var(--color-border)',
                }}
              >
                {roleOptions.map((opt) => {
                  const active = customMsgRole === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        setCustomMsgRole(opt.value);
                        setRoleMenuOpen(false);
                      }}
                      className="flex h-8 w-full items-center justify-between gap-2 px-2 text-xs transition-colors hover:bg-white/[0.06]"
                      style={{
                        backgroundColor: active ? 'var(--color-muted)' : undefined,
                        color: active ? 'var(--color-accent)' : 'var(--color-foreground)',
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="inline-block h-1.5 w-1.5 shrink-0"
                          style={{ backgroundColor: TRIGGER_DOT_COLORS[opt.value], borderRadius: '9999px' }}
                          aria-hidden="true"
                        />
                        <span>{opt.label}</span>
                      </span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <input
            type="text"
            value={customMsgAuthor}
            onChange={(e) => setCustomMsgAuthor(e.target.value)}
            placeholder={t('preview.customMsgAuthorPlaceholder')}
            aria-label={t('preview.customMsgAuthorPlaceholder')}
            className="h-8 w-28 sm:w-32 shrink-0 border px-2 text-xs"
            style={{
              backgroundColor: 'var(--color-input-bg)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          />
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
        data-tour="preview-message-bar"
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
              className="inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap bg-white/[0.03] px-2 text-[11px] font-medium transition-colors hover:bg-white/[0.08]"
              style={{
                color: 'var(--color-foreground)',
              }}
            >
              <span
                className="inline-block h-1.5 w-1.5 shrink-0"
                style={{ backgroundColor: TRIGGER_DOT_COLORS[kind], borderRadius: '9999px' }}
                aria-hidden="true"
              />
              <span>{label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={onStressTest}
            title={t('preview.stressTestHint')}
            className="inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap bg-white/[0.03] px-2 text-[11px] font-medium transition-colors hover:bg-white/[0.08]"
            style={{
              color: 'var(--color-foreground)',
            }}
          >
            <Bug className="h-3 w-3 shrink-0 text-amber-400" aria-hidden="true" />
            <span>{t('preview.stressTest')}</span>
          </button>
          {onHypeBurst && (
            <button
              type="button"
              onClick={onHypeBurst}
              title={t('preview.hypeBurstHint')}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap bg-white/[0.03] px-2 text-[11px] font-medium transition-colors hover:bg-white/[0.08]"
              style={{
                color: 'var(--color-secondary)',
              }}
            >
              <Zap className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{t('preview.hypeBurst')}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCustomComposerOpen((v) => !v)}
          aria-pressed={customComposerOpen}
          title={t('preview.customMsgPlaceholder')}
          className={`shrink-0 inline-flex h-8 items-center gap-2 whitespace-nowrap border px-2.5 text-[11px] font-medium transition-colors duration-150 ${
            customComposerOpen
              ? 'border-[var(--color-secondary)] bg-[var(--color-secondary-subtle)] text-[var(--color-secondary)] font-semibold'
              : 'border-[var(--color-border)] bg-[var(--color-muted)] text-[var(--color-foreground)] hover:bg-white/[0.08] hover:border-white/25'
          }`}
        >
          <MessageSquarePlus className="h-3 w-3 shrink-0" aria-hidden="true" />
          {t('preview.customMsgToggle')}
        </button>

        <button
          type="button"
          onClick={onClearMessages}
          className="shrink-0 inline-flex h-8 items-center gap-1 whitespace-nowrap px-2 text-[11px] font-medium text-[var(--color-muted-foreground)] transition-colors duration-150 hover:bg-red-500/12 hover:text-[var(--color-destructive)]"
        >
          <Trash2 className="h-3 w-3 shrink-0" aria-hidden="true" />
          {t('preview.clear')}
        </button>
      </div>
    </>
  );
};
