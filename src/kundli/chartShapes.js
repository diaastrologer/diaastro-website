// One layout used by both the on-screen SVG and the PDF. Coordinates are in a 400 x 400 square.
export const SHORT = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };
export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

const NORTH_PLANETS = [[200, 95], [100, 34], [38, 100], [100, 200], [38, 300], [100, 368], [200, 305], [300, 368], [362, 300], [300, 200], [362, 100], [300, 34]];
const NORTH_NUMBERS = [[200, 175], [100, 78], [80, 100], [175, 200], [80, 300], [100, 322], [200, 225], [300, 322], [320, 300], [225, 200], [320, 100], [300, 78]];
// South Indian: signs stay fixed; [column, row] for Aries..Pisces
const SOUTH_CELLS = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];

// Degrees and minutes inside a sign, e.g. 12°05′. Never shows 30°.
export function formatDegree(value, minutes = true) {
  const total = Math.min(Math.floor(Math.round(value * 3600) / 60), 30 * 60 - 1);
  const d = `${Math.floor(total / 60)}°`;
  return minutes ? `${d}${String(total % 60).padStart(2, '0')}′` : d;
}

// place: 'diamond' (North houses 1, 4, 7, 10), 'wide' (top and bottom triangles), 'side' (left and right triangles) or 'south'.
// Crowded boxes use two columns or drop the minutes so that nothing crosses a line.
function stack(items, x, y, texts, place, degrees) {
  const n = items.length;
  const columns = degrees ? ((place === 'wide' && n > 3) || ((place === 'diamond' || place === 'south') && n > 4) ? 2 : 1) : 2;
  const minutes = place === 'side' ? n <= 2 : place === 'diamond' || (place === 'south' ? n <= 4 : n <= 3);
  const size = degrees ? (columns === 2 || n > 4 || (place === 'side' && minutes) ? 12 : 14) : 16;
  const gap = degrees ? size + 2 : 17;
  const cx = place === 'side' && degrees && !minutes ? (x < 200 ? x - 4 : x + 4) : x;
  const words = items.map(([name, value]) => (value === undefined ? name : `${name} ${formatDegree(value, minutes)}`));
  if (!degrees) {
    const rows = [];
    for (let i = 0; i < n; i += 2) rows.push(words.slice(i, i + 2).join(' '));
    rows.forEach((t, i) => texts.push({ x: cx, y: y + (i - (rows.length - 1) / 2) * gap, t, size, bold: true }));
    return;
  }
  const rows = Math.ceil(n / columns);
  const apart = place === 'diamond' ? 62 : 46;
  words.forEach((t, i) => texts.push({
    x: columns === 1 ? cx : cx + (i % 2 ? apart / 2 : -apart / 2),
    y: y + (Math.floor(i / columns) - (rows - 1) / 2) * gap, t, size, bold: true,
  }));
}

export function chartShapes(style, varga, retrograde = []) {
  const label = (name) => SHORT[name] + (retrograde.includes(name) ? '*' : '');
  const degrees = !varga.values && Boolean(varga.degrees);
  const inSign = (s) => (varga.values ? [[String(varga.values[s])]]
    : Object.keys(SHORT).filter((p) => varga.planets[p] === s).map((p) => [label(p), degrees ? varga.degrees[p] : undefined]));
  const asc = ['Asc', degrees ? varga.degrees.Asc : undefined];
  const lines = [[0, 0, 400, 0], [400, 0, 400, 400], [400, 400, 0, 400], [0, 400, 0, 0]];
  const texts = [];
  if (style === 'south') {
    lines.push([100, 0, 100, 400], [300, 0, 300, 400], [0, 100, 400, 100], [0, 300, 400, 300],
      [200, 0, 200, 100], [200, 300, 200, 400], [0, 200, 100, 200], [300, 200, 400, 200]);
    SOUTH_CELLS.forEach(([c, r], s) => {
      texts.push({ x: c * 100 + 50, y: r * 100 + 17, t: SIGNS[s].slice(0, 3) + (s === varga.ascendant ? ' · Asc' : ''), size: 13, muted: true });
      const lagna = s === varga.ascendant && asc[1] !== undefined ? [asc] : [];
      stack([...lagna, ...inSign(s)], c * 100 + 50, r * 100 + 62, texts, 'south', degrees);
    });
  } else {
    lines.push([0, 0, 400, 400], [400, 0, 0, 400], [200, 0, 400, 200], [400, 200, 200, 400], [200, 400, 0, 200], [0, 200, 200, 0]);
    for (let h = 0; h < 12; h += 1) {
      const sign = (varga.ascendant + h) % 12;
      texts.push({ x: NORTH_NUMBERS[h][0], y: NORTH_NUMBERS[h][1], t: String(sign + 1), size: 13, muted: true });
      const place = h % 3 === 0 ? 'diamond' : [1, 5, 7, 11].includes(h) ? 'wide' : 'side';
      stack([...(h === 0 && !varga.values ? [asc] : []), ...inSign(sign)], NORTH_PLANETS[h][0], NORTH_PLANETS[h][1], texts, place, degrees);
    }
  }
  return { lines, texts };
}
