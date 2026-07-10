import { useAppStore } from '../../store/useAppStore';
import { useProjectEstimate } from '../../store/selectors';
import { FileCard } from './FileCard';

export function FileList() {
  const order = useAppStore((s) => s.order);
  const files = useAppStore((s) => s.files);
  const selectedId = useAppStore((s) => s.selectedId);
  const currency = useAppStore((s) => s.currency);
  const clearAll = useAppStore((s) => s.clearAll);
  const proj = useProjectEstimate();

  if (order.length === 0) {
    return <div className="empty-hint">Nenhum modelo carregado ainda.</div>;
  }

  const resultById = new Map(proj.rows.map((r) => [r.id, r.result]));

  return (
    <>
      <div className="panel-title">
        Modelos <span className="count">({order.length})</span>
        <span className="spacer" style={{ flex: 1 }} />
        <button className="btn btn-ghost btn-sm" onClick={clearAll}>Limpar</button>
      </div>
      {order.map((id) => {
        const file = files[id];
        if (!file) return null;
        return (
          <FileCard
            key={id}
            file={file}
            result={resultById.get(id)}
            selected={selectedId === id}
            currency={currency}
          />
        );
      })}
    </>
  );
}
