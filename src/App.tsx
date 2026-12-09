import { useEffect, useRef, useState } from 'react';
import { useStore, usedAssetRefs, visiblePageIndexes, defaultProject } from './store';
import { Editor } from './components/Editor';
import { PageStrip } from './components/PageStrip';
import { ExportHost, type ExportHandle } from './components/ExportHost';
import { LayoutPanel } from './components/panels/LayoutPanel';
import { PoolPanel } from './components/panels/PoolPanel';
import { BackgroundPanel } from './components/panels/BackgroundPanel';
import { StickerPanel } from './components/panels/StickerPanel';
import { CalendarPanel } from './components/panels/CalendarPanel';
import { FormatPanel } from './components/panels/FormatPanel';
import { SelectionPanel } from './components/panels/SelectionPanel';
import { exportPdf, exportPhotosZip, exportSingle, exportZip, type ImageType } from './lib/export';
import { collectGarbage } from './lib/assets';

const TABS = [
  { id: 'pool', label: 'Zdjęcia', el: <PoolPanel /> },
  { id: 'layout', label: 'Układ', el: <LayoutPanel /> },
  { id: 'bg', label: 'Tło', el: <BackgroundPanel /> },
  { id: 'stickers', label: 'Naklejki', el: <StickerPanel /> },
  { id: 'calendar', label: 'Kalendarz', el: <CalendarPanel /> },
  { id: 'format', label: 'Format', el: <FormatPanel /> },
];

export default function App() {
  const [tab, setTab] = useState('pool');
  // Na wąskim ekranie panel pod edytorem można zwinąć, klikając aktywną zakładkę.
  const [panelOpen, setPanelOpen] = useState(true);
  const [type, setType] = useState<ImageType>('jpg');
  const [busy, setBusy] = useState<string | null>(null);
  const exportRef = useRef<ExportHandle>(null);
  const project = useStore((s) => s.project);
  const pageIndex = useStore((s) => s.pageIndex);

  // Klawisz Delete usuwa zaznaczoną naklejkę lub zdjęcie z pola.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select')) return;
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const { selection, pageIndex, updatePage, select } = useStore.getState();
      if (!selection) return;
      e.preventDefault();
      updatePage(pageIndex, (p) => {
        if (selection.type === 'sticker') p.stickers = p.stickers.filter((s) => s.id !== selection.id);
        else p.slots[selection.index] = null;
      });
      select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Sprzątanie nieużywanych plików z IndexedDB przy starcie.
  useEffect(() => {
    const run = () => collectGarbage(usedAssetRefs(useStore.getState().project));
    if (useStore.persist.hasHydrated()) run();
    else return useStore.persist.onFinishHydration(run);
  }, []);

  const run = async (label: string, fn: (progress: (d: number, t: number) => void) => Promise<void>) => {
    setBusy(label);
    try {
      await fn((d, t) => setBusy(`${label} ${d}/${t}`));
    } catch (e) {
      alert(`Eksport nie powiódł się: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  };
  const render = (i: number) => exportRef.current!.render(i);
  const pages = visiblePageIndexes(project);

  return (
    <div className="app">
      <header className="topbar">
        <h1>
          <span aria-hidden>📅</span> Kalendarz rodzinny
        </h1>
        <div className="actions">
          <select value={type} onChange={(e) => setType(e.target.value as ImageType)} title="Format plików graficznych">
            <option value="jpg">JPG (mniejsze pliki)</option>
            <option value="png">PNG (bezstratnie)</option>
          </select>
          <button disabled={!!busy} onClick={() => run('Strona…', () => exportSingle(project, pageIndex, render, type))}>
            Pobierz stronę
          </button>
          <button disabled={!!busy} onClick={() => run('ZIP', (p) => exportZip(project, pages, render, type, p))}>
            Wszystkie (ZIP)
          </button>
          <button
            disabled={!!busy}
            title="Jeden plik na miesiąc: zdjęcie albo kolaż zdjęć ułożony jak na stronie – bez tła, kalendarza i naklejek"
            onClick={() => run('Zdjęcia', (p) => exportPhotosZip(project, type, p))}
          >
            Same zdjęcia (ZIP)
          </button>
          <button className="primary" disabled={!!busy} onClick={() => run('PDF', (p) => exportPdf(project, pages, render, p))}>
            PDF do druku
          </button>
          <button
            className="ghost"
            disabled={!!busy}
            onClick={() => {
              if (!confirm('Zacząć nowy kalendarz? Obecny projekt i wgrane zdjęcia zostaną usunięte.')) return;
              useStore.setState({ project: defaultProject(), pageIndex: 1, selection: null });
              collectGarbage(new Set());
            }}
          >
            Nowy
          </button>
        </div>
      </header>
      <PageStrip />
      <main className="main">
        <aside className={`sidebar ${panelOpen ? '' : 'collapsed'}`}>
          <SelectionPanel />
          <div className="tabs">
            {TABS.map((t) => (
              <button
                key={t.id}
                className={tab === t.id ? 'active' : ''}
                aria-expanded={tab === t.id ? panelOpen : undefined}
                onClick={() => {
                  if (tab === t.id) setPanelOpen((o) => !o);
                  else {
                    setTab(t.id);
                    setPanelOpen(true);
                  }
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="tab-body">{TABS.find((t) => t.id === tab)!.el}</div>
        </aside>
        <Editor />
      </main>
      {busy && <div className="busy">Eksport: {busy}</div>}
      <ExportHost ref={exportRef} />
    </div>
  );
}
