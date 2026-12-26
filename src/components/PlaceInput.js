import React, { useEffect, useRef, useState } from 'react';
import { searchPlaces } from '../kundli/api';
import './place-input.css';

// City search (worldwide, same database as the Free Kundli page).
// Typing a place that is not in the list is still accepted.
const label = (p) => [p.name, p.state, p.country].filter(Boolean).join(', ');

export default function PlaceInput({ id, value, onChange, required, placeholder, inputClassName }) {
  const [own, setOwn] = useState('');
  const text = value === undefined ? own : value;
  const [items, setItems] = useState([]);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false); // true only while this field is being typed in
  const [note, setNote] = useState('');
  const box = useRef(null);

  const update = (v) => {
    setOwn(v);
    if (onChange) onChange(v);
  };

  // Clear along with the surrounding form.
  useEffect(() => {
    const form = box.current && box.current.closest('form');
    if (!form) return undefined;
    const clear = () => { setOwn(''); setOpen(false); };
    form.addEventListener('reset', clear);
    return () => form.removeEventListener('reset', clear);
  }, []);

  useEffect(() => {
    if (!open || text.trim().length < 2) { setItems([]); setNote(''); return undefined; }
    const controller = new AbortController();
    setNote('Searching…');
    const timer = setTimeout(() => {
      searchPlaces(text.trim(), controller.signal)
        .then((d) => {
          setItems(d.places);
          setActive(-1);
          setNote(d.places.length ? '' : 'Not in the list. You can keep what you typed.');
        })
        .catch((e) => {
          if (e.name === 'AbortError') return;
          setItems([]);
          setNote('City list is not responding. You can type your city and country.');
        });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [text, open]);

  const choose = (p) => { update(label(p)); setOpen(false); };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') setOpen(false);
    if (!items.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((active + 1) % items.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active <= 0 ? items.length - 1 : active - 1); }
    if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(items[active]); }
  };

  return (
    <div className="place-input" ref={box}>
      <input id={id} type="text" className={inputClassName} value={text} required={required}
        placeholder={placeholder} autoComplete="off" aria-label="Place of birth"
        onChange={(e) => { setOpen(true); update(e.target.value); }}
        onBlur={() => setOpen(false)} onKeyDown={onKeyDown} />
      {open && (items.length > 0 || note) && (
        <ul>
          {items.map((p, i) => (
            <li key={p.id}>
              {/* preventDefault keeps the field focused until the click lands */}
              <button type="button" className={i === active ? 'active' : ''}
                onMouseDown={(e) => e.preventDefault()} onClick={() => choose(p)}>{label(p)}</button>
            </li>
          ))}
          {note && <li className="place-note">{note}</li>}
        </ul>
      )}
    </div>
  );
}
