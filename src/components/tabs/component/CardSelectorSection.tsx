import React from 'react';
import { ChevronDown, Copy, EyeOff, LayoutTemplate, RotateCcw } from 'lucide-react';
import {
  CARD_COMPOSER_CARD_MAP,
  CARD_COMPOSER_CARDS,
  hasCardOverrides,
  type CardComposerCardMeta,
} from '../../../engine/css/cardComposer';
import { CARD_RECIPES, type CardRecipeId } from '../../../engine/css/cardRecipes';
import { useI18n } from '../../../i18n/I18nContext';
import type { TranslationKey } from '../../../i18n/translations';
import type {
  CardComposerElementId,
  ChatThemeConfig,
  PreviewMessageKind,
} from '../../../types/theme';
import { TEXT_KINDS, isCardHiddenByConfig } from './composerPrimitives';

export interface CardSelectorSectionProps {
  config: ChatThemeConfig;
  activeCard: PreviewMessageKind;
  cardMeta: CardComposerCardMeta;
  activeCardModified: boolean;
  copyMenuOpen: boolean;
  copyMenuRef: React.RefObject<HTMLDivElement | null>;
  setCopyMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onSelectCard: (card: PreviewMessageKind) => void;
  onSelectEl: (el: CardComposerElementId | null) => void;
  handleCopyFromCard: (sourceCard: PreviewMessageKind) => void;
  handleApplyToAllTextRoles: () => void;
  handleApplyLayoutOnlyToAllTextRoles: () => void;
  handleApplyRecipe: (recipeId: CardRecipeId) => void;
  handleResetCard: () => void;
}

export const CardSelectorSection: React.FC<CardSelectorSectionProps> = ({
  config,
  activeCard,
  cardMeta,
  activeCardModified,
  copyMenuOpen,
  copyMenuRef,
  setCopyMenuOpen,
  onSelectCard,
  onSelectEl,
  handleCopyFromCard,
  handleApplyToAllTextRoles,
  handleApplyLayoutOnlyToAllTextRoles,
  handleApplyRecipe,
  handleResetCard,
}) => {
  const { t } = useI18n();

  return (
      <div
        className="flex flex-col gap-2 border p-3"
        style={{
          backgroundColor: 'var(--color-card)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-xs font-semibold tracking-tight"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            {t('composer.cardsTitle')}
          </span>
          <div className="inline-flex items-center gap-1">
            {cardMeta.group === 'text' && (
              <div ref={copyMenuRef} className="relative">
                <button
                  type="button"
                  aria-expanded={copyMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setCopyMenuOpen((v) => !v)}
                  className="inline-flex h-6 items-center gap-1 border px-1.5 text-[11px] font-medium transition-colors hover:bg-white/[0.06]"
                  style={{
                    backgroundColor: 'var(--color-background)',
                    borderColor: copyMenuOpen ? 'var(--color-secondary)' : 'var(--color-border)',
                    color: 'var(--color-foreground)',
                  }}
                >
                  <Copy className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>{t('composer.copyFrom')}</span>
                  <ChevronDown className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
                {copyMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-40 mt-2 w-36 border p-2 shadow-2xl flex flex-col gap-1 animate-panel-in"
                    style={{
                      backgroundColor: 'var(--color-card)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    {TEXT_KINDS.filter((k) => k !== activeCard).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        role="menuitem"
                        onClick={() => handleCopyFromCard(kind)}
                        className="flex h-7 w-full items-center px-2 text-left text-[11px] transition-colors hover:bg-white/[0.07]"
                        style={{ color: 'var(--color-foreground)' }}
                      >
                        <span>
                          {t('composer.copyFromCard')}{' '}
                          {t(CARD_COMPOSER_CARD_MAP[kind].labelKey as TranslationKey)}
                        </span>
                      </button>
                    ))}
                    <div
                      className="-mx-2 h-px"
                      style={{ backgroundColor: 'var(--color-border)' }}
                    />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleApplyLayoutOnlyToAllTextRoles}
                      className="flex h-7 w-full items-center px-2 text-left text-[11px] font-medium transition-colors hover:bg-white/[0.07]"
                      style={{ color: 'var(--color-secondary)' }}
                    >
                      {t('composer.applyLayoutAllText')}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleApplyToAllTextRoles}
                      className="flex h-7 w-full items-center px-2 text-left text-[11px] font-semibold transition-colors hover:bg-white/[0.07]"
                      style={{ color: 'var(--color-accent)' }}
                    >
                      {t('composer.applyAllText')}
                    </button>
                  </div>
                )}
              </div>
            )}
            <button
              type="button"
              disabled={!activeCardModified}
              onClick={handleResetCard}
              title={t('composer.resetCard')}
              className="inline-flex h-6 items-center gap-1 px-1.5 text-[11px] font-medium text-[var(--color-muted-foreground)] transition-colors hover:bg-red-500/12 hover:text-[var(--color-destructive)] disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[var(--color-muted-foreground)]"
            >
              <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
              <span>{t('composer.resetElement')}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1">
          {CARD_COMPOSER_CARDS.map((card) => {
            const active = activeCard === card.kind;
            const modified = hasCardOverrides(config.cardComposer?.[card.kind]);
            const hiddenCard = isCardHiddenByConfig(card.kind, config);
            return (
              <button
                key={card.kind}
                type="button"
                aria-pressed={active}
                title={hiddenCard ? t('composer.cardHiddenInEvents') : undefined}
                onClick={() => {
                  onSelectCard(card.kind);
                  onSelectEl(null);
                  setCopyMenuOpen(false);
                }}
                className={`inline-flex h-8 items-center justify-between gap-2 border px-2 text-xs font-medium transition-colors ${
                  active
                    ? 'font-semibold'
                    : 'hover:bg-white/[0.07] hover:text-[var(--color-foreground)]'
                } ${hiddenCard && !active ? 'opacity-55' : ''}`}
                style={{
                  backgroundColor: active
                    ? 'var(--color-secondary-subtle)'
                    : 'var(--color-background)',
                  borderColor: active ? 'var(--color-secondary)' : 'var(--color-border)',
                  color: active ? 'var(--color-secondary)' : 'var(--color-muted-foreground)',
                }}
              >
                <span className="truncate">{t(card.labelKey as TranslationKey)}</span>
                <span className="inline-flex items-center gap-1 shrink-0">
                  {hiddenCard && <EyeOff className="h-3 w-3 opacity-75" aria-hidden="true" />}
                  {modified && (
                    <span
                      className="inline-block h-1.5 w-1.5"
                      style={{
                        borderRadius: '9999px',
                        backgroundColor: 'var(--color-accent)',
                      }}
                      aria-hidden="true"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {cardMeta.group === 'text' && (
          <div
            className="flex flex-col gap-1.5 border-t pt-2"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <span
              className="inline-flex items-center gap-1 text-[11px] font-medium"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              <LayoutTemplate className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{t('composer.recipesTitle')}</span>
            </span>
            <div className="grid grid-cols-2 gap-1">
              {CARD_RECIPES.map((recipe) => (
                <button
                  key={recipe.id}
                  type="button"
                  onClick={() => handleApplyRecipe(recipe.id)}
                  className="inline-flex h-7 items-center justify-center border px-2 text-[11px] font-medium transition-colors hover:bg-white/[0.07] hover:border-[var(--color-secondary)] hover:text-[var(--color-secondary)]"
                  style={{
                    backgroundColor: 'var(--color-background)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-foreground)',
                  }}
                >
                  {t(recipe.labelKey)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
  );
};
