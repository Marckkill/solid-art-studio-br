import { useAppStore } from '../../store/useAppStore';
import { NumberField } from './NumberField';

export function PerPartOverrides() {
  const selectedId = useAppStore((s) => s.selectedId);
  const file = useAppStore((s) => (selectedId ? s.files[selectedId] : null));
  const global = useAppStore((s) => s.print);
  const setOverride = useAppStore((s) => s.setOverride);
  const resetOverride = useAppStore((s) => s.resetOverride);

  if (!selectedId || !file || file.status !== 'ready') return null;

  const ov = file.overrides;
  const eff = { ...global, ...ov };
  const hasOverrides = Object.keys(ov).length > 0;
  const set = (patch: Partial<typeof global>) => setOverride(selectedId, patch);

  return (
    <div className="panel">
      <div className="panel-title">
        Overrides desta peça
        {hasOverrides && (
          <>
            <span className="spacer" style={{ flex: 1 }} />
            <button className="btn btn-ghost btn-sm" onClick={() => resetOverride(selectedId)}>
              Restaurar globais
            </button>
          </>
        )}
      </div>
      <div className="grid-2">
        <NumberField label="Infill" unit="%" min={0} max={100} step={1} value={eff.infillPct}
          onChange={(v) => set({ infillPct: v })} />
        <NumberField label="Paredes" unit="x" min={0} step={1} value={eff.walls}
          onChange={(v) => set({ walls: Math.round(v) })} />
      </div>
      <div className="field">
        <label>Suportes</label>
        <div className="seg">
          {(['auto', 'on', 'off'] as const).map((mode) => (
            <button key={mode} className={eff.supportsEnabled === mode ? 'active' : ''}
              onClick={() => set({ supportsEnabled: mode })}>
              {mode === 'auto' ? 'Auto' : mode === 'on' ? 'Sempre' : 'Nunca'}
            </button>
          ))}
        </div>
      </div>
      <NumberField label={`Ângulo de overhang (${90 - eff.overhangAngleDeg}° da horizontal)`}
        unit="°" min={0} max={90} step={1} value={eff.overhangAngleDeg}
        onChange={(v) => set({ overhangAngleDeg: v })} />
      {hasOverrides && (
        <div className="warn-note" style={{ color: 'var(--text-faint)' }}>
          Esta peça usa configurações próprias (o preço/kg e a energia continuam globais).
        </div>
      )}
    </div>
  );
}
