import '@fontsource/nunito/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/playfair-display/600.css';
import '@fontsource/caveat/600.css';
import type { FontId } from '../store';

export const FONTS: Record<FontId, { family: string; label: string; weight: string }> = {
  playfair: { family: 'Playfair Display', label: 'Elegancka (Playfair)', weight: '600' },
  nunito: { family: 'Nunito', label: 'Nowoczesna (Nunito)', weight: '700' },
  caveat: { family: 'Caveat', label: 'Odręczna (Caveat)', weight: '600' },
};

export const BODY_FONT = 'Nunito';

/** Canvas nie dociąga fontów sam – trzeba je załadować, zanim Konva zacznie rysować tekst. */
export function loadFonts() {
  const sample = 'ŻÓŁĆ źęśąń 2027';
  return Promise.all([
    document.fonts.load(`400 20px Nunito`, sample),
    document.fonts.load(`700 20px Nunito`, sample),
    document.fonts.load(`600 20px "Playfair Display"`, sample),
    document.fonts.load(`600 20px Caveat`, sample),
  ]).catch(() => undefined);
}
