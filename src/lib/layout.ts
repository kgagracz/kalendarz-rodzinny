import type { Project } from '../store';
import { getTemplate } from './templates';
import { pageSizeMm } from './formats';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SlotBox extends Rect {
  rotation: number;
}

export interface PageLayout {
  w: number;
  h: number;
  photos: Rect;
  calendar: Rect | null;
  title: Rect | null;
  slots: SlotBox[];
}

/** Cały układ strony w milimetrach. */
export function computeLayout(project: Project, pageIndex: number): PageLayout {
  const { w, h } = pageSizeMm(project.formatId, project.customW, project.customH);
  const page = project.pages[pageIndex];
  const template = getTemplate(page.templateId);
  const margin = Math.min(w, h) * 0.05;
  const inner: Rect = { x: margin, y: margin, w: w - 2 * margin, h: h - 2 * margin };
  const spacing = margin * 0.6;

  let photos: Rect = inner;
  let calendar: Rect | null = null;
  let title: Rect | null = null;

  if (pageIndex === 0) {
    const th = inner.h * 0.2;
    photos = { ...inner, h: inner.h - th - spacing };
    title = { x: inner.x, y: inner.y + inner.h - th, w: inner.w, h: th };
  } else {
    const size = project.calendarSize;
    switch (project.calendarPos) {
      case 'bottom': {
        const ch = inner.h * size;
        calendar = { x: inner.x, y: inner.y + inner.h - ch, w: inner.w, h: ch };
        photos = { ...inner, h: inner.h - ch - spacing };
        break;
      }
      case 'top': {
        const ch = inner.h * size;
        calendar = { x: inner.x, y: inner.y, w: inner.w, h: ch };
        photos = { ...inner, y: inner.y + ch + spacing, h: inner.h - ch - spacing };
        break;
      }
      case 'right': {
        const cw = inner.w * size;
        calendar = { x: inner.x + inner.w - cw, y: inner.y, w: cw, h: inner.h };
        photos = { ...inner, w: inner.w - cw - spacing };
        break;
      }
      case 'left': {
        const cw = inner.w * size;
        calendar = { x: inner.x, y: inner.y, w: cw, h: inner.h };
        photos = { ...inner, x: inner.x + cw + spacing, w: inner.w - cw - spacing };
        break;
      }
    }
  }

  // Odstęp: obszar powiększamy o pół odstępu, a każde pole zmniejszamy o pół – zewnętrzne krawędzie zostają równe.
  const g = template.scatter ? 0 : project.style.gap / 2;
  const area = { x: photos.x - g, y: photos.y - g, w: photos.w + 2 * g, h: photos.h + 2 * g };
  const slots = template.slots.map((s) => ({
    x: area.x + s.x * area.w + g,
    y: area.y + s.y * area.h + g,
    w: s.w * area.w - 2 * g,
    h: s.h * area.h - 2 * g,
    rotation: s.r ?? 0,
  }));

  return { w, h, photos, calendar, title, slots };
}

/** Grubość ramki (mm) dla pola o danym rozmiarze. */
export function frameInsets(style: Project['style']['frame'], box: Rect) {
  const base = Math.min(box.w, box.h);
  if (style === 'border') {
    const b = base * 0.035;
    return { top: b, right: b, bottom: b, left: b };
  }
  if (style === 'polaroid') {
    const b = base * 0.05;
    return { top: b, right: b, bottom: b * 3.2, left: b };
  }
  return { top: 0, right: 0, bottom: 0, left: 0 };
}
