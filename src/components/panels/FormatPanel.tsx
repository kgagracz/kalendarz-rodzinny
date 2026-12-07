import { useStore } from '../../store';
import { DPI_OPTIONS, FORMATS, mmToPx, pageSizeMm } from '../../lib/formats';

export function FormatPanel() {
  const project = useStore((s) => s.project);
  const update = useStore((s) => s.update);
  const { w, h } = pageSizeMm(project.formatId, project.customW, project.customH);
  const landscape = w > h;

  return (
    <div className="panel">
      <section>
        <h3>Wymiary strony</h3>
        <select
          value={project.formatId}
          onChange={(e) =>
            update((p) => {
              const wasLandscape = landscape;
              p.formatId = e.target.value;
              const s = pageSizeMm(p.formatId, p.customW, p.customH);
              // Przy zmianie orientacji przenosimy kalendarz na sensowną stronę.
              if (s.w > s.h && !wasLandscape && (p.calendarPos === 'bottom' || p.calendarPos === 'top')) p.calendarPos = 'right';
              if (s.w <= s.h && wasLandscape && (p.calendarPos === 'left' || p.calendarPos === 'right')) p.calendarPos = 'bottom';
            })
          }
        >
          {FORMATS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
        {project.formatId === 'custom' && (
          <div className="row">
            <label>
              Szerokość (mm)
              <input type="number" min={50} max={1000} value={project.customW} onChange={(e) => update((p) => void (p.customW = +e.target.value))} />
            </label>
            <label>
              Wysokość (mm)
              <input type="number" min={50} max={1000} value={project.customH} onChange={(e) => update((p) => void (p.customH = +e.target.value))} />
            </label>
          </div>
        )}
      </section>

      <section>
        <h3>Jakość eksportu</h3>
        <select value={project.dpi} onChange={(e) => update((p) => void (p.dpi = +e.target.value))}>
          {DPI_OPTIONS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
        <p className="muted">
          Strona: {w} × {h} mm → {mmToPx(w, project.dpi)} × {mmToPx(h, project.dpi)} px
        </p>
      </section>

      <section>
        <h3>Okładka</h3>
        <label className="check">
          <input type="checkbox" checked={project.includeCover} onChange={(e) => update((p) => void (p.includeCover = e.target.checked))} />
          Dodaj stronę tytułową
        </label>
        {project.includeCover && (
          <>
            <label>
              Tytuł
              <input value={project.coverTitle} onChange={(e) => update((p) => void (p.coverTitle = e.target.value))} />
            </label>
            <label>
              Podtytuł
              <input value={project.coverSubtitle} onChange={(e) => update((p) => void (p.coverSubtitle = e.target.value))} />
            </label>
          </>
        )}
      </section>
    </div>
  );
}
