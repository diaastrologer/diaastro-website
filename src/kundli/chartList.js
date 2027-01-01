// Every chart the report can draw, in the order of the chart menu and the PDF.
export const VARGAS = [['d1', 'D1 Rashi'], ['d2', 'D2 Hora'], ['d3', 'D3 Drekkana'], ['d4', 'D4 Chaturthamsa'], ['d7', 'D7 Saptamsa'],
  ['d9', 'D9 Navamsa'], ['d10', 'D10 Dashamsa'], ['d12', 'D12 Dwadashamsa'], ['d16', 'D16 Shodashamsa'], ['d20', 'D20 Vimshamsa'],
  ['d24', 'D24 Chaturvimshamsa'], ['d27', 'D27 Saptavimshamsa'], ['d30', 'D30 Trimshamsa'], ['d40', 'D40 Khavedamsa'],
  ['d45', 'D45 Akshavedamsa'], ['d60', 'D60 Shashtiamsa']];

// The server sends JSON keys alphabetically; astrologers read planets Sun to Saturn.
export const SEVEN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const NODES = ['Rahu', 'Ketu'];
const retro = (planets) => planets.filter((p) => p.retrograde && !NODES.includes(p.name)).map((p) => p.name);

export function chartList(k) {
  const list = VARGAS.filter(([key]) => k.vargas[key]).map(([key, label]) => (
    { key, label, group: 'Divisional charts', varga: k.vargas[key], retrograde: key === 'd1' ? retro(k.planets) : [] }));
  const add = (key, label, group, varga, note, retrograde = []) => list.push({ key, label, group, varga, note, retrograde });
  if (k.chalit) add('chalit', 'Chalit', 'Special charts', k.chalit.chart, 'Sripati Bhava Chalit: each planet is shown in its Chalit house. See the house table for exact limits.');
  if (k.jaimini) {
    const ak = `Atmakaraka is ${k.jaimini.atmakaraka}. The Lagna here is its Navamsa sign, `;
    add('karakamsha', 'Karakamsha', 'Special charts', k.jaimini.karakamsha, `${ak}with planets as in the Rashi chart.`);
    add('swamsa', 'Swamsa', 'Special charts', k.jaimini.swamsa, `${ak}with planets as in the Navamsa chart.`);
  }
  if (k.transit) add('transit', 'Transit (today)', 'Special charts', k.transit.chart, `Planets at ${k.transit.utc.slice(0, 16)} UTC, placed from your birth Lagna.`, retro(k.transit.planets));
  if (k.ashtakavarga) {
    const points = (name, label, values) => add(`av-${name}`, label, 'Ashtakavarga points', { ascendant: k.vargas.d1.ascendant, planets: {}, values }, 'The number in each sign is its Ashtakavarga points.');
    points('sarva', 'Sarvashtakavarga', k.ashtakavarga.sarva);
    SEVEN.filter((name) => k.ashtakavarga.bhinna[name]).forEach((name) => points(name, `${name} Ashtakavarga`, k.ashtakavarga.bhinna[name]));
  }
  return list;
}
