import { useRef, useState } from 'react';
import { useStore, type FrameStyle } from '../../store';
import { PHOTO_COUNTS, TEMPLATES, getTemplate, type Template } from '../../lib/templates';
import { computeLayout } from '../../lib/layout';
import { addPhotos, addPhotosToMonths } from '../Editor';

function Thumb({ t, aspect }: { t: Template; aspect: number }) {
  const W = 64;
  const H = W * aspect;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      {t.slots.map((s, i) => (
        <rect
          key={i}
          x={s.x * W + 1.5}
          y={s.y * H + 1.5}
          width={s.w * W - 3}
          height={s.h * H - 3}
          rx={2}
          transform={s.r ? `rotate(${s.r} ${(s.x + s.w / 2) * W} ${(s.y + s.h / 2) * H})` : undefined}
        />
      ))}
    </svg>
  );
}

export function LayoutPanel() {
  const project = useStore((s) => s.project);
  const pageIndex = useStore((s) => s.pageIndex);
  const update = useStore((s) => s.update);
  const updatePage = useStore((s) => s.updatePage);
  const current = getTemplate(project.pages[pageIndex].templateId);
  const [count, setCount] = useState(current.count);
  const fileRef = useRef<HTMLInputElement>(null);
  const monthsRef = useRef<HTMLInputElement>(null);
  const layout = computeLayout(project, pageIndex);
  const aspect = Math.min(1.4, Math.max(0.45, layout.photos.h / layout.photos.w));

  return (
    <div className="panel">
      <section>
        <h3>Zdjęcia na tej stronie</h3>
        <button className="primary wide" onClick={() => fileRef.current?.click()}>
          + Dodaj zdjęcia
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = '';
            addPhotos(pageIndex, files);
          }}
        />
        <p className="muted">Zdjęcia trafiają do pustych pól po kolei. Możesz też przeciągnąć je z pulpitu.</p>
        <button className="wide" onClick={() => monthsRef.current?.click()}>
          Po jednym zdjęciu na miesiąc…
        </button>
        <input
          ref={monthsRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = '';
            addPhotosToMonths(files);
          }}
        />
        <p className="muted">
          Wybierz do 12 zdjęć: każdy miesiąc dostanie szablon „Jedno zdjęcie” i kolejne zdjęcie (w kolejności nazw plików).
        </p>
      </section>

      <section>
        <h3>Szablon</h3>
        <div className="seg">
          {PHOTO_COUNTS.map((n) => (
            <button key={n} className={n === count ? 'active' : ''} onClick={() => setCount(n)}>
              {n} {n === 1 ? 'zdjęcie' : n < 5 ? 'zdjęcia' : 'zdjęć'}
            </button>
          ))}
        </div>
        <div className="templates">
          {TEMPLATES.filter((t) => t.count === count).map((t) => (
            <button
              key={t.id}
              className={`template ${t.id === current.id ? 'active' : ''}`}
              title={t.name}
              onClick={() => updatePage(pageIndex, (p) => void (p.templateId = t.id))}
            >
              <Thumb t={t} aspect={aspect} />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
        <button
          className="link"
          onClick={() =>
            update((p) => p.pages.forEach((pg, i) => i > 0 && (pg.templateId = current.id)))
          }
        >
          Użyj „{current.name}” we wszystkich miesiącach
        </button>
      </section>

      <section>
        <h3>Wygląd zdjęć</h3>
        <label>Ramka</label>
        <div className="seg">
          {(
            [
              ['none', 'Brak'],
              ['border', 'Biała ramka'],
              ['polaroid', 'Polaroid'],
            ] as [FrameStyle, string][]
          ).map(([v, l]) => (
            <button key={v} className={project.style.frame === v ? 'active' : ''} onClick={() => update((p) => void (p.style.frame = v))}>
              {l}
            </button>
          ))}
        </div>
        <label>
          Odstęp między zdjęciami: {project.style.gap} mm
          <input type="range" min={0} max={15} step={0.5} value={project.style.gap} onChange={(e) => update((p) => void (p.style.gap = +e.target.value))} />
        </label>
        <label>
          Zaokrąglenie rogów: {project.style.radius} mm
          <input type="range" min={0} max={15} step={0.5} value={project.style.radius} onChange={(e) => update((p) => void (p.style.radius = +e.target.value))} />
        </label>
        <label className="check">
          <input type="checkbox" checked={project.style.shadow} onChange={(e) => update((p) => void (p.style.shadow = e.target.checked))} />
          Cień pod zdjęciami
        </label>
      </section>
    </div>
  );
}
