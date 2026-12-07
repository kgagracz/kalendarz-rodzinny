import { Group, Line, Rect, Text } from 'react-konva';
import type { Project } from '../store';
import type { Rect as R } from '../lib/layout';
import { MONTHS, WEEKDAYS, daysInMonth, familyOccasions, key, mondayIndex, polishHolidays } from '../lib/calendar';
import { BODY_FONT, FONTS } from '../lib/fonts';

interface Props {
  rect: R;
  year: number;
  month: number;
  project: Project;
}

export function CalendarBlock({ rect, year, month, project }: Props) {
  const { style } = project;
  const pad = Math.min(rect.w, rect.h) * 0.06;
  const x0 = rect.x + pad;
  const y0 = rect.y + pad;
  const w = rect.w - 2 * pad;
  const h = rect.h - 2 * pad;

  const title = `${MONTHS[month]} ${year}`;
  const titleFont = FONTS[style.titleFont];
  const titleH = Math.min(h * 0.2, w * 0.14);
  const titleSize = Math.min(titleH * 0.85, (w / title.length) * 1.7);

  const first = mondayIndex(year, month, 1);
  const days = daysInMonth(year, month);
  const rows = Math.ceil((first + days) / 7);
  const gridY = y0 + titleH + h * 0.03;
  const gridH = y0 + h - gridY;
  const headH = gridH * 0.13;
  const cellW = w / 7;
  const cellH = (gridH - headH) / rows;

  const holidays = style.showHolidays ? polishHolidays(year) : new Map<string, string>();
  const occasions = style.showOccasions ? familyOccasions(year) : new Map<string, string>();
  const notes = new Map<number, string[]>();
  const push = (d: number, t: string) => notes.set(d, [...(notes.get(d) ?? []), t]);
  for (let d = 1; d <= days; d++) {
    const k = key(month, d);
    if (holidays.has(k)) push(d, holidays.get(k)!);
    if (occasions.has(k)) push(d, occasions.get(k)!);
  }
  for (const ev of project.events) if (ev.month === month && ev.day <= days) push(ev.day, ev.label);

  // Gdy w miesiącu są jakieś opisy, numery trzymamy u góry kratki, żeby wiersze były równe.
  const withNotes = notes.size > 0;
  const numSize = Math.min(cellH * (withNotes ? 0.4 : 0.48), cellW * 0.4);
  const noteSize = Math.min(cellH * 0.2, cellW * 0.17);

  const cells = [];
  for (let d = 1; d <= days; d++) {
    const pos = first + d - 1;
    const col = pos % 7;
    const row = Math.floor(pos / 7);
    const cx = x0 + col * cellW;
    const cy = gridY + headH + row * cellH;
    const red = col === 6 || holidays.has(key(month, d));
    const dayNotes = notes.get(d);
    const numY = withNotes ? cy + cellH * 0.08 : cy + (cellH - numSize) / 2;
    cells.push(
      <Group key={d}>
        <Text
          x={cx}
          y={numY}
          width={cellW}
          align="center"
          text={String(d)}
          fontFamily={BODY_FONT}
          fontStyle="bold"
          fontSize={numSize}
          fill={red ? style.accentColor : style.textColor}
          opacity={col === 5 && !red ? 0.75 : 1}
        />
        {dayNotes && (
          <Text
            x={cx + cellW * 0.04}
            y={numY + numSize * 1.05}
            width={cellW * 0.92}
            height={cy + cellH - (numY + numSize * 1.05)}
            align="center"
            text={dayNotes.join(' • ')}
            fontFamily={BODY_FONT}
            fontSize={noteSize}
            lineHeight={1}
            fill={holidays.has(key(month, d)) ? style.accentColor : style.textColor}
            ellipsis
            wrap="word"
          />
        )}
      </Group>,
    );
  }

  const lines = [];
  if (style.gridLines) {
    for (let r = 0; r <= rows; r++) {
      const y = gridY + headH + r * cellH;
      lines.push(<Line key={`r${r}`} points={[x0, y, x0 + w, y]} stroke={style.textColor} strokeWidth={0.2} opacity={0.25} />);
    }
    for (let c = 0; c <= 7; c++) {
      const x = x0 + c * cellW;
      lines.push(
        <Line key={`c${c}`} points={[x, gridY + headH, x, gridY + headH + rows * cellH]} stroke={style.textColor} strokeWidth={0.2} opacity={0.25} />,
      );
    }
  }

  return (
    <Group listening={false}>
      {style.calendarPanel && (
        <Rect
          x={rect.x}
          y={rect.y}
          width={rect.w}
          height={rect.h}
          fill="#ffffff"
          opacity={0.78}
          cornerRadius={Math.min(rect.w, rect.h) * 0.04}
        />
      )}
      <Text
        x={x0}
        y={y0 + (titleH - titleSize) / 2}
        width={w}
        align="center"
        text={title}
        fontFamily={titleFont.family}
        fontStyle={titleFont.weight}
        fontSize={titleSize}
        fill={style.textColor}
      />
      {WEEKDAYS.map((d, i) => (
        <Text
          key={d}
          x={x0 + i * cellW}
          y={gridY + (headH - headH * 0.6) / 2}
          width={cellW}
          align="center"
          text={d.toUpperCase()}
          fontFamily={BODY_FONT}
          fontStyle="bold"
          fontSize={Math.min(headH * 0.6, cellW * 0.3)}
          letterSpacing={headH * 0.04}
          fill={i === 6 ? style.accentColor : style.textColor}
          opacity={0.7}
        />
      ))}
      {lines}
      {cells}
    </Group>
  );
}

export function CoverTitle({ rect, project }: { rect: R; project: Project }) {
  const { style } = project;
  const font = FONTS[style.titleFont];
  const titleSize = Math.min(rect.h * 0.48, (rect.w / Math.max(8, project.coverTitle.length)) * 1.6);
  const subSize = titleSize * 0.5;
  const total = titleSize + (project.coverSubtitle ? subSize * 1.3 : 0);
  const top = rect.y + (rect.h - total) / 2;
  return (
    <Group listening={false}>
      {style.calendarPanel && (
        <Rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill="#fff" opacity={0.78} cornerRadius={rect.h * 0.12} />
      )}
      <Text
        x={rect.x}
        y={top}
        width={rect.w}
        align="center"
        text={project.coverTitle}
        fontFamily={font.family}
        fontStyle={font.weight}
        fontSize={titleSize}
        fill={style.textColor}
      />
      {project.coverSubtitle && (
        <Text
          x={rect.x}
          y={top + titleSize * 1.15}
          width={rect.w}
          align="center"
          text={project.coverSubtitle}
          fontFamily={BODY_FONT}
          fontStyle="bold"
          fontSize={subSize}
          letterSpacing={subSize * 0.15}
          fill={style.accentColor}
        />
      )}
    </Group>
  );
}
