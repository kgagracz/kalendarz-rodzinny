export interface PaperFormat {
  id: string;
  name: string;
  w: number; // mm
  h: number; // mm
}

export const FORMATS: PaperFormat[] = [
  { id: 'a4-p', name: 'A4 pionowo (21 × 29,7 cm)', w: 210, h: 297 },
  { id: 'a4-l', name: 'A4 poziomo (29,7 × 21 cm)', w: 297, h: 210 },
  { id: 'a3-p', name: 'A3 pionowo (29,7 × 42 cm)', w: 297, h: 420 },
  { id: 'a3-l', name: 'A3 poziomo (42 × 29,7 cm)', w: 420, h: 297 },
  { id: 'a5-p', name: 'A5 pionowo (14,8 × 21 cm)', w: 148, h: 210 },
  { id: 'a5-l', name: 'A5 poziomo (21 × 14,8 cm)', w: 210, h: 148 },
  { id: 'sq-30', name: 'Kwadrat 30 × 30 cm', w: 300, h: 300 },
  { id: 'sq-21', name: 'Kwadrat 21 × 21 cm', w: 210, h: 210 },
  { id: 'custom', name: 'Własny wymiar…', w: 0, h: 0 },
];

export const DPI_OPTIONS = [
  { value: 150, label: '150 DPI – podgląd / wydruk domowy' },
  { value: 200, label: '200 DPI – dobry kompromis' },
  { value: 300, label: '300 DPI – drukarnia (zalecane)' },
];

export function pageSizeMm(formatId: string, customW: number, customH: number) {
  const f = FORMATS.find((x) => x.id === formatId);
  if (!f || f.id === 'custom') return { w: clampMm(customW), h: clampMm(customH) };
  return { w: f.w, h: f.h };
}

function clampMm(v: number) {
  return Math.min(1000, Math.max(50, Number.isFinite(v) ? v : 210));
}

export function mmToPx(mm: number, dpi: number) {
  return Math.round((mm / 25.4) * dpi);
}
