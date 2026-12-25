import { chartShapes } from './chartShapes';
import { birthLines, details, rows, HEADINGS } from './summary';

// The built-in PDF fonts cover Latin-1 only.
const safe = (s) => String(s).replace(/′/g, "'").replace(/″/g, '"').replace(/—/g, '-')
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\xff]/g, '?');

export async function downloadPdf(k, style) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const write = (t, x, y, size = 11, bold = false, align = 'left') => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size);
    doc.text(safe(t), x, y, { align, baseline: 'middle' });
  };
  write('DiaAstro · Janam Kundli', 14, 16, 18, true);
  write('diaastro.in · Astrologer Ruchi Bhardwaj', 14, 24);
  birthLines(k).forEach(([a, b], i) => { write(a, 14, 34 + i * 6.5, 11, true); write(b, 55, 34 + i * 6.5); });

  const size = 120; const left = 45; const top = 90; const s = size / 400;
  write(`Lagna chart (D1, ${style === 'south' ? 'South' : 'North'} Indian)`, 105, 87, 12, true, 'center');
  const retro = k.planets.filter((p) => p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu').map((p) => p.name);
  const { lines, texts } = chartShapes(style, k.vargas.d1, retro);
  doc.setDrawColor(150, 120, 40);
  lines.forEach(([a, b, c, d]) => doc.line(left + a * s, top + b * s, left + c * s, top + d * s));
  texts.forEach((t) => write(t.t, left + t.x * s, top + t.y * s, t.size * s * 2.83, t.bold, 'center'));

  doc.addPage();
  write('Planetary positions', 14, 16, 14, true);
  const x = [14, 36, 63, 90, 128, 140, 154];
  HEADINGS.forEach((h, i) => write(h, x[i], 26, 10, true));
  rows(k).forEach((r, n) => r.forEach((c, i) => write(c, x[i], 34 + n * 7, 9)));
  write('Astrological details', 14, 116, 14, true);
  details(k).forEach(([a, b], i) => { write(a, 14, 126 + i * 7, 11, true); write(b, 70, 126 + i * 7); });
  write(k.meta.engine, 14, 208, 9);
  k.meta.warnings.forEach((w, i) => write(w, 14, 216 + i * 6, 9));
  const i = k.interpretation;
  let y = 0;
  const page = () => { doc.addPage(); y = 16; };
  const para = (t, size = 10, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size);
    doc.splitTextToSize(safe(t), 180).forEach((line) => {
      if (y > 282) { page(); doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); }
      doc.text(line, 14, y); y += size * 0.52;
    });
    y += 1.5;
  };
  page();
  para('Twelve houses', 14, true);
  i.houses.forEach((h) => para(`House ${h.house} - ${h.sign}, lord ${h.lord}, planets: ${h.planets.join(', ') || 'none'}. ${h.significance}.`));
  y += 4;
  para('Reading your chart', 14, true);
  para(i.lagna); para(i.moon);
  [['Strengths', i.strengths], ['Points needing care', i.challenges],
    ['Yogas', i.yogas.map((g) => `${g.name}: ${g.text}`)], ['Planet placements', i.placements]]
    .filter(([, list]) => list.length)
    .forEach(([title, list]) => { y += 3; para(title, 12, true); list.forEach((t) => para(`- ${t}`)); });
  y += 4;
  para(i.notice, 9);
  doc.save(`Kundli-${safe(k.birth.name).replace(/[^A-Za-z0-9]+/g, '-')}.pdf`);
}
