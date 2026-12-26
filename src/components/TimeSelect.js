import React, { useEffect, useRef, useState } from 'react';
import './time-select.css';

// Hour / minute / AM-PM lists. The browser's own time box can look filled while holding no value.
// The value is "HH:MM" (24 hour), the same as <input type="time">, and "" until all three are chosen.
const EMPTY = { hour: '', minute: '', ampm: '' };
const two = (n) => String(n).padStart(2, '0');
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const toParts = (value) => {
  if (!value) return EMPTY;
  const [h, m] = value.split(':').map(Number);
  return { hour: String(h % 12 || 12), minute: String(m), ampm: h < 12 ? 'AM' : 'PM' };
};

const toValue = ({ hour, minute, ampm }) => {
  if (!hour || minute === '' || !ampm) return '';
  return `${two((Number(hour) % 12) + (ampm === 'PM' ? 12 : 0))}:${two(minute)}`;
};

export default function TimeSelect({ id, value, onChange, required, selectClassName }) {
  const [parts, setParts] = useState(() => toParts(value));
  const box = useRef(null);

  // Pick up a time chosen in another copy of this field.
  useEffect(() => { if (value) setParts(toParts(value)); }, [value]);

  // Clear along with the surrounding form.
  useEffect(() => {
    const form = box.current && box.current.closest('form');
    if (!form) return undefined;
    const clear = () => setParts(EMPTY);
    form.addEventListener('reset', clear);
    return () => form.removeEventListener('reset', clear);
  }, []);

  const change = (key, v) => {
    const next = { ...parts, [key]: v };
    setParts(next);
    if (onChange) onChange(toValue(next));
  };

  const list = (key, name, label, options) => (
    <select className={selectClassName} aria-label={name} required={required}
      value={parts[key]} onChange={(e) => change(key, e.target.value)}>
      <option value="">{label}</option>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  );

  return (
    <div className="time-select" ref={box}>
      {list('hour', 'Birth hour', id ? 'Hour' : 'Birth hour', range(1, 12).map((h) => [String(h), h]))}
      {list('minute', 'Birth minute', 'Min', range(0, 59).map((m) => [String(m), two(m)]))}
      {list('ampm', 'AM or PM', 'AM/PM', [['AM', 'AM'], ['PM', 'PM']])}
      {id && <input type="hidden" id={id} value={toValue(parts)} readOnly />}
    </div>
  );
}
