import { useAppStore } from '../../store/useAppStore';
import { useProjectEstimate } from '../../store/selectors';
import { formatDims, formatHourMin, formatMoney, fmt } from '../../utils/format';

export function SelectedStats() {
  const selectedId = useAppStore((s) => s.selectedId);
  const file = useAppStore((s) => (selectedId ? s.files[selectedId] : null));
  const currency = useAppStore((s) => s.currency);
  const proj = useProjectEstimate();

  if (!file || file.status !== 'ready' || !file.metrics) return null;
  const m = file.metrics;
  const row = proj.rows.find((r) => r.id === selectedId);
  const r = row?.result;

  return (
    <div className="selected-stats">
      <div className="stat">
        <div className="label">Volume</div>
        <div className="value">{fmt(m.volumeCm3, 2)} <small>cm³</small></div>
      </div>
      <div className="stat">
        <div className="label">Dimensões</div>
        <div className="value" style={{ fontSize: 13 }}>{formatDims(m.boundingBox.sizeMm)}</div>
      </div>
      {r && (
        <>
          <div className="stat">
            <div className="label">Peso peça</div>
            <div className="value">{fmt(r.partWeightG, 1)} <small>g</small></div>
          </div>
          <div className="stat">
            <div className="label">Peso suporte</div>
            <div className="value">{fmt(r.supportWeightG, 1)} <small>g</small></div>
          </div>
          <div className="stat">
            <div className="label">Tempo</div>
            <div className="value" style={{ fontSize: 15 }}>{formatHourMin(r.time)}</div>
          </div>
          <div className="stat">
            <div className="label">Custo (1×)</div>
            <div className="value">{formatMoney(r.total, currency)}</div>
          </div>
        </>
      )}
      {m.warnings.map((w, i) => (
        <div key={i} className="warn-note" style={{ flexBasis: '100%' }}>⚠ {w}</div>
      ))}
    </div>
  );
}
