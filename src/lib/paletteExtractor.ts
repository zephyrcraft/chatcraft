export interface ExtractedPalette {
  cardBg: string;
  borderColor: string;
  accentColor: string;
  textColor: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function saturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === 0) return 0;
  return (max - min) / max;
}

function brightness(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Extracts a dark high-contrast card surface, subtle border, and vivid accent
 * from an image URL / Data URI using an offscreen canvas.
 */
export function extractPaletteFromImage(imageSrc: string): Promise<ExtractedPalette | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 40;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let count = 0;

        let bestAccent: [number, number, number] = [94, 234, 212];
        let bestScore = -1;

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 128) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          sumR += r;
          sumG += g;
          sumB += b;
          count += 1;

          const sat = saturation(r, g, b);
          const lum = brightness(r, g, b);
          // Favor vibrant mid-to-bright colors for accents
          const score = sat * 2 + (lum > 0.35 && lum < 0.88 ? 0.8 : 0);
          if (score > bestScore) {
            bestScore = score;
            bestAccent = [r, g, b];
          }
        }

        if (count === 0) {
          resolve(null);
          return;
        }

        const avgR = sumR / count;
        const avgG = sumG / count;
        const avgB = sumB / count;

        // Deepen average color into a readable, hue-rich dark card surface
        const cardBg = rgbToHex(avgR * 0.28 + 10, avgG * 0.28 + 12, avgB * 0.28 + 16);
        const borderColor = rgbToHex(
          bestAccent[0] * 0.55 + 24,
          bestAccent[1] * 0.55 + 24,
          bestAccent[2] * 0.55 + 28
        );
        // Ensure accent is bright enough on dark card
        const accLum = brightness(...bestAccent);
        const boost = accLum < 0.5 ? 1.45 : 1;
        const accentColor = rgbToHex(
          bestAccent[0] * boost,
          bestAccent[1] * boost,
          bestAccent[2] * boost
        );

        resolve({
          cardBg,
          borderColor,
          accentColor,
          textColor: '#F4F4F5',
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageSrc;
  });
}
