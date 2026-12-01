import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import type { PreviewMessage } from '../../types/theme';

interface PreviewFrameProps {
  css: string;
  messages: PreviewMessage[];
  chatDirection?: 'bottom-up' | 'top-down';
  width: number;
  height: number;
  scale: number;
  panX?: number;
  panY?: number;
  isDragging?: boolean;
  disablePointerEvents?: boolean;
}

export const BASE_IFRAME_CSS = `
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    background: transparent;
    font-family: Inter, system-ui, sans-serif;
    color: #f8fafc;
    cursor: url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%3E%3Cpath%20d%3D%22M3%202L3%2018.5L7.5%2014L11%2020.5L13.5%2019.2L10%2012.8L16.5%2012.8L3%202Z%22%20fill%3D%22%230B0C0E%22%20stroke%3D%22%23D4F92A%22%20stroke-width%3D%221.6%22%20stroke-linejoin%3D%22miter%22%2F%3E%3Ccircle%20cx%3D%2218.5%22%20cy%3D%226.5%22%20r%3D%223%22%20fill%3D%22%23EF4444%22%20stroke%3D%22%230B0C0E%22%20stroke-width%3D%221.2%22%2F%3E%3C%2Fsvg%3E") 2 2, default;
  }
  yt-live-chat-renderer {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    overflow: hidden;
  }
  yt-live-chat-header-renderer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    background: #18181b;
    border-bottom: 1px solid #27272a;
    font-size: 13px;
    font-weight: 600;
    color: #f4f4f5;
    flex-shrink: 0;
  }
  yt-live-chat-ticker-renderer {
    display: flex;
    gap: 6px;
    padding: 6px 12px;
    background: #141418;
    border-bottom: 1px solid #27272a;
    flex-shrink: 0;
  }
  .mock-ticker-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border-radius: 999px;
    background: #d97706;
    color: #fff;
    font-size: 11px;
    font-weight: 700;
  }
  #pinned-message {
    display: block;
    padding: 6px 12px;
    background: #1e293b;
    border-bottom: 1px solid #334155;
    font-size: 12px;
    color: #e2e8f0;
    flex-shrink: 0;
  }
  yt-live-chat-item-list-renderer {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  yt-live-chat-item-list-renderer #contents {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    width: 100%;
    height: 100%;
    overflow-y: auto;
  }
  yt-live-chat-item-list-renderer #item-scroller {
    width: 100%;
    overflow-y: auto;
  }
  yt-live-chat-item-list-renderer #items {
    display: flex;
    flex-direction: column;
    width: 100%;
  }
  #author-photo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: 700;
    color: #fff;
    user-select: none;
  }
  #chat-badges {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    vertical-align: middle;
  }
  yt-live-chat-paid-message-renderer,
  yt-live-chat-paid-sticker-renderer,
  yt-live-chat-membership-item-renderer {
    display: block;
    width: 100%;
    max-width: 100%;
    padding: 4px 24px;
    box-sizing: border-box;
  }
  yt-live-chat-paid-message-renderer #card,
  yt-live-chat-paid-sticker-renderer #card,
  yt-live-chat-membership-item-renderer #card {
    border-radius: inherit;
    overflow: hidden;
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(0,0,0,0.28);
  }
  yt-live-chat-paid-message-renderer #header,
  yt-live-chat-membership-item-renderer #header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
  }
  yt-live-chat-paid-message-renderer #content,
  yt-live-chat-membership-item-renderer #content {
    padding: 8px 12px;
    font-size: 14px;
  }
  yt-live-chat-paid-sticker-renderer #card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px;
    gap: 10px;
  }
  #input-panel {
    display: flex;
    align-items: center;
    padding: 10px 12px;
    background: #18181b;
    border-top: 1px solid #27272a;
    color: #a1a1aa;
    font-size: 12px;
    flex-shrink: 0;
  }
  .cc-emote {
    display: inline-block;
    width: 20px;
    height: 20px;
    vertical-align: -4px;
    margin-left: 4px;
  }
  yt-gift-message-view-model {
    display: block;
    max-width: 100%;
    padding: 4px 24px;
    box-sizing: border-box;
  }
  #gift-message-v2 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 4px 0 4px 8px;
    padding: 4px 8px;
    font-size: 12px;
    color: #cbd5e1;
  }
  .cc-gift-avatar {
    display: block;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    overflow: hidden;
    flex-shrink: 0;
  }
  .cc-gift-avatar img { width: 100%; height: 100%; display: block; }
  .cc-gift-author { font-weight: 700; margin-right: 4px; }
  .cc-gift-icon { width: 18px; height: 18px; flex-shrink: 0; }
`;

const PREVIEW_SCROLL_OVERRIDE_CSS = `
  yt-live-chat-item-list-renderer #contents {
    overflow: hidden !important;
  }
  yt-live-chat-item-list-renderer #item-scroller {
    overflow-y: auto !important;
    overflow-x: hidden !important;
    height: 100% !important;
    max-height: 100% !important;
    scroll-behavior: smooth;
  }
`;

const IFRAME_SRCDOC = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="color-scheme" content="dark light" />
    <style id="chatcraft-base">${BASE_IFRAME_CSS}</style>
    <style id="chatcraft-font-imports"></style>
    <style id="chatcraft-generated-css"></style>
    <style id="chatcraft-preview-scroll-override">${PREVIEW_SCROLL_OVERRIDE_CSS}</style>
  </head>
  <body>
    <yt-live-chat-renderer>
      <yt-live-chat-header-renderer>
        <span>Top chat</span>
        <span>Live</span>
      </yt-live-chat-header-renderer>
      <yt-live-chat-ticker-renderer>
        <span class="mock-ticker-pill">Rp 50.000</span>
      </yt-live-chat-ticker-renderer>
      <div id="pinned-message">Pinned: Welcome to the livestream!</div>
      <yt-live-chat-item-list-renderer>
        <div id="contents">
          <div id="item-scroller">
            <div id="item-offset">
              <div id="items"></div>
            </div>
          </div>
        </div>
      </yt-live-chat-item-list-renderer>
      <div id="input-panel">
        <yt-live-chat-message-input-renderer>Say something...</yt-live-chat-message-input-renderer>
      </div>
    </yt-live-chat-renderer>
  </body>
</html>`;

function createBadgeSvg(doc: Document, role: 'owner' | 'moderator' | 'member'): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('aria-hidden', 'true');

  const path = doc.createElementNS(ns, 'path');
  if (role === 'owner') {
    svg.setAttribute('fill', '#FACC15');
    path.setAttribute('d', 'M2 12L1 5l4 3 3-5 3 5 4-3-1 7H2z');
  } else if (role === 'moderator') {
    svg.setAttribute('fill', '#60A5FA');
    path.setAttribute('d', 'M13.5 3.5l-1-1-3 3-1.5-1.5-1.5 1.5L8 7l-5 5 1 1 5-5 1.5 1.5 1.5-1.5L10.5 6.5l3-3z');
  } else {
    svg.setAttribute('fill', '#4ADE80');
    path.setAttribute('d', 'M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.3l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.5z');
  }
  svg.appendChild(path);
  return svg;
}

function createEmoteSvg(doc: Document): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'cc-emote');
  svg.setAttribute('aria-hidden', 'true');

  const circle = doc.createElementNS(ns, 'circle');
  circle.setAttribute('cx', '12');
  circle.setAttribute('cy', '12');
  circle.setAttribute('r', '10');
  circle.setAttribute('fill', '#22C55E');

  const text = doc.createElementNS(ns, 'text');
  text.setAttribute('x', '12');
  text.setAttribute('y', '15.5');
  text.setAttribute('text-anchor', 'middle');
  text.setAttribute('font-size', '9');
  text.setAttribute('font-weight', '800');
  text.setAttribute('fill', '#0F172A');
  text.textContent = 'GG';

  svg.appendChild(circle);
  svg.appendChild(text);
  return svg;
}

function createAvatarImg(doc: Document, color: string, initials: string): HTMLImageElement {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><rect width="48" height="48" fill="${color}"/><text x="24" y="30" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="18" font-weight="700" fill="#ffffff">${initials}</text></svg>`;
  const img = doc.createElement('img');
  img.id = 'img';
  img.alt = initials;
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return img;
}

export function buildMessageNode(doc: Document, msg: PreviewMessage): HTMLElement {
  if (msg.kind === 'superchat') {
    const el = doc.createElement('yt-live-chat-paid-message-renderer');
    el.dataset.msgId = msg.id;
    const card = doc.createElement('div');
    card.id = 'card';
    const header = doc.createElement('div');
    header.id = 'header';
    header.style.backgroundColor = msg.headerBg ?? '#D97706';

    const avatar = doc.createElement('div');
    avatar.id = 'author-photo';
    avatar.style.width = '28px';
    avatar.style.height = '28px';
    avatar.style.borderRadius = '50%';
    avatar.style.backgroundColor = msg.avatarColor;
    avatar.textContent = msg.avatarInitials;

    const hContent = doc.createElement('div');
    hContent.id = 'header-content';
    const author = doc.createElement('div');
    author.id = 'author-name';
    author.style.fontSize = '13px';
    author.style.fontWeight = '700';
    author.textContent = msg.authorName;
    const amount = doc.createElement('div');
    amount.id = 'purchase-amount';
    amount.style.fontSize = '14px';
    amount.style.fontWeight = '800';
    amount.textContent = msg.amountText ?? '$5.00';

    hContent.appendChild(author);
    hContent.appendChild(amount);
    header.appendChild(avatar);
    header.appendChild(hContent);

    const content = doc.createElement('div');
    content.id = 'content';
    content.style.backgroundColor = msg.bodyBg ?? '#F59E0B';
    const bodyMsg = doc.createElement('div');
    bodyMsg.id = 'message';
    bodyMsg.textContent = msg.message;
    content.appendChild(bodyMsg);

    card.appendChild(header);
    card.appendChild(content);
    el.appendChild(card);
    return el;
  }

  if (msg.kind === 'gift') {
    const el = doc.createElement('yt-gift-message-view-model');
    el.dataset.msgId = msg.id;
    const body = doc.createElement('div');
    body.id = 'gift-message-v2';
    body.className = 'style-scope yt-gift-message-view-model';

    const avatar = doc.createElement('yt-img-shadow');
    avatar.className = 'cc-gift-avatar';
    avatar.appendChild(createAvatarImg(doc, msg.avatarColor, msg.avatarInitials));

    const text = doc.createElement('span');
    text.className = 'cc-gift-text';
    const author = doc.createElement('span');
    author.className = 'cc-gift-author';
    author.textContent = msg.authorName;
    text.appendChild(author);
    text.appendChild(doc.createTextNode(` ${msg.message}`));

    const ns = 'http://www.w3.org/2000/svg';
    const heart = doc.createElementNS(ns, 'svg');
    heart.setAttribute('viewBox', '0 0 24 24');
    heart.setAttribute('class', 'cc-gift-icon');
    heart.setAttribute('aria-hidden', 'true');
    const path = doc.createElementNS(ns, 'path');
    path.setAttribute('d', 'M12 21s-7-4.6-9.3-9A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 9.3 6c-2.3 4.4-9.3 9-9.3 9z');
    path.setAttribute('fill', '#EC4899');
    heart.appendChild(path);

    body.appendChild(avatar);
    body.appendChild(text);
    body.appendChild(heart);
    el.appendChild(body);
    return el;
  }

  if (msg.kind === 'supersticker') {
    const el = doc.createElement('yt-live-chat-paid-sticker-renderer');
    el.dataset.msgId = msg.id;
    const card = doc.createElement('div');
    card.id = 'card';
    card.style.backgroundColor = msg.bodyBg ?? '#9333EA';

    const info = doc.createElement('div');
    info.id = 'author-info';
    const author = doc.createElement('div');
    author.id = 'author-name';
    author.style.fontSize = '13px';
    author.style.fontWeight = '700';
    author.textContent = msg.authorName;
    const amount = doc.createElement('div');
    amount.id = 'purchase-amount-chip';
    amount.style.fontSize = '14px';
    amount.style.fontWeight = '800';
    amount.textContent = msg.amountText ?? '$5.00';
    info.appendChild(author);
    info.appendChild(amount);

    const sticker = doc.createElement('div');
    sticker.id = 'sticker';
    sticker.style.padding = '8px 12px';
    sticker.style.borderRadius = '10px';
    sticker.style.backgroundColor = 'rgba(255,255,255,0.22)';
    sticker.style.fontWeight = '800';
    sticker.style.fontSize = '13px';
    sticker.textContent = msg.stickerLabel ?? 'HYPE';

    card.appendChild(info);
    card.appendChild(sticker);
    el.appendChild(card);
    return el;
  }

  if (msg.kind === 'membership') {
    const el = doc.createElement('yt-live-chat-membership-item-renderer');
    el.dataset.msgId = msg.id;
    const card = doc.createElement('div');
    card.id = 'card';
    const header = doc.createElement('div');
    header.id = 'header';
    header.style.backgroundColor = msg.headerBg ?? '#15803D';

    const avatar = doc.createElement('div');
    avatar.id = 'author-photo';
    avatar.style.width = '28px';
    avatar.style.height = '28px';
    avatar.style.borderRadius = '50%';
    avatar.style.backgroundColor = msg.avatarColor;
    avatar.textContent = msg.avatarInitials;

    const hContent = doc.createElement('div');
    const author = doc.createElement('div');
    author.id = 'author-name';
    author.style.fontSize = '13px';
    author.style.fontWeight = '700';
    author.textContent = msg.authorName;
    const sub = doc.createElement('div');
    sub.id = 'header-subtext';
    sub.style.fontSize = '12px';
    sub.style.opacity = '0.9';
    sub.textContent = msg.subtext ?? 'New Member!';
    hContent.appendChild(author);
    hContent.appendChild(sub);
    header.appendChild(avatar);
    header.appendChild(hContent);

    const content = doc.createElement('div');
    content.id = 'content';
    content.style.backgroundColor = msg.bodyBg ?? '#16A34A';
    const bodyMsg = doc.createElement('div');
    bodyMsg.id = 'message';
    bodyMsg.textContent = msg.message;
    content.appendChild(bodyMsg);

    card.appendChild(header);
    card.appendChild(content);
    el.appendChild(card);
    return el;
  }

  const el = doc.createElement('yt-live-chat-text-message-renderer');
  el.dataset.msgId = msg.id;
  if (msg.authorType) {
    el.setAttribute('author-type', msg.authorType);
  }

  const avatar = doc.createElement('yt-img-shadow');
  avatar.id = 'author-photo';
  avatar.appendChild(createAvatarImg(doc, msg.avatarColor, msg.avatarInitials));

  const content = doc.createElement('div');
  content.id = 'content';

  const ts = doc.createElement('span');
  ts.id = 'timestamp';
  ts.textContent = msg.timestamp;

  const chip = doc.createElement('yt-live-chat-author-chip');
  const author = doc.createElement('span');
  author.id = 'author-name';
  if (msg.authorType) {
    author.setAttribute('type', msg.authorType);
  }
  author.textContent = msg.authorName;
  chip.appendChild(author);

  if (msg.authorType === 'owner' || msg.authorType === 'moderator' || msg.authorType === 'member') {
    const badges = doc.createElement('span');
    badges.id = 'chat-badges';
    const badgeRenderer = doc.createElement('yt-live-chat-author-badge-renderer');
    badgeRenderer.appendChild(createBadgeSvg(doc, msg.authorType));
    badges.appendChild(badgeRenderer);
    chip.appendChild(badges);
  }

  const messageSpan = doc.createElement('span');
  messageSpan.id = 'message';
  messageSpan.textContent = msg.message;
  if (msg.hasEmote) {
    messageSpan.appendChild(createEmoteSvg(doc));
  }

  content.appendChild(ts);
  content.appendChild(chip);
  content.appendChild(messageSpan);

  el.appendChild(avatar);
  el.appendChild(content);
  return el;
}

const ALLOWED_PREVIEW_IMPORT_RE =
  /^@import\s+url\(\s*['"]?https:\/\/fonts\.googleapis\.com\/[^)'"]+['"]?\s*\)\s*;?$/i;

export const PreviewFrame: React.FC<PreviewFrameProps> = React.memo(({
  css,
  messages,
  chatDirection = 'bottom-up',
  width,
  height,
  scale,
  panX = 0,
  panY = 0,
  isDragging = false,
  disablePointerEvents = false,
}) => {
  const { t } = useI18n();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const importLines: string[] = [];
    const ruleLines: string[] = [];
    for (const line of css.split('\n')) {
      const trimmed = line.trim();
      if (/^@import\b/i.test(trimmed)) {
        if (ALLOWED_PREVIEW_IMPORT_RE.test(trimmed)) {
          importLines.push(trimmed);
        }
      } else {
        ruleLines.push(line);
      }
    }
    const nextImports = importLines.join('\n');
    const fontStyleEl = doc.getElementById('chatcraft-font-imports');
    if (fontStyleEl && fontStyleEl.textContent !== nextImports) {
      fontStyleEl.textContent = nextImports;
    }
    const styleEl = doc.getElementById('chatcraft-generated-css');
    if (styleEl) {
      styleEl.textContent = ruleLines.join('\n');
    }
  }, [css, loaded]);

  useEffect(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const itemsContainer = doc.getElementById('items');
    if (!itemsContainer) return;

    const existingMap = new Map<string, Element>();
    for (const child of Array.from(itemsContainer.children)) {
      const id = (child as HTMLElement).dataset?.msgId;
      if (id) existingMap.set(id, child);
    }

    const desiredIds = new Set(messages.map((m) => m.id));
    for (const [id, node] of existingMap.entries()) {
      if (!desiredIds.has(id)) {
        node.remove();
      }
    }

    for (const msg of messages) {
      if (!existingMap.has(msg.id)) {
        itemsContainer.appendChild(buildMessageNode(doc, msg));
      }
    }

    const scroller = doc.getElementById('item-scroller') ?? doc.getElementById('contents');
    if (scroller) {
      scroller.scrollTop = chatDirection === 'top-down' ? 0 : scroller.scrollHeight;
    }
  }, [messages, loaded, chatDirection]);

  return (
    <div
      className="flex flex-col items-center gap-2 select-none"
      style={{
        transform: `translate3d(${panX}px, ${panY}px, 0) scale(${scale})`,
        transformOrigin: 'center center',
        transition: isDragging ? 'none' : 'transform 150ms ease-out',
        willChange: 'transform',
      }}
    >
      <div
        className="relative overflow-hidden border border-white/15 shadow-lg"
        style={{
          width: `${width}px`,
          height: `${height}px`,
        }}
      >
        {!loaded && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono-code text-[11px] font-medium tracking-tight animate-pulse"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            {t('loading.preview')}
          </div>
        )}
        <iframe
          ref={iframeRef}
          title="ChatCraft OBS Live Preview"
          srcDoc={IFRAME_SRCDOC}
          sandbox="allow-same-origin"
          onLoad={() => setLoaded(true)}
          className="block bg-transparent transition-opacity duration-200"
          style={{
            width: `${width}px`,
            height: `${height}px`,
            backgroundColor: 'transparent',
            colorScheme: 'normal',
            opacity: loaded ? 1 : 0,
            pointerEvents: disablePointerEvents ? 'none' : 'auto',
          }}
        />
      </div>
    </div>
  );
});
