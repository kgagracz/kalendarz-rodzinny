import { useRef } from 'react';
import { useStore } from '../../store';
import catalog from '../../stickers/catalog.json';
import { storeFile, useImage } from '../../lib/assets';
import { STICKER_MIME, addSticker } from '../Editor';

const url = (code: string) => `${import.meta.env.BASE_URL}stickers/${code}.svg`;

function Item({ src, pageIndex }: { src: string; pageIndex: number }) {
  // Własne naklejki leżą w IndexedDB – podgląd bierzemy z wczytanego obrazu.
  const own = useImage(src.startsWith('asset:') ? src : null);
  return (
    <button
      className="sticker"
      title="Kliknij lub przeciągnij na stronę"
      draggable
      onDragStart={(e) => e.dataTransfer.setData(STICKER_MIME, src)}
      onClick={() => addSticker(pageIndex, src)}
    >
      <img src={own ? own.src : src.startsWith('asset:') ? undefined : src} alt="" loading="lazy" />
    </button>
  );
}

export function StickerPanel() {
  const pageIndex = useStore((s) => s.pageIndex);
  const own = useStore((s) => s.project.customStickers);
  const update = useStore((s) => s.update);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="panel">
      <p className="muted">
        Kliknij naklejkę albo przeciągnij ją na stronę. Zaznaczoną możesz powiększać i obracać uchwytami, <kbd>Delete</kbd> usuwa.
      </p>
      {catalog.map((cat) => (
        <section key={cat.id}>
          <h3>{cat.name}</h3>
          <div className="stickers">
            {cat.items.map((code) => (
              <Item key={code} src={url(code)} pageIndex={pageIndex} />
            ))}
          </div>
        </section>
      ))}
      <section>
        <h3>Własne naklejki</h3>
        <button className="wide" onClick={() => fileRef.current?.click()}>
          Wgraj PNG / SVG…
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/svg+xml,image/webp"
          multiple
          hidden
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = '';
            const refs = await Promise.all(files.map((f) => storeFile(f, { keepOriginal: true })));
            update((p) => void p.customStickers.push(...refs));
          }}
        />
        {own.length > 0 && (
          <div className="stickers">
            {own.map((r) => (
              <Item key={r} src={r} pageIndex={pageIndex} />
            ))}
          </div>
        )}
        <p className="muted">Najlepiej PNG z przezroczystym tłem.</p>
      </section>
      <p className="credits">
        Naklejki: <a href="https://github.com/jdecked/twemoji" target="_blank" rel="noreferrer">Twemoji</a> © Twitter / X i współautorzy, licencja{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC-BY 4.0</a>.
      </p>
    </div>
  );
}

