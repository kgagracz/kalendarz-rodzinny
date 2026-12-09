import { get, set, del, keys } from 'idb-keyval';
import { useEffect, useState } from 'react';

/**
 * Obrazy (zdjęcia, własne tła i naklejki) trzymamy jako Bloby w IndexedDB pod kluczem `asset:<id>`.
 * W stanie projektu zapisujemy wyłącznie referencję `asset:<id>`; naklejki z biblioteki mają zwykły URL.
 */
const PREFIX = 'asset:';
const MAX_PHOTO_EDGE = 5000; // wystarcza na A3 w 300 DPI

const objectUrls = new Map<string, string>();
const images = new Map<string, HTMLImageElement>();
const pending = new Map<string, Promise<HTMLImageElement>>();

export function isAssetRef(ref: string) {
  return ref.startsWith(PREFIX);
}

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

/** Zapisuje plik; zdjęcia większe niż potrzeba do druku są zmniejszane (JPEG 92%). */
export async function storeFile(file: File, opts: { keepOriginal?: boolean } = {}): Promise<string> {
  let blob: Blob = file;
  if (!opts.keepOriginal && file.type !== 'image/svg+xml') {
    blob = await downscale(file);
  }
  const ref = PREFIX + uid();
  await set(ref, blob);
  objectUrls.set(ref, URL.createObjectURL(blob));
  return ref;
}

async function downscale(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.type === 'image/jpeg') {
      bmp.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const type = file.type === 'image/png' || file.type === 'image/webp' ? 'image/png' : 'image/jpeg';
    return await new Promise((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), type, 0.92),
    );
  } catch {
    return file;
  }
}

export async function resolveUrl(ref: string): Promise<string> {
  if (!isAssetRef(ref)) return ref;
  const cached = objectUrls.get(ref);
  if (cached) return cached;
  const blob = await get<Blob>(ref);
  if (!blob) throw new Error(`Brak pliku ${ref}`);
  const url = URL.createObjectURL(blob);
  objectUrls.set(ref, url);
  return url;
}

/** URL obiektu (Blob) do miniatur w panelach HTML. */
export function useAssetUrl(ref: string): string | null {
  const [url, setUrl] = useState(() => objectUrls.get(ref) ?? null);
  useEffect(() => {
    if (objectUrls.get(ref)) return setUrl(objectUrls.get(ref)!);
    let alive = true;
    resolveUrl(ref).then(
      (u) => alive && setUrl(u),
      () => alive && setUrl(null),
    );
    return () => {
      alive = false;
    };
  }, [ref]);
  return url;
}

export function peekImage(ref: string | null | undefined): HTMLImageElement | null {
  return ref ? images.get(ref) ?? null : null;
}

export function loadImage(ref: string): Promise<HTMLImageElement> {
  const done = images.get(ref);
  if (done) return Promise.resolve(done);
  let p = pending.get(ref);
  if (!p) {
    p = resolveUrl(ref).then(
      (url) =>
        new Promise<HTMLImageElement>((res, rej) => {
          const img = new Image();
          img.onload = () => {
            images.set(ref, img);
            pending.delete(ref);
            res(img);
          };
          img.onerror = () => {
            pending.delete(ref);
            rej(new Error(`Nie udało się wczytać ${ref}`));
          };
          img.src = url;
        }),
    );
    pending.set(ref, p);
  }
  return p;
}

export function useImage(ref: string | null | undefined): HTMLImageElement | null {
  const [state, setState] = useState(() => ({ ref, img: peekImage(ref) }));
  useEffect(() => {
    if (!ref || peekImage(ref)) return;
    let alive = true;
    loadImage(ref).then(
      (img) => alive && setState({ ref, img }),
      () => alive && setState({ ref, img: null }),
    );
    return () => {
      alive = false;
    };
  }, [ref]);
  if (!ref) return null;
  // Gdy obraz jest już w cache, zwracamy go od razu (ważne przy eksporcie).
  return state.ref === ref && state.img ? state.img : peekImage(ref);
}

/** Usuwa z IndexedDB pliki, do których projekt już się nie odwołuje. */
export async function collectGarbage(used: Set<string>) {
  const all = (await keys()).filter((k): k is string => typeof k === 'string' && isAssetRef(k));
  await Promise.all(
    all
      .filter((k) => !used.has(k))
      .map((k) => {
        const url = objectUrls.get(k);
        if (url) URL.revokeObjectURL(url);
        objectUrls.delete(k);
        images.delete(k);
        return del(k);
      }),
  );
}
