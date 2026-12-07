import { useEffect, useRef } from 'react';
import { useStore } from '../../store';
import { BACKGROUNDS, BACKGROUND_GROUPS, SEASONAL, drawBackground, type BackgroundPreset } from '../../lib/backgrounds';
import { storeFile } from '../../lib/assets';
import { pageMonth } from '../../lib/calendar';

function Swatch({ preset }: { preset: BackgroundPreset }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    const k = c.width / 60; // rysujemy „stronę” 60×80 mm, żeby wzór miał podobną skalę jak na wydruku
    ctx.setTransform(k, 0, 0, k, 0, 0);
    drawBackground(ctx, preset, 60, 80);
  }, [preset]);
  return <canvas ref={ref} width={120} height={160} />;
}

export function BackgroundPanel() {
  const project = useStore((s) => s.project);
  const pageIndex = useStore((s) => s.pageIndex);
  const update = useStore((s) => s.update);
  const updatePage = useStore((s) => s.updatePage);
  const bg = project.pages[pageIndex].background;
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="panel">
      {BACKGROUND_GROUPS.map((g) => (
        <section key={g.id}>
          <h3>{g.name}</h3>
          <div className="swatches">
            {BACKGROUNDS.filter((b) => b.group === g.id).map((b) => (
              <button
                key={b.id}
                title={b.name}
                className={`swatch ${bg.kind === 'preset' && bg.id === b.id ? 'active' : ''}`}
                onClick={() => updatePage(pageIndex, (p) => void (p.background = { kind: 'preset', id: b.id }))}
              >
                <Swatch preset={b} />
                <span>{b.name}</span>
              </button>
            ))}
          </div>
        </section>
      ))}

      <section>
        <h3>Własne tło</h3>
        <button className="wide" onClick={() => fileRef.current?.click()}>
          Wgraj obraz tła…
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            const ref = await storeFile(f);
            updatePage(pageIndex, (p) => void (p.background = { kind: 'image', ref }));
          }}
        />
        <p className="muted">Obraz zostanie dopasowany do całej strony (wypełnienie z przycięciem).</p>
      </section>

      <section>
        <h3>Dla całego kalendarza</h3>
        <button className="wide" onClick={() => update((p) => p.pages.forEach((pg) => (pg.background = { ...bg })))}>
          Użyj tego tła na wszystkich stronach
        </button>
        <button
          className="wide"
          onClick={() =>
            update((p) =>
              p.pages.forEach((pg, i) => {
                const m = i === 0 ? -1 : pageMonth(p.year, p.startMonth, i).month;
                pg.background = { kind: 'preset', id: SEASONAL[m] };
              }),
            )
          }
        >
          Dobierz tła do pór roku
        </button>
      </section>
    </div>
  );
}
