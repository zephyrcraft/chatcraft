import React from 'react';
import { useI18n } from '../../i18n/I18nContext';
import type { TranslationKey } from '../../i18n/translations';
import type { ChatThemeConfig, RoleStyleConfig } from '../../types/theme';
import { ColorControl, SectionCard, ToggleControl } from '../controls/ControlPrimitives';

export interface RolesTabProps {
  roles: ChatThemeConfig['roles'];
  cardBgColor?: string;
  onUpdateRole: (
    roleKey: keyof ChatThemeConfig['roles'],
    patch: Partial<RoleStyleConfig>
  ) => void;
}

const ROLE_ENTRIES: Array<[keyof ChatThemeConfig['roles'], TranslationKey]> = [
  ['owner', 'roles.owner'],
  ['moderator', 'roles.moderator'],
  ['member', 'roles.member'],
  ['regular', 'roles.regular'],
];

export const RolesTab: React.FC<RolesTabProps> = ({ roles, cardBgColor, onUpdateRole }) => {
  const { t } = useI18n();

  return (
    <>
      {ROLE_ENTRIES.map(([roleKey, titleKey]) => {
        const role = roles[roleKey];
        const effectiveCardBg = role.useCardHighlight ? (role.cardBgColor ?? cardBgColor) : cardBgColor;
        const effectiveAuthorBg = role.usePill ? role.pillBgColor : effectiveCardBg;
        return (
          <SectionCard key={roleKey} title={t(titleKey)}>
            <ColorControl
              label={t('roles.authorColor')}
              value={role.authorColor}
              contrastAgainst={effectiveAuthorBg}
              onChange={(v) => onUpdateRole(roleKey, { authorColor: v })}
            />
            <ToggleControl
              label={t('roles.usePill')}
              checked={role.usePill}
              onChange={(v) => onUpdateRole(roleKey, { usePill: v })}
            />
            {role.usePill && (
              <ColorControl
                label={t('roles.pillBgColor')}
                value={role.pillBgColor}
                onChange={(v) => onUpdateRole(roleKey, { pillBgColor: v })}
              />
            )}
            <ToggleControl
              label={t('roles.useMessageOverride')}
              checked={role.useMessageOverride}
              onChange={(v) => onUpdateRole(roleKey, { useMessageOverride: v })}
            />
            {role.useMessageOverride && (
              <ColorControl
                label={t('roles.messageColorOverride')}
                value={role.messageColorOverride}
                contrastAgainst={effectiveCardBg}
                onChange={(v) => onUpdateRole(roleKey, { messageColorOverride: v })}
              />
            )}
            <ToggleControl
              label={t('roles.useCardHighlight')}
              checked={Boolean(role.useCardHighlight)}
              onChange={(v) => onUpdateRole(roleKey, { useCardHighlight: v })}
            />
            {role.useCardHighlight && (
              <>
                <ColorControl
                  label={t('roles.cardBgColor')}
                  value={role.cardBgColor ?? '#181A1F'}
                  onChange={(v) => onUpdateRole(roleKey, { cardBgColor: v })}
                />
                <ColorControl
                  label={t('roles.cardBorderColor')}
                  value={role.cardBorderColor ?? '#34D399'}
                  onChange={(v) => onUpdateRole(roleKey, { cardBorderColor: v })}
                />
              </>
            )}
            <div className="flex flex-col gap-1">
              <span
                id={`role-tag-${roleKey}-label`}
                className="block text-xs font-medium"
                style={{ color: 'var(--color-foreground)' }}
              >
                {t('roles.tagText')}
              </span>
              <input
                type="text"
                aria-labelledby={`role-tag-${roleKey}-label`}
                maxLength={12}
                value={role.tagText ?? ''}
                onChange={(e) => onUpdateRole(roleKey, { tagText: e.target.value })}
                placeholder={roleKey === 'owner' ? 'HOST' : roleKey === 'moderator' ? 'MOD' : ''}
                className="h-8 w-full border px-2.5 text-xs"
                style={{
                  backgroundColor: 'var(--color-input-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-foreground)',
                }}
              />
            </div>
            {Boolean(role.tagText?.trim()) && (
              <>
                <ColorControl
                  label={t('roles.tagTextColor')}
                  value={role.tagTextColor ?? role.authorColor}
                  onChange={(v) => onUpdateRole(roleKey, { tagTextColor: v })}
                />
                <ColorControl
                  label={t('roles.tagBgColor')}
                  value={role.tagBgColor ?? role.pillBgColor}
                  onChange={(v) => onUpdateRole(roleKey, { tagBgColor: v })}
                />
              </>
            )}
            <ToggleControl
              label={t('roles.hideAvatar')}
              checked={Boolean(role.hideAvatar)}
              onChange={(v) => onUpdateRole(roleKey, { hideAvatar: v })}
            />
            <ToggleControl
              label={t('roles.hideBadges')}
              checked={Boolean(role.hideBadges)}
              onChange={(v) => onUpdateRole(roleKey, { hideBadges: v })}
            />
          </SectionCard>
        );
      })}
    </>
  );
};
