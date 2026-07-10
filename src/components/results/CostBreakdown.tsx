import { useAppStore } from '../../store/useAppStore';
import { useProjectEstimate } from '../../store/selectors';
import { formatMoney } from '../../utils/format';

const PARTS = [
  { key: 'material', label: 'Material', color: '#14b8a6' },
  { key: 'energy', label: 'Energia', color: '#f59e0b' },
  { key: 'machine', label: 'Máquina', color: '#6366f1' },
  { key: 'margin', label: 'Margem', color: '#ec4899' },
] as const;

export function CostBreakdown() {
  const proj = useProjectEstimate();
  const currency = useAppStore((s) => s.currency);
  const values: Record<string, number> = {
    material: proj.materialCost,
    energy: proj.energyCost,
    machine: proj.machineCost,
    margin: proj.marginAmount,
  };
  const total = proj.total || 1;

  return (
    <div>
      <div className="bar">
        {PARTS.map((p) => {
          const pct = (values[p.key] / total) * 100;
          if (pct <= 0) return null;
          return <span key={p.key} style={{ width: `${pct}%`, background: p.color }} title={`${p.label}: ${pct.toFixed(1)}%`} />;
        })}
      </div>
      <div className="bar-legend">
        {PARTS.map((p) => (
          <span key={p.key} className="k">
            <span className="sw" style={{ background: p.color }} /> {p.label} · {formatMoney(values[p.key], currency)}
          </span>
        ))}
      </div>
    </div>
  );
}
