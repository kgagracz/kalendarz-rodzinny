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

/** Same zdjęcia z miesięcy (bez okładki) – przy szablonie „Jedno zdjęcie” to 12 plików. */
export async function exportPhotosZip(
  project: Project,
  type: ImageType,
  progress: (done: number, total: number) => void,
) {
  const months = Array.from({ length: 12 }, (_, k) => k + 1);
  const jobs = months.flatMap((i) =>
    project.pages[i].slots.flatMap((s, slot) => (s && slot < computeLayout(project, i).slots.length ? [{ i, slot }] : [])),
  );
  const missing = months.filter((i) => !jobs.some((j) => j.i === i));
  if (!jobs.length) throw new Error('W miesiącach nie ma jeszcze żadnych zdjęć.');
  if (missing.length) {
    const names = missing.map((i) => MONTHS[pageMonth(project.year, project.startMonth, i).month]).join(', ');
    if (!confirm(`Bez zdjęcia: ${names}. Wyeksportować pozostałe?`)) return;
  }
  const zip = new JSZip();
  for (const [n, { i, slot }] of jobs.entries()) {
    progress(n, jobs.length);
    const canvas = await cropSlot(project, i, slot);
    if (!canvas) continue;
    const multi = project.pages[i].slots.filter(Boolean).length > 1;
    const name = pageFileName(project, i, type).replace(`.${type}`, multi ? `-${slot + 1}.${type}` : `.${type}`);
    zip.file(name, await canvasToBlob(canvas, type));
  }
  progress(jobs.length, jobs.length);
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  download(blob, `kalendarz-zdjecia-${project.year}.zip`);
}
