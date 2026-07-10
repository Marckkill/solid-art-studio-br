import { useAppStore } from '../../store/useAppStore';
import { PRINTER_LIST, type BambuPrinterKey } from '../../constants/printers';

export function PrinterSelect() {
  const printer = useAppStore((s) => s.print.printer);
  const apply = useAppStore((s) => s.applyPrinterPreset);
  return (
    <div className="field">
      <label>Impressora</label>
      <select className="select" value={printer} onChange={(e) => apply(e.target.value as BambuPrinterKey)}>
        {PRINTER_LIST.map((p) => (
          <option key={p.key} value={p.key}>
            {p.label} · {p.powerW} W
          </option>
        ))}
      </select>
    </div>
  );
}
