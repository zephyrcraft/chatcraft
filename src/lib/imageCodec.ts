const MAX_RAW_BYTES = 2 * 1024 * 1024; // 2 MB upload limit
const MAX_DIMENSION = 480; // px — sharp for OBS chat cards while keeping Base64 light
const TARGET_DATA_URI_CHARS = 80_000; // ~60 KB binary

export interface EncodedImageResult {
  ok: true;
  dataUrl: string;
  sizeKb: number;
}

export interface EncodedImageError {
  ok: false;
  reason: 'too-large' | 'unsupported' | 'decode-failed';
}

export function sanitizeCssImageUrl(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const isAllowed =
    /^https?:\/\//i.test(trimmed) ||
    /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed);

  if (!isAllowed) return '';

  // Strip characters that could break out of CSS url("...")
  return trimmed.replace(/["'()\r\n\\]/g, '');
}

export function estimateDataUrlKb(url: string): number {
  if (!url.startsWith('data:')) return 0;
  const commaIdx = url.indexOf(',');
  if (commaIdx < 0) return 0;
  const base64Len = url.length - commaIdx - 1;
  return Math.max(1, Math.round((base64Len * 3) / 4 / 1024));
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image'));
    img.src = src;
  });
}

export async function compressImageFileToDataUrl(
  file: File
): Promise<EncodedImageResult | EncodedImageError> {
  if (!file.type.startsWith('image/')) {
    return { ok: false, reason: 'unsupported' };
  }
  if (file.size > MAX_RAW_BYTES) {
    return { ok: false, reason: 'too-large' };
  }

  try {
    const rawDataUrl = await readFileAsDataUrl(file);

    // Keep lightweight SVGs as vector data URLs without rasterizing
    if (file.type === 'image/svg+xml' && rawDataUrl.length <= TARGET_DATA_URI_CHARS) {
      return {
        ok: true,
        dataUrl: rawDataUrl,
        sizeKb: estimateDataUrlKb(rawDataUrl),
      };
    }

    const img = await loadImage(rawDataUrl);
    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width || 1, img.height || 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { ok: true, dataUrl: rawDataUrl, sizeKb: estimateDataUrlKb(rawDataUrl) };
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let best = canvas.toDataURL('image/webp', 0.82);
    if (!best.startsWith('data:image/webp')) {
      best = canvas.toDataURL('image/png');
    } else if (best.length > TARGET_DATA_URI_CHARS) {
      const medium = canvas.toDataURL('image/webp', 0.68);
      best = medium.length > TARGET_DATA_URI_CHARS ? canvas.toDataURL('image/webp', 0.54) : medium;
    }

    return {
      ok: true,
      dataUrl: best,
      sizeKb: estimateDataUrlKb(best),
    };
  } catch {
    return { ok: false, reason: 'decode-failed' };
  }
}
