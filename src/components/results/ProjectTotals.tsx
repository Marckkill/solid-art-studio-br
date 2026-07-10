import { useAppStore } from '../../store/useAppStore';
import { useProjectEstimate } from '../../store/selectors';
import { formatHourMin, formatMoney, fmt } from '../../utils/format';
import { CostBreakdown } from './CostBreakdown';

export function ProjectTotals() {
  const proj = useProjectEstimate();
  const currency = useAppStore((s) => s.currency);
  if (proj.readyCount === 0) return null;
  const money = (v: number) => formatMoney(v, currency);

  return (
    <div>
      <div className="totals">
        <div className="total-card">
          <div className="label">Tempo total</div>
          <div className="value">{formatHourMin(proj.totalTime)}</div>
        </div>
        <div className="total-card">
          <div className="label">Peso total</div>
          <div className="value">{fmt(proj.totalWeightG, 0)} g</div>
        </div>
        <div className="total-card">
          <div className="label">Energia</div>
          <div className="value">{fmt(proj.totalEnergyKwh, 2)} kWh</div>
        </div>
        <div className="total-card">
          <div className="label">Subtotal</div>
          <div className="value">{money(proj.subtotal)}</div>
        </div>
        <div className="total-card">
          <div className="label">Margem ({fmt(proj.marginPct, 0)}%)</div>
          <div className="value">{money(proj.marginAmount)}</div>
        </div>
        <div className="total-card grand">
          <div className="label">Total do projeto</div>
          <div className="value">{money(proj.total)}</div>
        </div>
      </div>
      <div style={{ padding: '0 16px 14px' }}>
        <CostBreakdown />
      </div>
    </div>
  );
}
