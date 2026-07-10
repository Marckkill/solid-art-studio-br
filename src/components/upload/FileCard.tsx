import type { EstimateResult } from '../../engine/estimator/types';
import { useAppStore } from '../../store/useAppStore';
import type { StlFile } from '../../types';
import { formatDims, formatMoney, fmt } from '../../utils/format';

const BADGE: Record<StlFile['status'], { cls: string; label: string }> = {
  ready: { cls: 'badge-ready', label: 'pronto' },
  parsing: { cls: 'badge-parsing', label: 'processando…' },
  queued: { cls: 'badge-queued', label: 'na fila' },
  error: { cls: 'badge-error', label: 'erro' },
};

interface Props {
  file: StlFile;
  result?: EstimateResult;
  selected: boolean;
  currency: string;
}

export function FileCard({ file, result, selected, currency }: Props) {
  const select = useAppStore((s) => s.select);
  const removeFile = useAppStore((s) => s.removeFile);
  const setQuantity = useAppStore((s) => s.setQuantity);
  const badge = BADGE[file.status];
  const m = file.metrics;

  return (
    <div className={`file-card${selected ? ' selected' : ''}`} onClick={() => select(file.id)}>
      <div className="row">
        <span className="name" title={file.name}>{file.name}</span>
        <span className={`badge ${badge.cls}`}>{badge.label}</span>
        <button
          className="btn btn-ghost btn-sm btn-danger"
          title="Remover"
          onClick={(e) => { e.stopPropagation(); removeFile(file.id); }}
        >✕</button>
      </div>

      {file.status === 'error' && <div className="warn-note">⚠ {file.error}</div>}

      {m && (
        <div className="meta">
          <span>{formatDims(m.boundingBox.sizeMm)}</span>
          <span>{fmt(m.volumeCm3, 2)} cm³</span>
          <span>{fmt(m.triangleCount, 0)} tri</span>
          {!m.volumeReliable && <span style={{ color: 'var(--warn)' }}>⚠ não estanque</span>}
          {file.support?.needsSupport && <span style={{ color: 'var(--overhang)' }}>◤ suportes</span>}
        </div>
      )}

      <div className="cost-line" onClick={(e) => e.stopPropagation()}>
        <span className="qty">
          <button onClick={() => setQuantity(file.id, file.quantity - 1)}>−</button>
          <span>{file.quantity}×</span>
          <button onClick={() => setQuantity(file.id, file.quantity + 1)}>+</button>
        </span>
        {result ? (
          <span>
            <b>{formatMoney(result.total * file.quantity, currency)}</b>
          </span>
        ) : (
          <span className="muted">—</span>
        )}
      </div>
    </div>
  );
}
