import { useStore, visiblePageIndexes } from '../store';
import { MONTHS_SHORT, pageMonth } from '../lib/calendar';
import { getTemplate } from '../lib/templates';

export function PageStrip() {
  const project = useStore((s) => s.project);
  const current = useStore((s) => s.pageIndex);
  const setPageIndex = useStore((s) => s.setPageIndex);

  return (
    <nav className="strip">
      {visiblePageIndexes(project).map((i) => {
        const page = project.pages[i];
        const count = getTemplate(page.templateId).count;
        const filled = page.slots.slice(0, count).filter(Boolean).length;
        const { year, month } = pageMonth(project.year, project.startMonth, i);
        return (
          <button key={i} className={i === current ? 'active' : ''} onClick={() => setPageIndex(i)}>
            <span className="strip-name">{i === 0 ? 'Okładka' : `${MONTHS_SHORT[month]} ${String(year).slice(2)}`}</span>
            <span className={`strip-count ${filled === count ? 'full' : ''}`}>
              {filled}/{count}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
