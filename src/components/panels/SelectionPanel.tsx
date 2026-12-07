import { useStore, uid, type Sticker } from '../../store';

export function SelectionPanel() {
  const selection = useStore((s) => s.selection);
  const pageIndex = useStore((s) => s.pageIndex);
  const page = useStore((s) => s.project.pages[s.pageIndex]);
  const updatePage = useStore((s) => s.updatePage);
  const select = useStore((s) => s.select);
  if (!selection) return null;

  if (selection.type === 'slot') {
    const fill = page.slots[selection.index];
    return (
      <div className="selection">
        <header>
          <b>Zdjęcie {selection.index + 1}</b>
          <button className="icon" onClick={() => select(null)}>
            ×
          </button>
        </header>
        {fill ? (
          <>
            <label>
              Przybliżenie: {Math.round(fill.zoom * 100)}%
              <input
                type="range"
                min={1}
                max={5}
                step={0.01}
                value={fill.zoom}
                onChange={(e) => updatePage(pageIndex, (p) => void (p.slots[selection.index]!.zoom = +e.target.value))}
              />
            </label>
            <div className="row">
              <button onClick={() => updatePage(pageIndex, (p) => void Object.assign(p.slots[selection.index]!, { zoom: 1, ox: 0, oy: 0 }))}>
                Wyśrodkuj
              </button>
              <button className="danger" onClick={() => updatePage(pageIndex, (p) => void (p.slots[selection.index] = null))}>
                Usuń zdjęcie
              </button>
            </div>
            <p className="muted">Przeciągnij zdjęcie, aby wybrać kadr. Dwuklik – podmiana pliku.</p>
          </>
        ) : (
          <p className="muted">Puste pole – kliknij je na stronie, aby wybrać zdjęcie.</p>
        )}
      </div>
    );
  }

  const st = page.stickers.find((s) => s.id === selection.id);
  if (!st) return null;
  const patch = (fn: (s: Sticker) => void) =>
    updatePage(pageIndex, (p) => {
      const s = p.stickers.find((x) => x.id === st.id);
      if (s) fn(s);
    });
  return (
    <div className="selection">
      <header>
        <b>Naklejka</b>
        <button className="icon" onClick={() => select(null)}>
          ×
        </button>
      </header>
      <label>
        Rozmiar
        <input type="range" min={0.03} max={0.6} step={0.005} value={st.size} onChange={(e) => patch((s) => void (s.size = +e.target.value))} />
      </label>
      <label>
        Obrót: {Math.round(st.rotation)}°
        <input type="range" min={-180} max={180} step={1} value={st.rotation} onChange={(e) => patch((s) => void (s.rotation = +e.target.value))} />
      </label>
      <div className="row">
        <button
          onClick={() => {
            const id = uid();
            updatePage(pageIndex, (p) => void p.stickers.push({ ...st, id, x: st.x + 0.03, y: st.y + 0.03 }));
            select({ type: 'sticker', id });
          }}
        >
          Duplikuj
        </button>
        <button
          onClick={() =>
            updatePage(pageIndex, (p) => {
              p.stickers = [...p.stickers.filter((x) => x.id !== st.id), st];
            })
          }
        >
          Na wierzch
        </button>
        <button
          className="danger"
          onClick={() => {
            updatePage(pageIndex, (p) => void (p.stickers = p.stickers.filter((x) => x.id !== st.id)));
            select(null);
          }}
        >
          Usuń
        </button>
      </div>
    </div>
  );
}
