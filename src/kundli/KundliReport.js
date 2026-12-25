import React, { useState } from 'react';
import Chart from './Chart';
import { downloadPdf } from './pdf';
import { birthLines, copyText, details, rows, HEADINGS } from './summary';

const TABS = [['d1', 'D1 Rashi'], ['d9', 'D9 Navamsa'], ['d10', 'D10 Dashamsa'], ['d7', 'D7 Saptamsa'], ['d12', 'D12 Dwadashamsa']];

export default function KundliReport({ kundli: k, style, onStyle, onEdit }) {
  const [tab, setTab] = useState('d1');
  const [message, setMessage] = useState('');
  const retro = tab === 'd1' ? k.planets.filter((p) => p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu').map((p) => p.name) : [];
  const copy = () => navigator.clipboard.writeText(copyText(k)).then(() => setMessage('Copied.'), () => setMessage('Copying is blocked in this browser.'));
  const pdf = () => downloadPdf(k, style).catch(() => setMessage('Could not create the PDF. Please use Print instead.'));
  const i = k.interpretation;

  return (
    <div className="k-report">
      <h2>{k.birth.name}&rsquo;s Kundli</h2>
      <div className="k-actions">
        <button type="button" onClick={pdf}>Download PDF</button>
        <button type="button" onClick={() => window.print()}>Print</button>
        <button type="button" onClick={copy}>Copy positions</button>
        <button type="button" onClick={onEdit}>Edit details</button>
      </div>
      <p role="status" className="k-note">{message}</p>
      {k.meta.warnings.map((w) => <p key={w} className="k-warning">{w}</p>)}

      <section className="k-card">
        <dl className="k-grid">{birthLines(k).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      </section>

      <section className="k-card">
        <div className="k-tabs" role="tablist">
          {TABS.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{label}</button>)}
        </div>
        <div className="k-tabs">
          {[['north', 'North Indian'], ['south', 'South Indian']].map(([key, label]) => <button key={key} type="button" aria-pressed={style === key} onClick={() => onStyle(key)}>{label}</button>)}
        </div>
        <Chart style={style} varga={k.vargas[tab]} retrograde={retro} title={TABS.find((t) => t[0] === tab)[1]} />
        <p className="k-note">{style === 'north' ? 'Numbers are zodiac signs (1 = Aries). The top diamond is house 1.' : 'Signs stay fixed. Asc marks the Lagna.'} * means retrograde.</p>
      </section>

      <section className="k-card">
        <h3>Planetary positions</h3>
        <div className="k-scroll">
          <table>
            <thead><tr>{HEADINGS.map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{rows(k).map((r) => <tr key={r[0]}>{r.map((c, n) => <td key={HEADINGS[n]}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className="k-cards">{details(k).map(([a, b]) => <div key={a} className="k-card"><span>{a}</span><strong>{b}</strong></div>)}</section>

      <section className="k-card">
        <h3>Reading your chart</h3>
        <p>{i.lagna}</p><p>{i.moon}</p>
        {i.strengths.length > 0 && <><h4>Strengths</h4><ul>{i.strengths.map((s) => <li key={s}>{s}</li>)}</ul></>}
        {i.challenges.length > 0 && <><h4>Points needing care</h4><ul>{i.challenges.map((s) => <li key={s}>{s}</li>)}</ul></>}
        {i.yogas.length > 0 && <><h4>Yogas</h4><ul>{i.yogas.map((y) => <li key={y.name}><strong>{y.name}:</strong> {y.text}</li>)}</ul></>}
        <h4>Planet placements</h4><ul>{i.placements.map((s) => <li key={s}>{s}</li>)}</ul>
      </section>

      <section className="k-card">
        <h3>Twelve houses</h3>
        <div className="k-scroll">
          <table>
            <thead><tr><th>House</th><th>Sign</th><th>Lord</th><th>Planets</th><th>Significance</th></tr></thead>
            <tbody>{i.houses.map((h) => <tr key={h.house}><td>{h.house}</td><td>{h.sign}</td><td>{h.lord}</td><td>{h.planets.join(', ') || '—'}</td><td>{h.significance}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <p className="k-note">{i.notice}</p>
      <p className="k-actions"><a href="https://wa.me/918625815099?text=Hi%2C%20I%20would%20like%20a%20consultation%20about%20my%20Kundli" target="_blank" rel="noopener noreferrer">Consult Ruchi ji on WhatsApp</a></p>
    </div>
  );
}
