import React, { useEffect, useState } from 'react';
import { searchPlaces } from './api';

export const placeLabel = (p) => [p.name, p.state, p.country].filter(Boolean).join(', ');

export default function BirthPlaceAutocomplete({ text, selected, onChange }) {
  const [items, setItems] = useState([]);
  const [active, setActive] = useState(0);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (selected || text.trim().length < 2) { setItems([]); setNote(''); return undefined; }
    const controller = new AbortController();
    setNote('Searching…');
    const timer = setTimeout(() => {
      searchPlaces(text.trim(), controller.signal)
        .then((d) => { setItems(d.places); setActive(0); setNote(d.places.length ? '' : 'No match. Try a nearby town, or enter coordinates in Advanced settings.'); })
        .catch((e) => { if (e.name !== 'AbortError') setNote('Could not search just now. The server may be waking up; keep typing or try again.'); });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [text, selected]);

  const choose = (p) => { setItems([]); onChange(placeLabel(p), p); };
  const onKeyDown = (e) => {
    if (!items.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((active + 1) % items.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((active - 1 + items.length) % items.length); }
    if (e.key === 'Enter') { e.preventDefault(); choose(items[active]); }
    if (e.key === 'Escape') setItems([]);
  };

  return (
    <div className="k-place">
      <input id="k-place" type="text" value={text} autoComplete="off" placeholder="Start typing your city"
        role="combobox" aria-expanded={items.length > 0} aria-controls="k-place-list"
        onChange={(e) => onChange(e.target.value, null)} onKeyDown={onKeyDown} />
      {items.length > 0 && (
        <ul id="k-place-list" role="listbox">
          {items.map((p, i) => (
            <li key={p.id} role="option" aria-selected={i === active}>
              <button type="button" className={i === active ? 'active' : ''} onClick={() => choose(p)}>{placeLabel(p)}</button>
            </li>
          ))}
        </ul>
      )}
      {note && !selected && <small>{note}</small>}
      {selected && <small>{selected.lat.toFixed(2)}°, {selected.lon.toFixed(2)}° · {selected.timezone}</small>}
    </div>
  );
}
