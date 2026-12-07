import { Group, Image as KImage, Rect, Text } from 'react-konva';
import type Konva from 'konva';
import { useImage } from '../lib/assets';
import { frameInsets, type SlotBox } from '../lib/layout';
import type { SlotFill, Style } from '../store';
import { BODY_FONT } from '../lib/fonts';

interface Props {
  index: number;
  box: SlotBox;
  fill: SlotFill | null;
  style: Style;
  selected: boolean;
  exporting: boolean;
  onSelect(): void;
  onPick(): void;
  onChange(fill: SlotFill): void;
}

export function PhotoSlot({ index, box, fill, style, selected, exporting, onSelect, onPick, onChange }: Props) {
  const img = useImage(fill?.ref);
  if (exporting && !img) return null;

  const ins = frameInsets(style.frame, box);
  const iw = box.w - ins.left - ins.right;
  const ih = box.h - ins.top - ins.bottom;
  const hasFrame = style.frame !== 'none';
  const innerRadius = hasFrame ? style.radius * 0.4 : style.radius;

  let geo = null as null | { x: number; y: number; w: number; h: number; exX: number; exY: number };
  if (img && fill) {
    const sc = Math.max(iw / img.width, ih / img.height) * fill.zoom;
    const w = img.width * sc;
    const h = img.height * sc;
    const exX = w - iw;
    const exY = h - ih;
    geo = { w, h, exX, exY, x: ins.left - (exX * (1 + fill.ox)) / 2, y: ins.top - (exY * (1 + fill.oy)) / 2 };
  }

  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

  const onDragMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    if (!geo) return;
    const n = e.target;
    n.x(clamp(n.x(), ins.left - geo.exX, ins.left));
    n.y(clamp(n.y(), ins.top - geo.exY, ins.top));
  };
  const onDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    if (!geo || !fill) return;
    const n = e.target;
    const ox = geo.exX > 0 ? (-2 * (n.x() - ins.left)) / geo.exX - 1 : 0;
    const oy = geo.exY > 0 ? (-2 * (n.y() - ins.top)) / geo.exY - 1 : 0;
    onChange({ ...fill, ox: clamp(ox, -1, 1), oy: clamp(oy, -1, 1) });
  };
  const onWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    if (!fill || exporting) return;
    e.evt.preventDefault();
    const zoom = clamp(fill.zoom * (e.evt.deltaY < 0 ? 1.06 : 1 / 1.06), 1, 5);
    onChange({ ...fill, zoom });
  };

  return (
    <Group
      name="slot"
      id={`slot-${index}`}
      x={box.x + box.w / 2}
      y={box.y + box.h / 2}
      offsetX={box.w / 2}
      offsetY={box.h / 2}
      rotation={box.rotation}
      onMouseDown={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
      onTap={onSelect}
      onDblClick={onPick}
      onDblTap={onPick}
    >
      {(hasFrame || (style.shadow && img)) && (
        <Rect
          width={box.w}
          height={box.h}
          fill="#ffffff"
          cornerRadius={style.radius}
          shadowEnabled={style.shadow}
          shadowColor="#000"
          shadowOpacity={0.22}
          shadowBlur={Math.min(box.w, box.h) * 0.04}
          shadowOffsetY={Math.min(box.w, box.h) * 0.012}
        />
      )}
      <Group
        clipFunc={(ctx) => {
          ctx.beginPath();
          ctx.roundRect(ins.left, ins.top, iw, ih, Math.min(innerRadius, iw / 2, ih / 2));
          ctx.closePath();
        }}
      >
        {img && geo ? (
          <KImage
            image={img}
            x={geo.x}
            y={geo.y}
            width={geo.w}
            height={geo.h}
            draggable={!exporting}
            onDragStart={onSelect}
            onDragMove={onDragMove}
            onDragEnd={onDragEnd}
            onWheel={onWheel}
          />
        ) : (
          <Group onClick={onPick} onTap={onPick}>
            <Rect
              x={ins.left}
              y={ins.top}
              width={iw}
              height={ih}
              fill="rgba(255,255,255,0.55)"
              stroke="#9aa3c0"
              strokeWidth={0.5}
              dash={[3, 2]}
            />
            <Text
              x={ins.left}
              y={ins.top}
              width={iw}
              height={ih}
              align="center"
              verticalAlign="middle"
              text={`+\nZdjęcie ${index + 1}`}
              fontFamily={BODY_FONT}
              fontSize={Math.max(3, Math.min(iw, ih) * 0.1)}
              fill="#6b7393"
              lineHeight={1.3}
            />
          </Group>
        )}
      </Group>
      {selected && !exporting && (
        <Rect width={box.w} height={box.h} stroke="#4f7cff" strokeWidth={0.8} cornerRadius={style.radius} listening={false} />
      )}
    </Group>
  );
}
