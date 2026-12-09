import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import type { Project } from '../store';
import { MONTHS } from './calendar';
import { pageMonth } from './calendar';
import { loadImage } from './assets';
import { pageSizeMm } from './formats';
import { computeLayout, frameInsets } from './layout';

export type ImageType = 'jpg' | 'png';

export function pageFileName(project: Project, pageIndex: number, ext: string) {
  if (pageIndex === 0) return `00-okladka-${project.year}.${ext}`;
  const { year, month } = pageMonth(project.year, project.startMonth, pageIndex);
  const name = MONTHS[month]
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l');
  return `${String(pageIndex).padStart(2, '0')}-${year}-${String(month + 1).padStart(2, '0')}-${name}.${ext}`;
}

/** Wszystkie obrazy strony muszą być w pamięci, zanim narysujemy ją do eksportu. */
export async function preloadPage(project: Project, pageIndex: number) {
  const page = project.pages[pageIndex];
  const refs = [
    ...page.slots.filter((s): s is NonNullable<typeof s> => !!s).map((s) => s.ref),
    ...page.stickers.map((s) => s.src),
    ...(page.background.kind === 'image' ? [page.background.ref] : []),
  ];
  await Promise.all(refs.map((r) => loadImage(r).catch(() => null)));
}

function canvasToBlob(canvas: HTMLCanvasElement, type: ImageType): Promise<Blob> {
  return new Promise((res, rej) =>
    canvas.toBlob(
      (b) => (b ? res(b) : rej(new Error('Nie udało się zapisać obrazu – strona może być za duża.'))),
      type === 'png' ? 'image/png' : 'image/jpeg',
      0.95,
    ),
  );
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export type RenderFn = (pageIndex: number) => Promise<HTMLCanvasElement>;

export async function exportSingle(project: Project, pageIndex: number, render: RenderFn, type: ImageType) {
  const canvas = await render(pageIndex);
  download(await canvasToBlob(canvas, type), pageFileName(project, pageIndex, type));
}

export async function exportZip(
  project: Project,
  pages: number[],
  render: RenderFn,
  type: ImageType,
  progress: (done: number, total: number) => void,
) {
  const zip = new JSZip();
  for (const [n, i] of pages.entries()) {
    progress(n, pages.length);
    const canvas = await render(i);
    zip.file(pageFileName(project, i, type), await canvasToBlob(canvas, type));
  }
  progress(pages.length, pages.length);
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  download(blob, `kalendarz-rodzinny-${project.year}.zip`);
}

export async function exportPdf(
  project: Project,
  pages: number[],
  render: RenderFn,
  progress: (done: number, total: number) => void,
) {
  const { w, h } = pageSizeMm(project.formatId, project.customW, project.customH);
  const orientation = w > h ? 'l' : 'p';
  const pdf = new jsPDF({ unit: 'mm', format: [w, h], orientation, compress: true });
  for (const [n, i] of pages.entries()) {
    progress(n, pages.length);
    const canvas = await render(i);
    if (n > 0) pdf.addPage([w, h], orientation);
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.93), 'JPEG', 0, 0, w, h, undefined, 'FAST');
  }
  progress(pages.length, pages.length);
  download(pdf.output('blob'), `kalendarz-rodzinny-${project.year}.pdf`);
}

/**
 * Wycina zdjęcie dokładnie tak, jak jest skadrowane w polu (przesunięcie i powiększenie),
 * w natywnej rozdzielczości pliku – bez tła, ramki, kalendarza i naklejek.
 */
async function cropSlot(project: Project, pageIndex: number, slotIndex: number): Promise<HTMLCanvasElement | null> {
  const fill = project.pages[pageIndex].slots[slotIndex];
  if (!fill) return null;
  const box = computeLayout(project, pageIndex).slots[slotIndex];
  if (!box) return null;
  const img = await loadImage(fill.ref);
  const ins = frameInsets(project.style.frame, box);
  const iw = box.w - ins.left - ins.right;
  const ih = box.h - ins.top - ins.bottom;
  const sc = Math.max(iw / img.width, ih / img.height) * fill.zoom; // mm na piksel źródła
  const sw = iw / sc;
  const sh = ih / sc;
  const sx = ((img.width * sc - iw) * (1 + fill.ox)) / 2 / sc;
  const sy = ((img.height * sc - ih) * (1 + fill.oy)) / 2 / sc;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(sw));
  canvas.height = Math.max(1, Math.round(sh));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff'; // JPG nie ma przezroczystości
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const MAX_COLLAGE_EDGE = 8000; // px – ogranicza pamięć przy zdjęciach w pełnej rozdzielczości

/**
 * Kolaż zdjęć z jednej strony: pola ułożone tak jak w szablonie (z odstępami i obrotem),
 * każde wykadrowane jak w edytorze, na białym tle – bez ramek, kalendarza, tła i naklejek.
 */
async function collage(project: Project, pageIndex: number, slots: number[]): Promise<HTMLCanvasElement | null> {
  const layout = computeLayout(project, pageIndex);
  const parts = [];
  for (const slot of slots) {
    const crop = await cropSlot(project, pageIndex, slot);
    if (!crop) continue;
    const box = layout.slots[slot];
    const ins = frameInsets(project.style.frame, box);
    const iw = box.w - ins.left - ins.right;
    const ih = box.h - ins.top - ins.bottom;
    // Obrót wokół środka całego pola (jak w PhotoSlot).
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const rad = (box.rotation * Math.PI) / 180;
    const rect = { x: ins.left - box.w / 2, y: ins.top - box.h / 2, w: iw, h: ih };
    const corners = [
      [rect.x, rect.y],
      [rect.x + iw, rect.y],
      [rect.x, rect.y + ih],
      [rect.x + iw, rect.y + ih],
    ].map(([x, y]) => [cx + x * Math.cos(rad) - y * Math.sin(rad), cy + x * Math.sin(rad) + y * Math.cos(rad)]);
    parts.push({ crop, cx, cy, rad, rect, corners });
  }
  if (!parts.length) return null;
  if (parts.length === 1) return parts[0].crop;

  const xs = parts.flatMap((p) => p.corners.map((c) => c[0]));
  const ys = parts.flatMap((p) => p.corners.map((c) => c[1]));
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const bw = Math.max(...xs) - minX;
  const bh = Math.max(...ys) - minY;
  // Rozdzielczość taka, by najostrzejsze zdjęcie nie traciło pikseli, ale w granicach rozsądku.
  const native = Math.max(...parts.map((p) => p.crop.width / p.rect.w));
  const k = Math.min(native, MAX_COLLAGE_EDGE / Math.max(bw, bh));

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bw * k));
  canvas.height = Math.max(1, Math.round(bh * k));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  for (const p of parts) {
    ctx.save();
    ctx.translate((p.cx - minX) * k, (p.cy - minY) * k);
    ctx.rotate(p.rad);
    ctx.drawImage(p.crop, p.rect.x * k, p.rect.y * k, p.rect.w * k, p.rect.h * k);
    ctx.restore();
  }
  return canvas;
}

/**
 * Same zdjęcia z miesięcy (bez okładki): jeden plik na miesiąc. Miesiąc z jednym zdjęciem daje
 * wykadrowane zdjęcie, a z kilkoma – kolaż ułożony jak na stronie.
 */
export async function exportPhotosZip(
  project: Project,
  type: ImageType,
  progress: (done: number, total: number) => void,
) {
  const months = Array.from({ length: 12 }, (_, k) => k + 1).map((i) => {
    const count = computeLayout(project, i).slots.length;
    const slots = project.pages[i].slots.flatMap((s, slot) => (s && slot < count ? [slot] : []));
    return { i, slots };
  });
  const jobs = months.filter((m) => m.slots.length);
  const missing = months.filter((m) => !m.slots.length);
  if (!jobs.length) throw new Error('W miesiącach nie ma jeszcze żadnych zdjęć.');
  if (missing.length) {
    const names = missing.map(({ i }) => MONTHS[pageMonth(project.year, project.startMonth, i).month]).join(', ');
    if (!confirm(`Bez zdjęcia: ${names}. Wyeksportować pozostałe?`)) return;
  }
  const zip = new JSZip();
  for (const [n, { i, slots }] of jobs.entries()) {
    progress(n, jobs.length);
    const canvas = await collage(project, i, slots);
    if (!canvas) continue;
    zip.file(pageFileName(project, i, type), await canvasToBlob(canvas, type));
  }
  progress(jobs.length, jobs.length);
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  download(blob, `kalendarz-zdjecia-${project.year}.zip`);
}
