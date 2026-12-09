import { useRef, useState } from 'react';
import { useStore, photoUsage } from '../../store';
import { MONTHS_SHORT, pageMonth } from '../../lib/calendar';
import { placePhoto, uploadToPool } from '../Editor';
import { PoolThumb } from '../PoolThumb';

type Filter = 'all' | 'unused' | 'used';

export function PoolPanel() {
  const project = useStore((s) => s.project);
  const pageIndex = useStore((s) => s.pageIndex);
  const selection = useStore((s) => s.selection);
  const update = useStore((s) => s.update);
  const fileRef = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const usage = photoUsage(project);
  const pageName = (i: number) => {
    if (i === 0) return 'okładka';
    const { year, month } = pageMonth(project.year, project.startMonth, i);
    return `${MONTHS_SHORT[month]} ${year}`;
  };
  const shown = project.pool.filter((r) => (filter === 'all' ? true : filter === 'used' ? usage.has(r) : !usage.has(r)));
  const unused = project.pool.filter((r) => !usage.has(r));
  const targetSlot = selection?.type === 'slot' ? selection.index : undefined;

  const upload = async (files: File[]) => {
    setBusy(true);
    try {
      await uploadToPool(files);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel">
      <section>
        <h3>Pula zdjęć</h3>
        <button className="primary wide" disabled={busy} onClick={() => fileRef.current?.click()}>
          {busy ? 'Wgrywanie…' : '+ Wgraj zdjęcia do puli'}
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
            upload(files);
          }}
        />
        <p className="muted">
          Wgraj wszystkie zdjęcia naraz, a potem wybieraj z nich: kliknij zdjęcie, by wstawić je do zaznaczonego pola
          (albo pierwszego pustego na tej stronie), lub przeciągnij je na pole.
        </p>
      </section>

      {project.pool.length > 0 && (
        <section>
          <div className="seg">
            {(
              [
                ['all', `Wszystkie (${project.pool.length})`],
                ['unused', `Nieużyte (${unused.length})`],
                ['used', `Użyte (${project.pool.length - unused.length})`],
              ] as [Filter, string][]
            ).map(([v, l]) => (
              <button key={v} className={filter === v ? 'active' : ''} onClick={() => setFilter(v)}>
                {l}
              </button>
            ))}
          </div>
          {note && <p className="muted">{note}</p>}
          <div className="pool">
            {shown.map((ref) => {
              const pages = usage.get(ref) ?? [];
              return (
                <PoolThumb
                  key={ref}
                  photoRef={ref}
                  uses={pages.length}
                  title={pages.length ? `Użyte: ${pages.map(pageName).join(', ')}` : 'Jeszcze nieużyte'}
                  onClick={() => {
                    // Bez zaznaczania pola: kolejne kliknięcia wypełniają kolejne puste pola.
                    const ok = placePhoto(pageIndex, ref, targetSlot, false);
                    setNote(ok ? null : 'Na tej stronie nie ma pustego pola – zaznacz pole, które chcesz podmienić.');
                  }}
                  onRemove={() => {
                    if (pages.length && !confirm('Usunąć zdjęcie z puli? Na stronach, gdzie jest użyte, zostanie.')) return;
                    update((p) => void (p.pool = p.pool.filter((r) => r !== ref)));
                  }}
                />
              );
            })}
          </div>
          {shown.length === 0 && <p className="muted">Brak zdjęć w tym widoku.</p>}
          {unused.length > 0 && (
            <button
              className="link"
              onClick={() => {
                if (!confirm(`Usunąć z puli ${unused.length} nieużyte zdjęcia?`)) return;
                update((p) => void (p.pool = p.pool.filter((r) => usage.has(r))));
              }}
            >
              Usuń nieużyte zdjęcia z puli
            </button>
          )}
        </section>
      )}
    </div>
  );
}
