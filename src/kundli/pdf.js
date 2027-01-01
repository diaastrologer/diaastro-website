import { chartShapes } from './chartShapes';
import { chartList } from './chartList';
import { ashtakavargaTable, chalitTable, kalaTable, shadbalaTable, sthanaTable, transitTable } from './tables';
import { birthLines, details, rows, HEADINGS } from './summary';
import { LEVELS, SYSTEMS, balanceAtBirth, birthMillis, formatWhen, moonLongitude, nowAt, runningAt, shownMahadashas, subPeriods } from './dasha';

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
  const { lines, texts } = chartShapes(style, chartList(k)[0].varga, retro);
  doc.setDrawColor(150, 120, 40);
  lines.forEach(([a, b, c, d]) => doc.line(left + a * s, top + b * s, left + c * s, top + d * s));
  texts.forEach((t) => write(t.t, left + t.x * s, top + t.y * s, t.size * s * 2.83, t.bold, 'center'));

  chartList(k).filter((c) => c.key !== 'd1').forEach((c, n) => {
    const cell = n % 6;
    if (cell === 0) { doc.addPage(); write('Charts', 14, 14, 14, true); }
    const x0 = 17 + (cell % 2) * 94; const y0 = 28 + Math.floor(cell / 2) * 89; const f = 82 / 400;
    write(c.label, x0 + 41, y0 - 4, 11, true, 'center');
    const shapes = chartShapes(style, c.varga, c.retrograde);
    shapes.lines.forEach(([a, b, cx, d]) => doc.line(x0 + a * f, y0 + b * f, x0 + cx * f, y0 + d * f));
    shapes.texts.forEach((t) => write(t.t, x0 + t.x * f, y0 + t.y * f, t.size * f * 2.83, t.bold, 'center'));
  });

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
  const table = ({ title, head, full, body }, widths) => {
    if (y + 8 * 5 > 282) page();
    y += 4;
    para(title, 12, true);
    const line = (cells, bold) => {
      if (y > 282) page();
      let at = 14;
      cells.forEach((c, n) => { write(c, at, y, 8.5, bold); at += widths[n]; });
      y += 5.4;
    };
    line(full || head, true);
    body.forEach((r) => line(r, false));
  };
  const planetColumns = [46, 19, 19, 19, 19, 19, 19, 19];
  page();
  if (k.chalit) table(chalitTable(k), [16, 30, 30, 30, 76]);
  if (k.transit) { table(transitTable(k), [30, 34, 46, 28, 28]); para(`Transit positions at ${k.transit.utc.slice(0, 16)} UTC.`, 8.5); }
  if (k.ashtakavarga) { const t = ashtakavargaTable(k); table({ ...t, full: [...t.head.slice(0, -1), 'All'] }, [20, 18, 18, 18, 18, 18, 18, 18, 18]); }
  if (k.shadbala) {
    [shadbalaTable(k), sthanaTable(k), kalaTable(k)].forEach((t) => table(t, planetColumns));
    k.shadbala.notes.forEach((n) => para(n, 9));
  }
  const birth = birthMillis(k);
  const moon = moonLongitude(k);
  const now = nowAt(k);
  const line = (p, withTime) => `${p.lord}: ${formatWhen(Math.max(p.start, birth), withTime)} to ${formatWhen(p.end, withTime)}`;
  Object.entries(SYSTEMS).forEach(([system, s]) => {
    page();
    const balance = balanceAtBirth(system, moon, birth);
    para(`${s.label} dasha`, 14, true);
    para(`Balance at birth: ${balance.lord}, ${balance.text}.`);
    const running = runningAt(system, moon, birth, now);
    if (running.length) {
      para(`Running on ${formatWhen(now)}`, 12, true);
      running.forEach((p, n) => para(`${LEVELS[n]} - ${line(p, n > 2)}`));
    }
    shownMahadashas(system, moon, birth, now).forEach((m) => {
      y += 2;
      para(`Mahadasha ${line(m)}`, 11, true);
      subPeriods(system, m).filter((a) => a.end > birth).forEach((a) => para(`Antardasha ${line(a)}`, 9));
    });
    if (s.levels > 2 && running.length > 1) {
      y += 3;
      para(`Pratyantardashas in the running ${running[0].lord} - ${running[1].lord} period`, 12, true);
      subPeriods(system, running[1]).forEach((p) => para(line(p), 9));
    }
  });
  y += 4;
  para('Dasha dates use a 365.25-day year. They are sensitive to the accuracy of the birth time.', 9);
  para(i.notice, 9);
  doc.save(`Kundli-${safe(k.birth.name).replace(/[^A-Za-z0-9]+/g, '-')}.pdf`);
}
