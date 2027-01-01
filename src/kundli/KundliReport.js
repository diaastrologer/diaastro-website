import React, { useState } from 'react';
import ChartSection from './ChartSection';
import StrengthSections from './StrengthSections';
import DashaSection from './DashaSection';
import { downloadPdf } from './pdf';
import { birthLines, copyText, details, rows, HEADINGS } from './summary';

export default function KundliReport({ kundli: k, style, onStyle, onEdit }) {
  const [message, setMessage] = useState('');
  const copy = () => navigator.clipboard.writeText(copyText(k)).then(() => setMessage('Copied.'), () => setMessage('Copying is blocked in this browser.'));
  const pdf = () => downloadPdf(k, style).catch(() => setMessage('Could not create the PDF. Please use Print instead.'));
  const i = k.interpretation;

  return (
    <div className="k-report">
      <h1>{k.birth.name}&rsquo;s Kundli</h1>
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

      <ChartSection kundli={k} style={style} onStyle={onStyle} />

      <section className="k-card">
        <h2>Planetary positions</h2>
        <div className="k-scroll" tabIndex={0} role="region" aria-label="Planetary positions table">
          <table>
            <thead><tr>{HEADINGS.map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{rows(k).map((r) => <tr key={r[0]}>{r.map((c, n) => <td key={HEADINGS[n]}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className="k-cards">{details(k).map(([a, b]) => <div key={a} className="k-card"><span>{a}</span><strong>{b}</strong></div>)}</section>

      <StrengthSections kundli={k} />

      <DashaSection kundli={k} />

      <section className="k-card">
        <h2>Reading your chart</h2>
        <p>{i.lagna}</p><p>{i.moon}</p>
        {i.strengths.length > 0 && <><h3>Strengths</h3><ul>{i.strengths.map((s) => <li key={s}>{s}</li>)}</ul></>}
        {i.challenges.length > 0 && <><h3>Points needing care</h3><ul>{i.challenges.map((s) => <li key={s}>{s}</li>)}</ul></>}
        {i.yogas.length > 0 && <><h3>Yogas</h3><ul>{i.yogas.map((y) => <li key={y.name}><strong>{y.name}:</strong> {y.text}</li>)}</ul></>}
        <h3>Planet placements</h3><ul>{i.placements.map((s) => <li key={s}>{s}</li>)}</ul>
      </section>

      <section className="k-card">
        <h2>Twelve houses</h2>
        <div className="k-scroll" tabIndex={0} role="region" aria-label="Twelve houses table">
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
