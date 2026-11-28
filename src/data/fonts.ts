export interface GoogleFontOption {
  family: string;
  category: 'sans-serif' | 'display' | 'monospace';
}

export const GOOGLE_FONTS: readonly GoogleFontOption[] = [
  { family: 'Inter', category: 'sans-serif' },
  { family: 'Plus Jakarta Sans', category: 'sans-serif' },
  { family: 'Poppins', category: 'sans-serif' },
  { family: 'Nunito', category: 'sans-serif' },
  { family: 'Montserrat', category: 'sans-serif' },
  { family: 'Space Grotesk', category: 'display' },
  { family: 'JetBrains Mono', category: 'monospace' },
  { family: 'Fredoka', category: 'display' },
  { family: 'Noto Sans', category: 'sans-serif' },
  { family: 'Roboto', category: 'sans-serif' },
] as const;

export function buildGoogleFontImportUrl(fontFamily: string): string {
  const cleaned = fontFamily.replace(/[^a-zA-Z0-9 _-]/g, '').replace(/\s+/g, ' ').trim() || 'Inter';
  const encoded = cleaned.replace(/ /g, '+');
  return `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;500;600;700;800&display=swap`;
}
