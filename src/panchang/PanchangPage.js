import React, { useEffect, useState } from 'react';
import { CITIES, GOOD, panchang, today } from './calc';
import './panchang.css';

export default function PanchangPage() {
  const [city, setCity] = useState('Pune');
  const [date, setDate] = useState('');
  const [data, setData] = useState(null);
  const zone = CITIES[city][2];

  useEffect(() => { document.title = 'Aaj Ka Panchang: Rahu Kaal & Shubh Muhurat Today | DiaAstro'; }, []);
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@700&family=Poppins:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
    return () => link.remove();
  }, []);
  // Worked out in the browser, so the page always opens on the visitor's current day.
  useEffect(() => { setData(panchang(date || today(zone), city)); }, [date, city, zone]);

  const time = (d) => {
    const shown = date || today(zone);
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(d);
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: zone, hour: 'numeric', minute: '2-digit', hour12: true,
      ...(day === shown ? {} : { day: 'numeric', month: 'short' }),
    }).format(d);
  };
  const span = (s) => `${time(s[0])} – ${time(s[1])}`;
  const rahuStart = data && data.rahu[0].getTime();

  return (
    <div className="p-page">
      <header className="p-header">
        <a href="/">✦ Dia Astro</a>
        <a href="/">Back to home</a>
      </header>
      <main>
        <h1>Aaj Ka Panchang</h1>
        <p className="p-lead">Daily Panchang with Tithi, Nakshatra, Rahu Kaal and Shubh Muhurat for your city.</p>
        <div className="p-controls">
          <label>City
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              {Object.keys(CITIES).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Date
            <input type="date" min="1950-01-01" max="2049-12-31" value={date || (data ? today(zone) : '')} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>

        {data && (
          <>
            <p className="p-day">{data.vara} · {data.paksha}<br />Sunrise {time(data.sunrise)} · Sunset {time(data.sunset)}</p>
            <div className="p-grid">
              {[['Tithi', data.tithi], ['Nakshatra', data.nakshatra], ['Yoga', data.yoga], ['Karana', data.karana]].map(([label, v]) => (
                <div className="p-card" key={label}>
                  <span>{label}</span><strong>{v.name}</strong><em>till {time(v.ends)}</em>
                </div>
              ))}
            </div>
            <div className="p-rahu">
              <span>Rahu Kaal</span>
              <strong>{span(data.rahu)}</strong>
            </div>
            <section className="p-box">
              <h2>Shubh Muhurat</h2>
              <p><span>Abhijit Muhurat</span><b>{data.abhijit ? span(data.abhijit) : 'Not used on Wednesday'}</b></p>
              <p><span>Brahma Muhurat</span><b>{span(data.brahma)}</b></p>
              {data.choghadiya.filter((c) => GOOD.includes(c.name) && c.time[0].getTime() !== rahuStart).map((c) => (
                <p key={c.time[0].getTime()}><span>{c.name} Choghadiya</span><b>{span(c.time)}</b></p>
              ))}
            </section>
          </>
        )}
        <section className="p-box p-about">
          <h2>What is a Panchang?</h2>
          <p>Panchang means five limbs: Tithi (lunar day), Vara (weekday), Nakshatra (the Moon&rsquo;s star group), Yoga and Karana. It is the traditional Hindu almanac used to choose timings.</p>
          <h2>What is Rahu Kaal?</h2>
          <p>The daytime from sunrise to sunset is divided into eight equal parts. One of them is Rahu Kaal, and which one depends on the weekday, so the time changes with the day and the city.</p>
          <h2>What are Abhijit and Brahma Muhurat?</h2>
          <p>Abhijit Muhurat is a short period around the middle of the day and is not used on Wednesday. Brahma Muhurat is the period from 96 to 48 minutes before sunrise.</p>
        </section>
        <a className="p-cta" href="https://wa.me/918625815099?text=Namaste%2C%20I%20want%20a%20personal%20Muhurat%20consultation." target="_blank" rel="noopener noreferrer">
          Get your personal Muhurat on WhatsApp
        </a>
        <p className="p-note">Timings use the Lahiri ayanamsa and the sunrise of the chosen city. Tithi, Nakshatra, Yoga and Karana are those at sunrise. Other almanacs can differ by a few minutes.</p>
      </main>
    </div>
  );
}
