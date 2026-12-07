import { useState } from 'react';
import { useStore, uid, type CalendarPos, type FontId } from '../../store';
import { MONTHS, MONTHS_GENITIVE } from '../../lib/calendar';
import { FONTS } from '../../lib/fonts';

const TEXT_COLORS = ['#3d3a4b', '#5b4636', '#2f4858', '#4a4e69', '#000000'];
const ACCENTS = ['#d9534f', '#e07a95', '#c08497', '#6a994e', '#3d85c6', '#8e6cc1', '#e09f3e'];

export function CalendarPanel() {
  const project = useStore((s) => s.project);
  const update = useStore((s) => s.update);
  const { style } = project;
  const [ev, setEv] = useState({ month: 0, day: 1, label: '' });

  const addEvent = () => {
    if (!ev.label.trim()) return;
    update((p) => void p.events.push({ id: uid(), ...ev, label: ev.label.trim() }));
    setEv({ ...ev, label: '' });
  };

  return (
    <div className="panel">
      <section>
        <h3>Okres</h3>
        <div className="row">
          <label>
            Rok
            <input
              type="number"
              min={2000}
              max={2100}
              value={project.year}
              onChange={(e) =>
                update((p) => {
                  const prev = String(p.year);
                  p.year = +e.target.value;
                  if (p.coverSubtitle === prev) p.coverSubtitle = String(p.year);
                })
              }
            />
          </label>
          <label>
            Pierwszy miesiąc
            <select value={project.startMonth} onChange={(e) => update((p) => void (p.startMonth = +e.target.value))}>
              {MONTHS.map((m, i) => (
                <option key={m} value={i}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section>
        <h3>Siatka dni</h3>
        <label>Położenie</label>
        <div className="seg">
          {(
            [
              ['bottom', 'Na dole'],
              ['top', 'Na górze'],
              ['left', 'Z lewej'],
              ['right', 'Z prawej'],
            ] as [CalendarPos, string][]
          ).map(([v, l]) => (
            <button key={v} className={project.calendarPos === v ? 'active' : ''} onClick={() => update((p) => void (p.calendarPos = v))}>
              {l}
            </button>
          ))}
        </div>
        <label>
          Wielkość: {Math.round(project.calendarSize * 100)}%
          <input
            type="range"
            min={0.2}
            max={0.55}
            step={0.01}
            value={project.calendarSize}
            onChange={(e) => update((p) => void (p.calendarSize = +e.target.value))}
          />
        </label>
        <label className="check">
          <input type="checkbox" checked={style.calendarPanel} onChange={(e) => update((p) => void (p.style.calendarPanel = e.target.checked))} />
          Białe półprzezroczyste tło pod kalendarzem
        </label>
        <label className="check">
          <input type="checkbox" checked={style.gridLines} onChange={(e) => update((p) => void (p.style.gridLines = e.target.checked))} />
          Linie siatki
        </label>
        <label className="check">
          <input type="checkbox" checked={style.showHolidays} onChange={(e) => update((p) => void (p.style.showHolidays = e.target.checked))} />
          Święta ustawowe (na czerwono)
        </label>
        <label className="check">
          <input type="checkbox" checked={style.showOccasions} onChange={(e) => update((p) => void (p.style.showOccasions = e.target.checked))} />
          Okazje: Dzień Babci, Matki, Dziecka…
        </label>
      </section>

      <section>
        <h3>Tekst</h3>
        <label>
          Czcionka tytułów
          <select value={style.titleFont} onChange={(e) => update((p) => void (p.style.titleFont = e.target.value as FontId))}>
            {Object.entries(FONTS).map(([id, f]) => (
              <option key={id} value={id}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <label>Kolor tekstu</label>
        <Colors value={style.textColor} options={TEXT_COLORS} onChange={(c) => update((p) => void (p.style.textColor = c))} />
        <label>Kolor akcentu (niedziele, święta)</label>
        <Colors value={style.accentColor} options={ACCENTS} onChange={(c) => update((p) => void (p.style.accentColor = c))} />
      </section>

      <section>
        <h3>Rodzinne daty</h3>
        <p className="muted">Urodziny, imieniny, rocznice – pojawią się w kratce dnia co roku.</p>
        <div className="event-form">
          <input type="number" min={1} max={31} value={ev.day} onChange={(e) => setEv({ ...ev, day: Math.min(31, Math.max(1, +e.target.value)) })} />
          <select value={ev.month} onChange={(e) => setEv({ ...ev, month: +e.target.value })}>
            {MONTHS.map((m, i) => (
              <option key={m} value={i}>
                {m}
              </option>
            ))}
          </select>
          <input
            placeholder="np. Urodziny Zosi"
            value={ev.label}
            onChange={(e) => setEv({ ...ev, label: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && addEvent()}
          />
          <button onClick={addEvent}>Dodaj</button>
        </div>
        <ul className="events">
          {[...project.events]
            .sort((a, b) => a.month - b.month || a.day - b.day)
            .map((e) => (
              <li key={e.id}>
                <span>
                  {e.day} {MONTHS_GENITIVE[e.month]}
                </span>
                <b>{e.label}</b>
                <button className="icon" title="Usuń" onClick={() => update((p) => void (p.events = p.events.filter((x) => x.id !== e.id)))}>
                  ×
                </button>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}

function Colors({ value, options, onChange }: { value: string; options: string[]; onChange(c: string): void }) {
  return (
    <div className="colors">
      {options.map((c) => (
        <button key={c} className={`color ${c === value ? 'active' : ''}`} style={{ background: c }} onClick={() => onChange(c)} title={c} />
      ))}
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} title="Własny kolor" />
    </div>
  );
}
