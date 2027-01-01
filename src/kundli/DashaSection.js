import React, { useState } from 'react';
import { LEVELS, SYSTEMS, balanceAtBirth, birthMillis, formatWhen, moonLongitude, nowAt, runningAt, shownMahadashas, subPeriods } from './dasha';

export default function DashaSection({ kundli: k }) {
  const [system, setSystem] = useState('vimshottari');
  const [path, setPath] = useState([]); // the periods opened so far
  const birth = birthMillis(k);
  const moon = moonLongitude(k);
  const now = nowAt(k);
  const depth = SYSTEMS[system].levels;
  const level = path.length;
  const list = (level ? subPeriods(system, path[level - 1]) : shownMahadashas(system, moon, birth, now)).filter((p) => p.end > birth);
  const current = runningAt(system, moon, birth, now);
  const balance = balanceAtBirth(system, moon, birth);
  // Sookshma and Prana also show the time, on its own line so phones don't have to wrap the date.
  const when = (ms, n) => <><span className="k-date">{formatWhen(ms)}</span>{n > 2 && <small className="k-date">{formatWhen(ms, true).split(', ')[1]}</small>}</>;
  const range = (p, n) => [when(Math.max(p.start, birth), n), when(p.end, n)];
  const choose = (key) => { setSystem(key); setPath([]); };

  return (
    <section className="k-card k-dasha">
      <h2>Dasha periods</h2>
      <div className="k-tabs">
        {Object.entries(SYSTEMS).map(([key, s]) => <button key={key} type="button" aria-pressed={system === key} onClick={() => choose(key)}>{s.label}</button>)}
      </div>
      <p>Balance at birth: <strong>{balance.lord}</strong>, {balance.text}.</p>

      {current.length > 0 && (
        <>
          <h3>Running now</h3>
          <div className="k-scroll" tabIndex={0} role="region" aria-label="Running dasha table">
            <table>
              <thead><tr><th>Lord and level</th><th>From</th><th>To</th></tr></thead>
              <tbody>{current.map((p, n) => { const [from, to] = range(p, n); return <tr key={LEVELS[n]}><td><strong>{p.lord}</strong><small className="k-date">{LEVELS[n]}</small></td><td>{from}</td><td>{to}</td></tr>; })}</tbody>
            </table>
          </div>
          <p><button type="button" className="k-link" onClick={() => setPath(current.slice(0, -1))}>Show the running periods in the table below</button></p>
        </>
      )}

      <h3>{LEVELS[level]} periods</h3>
      <nav className="k-crumbs" aria-label="Dasha level">
        <button type="button" className="k-link" onClick={() => setPath([])}>All Mahadashas</button>
        {path.map((p, n) => <button key={LEVELS[n]} type="button" className="k-link" onClick={() => setPath(path.slice(0, n + 1))}>› {p.lord}</button>)}
      </nav>
      <div className="k-scroll" tabIndex={0} role="region" aria-label="Dasha periods table">
        <table>
          <thead><tr><th>Lord</th><th>From</th><th>To</th></tr></thead>
          <tbody>
            {list.map((p) => {
              const [from, to] = range(p, level);
              const active = now >= p.start && now < p.end;
              return (
                <tr key={p.start} className={active ? 'k-current' : undefined}>
                  <td>{level < depth - 1
                    ? <button type="button" className="k-link" aria-label={`${p.lord}: show ${LEVELS[level + 1]} periods`} onClick={() => setPath([...path, p])}>{p.lord} ›</button>
                    : p.lord}{active && <span className="k-now"> now</span>}</td>
                  <td>{from}</td><td>{to}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="k-note">Tap a lord to open its sub-periods. Dates use a 365.25-day year and the birthplace&rsquo;s clock. A difference of one minute in birth time can move these dates by several days, so treat Sookshma and Prana timings as approximate unless the birth time is exact.</p>
    </section>
  );
}
