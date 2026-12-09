import { useEffect, useRef, type RefObject } from 'react';
import { Image as KImage, Layer, Rect, Shape, Stage, Transformer } from 'react-konva';
import type Konva from 'konva';
import { useStore, type BackgroundRef, type SlotFill, type Sticker } from '../store';
import { computeLayout } from '../lib/layout';
import { drawBackground, getBackground } from '../lib/backgrounds';
import { useImage } from '../lib/assets';
import { pageMonth } from '../lib/calendar';
import { PhotoSlot } from './PhotoSlot';
import { CalendarBlock, CoverTitle } from './CalendarBlock';

// Na ekranach dotykowych uchwyty transformera muszą być większe, żeby dało się w nie trafić palcem.
const COARSE = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

interface Props {
  pageIndex: number;
  scale: number; // px na mm
  exporting?: boolean;
  stageRef?: RefObject<Konva.Stage | null>;
  onPickSlot?(index: number): void;
}

export function PageView({ pageIndex, scale, exporting = false, stageRef, onPickSlot }: Props) {
  const project = useStore((s) => s.project);
  const selection = useStore((s) => s.selection);
  const select = useStore((s) => s.select);
  const updatePage = useStore((s) => s.updatePage);
  const page = project.pages[pageIndex];
  const layout = computeLayout(project, pageIndex);
  const trRef = useRef<Konva.Transformer>(null);
  const layerRef = useRef<Konva.Layer>(null);
  const pinchDist = useRef<number | null>(null);

  const selectedSticker = !exporting && selection?.type === 'sticker' ? selection.id : null;

  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    const node = selectedSticker ? layerRef.current?.findOne(`#st-${selectedSticker}`) : null;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selectedSticker, page.stickers]);

  const setSlot = (i: number, fill: SlotFill) =>
    updatePage(pageIndex, (p) => {
      p.slots[i] = fill;
    });

  const setSticker = (id: string, patch: Partial<Sticker>) =>
    updatePage(pageIndex, (p) => {
      const s = p.stickers.find((x) => x.id === id);
      if (s) Object.assign(s, patch);
    });

  const { year, month } = pageMonth(project.year, project.startMonth, pageIndex);

  return (
    <Stage
      ref={stageRef}
      width={layout.w * scale}
      height={layout.h * scale}
      scaleX={scale}
      scaleY={scale}
      onMouseDown={(e) => {
        if (e.target === e.target.getStage()) select(null);
      }}
      onTouchStart={(e) => {
        if (e.target === e.target.getStage()) select(null);
      }}
      onTouchMove={(e) => {
        // Szczypanie dwoma palcami przybliża zaznaczone zdjęcie (odpowiednik kółka myszy).
        const t = e.evt.touches;
        if (exporting || t.length !== 2) {
          pinchDist.current = null;
          return;
        }
        const sel = useStore.getState().selection;
        if (sel?.type !== 'slot') return;
        const fill = useStore.getState().project.pages[pageIndex].slots[sel.index];
        if (!fill) return;
        e.evt.preventDefault();
        e.target.getStage()?.find('Image').forEach((n) => n.isDragging() && n.stopDrag());
        const d = Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
        const prev = pinchDist.current;
        pinchDist.current = d;
        if (!prev) return;
        const zoom = Math.min(5, Math.max(1, (fill.zoom * d) / prev));
        setSlot(sel.index, { ...useStore.getState().project.pages[pageIndex].slots[sel.index]!, zoom });
      }}
      onTouchEnd={() => {
        pinchDist.current = null;
      }}
    >
      <Layer ref={layerRef}>
        <Background bg={page.background} w={layout.w} h={layout.h} />
        {layout.slots.map((box, i) => (
          <PhotoSlot
            key={i}
            index={i}
            box={box}
            fill={page.slots[i] ?? null}
            style={project.style}
            selected={!exporting && selection?.type === 'slot' && selection.index === i}
            exporting={exporting}
            onSelect={() => select({ type: 'slot', index: i })}
            onPick={() => onPickSlot?.(i)}
            onChange={(f) => setSlot(i, f)}
          />
        ))}
        {layout.calendar && <CalendarBlock rect={layout.calendar} year={year} month={month} project={project} />}
        {layout.title && <CoverTitle rect={layout.title} project={project} />}
        {page.stickers.map((s) => (
          <StickerNode
            key={s.id}
            sticker={s}
            pageW={layout.w}
            pageH={layout.h}
            exporting={exporting}
            onSelect={() => select({ type: 'sticker', id: s.id })}
            onChange={(patch) => setSticker(s.id, patch)}
          />
        ))}
        {!exporting && (
          <Transformer
            ref={trRef}
            keepRatio
            enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
            rotationSnaps={[0, 90, 180, 270]}
            anchorSize={COARSE ? 16 : 9}
            borderStroke="#4f7cff"
            anchorStroke="#4f7cff"
            ignoreStroke
            boundBoxFunc={(oldBox, newBox) => (newBox.width < 8 || newBox.height < 8 ? oldBox : newBox)}
          />
        )}
      </Layer>
    </Stage>
  );
}

function Background({ bg, w, h }: { bg: BackgroundRef; w: number; h: number }) {
  const img = useImage(bg.kind === 'image' ? bg.ref : null);
  if (bg.kind === 'image') {
    if (!img) return <Rect width={w} height={h} fill="#fbf7f0" listening={false} />;
    const sc = Math.max(w / img.width, h / img.height);
    const iw = img.width * sc;
    const ih = img.height * sc;
    return <KImage image={img} x={(w - iw) / 2} y={(h - ih) / 2} width={iw} height={ih} listening={false} />;
  }
  const preset = getBackground(bg.id);
  return (
    <Shape
      listening={false}
      perfectDrawEnabled={false}
      sceneFunc={(ctx) => {
        const c = ctx._context;
        c.save();
        c.beginPath();
        c.rect(0, 0, w, h);
        c.clip();
        drawBackground(c, preset, w, h);
        c.restore();
      }}
    />
  );
}

interface StickerProps {
  sticker: Sticker;
  pageW: number;
  pageH: number;
  exporting: boolean;
  onSelect(): void;
  onChange(patch: Partial<Sticker>): void;
}

function StickerNode({ sticker, pageW, pageH, exporting, onSelect, onChange }: StickerProps) {
  const img = useImage(sticker.src);
  if (!img) return null;
  const w = sticker.size * pageW;
  const h = w * sticker.aspect;
  return (
    <KImage
      id={`st-${sticker.id}`}
      image={img}
      x={sticker.x * pageW}
      y={sticker.y * pageH}
      width={w}
      height={h}
      offsetX={w / 2}
      offsetY={h / 2}
      rotation={sticker.rotation}
      draggable={!exporting}
      listening={!exporting}
      onMouseDown={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
      onTap={onSelect}
      onDragStart={onSelect}
      onDragEnd={(e) => onChange({ x: e.target.x() / pageW, y: e.target.y() / pageH })}
      onTransformEnd={(e) => {
        const n = e.target;
        const size = (w * Math.abs(n.scaleX())) / pageW;
        n.scaleX(1);
        n.scaleY(1);
        onChange({ size, rotation: n.rotation(), x: n.x() / pageW, y: n.y() / pageH });
      }}
    />
  );
}
