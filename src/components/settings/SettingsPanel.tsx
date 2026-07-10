import { useAppStore } from '../../store/useAppStore';
import { NumberField } from './NumberField';
import { PrinterSelect } from './PrinterSelect';
import { QualitySelect } from './QualitySelect';
import { MaterialSelect } from './MaterialSelect';

const CURRENCIES = ['USD', 'BRL', 'EUR', 'GBP'];

export function SettingsPanel() {
  const print = useAppStore((s) => s.print);
  const cost = useAppStore((s) => s.cost);
  const currency = useAppStore((s) => s.currency);
  const setPrint = useAppStore((s) => s.setPrint);
  const setCost = useAppStore((s) => s.setCost);
  const setCurrency = useAppStore((s) => s.setCurrency);

  return (
    <div className="panel">
      <div className="panel-title">Configurações do projeto</div>

      <PrinterSelect />
      <QualitySelect />
      <MaterialSelect />

      <div className="grid-2">
        <NumberField label="Densidade" unit="g/cm³" step={0.01} min={0.1} value={print.densityGcm3}
          onChange={(v) => setPrint({ densityGcm3: v, material: 'CUSTOM' })} />
        <NumberField label="Paredes" unit="x" step={1} min={0} value={print.walls}
          onChange={(v) => setPrint({ walls: Math.round(v) })} />
      </div>
      <NumberField label="Preenchimento (infill)" unit="%" min={0} max={100} step={1} slider
        value={print.infillPct} onChange={(v) => setPrint({ infillPct: v })} />
      <div className="grid-2">
        <NumberField label="Altura de camada" unit="mm" step={0.02} min={0.04} value={print.layerHeightMm}
          onChange={(v) => setPrint({ layerHeightMm: v })} />
        <NumberField label="Largura de linha" unit="mm" step={0.01} min={0.1} value={print.wallLineWidthMm}
          onChange={(v) => setPrint({ wallLineWidthMm: v })} />
      </div>

      <div className="subhead">Tempo (estimativa — calibre contra seu slicer)</div>
      <div className="grid-2">
        <NumberField label="Vel. parede" unit="mm/s" step={1} min={1} value={print.wallSpeedMms}
          title="Velocidade EFETIVA média de parede (bem abaixo do nominal por causa da aceleração). Domina peças detalhadas."
          onChange={(v) => setPrint({ wallSpeedMms: v })} />
        <NumberField label="Vel. infill" unit="mm/s" step={5} min={1} value={print.infillSpeedMms}
          title="Velocidade efetiva de infill/sólido." onChange={(v) => setPrint({ infillSpeedMms: v })} />
      </div>
      <div className="grid-2">
        <NumberField label="Tempo por camada" unit="s" step={0.5} min={0} value={print.perLayerSeconds}
          title="Overhead por camada (troca de features, tempo mínimo de resfriamento)." onChange={(v) => setPrint({ perLayerSeconds: v })} />
        <NumberField label="Calibração" unit="×" step={0.05} min={0.1} value={print.overheadFactor}
          title="Multiplicador final: ajuste para bater com o tempo do seu slicer." onChange={(v) => setPrint({ overheadFactor: v })} />
      </div>

      <div className="subhead">Suportes</div>
      <div className="field">
        <label>Gerar suportes</label>
        <div className="seg">
          {(['auto', 'on', 'off'] as const).map((mode) => (
            <button key={mode} className={print.supportsEnabled === mode ? 'active' : ''}
              onClick={() => setPrint({ supportsEnabled: mode })}>
              {mode === 'auto' ? 'Auto' : mode === 'on' ? 'Sempre' : 'Nunca'}
            </button>
          ))}
        </div>
      </div>
      <NumberField label={`Ângulo de overhang (da vertical) — ${90 - print.overhangAngleDeg}° da horizontal`}
        unit="°" min={0} max={90} step={1} slider value={print.overhangAngleDeg}
        title="60° da vertical = 30° da horizontal (padrão Bambu Studio)."
        onChange={(v) => setPrint({ overhangAngleDeg: v })} />
      <div className="field">
        <label>Modo de projeção</label>
        <div className="seg">
          {(['surface', 'base'] as const).map((mode) => (
            <button key={mode} className={print.projectMode === mode ? 'active' : ''}
              onClick={() => setPrint({ projectMode: mode })}>
              {mode === 'surface' ? 'Superfície (preciso)' : 'Base (rápido)'}
            </button>
          ))}
        </div>
      </div>
      <NumberField label="Densidade do suporte" unit="%" min={0} max={100} step={1} slider
        value={print.supportDensityPct} onChange={(v) => setPrint({ supportDensityPct: v })} />

      <div className="subhead">Custos</div>
      <div className="field">
        <label>Moeda</label>
        <select className="select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="grid-2">
        <NumberField label="Preço do filamento" unit="/kg" step={0.5} min={0} value={cost.filamentPricePerKg}
          onChange={(v) => setCost({ filamentPricePerKg: v })} />
        <NumberField label="Potência" unit="W" step={5} min={0} value={cost.powerDrawW}
          onChange={(v) => setCost({ powerDrawW: v })} />
      </div>
      <div className="grid-2">
        <NumberField label="Tarifa de energia" unit="/kWh" step={0.01} min={0} value={cost.energyTariffPerKwh}
          onChange={(v) => setCost({ energyTariffPerKwh: v })} />
        <NumberField label="Custo de máquina" unit="/h" step={0.1} min={0} value={cost.machineCostPerHour}
          onChange={(v) => setCost({ machineCostPerHour: v })} />
      </div>
      <NumberField label="Margem de lucro" unit="%" min={0} max={300} step={1} slider
        value={cost.marginPct} onChange={(v) => setCost({ marginPct: v })} />
    </div>
  );
}
