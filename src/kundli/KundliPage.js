import React, { useEffect, useRef, useState } from 'react';
import KundliInputForm from './KundliInputForm';
import KundliReport from './KundliReport';
import { generateKundli } from './api';
import { EMPTY, toRequest, validate } from './form';
import './kundli.css';

const KEY = 'diaastro-kundli-form';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const store = (v) => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } };

export default function KundliPage() {
  const saved = useRef(load());
  const [form, setForm] = useState({ ...EMPTY, ...saved.current });
  const [remember, setRemember] = useState(!!saved.current);
  const [errors, setErrors] = useState({});
  const [kundli, setKundli] = useState(null);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => { document.title = 'Free Janam Kundli Online with PDF, No Sign-up | DiaAstro'; }, []);
  // Loaded here, not with @import, so a blocked font can never stop the page from opening.
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Poppins:wght@400;500;600&display=swap';
    document.head.appendChild(link);
    return () => link.remove();
  }, []);
  useEffect(() => { if (!remember) store(null); }, [remember]);

  const set = (changes) => {
    setForm((f) => ({ ...f, ...changes }));
    // Drop the message under a field as soon as it is edited.
    setErrors((old) => {
      const next = { ...old };
      Object.keys(changes).forEach((key) => delete next[key]);
      delete next.form;
      return next;
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setLoading(true);
    const timer = setTimeout(() => setSlow(true), 5000);
    try {
      const data = await generateKundli(toRequest(form));
      setKundli(data);
      store(remember ? form : null);
      window.scrollTo(0, 0);
    } catch (error) {
      const map = { dateOfBirth: 'date', timeOfBirth: 'time', birthPlace: 'place', utcOffsetMinutes: 'offsetHours' };
      const key = map[error.field] || error.field || 'form';
      setErrors({ [key]: error.message, form: error.message, needsFold: /happened twice/.test(error.message) });
    } finally {
      clearTimeout(timer);
      setSlow(false);
      setLoading(false);
    }
  };

  return (
    <div className="k-page">
      <header className="k-header">
        <a href="/">✦ Dia Astro</a>
        <a href="/">Back to home</a>
      </header>
      <main>
        {kundli ? (
          <KundliReport kundli={kundli} style={form.chartStyle} onStyle={(chartStyle) => set({ chartStyle })} onEdit={() => setKundli(null)} />
        ) : (
          <>
            <div className="k-intro">
              <h1>Download Your Free Janam Kundli</h1>
              <p>Your Vedic birth chart, planetary positions, Nakshatra and houses, calculated from your date, time and place of birth.</p>
            </div>
            <KundliInputForm form={form} set={set} errors={errors} loading={loading} slow={slow} onSubmit={submit}
              remember={remember} setRemember={setRemember} onForget={() => { store(null); setRemember(false); setForm(EMPTY); }} />
            <section className="k-card">
              <h2>What is a Janam Kundli?</h2>
              <p>A Janam Kundli, or Vedic birth chart, is a map of where the Sun, Moon, planets, Rahu and Ketu were at the date, time and place of your birth. It shows the rising sign (Lagna), the twelve houses and the Moon&rsquo;s Nakshatra.</p>
              <h2>What do you need?</h2>
              <p>Your date of birth, time of birth and place of birth. A birth time taken from a record is best, because the rising sign changes roughly every two hours.</p>
              <h2>What do you get?</h2>
              <p>Divisional charts from D1 to D60, Chalit, Karakamsha, Swamsa and transit charts, Ashtakavarga, Shad Bala, planetary positions, the twelve houses, Vimshottari dasha (Mahadasha, Antardasha, Pratyantardasha, Sookshma and Prana), Yogini dasha and notes to help you read your chart. You can download it as a PDF or print it.</p>
              <p>For a personal reading of your chart, see <a href="/birth-chart-analysis">birth chart analysis</a>.</p>
            </section>
          </>
        )}
      </main>
      <footer className="k-footer">City data © <a href="https://www.geonames.org" target="_blank" rel="noopener noreferrer">GeoNames</a> (CC BY 4.0) · Planetary data: NASA JPL</footer>
    </div>
  );
}
