/** Prostokąt w jednostkach obszaru zdjęć (0..1), opcjonalnie obrócony (stopnie). */
export interface SlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
}

export interface Template {
  id: string;
  name: string;
  count: number;
  slots: SlotRect[];
  /** Kolaż „rozsypany” – zdjęcia nachodzą na siebie, odstęp nie ma znaczenia. */
  scatter?: boolean;
}

const s = (x: number, y: number, w: number, h: number, r?: number): SlotRect => ({ x, y, w, h, r });

export const TEMPLATES: Template[] = [
  // 1 zdjęcie
  { id: '1-full', name: 'Jedno zdjęcie', count: 1, slots: [s(0, 0, 1, 1)] },

  // 2 zdjęcia
  { id: '2-cols', name: 'Dwa obok siebie', count: 2, slots: [s(0, 0, 0.5, 1), s(0.5, 0, 0.5, 1)] },
  { id: '2-rows', name: 'Dwa jedno pod drugim', count: 2, slots: [s(0, 0, 1, 0.5), s(0, 0.5, 1, 0.5)] },
  { id: '2-big', name: 'Duże + wąskie', count: 2, slots: [s(0, 0, 0.64, 1), s(0.64, 0, 0.36, 1)] },
  { id: '2-scatter', name: 'Rozsypane', count: 2, scatter: true, slots: [s(0.03, 0.04, 0.56, 0.66, -5), s(0.41, 0.3, 0.56, 0.66, 4)] },

  // 3 zdjęcia
  { id: '3-cols', name: 'Trzy kolumny', count: 3, slots: [s(0, 0, 1 / 3, 1), s(1 / 3, 0, 1 / 3, 1), s(2 / 3, 0, 1 / 3, 1)] },
  { id: '3-big-left', name: 'Duże z lewej', count: 3, slots: [s(0, 0, 0.6, 1), s(0.6, 0, 0.4, 0.5), s(0.6, 0.5, 0.4, 0.5)] },
  { id: '3-big-top', name: 'Duże u góry', count: 3, slots: [s(0, 0, 1, 0.6), s(0, 0.6, 0.5, 0.4), s(0.5, 0.6, 0.5, 0.4)] },
  { id: '3-scatter', name: 'Rozsypane', count: 3, scatter: true, slots: [s(0.02, 0.03, 0.5, 0.55, -6), s(0.47, 0.06, 0.5, 0.55, 5), s(0.24, 0.42, 0.52, 0.55, -2)] },

  // 4 zdjęcia
  { id: '4-grid', name: 'Siatka 2 × 2', count: 4, slots: [s(0, 0, 0.5, 0.5), s(0.5, 0, 0.5, 0.5), s(0, 0.5, 0.5, 0.5), s(0.5, 0.5, 0.5, 0.5)] },
  { id: '4-big-top', name: 'Duże + trzy pod spodem', count: 4, slots: [s(0, 0, 1, 0.62), s(0, 0.62, 1 / 3, 0.38), s(1 / 3, 0.62, 1 / 3, 0.38), s(2 / 3, 0.62, 1 / 3, 0.38)] },
  { id: '4-big-left', name: 'Duże + trzy z boku', count: 4, slots: [s(0, 0, 0.62, 1), s(0.62, 0, 0.38, 1 / 3), s(0.62, 1 / 3, 0.38, 1 / 3), s(0.62, 2 / 3, 0.38, 1 / 3)] },
  { id: '4-scatter', name: 'Rozsypane', count: 4, scatter: true, slots: [s(0.03, 0.03, 0.46, 0.47, -5), s(0.51, 0.02, 0.46, 0.47, 4), s(0.02, 0.5, 0.46, 0.47, 3), s(0.52, 0.51, 0.46, 0.47, -4)] },

  // 5 zdjęć
  { id: '5-2-3', name: 'Dwa + trzy', count: 5, slots: [s(0, 0, 0.5, 0.55), s(0.5, 0, 0.5, 0.55), s(0, 0.55, 1 / 3, 0.45), s(1 / 3, 0.55, 1 / 3, 0.45), s(2 / 3, 0.55, 1 / 3, 0.45)] },
  { id: '5-big-grid', name: 'Duże + siatka', count: 5, slots: [s(0, 0, 0.5, 1), s(0.5, 0, 0.25, 0.5), s(0.75, 0, 0.25, 0.5), s(0.5, 0.5, 0.25, 0.5), s(0.75, 0.5, 0.25, 0.5)] },
  { id: '5-mosaic', name: 'Mozaika', count: 5, slots: [s(0, 0, 0.4, 0.55), s(0.4, 0, 0.6, 0.55), s(0, 0.55, 0.3, 0.45), s(0.3, 0.55, 0.4, 0.45), s(0.7, 0.55, 0.3, 0.45)] },
  { id: '5-center', name: 'Środek + rogi', count: 5, slots: [s(0, 0, 0.3, 0.5), s(0.7, 0, 0.3, 0.5), s(0, 0.5, 0.3, 0.5), s(0.7, 0.5, 0.3, 0.5), s(0.3, 0, 0.4, 1)] },
  { id: '5-scatter', name: 'Rozsypane', count: 5, scatter: true, slots: [s(0.02, 0.03, 0.4, 0.45, -6), s(0.56, 0.02, 0.4, 0.45, 5), s(0.3, 0.27, 0.42, 0.46, -1), s(0.02, 0.52, 0.4, 0.45, 4), s(0.57, 0.53, 0.4, 0.45, -5)] },
];

export const PHOTO_COUNTS = [1, 2, 3, 4, 5];

export function getTemplate(id: string): Template {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}
