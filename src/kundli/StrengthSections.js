import React from 'react';
import { ashtakavargaTable, chalitTable, kalaTable, shadbalaTable, sthanaTable, transitTable } from './tables';

function Table({ data, numbers }) {
  return (
    <div className="k-scroll" tabIndex={0} role="region" aria-label={`${data.title} table`}>
      <table className={numbers ? 'k-numbers' : undefined}>
        <caption className="k-sr">{data.title}</caption>
        <thead><tr>{data.head.map((h, i) => <th key={h} scope="col">{data.full && data.full[i] !== h ? <abbr title={data.full[i]}>{h}</abbr> : h}</th>)}</tr></thead>
        <tbody>{data.body.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th>{r.slice(1).map((c, i) => <td key={data.head[i + 1]}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export default function StrengthSections({ kundli: k }) {
  return (
    <>
      {k.chalit && <section className="k-card"><h2>Bhava Chalit</h2><Table data={chalitTable(k)} numbers /></section>}
      {k.ashtakavarga && (
        <section className="k-card">
          <h2>Ashtakavarga</h2>
          <Table data={ashtakavargaTable(k)} numbers />
          <p className="k-note">Points by sign for each planet. &ldquo;All&rdquo; is the Sarvashtakavarga.</p>
        </section>
      )}
      {k.shadbala && (
        <section className="k-card">
          <h2>Shad Bala</h2>
          <Table data={shadbalaTable(k)} numbers />
          <p className="k-note">In virupas unless marked (60 virupas = 1 rupa). A ratio of 1 or more meets the required strength. Rank 1 is strongest. Software can differ here because methods vary.</p>
          {k.shadbala.notes.map((n) => <p key={n} className="k-warning">{n}</p>)}
          <details><summary>Sthana Bala in detail</summary><Table data={sthanaTable(k)} numbers /></details>
          <details><summary>Kala Bala in detail</summary><Table data={kalaTable(k)} numbers /></details>
        </section>
      )}
      {k.transit && (
        <section className="k-card">
          <h2>Transit today</h2>
          <p className="k-note">Positions at {k.transit.utc.slice(0, 16)} UTC. Houses are counted from your birth Lagna and Moon sign. * means retrograde.</p>
          <Table data={transitTable(k)} numbers />
        </section>
      )}
    </>
  );
}
