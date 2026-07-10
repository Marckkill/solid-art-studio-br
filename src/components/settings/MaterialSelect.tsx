import { useAppStore } from '../../store/useAppStore';
import { FILAMENT_LIST, type BambuFilamentKey } from '../../constants/filaments';

export function MaterialSelect() {
  const material = useAppStore((s) => s.print.material);
  const apply = useAppStore((s) => s.applyFilamentPreset);
  return (
    <div className="field">
      <label>Filamento (Bambu)</label>
      <select
        className="select"
        value={material === 'CUSTOM' ? '' : material}
        onChange={(e) => apply(e.target.value as BambuFilamentKey)}
      >
        {material === 'CUSTOM' && <option value="">Personalizado</option>}
        {FILAMENT_LIST.map((f) => (
          <option key={f.key} value={f.key}>
            {f.label} · {f.densityGcm3} g/cm³
          </option>
        ))}
      </select>
    </div>
  );
}
