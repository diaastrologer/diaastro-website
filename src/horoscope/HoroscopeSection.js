import React, { useEffect, useRef, useState } from 'react';
import './horoscope.css';

const TONE = { good: 'Supportive day', steady: 'Steady day', care: 'Go gently' };
const RASHI_NAMES = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

export default function HoroscopeSection() {
  const [data, setData] = useState(null);
  const [picked, setPicked] = useState(null);

  // Worked out in the browser, so it always shows the visitor's current day.
  useEffect(() => {
    let live = true;
    import('./calc').then((m) => { if (live) setData(m.horoscope()); });
    return () => { live = false; };
  }, []);

  // Scroll to the reading only when a sign is chosen, not on every re-render
  // (the page re-renders while the visitor scrolls).
  const box = useRef(null);
  useEffect(() => {
    if (picked !== null) box.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [picked]);

  const sign = data && picked !== null ? data.signs[picked] : null;
  return (
    <section id="horoscope">
      <h2 className="section-title">Daily Zodiac Horoscope</h2>
      <p className="section-subtitle">आज का राशिफल · Choose your Moon sign (Rashi)</p>
      {data && (
        <>
          <p className="h-date">{new Date(`${data.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Moon in {RASHI_NAMES[data.moon]}</p>
          <div className="h-grid">
            {data.signs.map((s, i) => (
              <button key={s.name} type="button" className="h-card" aria-pressed={picked === i} onClick={() => setPicked(i)}>
                <span className="h-symbol" aria-hidden="true">{`${s.symbol}\uFE0E`}</span>
                <strong>{s.name}</strong>
                <span>{s.hindi} · {s.devanagari}</span>
              </button>
            ))}
          </div>
          <div className="h-detail" aria-live="polite">
            {sign && (
              <div className="h-box" ref={box}>
                <h3>{sign.name} · {sign.devanagari}</h3>
                <p className={`h-tone ${sign.tone}`}>{TONE[sign.tone]}</p>
                <p>{sign.day}</p>
                <dl>
                  <div><dt>Career &amp; money</dt><dd>{sign.work}</dd></div>
                  <div><dt>Love &amp; family</dt><dd>{sign.love}</dd></div>
                  <div><dt>Wellbeing</dt><dd>{sign.self}</dd></div>
                  <div><dt>Colour of the day</dt><dd>{data.colour} ({data.lord}&rsquo;s day)</dd></div>
                </dl>
                <a className="btn btn-primary" href={`https://wa.me/918625815099?text=${encodeURIComponent(`Namaste Ruchi ji, I read today's ${sign.name} horoscope and would like a personal consultation.`)}`} target="_blank" rel="noopener noreferrer">Personal reading on WhatsApp</a>
              </div>
            )}
          </div>
          <p className="h-note">A general reading from today&rsquo;s Moon position, the same for everyone with that Rashi. Don&rsquo;t know your Rashi? <a href="/kundli">Make your free Kundli</a> and look for Moon sign.</p>
        </>
      )}
    </section>
  );
}
