import { useAppStore } from '../../store/useAppStore';
import { QUALITY_LIST, type BambuQualityKey } from '../../constants/qualityPresets';

export function QualitySelect() {
  const quality = useAppStore((s) => s.print.quality);
  const apply = useAppStore((s) => s.applyQualityPreset);
  return (
    <div className="field">
      <label>Qualidade (Bambu Studio)</label>
      <select className="select" value={quality} onChange={(e) => apply(e.target.value as BambuQualityKey)}>
        {QUALITY_LIST.map((q) => (
          <option key={q.key} value={q.key}>
            {q.label}
          </option>
        ))}
      </select>
    </div>
  );
}
