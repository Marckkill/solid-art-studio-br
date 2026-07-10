interface Props {
  label: string;
  value: number;
  onChange: (v: number) => void;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  slider?: boolean;
  title?: string;
}

export function NumberField({ label, value, onChange, unit, min, max, step, slider, title }: Props) {
  const handle = (raw: string) => {
    const v = parseFloat(raw);
    if (!Number.isNaN(v)) onChange(v);
    else if (raw === '') onChange(min ?? 0);
  };
  return (
    <div className="field" title={title}>
      <label>{label}</label>
      <div className="field-row">
        <div className="input-wrap">
          <input
            className={unit ? 'input suffixed' : 'input'}
            type="number"
            value={Number.isFinite(value) ? value : ''}
            min={min}
            max={max}
            step={step ?? 'any'}
            onChange={(e) => handle(e.target.value)}
          />
          {unit && <span className="input-suffix">{unit}</span>}
        </div>
      </div>
      {slider && min !== undefined && max !== undefined && (
        <input
          type="range"
          min={min}
          max={max}
          step={step ?? 1}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          style={{ marginTop: 6 }}
        />
      )}
    </div>
  );
}
