import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { get, del } from 'idb-keyval';
import { getTemplate } from './lib/templates';
import { SEASONAL } from './lib/backgrounds';

export type BackgroundRef = { kind: 'preset'; id: string } | { kind: 'image'; ref: string };

export interface SlotFill {
  ref: string; // asset:<id>
  zoom: number; // 1 = dopasowanie „cover”
  ox: number; // przesunięcie -1..1 w zakresie nadmiaru
  oy: number;
}

export interface Sticker {
  id: string;
  src: string; // /stickers/xxx.svg albo asset:<id>
  x: number; // środek, ułamek szerokości strony
  y: number; // środek, ułamek wysokości strony
  size: number; // szerokość jako ułamek szerokości strony
  aspect: number; // wysokość / szerokość
  rotation: number;
}

export interface Page {
  templateId: string;
  slots: (SlotFill | null)[];
  background: BackgroundRef;
  stickers: Sticker[];
}

export interface FamilyEvent {
  id: string;
  month: number; // 0..11
  day: number;
  label: string;
}

export type CalendarPos = 'bottom' | 'top' | 'left' | 'right';
export type FrameStyle = 'none' | 'border' | 'polaroid';
export type FontId = 'playfair' | 'nunito' | 'caveat';

export interface Style {
  gap: number; // mm
  radius: number; // mm
  frame: FrameStyle;
  shadow: boolean;
  titleFont: FontId;
  textColor: string;
  accentColor: string;
  calendarPanel: boolean;
  gridLines: boolean;
  showHolidays: boolean;
  showOccasions: boolean;
}

export interface Project {
  formatId: string;
  customW: number;
  customH: number;
  dpi: number;
  year: number;
  startMonth: number;
  includeCover: boolean;
  coverTitle: string;
  coverSubtitle: string;
  calendarPos: CalendarPos;
  calendarSize: number; // ułamek strony
  style: Style;
  events: FamilyEvent[];
  customStickers: string[]; // asset:<id>
  pool: string[]; // pula wgranych zdjęć (asset:<id>), z której wybiera się zdjęcia do pól
  pages: Page[]; // 0 = okładka, 1..12 = miesiące
}

export type Selection = { type: 'slot'; index: number } | { type: 'sticker'; id: string } | null;

export const uid = () => Math.random().toString(36).slice(2, 10);

function defaultPage(index: number): Page {
  const templates = ['3-big-left', '4-grid', '2-cols', '5-mosaic', '3-big-top', '4-big-top'];
  const month = index === 0 ? -1 : index - 1;
  return {
    templateId: index === 0 ? '5-scatter' : templates[(index - 1) % templates.length],
    slots: [],
    background: { kind: 'preset', id: SEASONAL[month] ?? 'cream' },
    stickers: [],
  };
}

export function defaultProject(): Project {
  const now = new Date();
  const nextYear = now.getMonth() >= 8 ? now.getFullYear() + 1 : now.getFullYear();
  return {
    formatId: 'a4-p',
    customW: 250,
    customH: 350,
    dpi: 300,
    year: nextYear,
    startMonth: 0,
    includeCover: true,
    coverTitle: 'Kalendarz rodzinny',
    coverSubtitle: String(nextYear),
    calendarPos: 'bottom',
    calendarSize: 0.34,
    style: {
      gap: 4,
      radius: 3,
      frame: 'border',
      shadow: true,
      titleFont: 'playfair',
      textColor: '#3d3a4b',
      accentColor: '#d9534f',
      calendarPanel: true,
      gridLines: false,
      showHolidays: true,
      showOccasions: true,
    },
    events: [],
    customStickers: [],
    pool: [],
    pages: Array.from({ length: 13 }, (_, i) => defaultPage(i)),
  };
}

interface State {
  project: Project;
  pageIndex: number;
  selection: Selection;
  setPageIndex(i: number): void;
  select(s: Selection): void;
  update(fn: (p: Project) => void): void;
  updatePage(index: number, fn: (p: Page) => void): void;
  reset(): void;
}

/** Proste niemutowalne aktualizacje: klonujemy projekt (to małe dane – obrazy są w IndexedDB). */
function clone<T>(v: T): T {
  return structuredClone(v);
}

/**
 * Stan projektu (małe dane – same referencje do obrazów) zapisujemy synchronicznie w localStorage
 * przy każdej zmianie, więc nic nie ginie nawet przy zamknięciu karty zaraz po edycji.
 * Pliki obrazów zostają w IndexedDB (localStorage ma limit ok. 5 MB).
 */
let quotaWarned = false;
const localStore: StateStorage = {
  getItem: (name) => {
    const value = localStorage.getItem(name);
    if (value !== null) return value;
    // Jednorazowe przeniesienie projektu zapisanego wcześniej w IndexedDB.
    return get<string>(name).then((old) => {
      if (!old) return null;
      try {
        localStorage.setItem(name, old);
        void del(name);
      } catch {
        /* zostawiamy kopię w IndexedDB */
      }
      return old;
    });
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
      quotaWarned = false;
    } catch (e) {
      console.error('Nie udało się zapisać projektu w localStorage', e);
      if (!quotaWarned) {
        quotaWarned = true;
        alert('Nie udało się zapisać projektu – brak miejsca w pamięci przeglądarki.');
      }
    }
  },
  removeItem: (name) => localStorage.removeItem(name),
};

export const useStore = create<State>()(
  persist(
    (setState) => ({
      project: defaultProject(),
      pageIndex: 1,
      selection: null,
      setPageIndex: (pageIndex) => setState({ pageIndex, selection: null }),
      select: (selection) => setState({ selection }),
      update: (fn) =>
        setState((s) => {
          const project = clone(s.project);
          fn(project);
          return { project };
        }),
      updatePage: (index, fn) =>
        setState((s) => {
          const project = clone(s.project);
          fn(project.pages[index]);
          return { project };
        }),
      reset: () => setState({ project: defaultProject(), pageIndex: 1, selection: null }),
    }),
    {
      name: 'kalendarz-rodzinny:projekt',
      version: 2,
      migrate: (persisted, version) => {
        const s = persisted as { project?: Partial<Project> };
        // v1 → v2: pula zdjęć; trafiają do niej zdjęcia, które są już na stronach.
        if (version < 2 && s.project) {
          const refs = new Set<string>();
          s.project.pages?.forEach((pg) => pg.slots.forEach((sl) => sl && refs.add(sl.ref)));
          s.project.pool = [...refs];
        }
        return s as State;
      },
      storage: createJSONStorage(() => localStore),
      partialize: (s) => ({ project: s.project, pageIndex: s.pageIndex }),
    },
  ),
);

export function usedAssetRefs(p: Project): Set<string> {
  const refs = new Set<string>([...p.customStickers, ...p.pool]);
  for (const page of p.pages) {
    page.slots.forEach((s) => s && refs.add(s.ref));
    if (page.background.kind === 'image') refs.add(page.background.ref);
    page.stickers.forEach((s) => s.src.startsWith('asset:') && refs.add(s.src));
  }
  return refs;
}

export function visiblePageIndexes(p: Project) {
  return Array.from({ length: 13 }, (_, i) => i).filter((i) => i > 0 || p.includeCover);
}

export function slotCount(page: Page) {
  return getTemplate(page.templateId).count;
}

/** Dopisuje zdjęcia do puli (bez duplikatów). */
export function addToPool(refs: string[]) {
  if (!refs.length) return;
  useStore.getState().update((p) => {
    p.pool = [...p.pool, ...refs.filter((r) => !p.pool.includes(r))];
  });
}

/** Ile razy każde zdjęcie z puli zostało użyte na stronach. */
export function photoUsage(p: Project): Map<string, number[]> {
  const used = new Map<string, number[]>();
  visiblePageIndexes(p).forEach((i) => {
    const page = p.pages[i];
    page.slots.slice(0, slotCount(page)).forEach((s) => {
      if (!s) return;
      const list = used.get(s.ref) ?? [];
      if (!list.includes(i)) list.push(i);
      used.set(s.ref, list);
    });
  });
  return used;
}
