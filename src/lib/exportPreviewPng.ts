import { downloadBlob } from './browserActions';

function cloneIframeDocumentForSnapshot(doc: Document): string {
  const clone = doc.documentElement.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('style').forEach((styleEl) => {
    styleEl.textContent = (styleEl.textContent ?? '').replace(
      /@import\s+(?:url\([^)]*\)|['"][^'"]*['"])[^;]*;?/gi,
      ''
    );
  });
  clone.querySelectorAll('link[rel="stylesheet"]').forEach((linkEl) => linkEl.remove());

  // Freeze CSS entrance/exit animations so SVG foreignObject doesn't capture messages at keyframe 0% (opacity: 0)
  const freezeStyle = doc.createElement('style');
  freezeStyle.textContent =
    '*, *::before, *::after { animation: none !important; transition: none !important; } yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-paid-sticker-renderer, yt-live-chat-membership-item-renderer, yt-gift-message-view-model { opacity: 1 !important; }';
  const head = clone.querySelector('head') ?? clone;
  head.appendChild(freezeStyle);

  return new XMLSerializer().serializeToString(clone);
}

/**
 * Renders the live chat preview iframe into a crisp 2x PNG and triggers a browser download.
 * Strips external @import stylesheets inside the SVG foreignObject so the canvas is never tainted.
 */
export async function exportIframePreviewToPng(
  iframe: HTMLIFrameElement | null,
  options: { width: number; height: number; filename?: string; darkBackdrop?: boolean }
): Promise<boolean> {
  if (!iframe) return false;
  const doc = iframe.contentDocument;
  if (!doc || !doc.documentElement) return false;

  try {
    const scale = 2;
    const pad = 20;
    const outW = options.width + pad * 2;
    const outH = options.height + pad * 2;

    const xhtml = cloneIframeDocumentForSnapshot(doc);

    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}">`,
      options.darkBackdrop
        ? `<rect width="100%" height="100%" fill="#0B0C0E" />`
        : '',
      `<foreignObject x="${pad}" y="${pad}" width="${options.width}" height="${options.height}">`,
      xhtml,
      `</foreignObject>`,
      `</svg>`,
    ].join('');

    const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = outW * scale;
    canvas.height = outH * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, outW, outH);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return false;

    downloadBlob(blob, options.filename ?? 'chatcraft-preview.png', 'image/png');
    return true;
  } catch {
    return false;
  }
}
