// One layout used by both the on-screen SVG and the PDF. Coordinates are in a 400 x 400 square.
export const SHORT = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };
export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

const NORTH_PLANETS = [[200, 95], [100, 34], [38, 100], [100, 200], [38, 300], [100, 368], [200, 305], [300, 368], [362, 300], [300, 200], [362, 100], [300, 34]];
const NORTH_NUMBERS = [[200, 175], [100, 78], [80, 100], [175, 200], [80, 300], [100, 322], [200, 225], [300, 322], [320, 300], [225, 200], [320, 100], [300, 78]];
// South Indian: signs stay fixed; [column, row] for Aries..Pisces
const SOUTH_CELLS = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];

function stack(items, x, y, texts) {
  const rows = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2).join(' '));
  rows.forEach((t, i) => texts.push({ x, y: y + (i - (rows.length - 1) / 2) * 17, t, size: 16, bold: true }));
}

export function chartShapes(style, varga, retrograde = []) {
  const label = (name) => SHORT[name] + (retrograde.includes(name) ? '*' : '');
  const inSign = (s) => (varga.values ? [String(varga.values[s])] : Object.keys(varga.planets).filter((p) => varga.planets[p] === s).map(label));
  const lines = [[0, 0, 400, 0], [400, 0, 400, 400], [400, 400, 0, 400], [0, 400, 0, 0]];
  const texts = [];
  if (style === 'south') {
    lines.push([100, 0, 100, 400], [300, 0, 300, 400], [0, 100, 400, 100], [0, 300, 400, 300],
      [200, 0, 200, 100], [200, 300, 200, 400], [0, 200, 100, 200], [300, 200, 400, 200]);
    SOUTH_CELLS.forEach(([c, r], s) => {
      texts.push({ x: c * 100 + 50, y: r * 100 + 17, t: SIGNS[s].slice(0, 3) + (s === varga.ascendant ? ' · Asc' : ''), size: 13, muted: true });
      stack(inSign(s), c * 100 + 50, r * 100 + 58, texts);
    });
  } else {
    lines.push([0, 0, 400, 400], [400, 0, 0, 400], [200, 0, 400, 200], [400, 200, 200, 400], [200, 400, 0, 200], [0, 200, 200, 0]);
    for (let h = 0; h < 12; h += 1) {
      const sign = (varga.ascendant + h) % 12;
      texts.push({ x: NORTH_NUMBERS[h][0], y: NORTH_NUMBERS[h][1], t: String(sign + 1), size: 13, muted: true });
      stack([...(h === 0 && !varga.values ? ['Asc'] : []), ...inSign(sign)], NORTH_PLANETS[h][0], NORTH_PLANETS[h][1], texts);
    }
  }
  return { lines, texts };
}
