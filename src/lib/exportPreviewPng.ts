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

    const clone = doc.documentElement.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('style').forEach((styleEl) => {
      styleEl.textContent = (styleEl.textContent ?? '').replace(/@import\s+url\([^)]+\);?/gi, '');
    });
    clone.querySelectorAll('link[rel="stylesheet"]').forEach((linkEl) => linkEl.remove());

    const serializer = new XMLSerializer();
    const xhtml = serializer.serializeToString(clone);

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

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = options.filename ?? 'chatcraft-preview.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}
