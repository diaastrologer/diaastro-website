// Rows for the Chalit, transit, Ashtakavarga and Shad Bala tables, shared by the page and the PDF.
import { SIGNS } from './chartShapes';
import { SEVEN } from './chartList';

const point = (p) => `${p.sign.slice(0, 3)} ${p.degrees}°${String(p.minutes).padStart(2, '0')}′`;
const short = (name) => name.slice(0, 2);
const names = (list) => ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'].filter((n) => list.includes(n)).join(', ') || '—';

export const chalitTable = (k) => ({
  title: 'Bhava Chalit',
  head: ['House', 'Begins', 'Middle', 'Ends', 'Planets'],
  body: k.chalit.houses.map((h) => [String(h.house), point(h.start), point(h.middle), point(h.end), names(h.planets)]),
});

export const transitTable = (k) => ({
  title: 'Transit today',
  head: ['Planet', 'Position', 'Nakshatra', 'Lagna house', 'Moon house'],
  body: k.transit.planets.map((p) => [p.name + (p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu' ? ' *' : ''), point(p), p.nakshatra.name, String(p.fromLagna), String(p.fromMoon)]),
});

export function ashtakavargaTable(k) {
  const { bhinna, sarva } = k.ashtakavarga;
  const columns = [...SEVEN.map((n) => bhinna[n]), sarva];
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  return {
    title: 'Ashtakavarga',
    head: ['Sign', ...SEVEN.map(short), 'All'],
    full: ['Sign', ...SEVEN, 'Sarvashtakavarga'],
    body: [...SIGNS.map((sign, i) => [sign.slice(0, 3), ...columns.map((c) => String(c[i]))]), ['Total', ...columns.map((c) => String(sum(c)))]],
  };
}

const strength = (k, title, rows) => ({
  title, head: ['Strength', ...k.shadbala.planets.map(short)], full: ['Strength', ...k.shadbala.planets],
  body: rows.map((r) => [r.name, ...r.values.map((v) => String(r.name === 'Rank' ? v : r.name.startsWith('Total (v') ? Math.round(v) : v))]),
});

export const shadbalaTable = (k) => {
  const s = k.shadbala;
  return strength(k, 'Shad Bala', [...s.rows, s.total, s.rupas, s.required, s.ratio, s.rank]);
};
export const sthanaTable = (k) => strength(k, 'Sthana Bala in detail', k.shadbala.sthana);
export const kalaTable = (k) => strength(k, 'Kala Bala in detail', k.shadbala.kala);
