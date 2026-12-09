import { useEffect, useRef, useState } from 'react';
import type Konva from 'konva';
import { useStore, uid, addToPool } from '../store';
import { PageView } from './PageView';
import { computeLayout } from '../lib/layout';
import { storeFile, loadImage } from '../lib/assets';
import { getTemplate } from '../lib/templates';

export const STICKER_MIME = 'application/x-kalendarz-sticker';
export const POOL_MIME = 'application/x-kalendarz-photo';

/** Zapisuje pliki zdjęć w IndexedDB (w kolejności nazw) i dopisuje je do puli. */
export async function uploadToPool(files: File[]): Promise<string[]> {
  const images = files
    .filter((f) => f.type.startsWith('image/'))
    .sort((a, b) => a.name.localeCompare(b.name, 'pl', { numeric: true }));
  const refs = await Promise.all(images.map((f) => storeFile(f)));
  addToPool(refs);
  return refs;
}

/**
 * Wstawia zdjęcie z puli na stronę: do wskazanego pola, a bez wskazania – do pierwszego pustego.
 * Zwraca false, gdy na stronie nie ma wolnego pola.
 */
export function placePhoto(pageIndex: number, ref: string, slot?: number, selectAfter = true): boolean {
  const { project, updatePage, select } = useStore.getState();
  const page = project.pages[pageIndex];
  const count = getTemplate(page.templateId).count;
  const target = slot ?? Array.from({ length: count }, (_, i) => i).find((i) => !page.slots[i]);
  if (target === undefined) return false;
  updatePage(pageIndex, (p) => {
    p.slots[target] = { ref, zoom: 1, ox: 0, oy: 0 };
  });
  select(selectAfter ? { type: 'slot', index: target } : null);
  return true;
}


/** Wstawia zdjęcia w kolejne puste pola (zaczynając od `from`), a gdy pustych brak – od `from` nadpisując. */
export async function addPhotos(pageIndex: number, files: File[], from = 0) {
  const images = files.filter((f) => f.type.startsWith('image/'));
  if (!images.length) return;
  const refs = await Promise.all(images.map((f) => storeFile(f)));
  addToPool(refs);
  const { project, updatePage } = useStore.getState();
  const count = getTemplate(project.pages[pageIndex].templateId).count;
  updatePage(pageIndex, (p) => {
    const order = Array.from({ length: count }, (_, k) => (from + k) % count);
    const empty = order.filter((i) => !p.slots[i]);
    const targets = [...empty, ...order.filter((i) => !empty.includes(i))];
    refs.slice(0, count).forEach((ref, k) => {
      p.slots[targets[k]] = { ref, zoom: 1, ox: 0, oy: 0 };
    });
  });
}

/** Po jednym zdjęciu na miesiąc: strony 1..12 dostają szablon „Jedno zdjęcie” i kolejne pliki. */
export async function addPhotosToMonths(files: File[]) {
  const images = files
    .filter((f) => f.type.startsWith('image/'))
    .sort((a, b) => a.name.localeCompare(b.name, 'pl', { numeric: true }))
    .slice(0, 12);
  if (!images.length) return;
  const refs = await Promise.all(images.map((f) => storeFile(f)));
  addToPool(refs);
  const { update, setPageIndex } = useStore.getState();
  update((p) => {
    refs.forEach((ref, k) => {
      const page = p.pages[k + 1];
      page.templateId = '1-full';
      page.slots = [{ ref, zoom: 1, ox: 0, oy: 0 }];
    });
  });
  setPageIndex(1);
}

export async function addSticker(pageIndex: number, src: string, x?: number, y?: number) {
  // Bez wskazanego miejsca lekko rozrzucamy naklejki, żeby nie lądowały jedna na drugiej.
  x ??= 0.4 + Math.random() * 0.2;
  y ??= 0.4 + Math.random() * 0.2;
  const img = await loadImage(src);
  const { project, updatePage, select } = useStore.getState();
  const layout = computeLayout(project, pageIndex);
  const id = uid();
  updatePage(pageIndex, (p) => {
    p.stickers.push({
      id,
      src,
      x,
      y,
      size: (Math.min(layout.w, layout.h) * 0.14) / layout.w,
      aspect: img.height / img.width || 1,
      rotation: 0,
    });
  });
  select({ type: 'sticker', id });
}

export function Editor() {
  const pageIndex = useStore((s) => s.pageIndex);
  const project = useStore((s) => s.project);
  const boxRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pickSlot = useRef(0);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = computeLayout(project, pageIndex);
  const pad = Math.min(size.w, size.h) < 600 ? 16 : 48;
  const scale = Math.max(0.5, Math.min((size.w - pad) / layout.w, (size.h - pad) / layout.h));

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const stage = stageRef.current;
    if (!stage) return;
    stage.setPointersPositions(e.nativeEvent);
    const pos = stage.getPointerPosition();

    const sticker = e.dataTransfer.getData(STICKER_MIME);
    if (sticker && pos) {
      await addSticker(pageIndex, sticker, pos.x / stage.width(), pos.y / stage.height());
      return;
    }
    const hit = pos ? stage.getIntersection(pos) : null;
    const slot = hit?.findAncestor('.slot', true);
    const from = slot ? Number(slot.id().replace('slot-', '')) : 0;

    const poolRef = e.dataTransfer.getData(POOL_MIME);
    if (poolRef) {
      // Zdjęcie przeciągnięte z puli: na pole pod kursorem albo do pierwszego pustego.
      if (!placePhoto(pageIndex, poolRef, slot ? from : undefined)) placePhoto(pageIndex, poolRef, 0);
      return;
    }
    const files = Array.from(e.dataTransfer.files);
    if (!files.length) return;
    if (slot && files.length === 1) {
      // Upuszczenie jednego zdjęcia na pole – podmieniamy właśnie to pole.
      const [ref] = await uploadToPool(files);
      if (ref) placePhoto(pageIndex, ref, from);
    } else {
      await addPhotos(pageIndex, files, from);
    }
  };

  return (
    <div
      ref={boxRef}
      className={`editor ${dragOver ? 'drag-over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
    >
      <div className="paper" style={{ width: layout.w * scale, height: layout.h * scale }}>
        <PageView
          pageIndex={pageIndex}
          scale={scale}
          stageRef={stageRef}
          onPickSlot={(i) => {
            // Gdy pula ma zdjęcia, pole tylko się zaznacza, a zdjęcie wybiera się z puli w panelu zaznaczenia.
            if (useStore.getState().project.pool.length) {
              useStore.getState().select({ type: 'slot', index: i });
              return;
            }
            pickSlot.current = i;
            fileRef.current?.click();
          }}
        />
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          const [ref] = await uploadToPool([file]);
          if (ref) placePhoto(pageIndex, ref, pickSlot.current);
        }}
      />
      <p className="hint hint-mouse">
        Przeciągnij zdjęcia na pola • dwuklik na polu = wybór pliku • przeciągaj zdjęcie, by wykadrować • kółko myszy = zoom
      </p>
      <p className="hint hint-touch">
        Dotknij puste pole, by dodać zdjęcie • przesuwaj zdjęcie palcem • rozsuń dwa palce = zoom
      </p>
    </div>
  );
}
