import { useAssetUrl } from '../lib/assets';
import { POOL_MIME } from './Editor';

interface Props {
  photoRef: string;
  uses: number;
  title?: string;
  active?: boolean;
  onClick(): void;
  onRemove?(): void;
}

/** Miniatura zdjęcia z puli; można ją kliknąć albo przeciągnąć na pole na stronie. */
export function PoolThumb({ photoRef, uses, title, active, onClick, onRemove }: Props) {
  const url = useAssetUrl(photoRef);
  return (
    <div className={`pool-item ${active ? 'active' : ''} ${uses ? 'used' : ''}`} title={title}>
      <button
        className="pool-thumb"
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(POOL_MIME, photoRef);
          e.dataTransfer.effectAllowed = 'copy';
        }}
        onClick={onClick}
      >
        {url && <img src={url} alt="" loading="lazy" decoding="async" />}
      </button>
      {uses > 0 && <span className="pool-badge">{uses > 1 ? `✓${uses}` : '✓'}</span>}
      {onRemove && (
        <button className="pool-remove" title="Usuń z puli" onClick={onRemove}>
          ×
        </button>
      )}
    </div>
  );
}
