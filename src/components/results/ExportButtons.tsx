import { useAppStore } from '../../store/useAppStore';
import { useProjectEstimate, type ProjectComputed } from '../../store/selectors';
import { formatHourMin } from '../../utils/format';

const HEAD = ['Peça', 'Qtd', 'Tempo', 'Peso (g)', 'Material', 'Energia', 'Máquina', 'Margem', 'Total'];

function buildRows(proj: ProjectComputed): string[][] {
  const rows: string[][] = [];
  for (const row of proj.rows) {
    if (!row.ready || !row.result) continue;
    const r = row.result;
    const q = row.quantity;
    rows.push([
      row.name,
      `${q}`,
      formatHourMin({ hours: Math.floor((r.timeS * q) / 3600), minutes: Math.round(((r.timeS * q) % 3600) / 60) }),
      (r.totalWeightG * q).toFixed(1),
      (r.materialCost * q).toFixed(2),
      (r.energyCost * q).toFixed(2),
      (r.machineCost * q).toFixed(2),
      (r.marginAmount * q).toFixed(2),
      (r.total * q).toFixed(2),
    ]);
  }
  rows.push([
    'PROJETO',
    '',
    formatHourMin(proj.totalTime),
    proj.totalWeightG.toFixed(1),
    proj.materialCost.toFixed(2),
    proj.energyCost.toFixed(2),
    proj.machineCost.toFixed(2),
    proj.marginAmount.toFixed(2),
    proj.total.toFixed(2),
  ]);
  return rows;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportButtons() {
  const proj = useProjectEstimate();
  const currency = useAppStore((s) => s.currency);
  const disabled = proj.readyCount === 0;

  const exportCsv = async () => {
    const { default: Papa } = await import('papaparse');
    const csv = Papa.unparse({ fields: HEAD.map((h) => (['Material', 'Energia', 'Máquina', 'Margem', 'Total'].includes(h) ? `${h} (${currency})` : h)), data: buildRows(proj) });
    download(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8;' }), 'orcamento-3d.csv');
  };

  const exportPdf = async () => {
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(15);
    doc.text('Orçamento — Impressão 3D FDM', 14, 16);
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(`Moeda: ${currency}  ·  Total do projeto: ${proj.total.toFixed(2)} ${currency}`, 14, 22);
    autoTable(doc, {
      head: [HEAD],
      body: buildRows(proj),
      startY: 27,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [13, 148, 136] },
      footStyles: { fillColor: [30, 34, 43] },
      didParseCell: (data) => {
        if (data.row.index === buildRows(proj).length - 1) {
          data.cell.styles.fontStyle = 'bold';
        }
      },
    });
    doc.save('orcamento-3d.pdf');
  };

  return (
    <>
      <button className="btn btn-sm" onClick={exportCsv} disabled={disabled}>⬇ CSV</button>
      <button className="btn btn-sm" onClick={exportPdf} disabled={disabled}>⬇ PDF</button>
    </>
  );
}
