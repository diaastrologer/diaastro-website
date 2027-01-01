// Every chart the report can draw, in the order of the chart menu and the PDF.
export const VARGAS = [['d1', 'D1 Rashi'], ['d2', 'D2 Hora'], ['d3', 'D3 Drekkana'], ['d4', 'D4 Chaturthamsa'], ['d7', 'D7 Saptamsa'],
  ['d9', 'D9 Navamsa'], ['d10', 'D10 Dashamsa'], ['d12', 'D12 Dwadashamsa'], ['d16', 'D16 Shodashamsa'], ['d20', 'D20 Vimshamsa'],
  ['d24', 'D24 Chaturvimshamsa'], ['d27', 'D27 Saptavimshamsa'], ['d30', 'D30 Trimshamsa'], ['d40', 'D40 Khavedamsa'],
  ['d45', 'D45 Akshavedamsa'], ['d60', 'D60 Shashtiamsa']];

// The server sends JSON keys alphabetically; astrologers read planets Sun to Saturn.
export const SEVEN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const NODES = ['Rahu', 'Ketu'];
const retro = (planets) => planets.filter((p) => p.retrograde && !NODES.includes(p.name)).map((p) => p.name);

// Each chart has its own degree: D-n stretches every 30/n part of a sign over a full 30°.
const D30_ENDS = [[0, 5, 10, 18, 25, 30], [0, 5, 12, 20, 25, 30]]; // odd signs, even signs
export function vargaDegree(longitude, n) {
  const degree = longitude % 30;
  if (n !== 30) return (degree * n) % 30;
  const ends = D30_ENDS[Math.floor(longitude / 30) % 2];
  const i = ends.findIndex((end) => degree < end);
  return ((degree - ends[i - 1]) / (ends[i] - ends[i - 1])) * 30;
}

const exact = (p) => p.longitude ?? (p.degrees === undefined ? undefined : p.degrees + p.minutes / 60 + (p.seconds || 0) / 3600);

function degreesOf(points, n = 1) {
  const found = points.filter((p) => p && exact(p) !== undefined);
  return found.length ? Object.fromEntries(found.map((p) => [p.name, vargaDegree(exact(p), n)])) : undefined;
}

export function chartList(k) {
  const natal = [...k.planets, k.ascendant && { ...k.ascendant, name: 'Asc' }];
  const withDegrees = (varga, degrees) => (degrees ? { ...varga, degrees } : varga);
  const list = VARGAS.filter(([key]) => k.vargas[key]).map(([key, label]) => (
    { key, label, group: 'Divisional charts', varga: withDegrees(k.vargas[key], degreesOf(natal, Number(key.slice(1)))), retrograde: key === 'd1' ? retro(k.planets) : [] }));
  const add = (key, label, group, varga, note, retrograde = []) => list.push({ key, label, group, varga, note, retrograde });
  if (k.chalit) add('chalit', 'Chalit', 'Special charts', withDegrees(k.chalit.chart, degreesOf(natal)), 'Sripati Bhava Chalit: each planet is shown in its Chalit house. See the house table for exact limits.');
  if (k.jaimini) {
    const ak = `Atmakaraka is ${k.jaimini.atmakaraka}. The Lagna here is its Navamsa sign, `;
    add('karakamsha', 'Karakamsha', 'Special charts', withDegrees(k.jaimini.karakamsha, degreesOf(k.planets)), `${ak}with planets as in the Rashi chart.`);
    add('swamsa', 'Swamsa', 'Special charts', withDegrees(k.jaimini.swamsa, degreesOf(k.planets, 9)), `${ak}with planets as in the Navamsa chart.`);
  }
  if (k.transit) add('transit', 'Transit (today)', 'Special charts', withDegrees(k.transit.chart, degreesOf([...k.transit.planets, natal[natal.length - 1]])), `Planets at ${k.transit.utc.slice(0, 16)} UTC, placed from your birth Lagna.`, retro(k.transit.planets));
  if (k.ashtakavarga) {
    const points = (name, label, values) => add(`av-${name}`, label, 'Ashtakavarga points', { ascendant: k.vargas.d1.ascendant, planets: {}, values }, 'The number in each sign is its Ashtakavarga points.');
    points('sarva', 'Sarvashtakavarga', k.ashtakavarga.sarva);
    SEVEN.filter((name) => k.ashtakavarga.bhinna[name]).forEach((name) => points(name, `${name} Ashtakavarga`, k.ashtakavarga.bhinna[name]));
  }
  return list;
}
