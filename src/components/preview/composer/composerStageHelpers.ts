import type {
  CardComposerConfig,
  ChatThemeConfig,
  PreviewMessage,
  PreviewMessageKind,
} from '../../../types/theme';
import { BASE_IFRAME_CSS } from '../PreviewFrame';

export type SampleMode = 'short' | 'long' | 'emoji';

export const SNAP_THRESHOLD = 6;

export const ALLOWED_FONT_IMPORT_RE =
  /^@import\s+url\(\s*['"]?https:\/\/fonts\.googleapis\.com\/[^)'"]+['"]?\s*\)\s*;?$/i;

export function buildStageOverrideCss(
  stageWidth: number,
  stageHeight: number,
  maxCardWidth: number,
  maxCardHeight: number,
  explicitCardWidth?: number
): string {
  const textWidthRule =
    explicitCardWidth !== undefined
      ? `width: ${clamp(explicitCardWidth, 180, maxCardWidth)}px !important;`
      : 'width: fit-content !important;';
  const eventWidthRule =
    explicitCardWidth !== undefined
      ? `width: ${clamp(explicitCardWidth, 180, maxCardWidth)}px !important;`
      : `width: ${maxCardWidth}px !important;`;
  return `
  html, body {
    overflow: hidden !important;
    width: ${stageWidth}px !important;
    height: ${stageHeight}px !important;
    background: transparent !important;
  }
  yt-live-chat-renderer {
    width: 100% !important;
    height: 100% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    overflow: visible !important;
  }
  yt-live-chat-item-list-renderer,
  yt-live-chat-item-list-renderer #contents,
  yt-live-chat-item-list-renderer #item-scroller,
  yt-live-chat-item-list-renderer #item-offset,
  yt-live-chat-item-list-renderer #items {
    overflow: visible !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 100% !important;
    height: 100% !important;
    padding: 0 !important;
  }
  yt-live-chat-text-message-renderer,
  yt-gift-message-view-model {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    overflow: hidden !important;
    min-width: 180px;
    max-width: ${maxCardWidth}px !important;
    max-height: ${maxCardHeight}px !important;
    ${textWidthRule}
  }
  yt-live-chat-paid-message-renderer,
  yt-live-chat-paid-sticker-renderer,
  yt-live-chat-membership-item-renderer {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    overflow: hidden !important;
    min-width: 180px;
    max-width: ${maxCardWidth}px !important;
    max-height: ${maxCardHeight}px !important;
    ${eventWidthRule}
  }
`;
}

export const COMPOSER_IFRAME_SRCDOC = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="color-scheme" content="dark light" />
    <style id="chatcraft-base">${BASE_IFRAME_CSS}</style>
    <style id="chatcraft-font-imports"></style>
    <style id="chatcraft-generated-css"></style>
    <style id="chatcraft-composer-override"></style>
  </head>
  <body>
    <yt-live-chat-renderer>
      <yt-live-chat-item-list-renderer>
        <div id="contents">
          <div id="item-scroller">
            <div id="item-offset">
              <div id="items"></div>
            </div>
          </div>
        </div>
      </yt-live-chat-item-list-renderer>
    </yt-live-chat-renderer>
  </body>
</html>`;

export function buildSampleMessageForCard(
  kind: PreviewMessageKind,
  sampleMode: SampleMode,
  locale: 'en' | 'id'
): PreviewMessage {
  const shortText =
    locale === 'id' ? 'GG banget clutch-nya!' : 'Clean clutch right there!';
  const longText =
    locale === 'id'
      ? 'Ini pesan uji multi-baris untuk memastikan tinggi kartu tetap aman saat penonton menulis komentar panjang di live stream!'
      : 'This is a multi-line stress message to verify card height expands cleanly when viewers type longer chat messages live!';
  const emojiText =
    locale === 'id' ? 'HYPE!! mantap banget ini' : 'HYPE!! absolute cinema';

  const message =
    sampleMode === 'short' ? shortText : sampleMode === 'long' ? longText : emojiText;
  const hasEmote = sampleMode === 'emoji';

  switch (kind) {
    case 'member':
      return {
        id: 'composer-member',
        kind: 'member',
        authorName: sampleMode === 'long' ? 'SuperLongMemberName_2026' : 'RinaKawaii',
        authorType: 'member',
        avatarColor: '#10B981',
        avatarInitials: 'RK',
        timestamp: '12:04',
        message,
        hasEmote,
      };
    case 'moderator':
      return {
        id: 'composer-mod',
        kind: 'moderator',
        authorName: sampleMode === 'long' ? 'HeadModerator_Studio' : 'ModBima',
        authorType: 'moderator',
        avatarColor: '#3B82F6',
        avatarInitials: 'MB',
        timestamp: '12:05',
        message,
        hasEmote,
      };
    case 'owner':
      return {
        id: 'composer-owner',
        kind: 'owner',
        authorName: sampleMode === 'long' ? 'ChannelOwnerOfficial' : 'StreamerID',
        authorType: 'owner',
        avatarColor: '#F59E0B',
        avatarInitials: 'ST',
        timestamp: '12:06',
        message,
        hasEmote,
      };
    case 'superchat':
      return {
        id: 'composer-superchat',
        kind: 'superchat',
        authorName: 'DonoKing',
        avatarColor: '#F59E0B',
        avatarInitials: 'DK',
        timestamp: '12:07',
        amountText: 'Rp 50.000',
        headerBg: '#D97706',
        bodyBg: '#F59E0B',
        message,
        hasEmote,
      };
    case 'supersticker':
      return {
        id: 'composer-supersticker',
        kind: 'supersticker',
        authorName: 'StickerFan',
        avatarColor: '#A855F7',
        avatarInitials: 'SF',
        timestamp: '12:08',
        amountText: 'Rp 20.000',
        bodyBg: '#9333EA',
        stickerLabel: 'HYPE!',
        message: '',
      };
    case 'membership':
      return {
        id: 'composer-membership',
        kind: 'membership',
        authorName: 'NadiaPlayz',
        avatarColor: '#22C55E',
        avatarInitials: 'NP',
        timestamp: '12:09',
        headerBg: '#15803D',
        bodyBg: '#16A34A',
        subtext: locale === 'id' ? 'Member Baru · 6 Bulan' : 'New Member · 6 Months',
        message,
      };
    case 'gift':
      return {
        id: 'composer-gift',
        kind: 'gift',
        authorName: 'SultanChat',
        avatarColor: '#EC4899',
        avatarInitials: 'SC',
        timestamp: '12:10',
        message:
          locale === 'id'
            ? 'mengirim 5 Gift Membership!'
            : 'gifted 5 Channel Memberships!',
      };
    default:
      return {
        id: 'composer-regular',
        kind: 'regular',
        authorName: sampleMode === 'long' ? 'VeryLongViewerUsername99' : 'AlexGG',
        authorType: '',
        avatarColor: '#6366F1',
        avatarInitials: 'AG',
        timestamp: '12:03',
        message,
        hasEmote,
      };
  }
}

export function isCardHiddenByConfig(kind: PreviewMessageKind, cfg: ChatThemeConfig): boolean {
  switch (kind) {
    case 'superchat':
      return !cfg.events.superChat.show;
    case 'supersticker':
      return !cfg.events.superSticker.show;
    case 'membership':
      return !cfg.events.membership.show;
    case 'gift':
      return !cfg.events.gift.show;
    default:
      return false;
  }
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function pruneComposerConfig(next: CardComposerConfig): CardComposerConfig | undefined {
  const cleaned: CardComposerConfig = {};
  let hasAny = false;
  for (const [kindKey, cardCfg] of Object.entries(next) as Array<
    [PreviewMessageKind, CardComposerConfig[PreviewMessageKind]]
  >) {
    if (!cardCfg) continue;
    const entries = Object.entries(cardCfg.elements ?? {}).filter(([, v]) => Boolean(v));
    if (
      entries.length > 0 ||
      cardCfg.cardWidth !== undefined ||
      cardCfg.cardMinHeight !== undefined ||
      cardCfg.headerMinHeight !== undefined
    ) {
      cleaned[kindKey] = {
        ...(cardCfg.cardWidth !== undefined ? { cardWidth: cardCfg.cardWidth } : {}),
        ...(cardCfg.cardMinHeight !== undefined ? { cardMinHeight: cardCfg.cardMinHeight } : {}),
        ...(cardCfg.headerMinHeight !== undefined ? { headerMinHeight: cardCfg.headerMinHeight } : {}),
        ...(cardCfg.allowOverflow !== undefined ? { allowOverflow: cardCfg.allowOverflow } : {}),
        elements: Object.fromEntries(entries),
      };
      hasAny = true;
    }
  }
  return hasAny ? cleaned : undefined;
}
