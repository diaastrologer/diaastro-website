import React, { useState } from 'react';
import Chart from './Chart';
import { SIGNS, formatDegree } from './chartShapes';
import { chartList } from './chartList';

export default function ChartSection({ kundli: k, style, onStyle }) {
  const [key, setKey] = useState('d1');
  const charts = chartList(k);
  const chart = charts.find((c) => c.key === key) || charts[0];
  const { varga } = chart;
  const at = (name) => (varga.degrees?.[name] === undefined ? name : `${name} ${formatDegree(varga.degrees[name])}`);
  const houses = SIGNS.map((_, h) => {
    const sign = (varga.ascendant + h) % 12;
    return { house: h + 1, sign: SIGNS[sign], holds: varga.values ? `${varga.values[sign]} points` : [...(h === 0 && varga.degrees?.Asc !== undefined ? ['Asc'] : []), ...Object.keys(varga.planets).filter((p) => varga.planets[p] === sign)].map(at).join(', ') || '—' };
  });

  return (
    <section className="k-card">
      <h2>Charts</h2>
      <label className="k-select">Choose a chart
        <select value={chart.key} onChange={(e) => setKey(e.target.value)}>
          {[...new Set(charts.map((c) => c.group))].map((group) => (
            <optgroup key={group} label={group}>{charts.filter((c) => c.group === group).map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</optgroup>
          ))}
        </select>
      </label>
      <div className="k-tabs">
        {[['north', 'North Indian'], ['south', 'South Indian']].map(([s, label]) => <button key={s} type="button" aria-pressed={style === s} onClick={() => onStyle(s)}>{label}</button>)}
      </div>
      <h3 aria-live="polite">{chart.label}</h3>
      <Chart style={style} varga={varga} retrograde={chart.retrograde} title={chart.label} />
      <p className="k-note">{chart.note}</p>
      {varga.degrees && <p className="k-note">Degrees are each planet’s position within its sign in this chart.</p>}
      <p className="k-note">{style === 'north' ? 'Small numbers are zodiac signs (1 = Aries). The top diamond is house 1.' : 'Signs stay fixed. Asc marks the Lagna.'} * means retrograde.</p>
      <details>
        <summary>Read this chart as a list</summary>
        <table>
          <caption className="k-sr">{chart.label}, house by house</caption>
          <thead><tr><th scope="col">House</th><th scope="col">Sign</th><th scope="col">{varga.values ? 'Points' : 'Planets'}</th></tr></thead>
          <tbody>{houses.map((h) => <tr key={h.house}><th scope="row">{h.house}</th><td>{h.sign}</td><td>{h.holds}</td></tr>)}</tbody>
        </table>
      </details>
    </section>
  );
}
