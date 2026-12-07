import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type Konva from 'konva';
import { useStore } from '../store';
import { PageView } from './PageView';
import { preloadPage } from '../lib/export';
import { mmToPx, pageSizeMm } from '../lib/formats';
import { loadFonts } from '../lib/fonts';

export interface ExportHandle {
  render(pageIndex: number): Promise<HTMLCanvasElement>;
}

const SCALE = 2; // px na mm na ukrytej scenie; docelową rozdzielczość daje pixelRatio
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** Ukryta scena, na której rysujemy strony do eksportu w pełnej rozdzielczości. */
export const ExportHost = forwardRef<ExportHandle>(function ExportHost(_, ref) {
  const [pageIndex, setPageIndex] = useState<number | null>(null);
  const stageRef = useRef<Konva.Stage>(null);

  useEffect(() => {
    if (pageIndex === null) return;
    // Po eksporcie zwalniamy pamięć po ukrytej scenie.
    const t = setTimeout(() => setPageIndex(null), 2000);
    return () => clearTimeout(t);
  }, [pageIndex]);

  useImperativeHandle(ref, () => ({
    async render(i) {
      const project = useStore.getState().project;
      await Promise.all([preloadPage(project, i), loadFonts()]);
      flushSync(() => setPageIndex(i));
      await nextFrame();
      const stage = stageRef.current;
      if (!stage) throw new Error('Scena eksportu nie jest gotowa');
      const { w } = pageSizeMm(project.formatId, project.customW, project.customH);
      const pixelRatio = mmToPx(w, project.dpi) / (w * SCALE);
      return stage.toCanvas({ pixelRatio });
    },
  }));

  if (pageIndex === null) return null;
  return (
    <div style={{ position: 'fixed', left: -100000, top: 0, pointerEvents: 'none' }} aria-hidden>
      <PageView key={pageIndex} pageIndex={pageIndex} scale={SCALE} exporting stageRef={stageRef} />
    </div>
  );
});
