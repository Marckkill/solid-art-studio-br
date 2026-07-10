import { useAppStore } from '../../store/useAppStore';
import { useProjectEstimate } from '../../store/selectors';
import { formatHourMin, formatMoney, fmt } from '../../utils/format';

export function ResultsTable() {
  const proj = useProjectEstimate();
  const currency = useAppStore((s) => s.currency);
  const selectedId = useAppStore((s) => s.selectedId);
  const select = useAppStore((s) => s.select);
  const money = (v: number) => formatMoney(v, currency);

  const ready = proj.rows.filter((r) => r.ready && r.result);
  if (ready.length === 0) {
    return <div className="empty-hint">Os custos aparecem aqui quando os modelos terminam de processar.</div>;
  }

  return (
    <div className="table-scroll">
      <table className="costs">
        <thead>
          <tr>
            <th>Peça</th>
            <th>Qtd</th>
            <th>Tempo</th>
            <th>Peso (g)</th>
            <th>Material</th>
            <th>Energia</th>
            <th>Máquina</th>
            <th>Margem</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {proj.rows.map((row) => {
            const r = row.result;
            if (!row.ready || !r) {
              return (
                <tr key={row.id} className="muted">
                  <td>{row.name}</td>
                  <td>{row.quantity}×</td>
                  <td colSpan={7}>{row.status === 'error' ? 'erro' : 'processando…'}</td>
                </tr>
              );
            }
            const q = row.quantity;
            return (
              <tr key={row.id} className={row.id === selectedId ? 'sel' : ''} onClick={() => select(row.id)}>
                <td>{row.name}</td>
                <td>{q}×</td>
                <td>{formatHourMin({ hours: Math.floor((r.timeS * q) / 3600), minutes: Math.round(((r.timeS * q) % 3600) / 60) })}</td>
                <td>{fmt(r.totalWeightG * q, 1)}</td>
                <td>{money(r.materialCost * q)}</td>
                <td>{money(r.energyCost * q)}</td>
                <td>{money(r.machineCost * q)}</td>
                <td>{money(r.marginAmount * q)}</td>
                <td><b>{money(r.total * q)}</b></td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td>Projeto</td>
            <td />
            <td>{formatHourMin(proj.totalTime)}</td>
            <td>{fmt(proj.totalWeightG, 1)}</td>
            <td>{money(proj.materialCost)}</td>
            <td>{money(proj.energyCost)}</td>
            <td>{money(proj.machineCost)}</td>
            <td>{money(proj.marginAmount)}</td>
            <td className="pos">{money(proj.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
