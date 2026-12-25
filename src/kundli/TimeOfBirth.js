import React from 'react';
import { composeTime, timeParts } from './form';

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const two = (n) => String(n).padStart(2, '0');

// Lists instead of the browser's time box, which can look filled while holding no value.
export default function TimeOfBirth({ form, onChange }) {
  const parts = timeParts(form);
  const change = (key, value) => {
    const next = { ...parts, [key]: value };
    onChange({ ...next, time: composeTime(next), fold: '' });
  };
  const list = (key, id, name, label, options) => (
    <select id={id} aria-label={name} value={parts[key]} onChange={(e) => change(key, e.target.value)}>
      <option value="">{label}</option>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );
  return (
    <div className="k-dob">
      {list('hour', 'k-time', 'Birth hour', 'Hour', range(1, 12).map((h) => [String(h), h]))}
      {list('minute', 'k-minute', 'Birth minute', 'Minute', range(0, 59).map((m) => [String(m), two(m)]))}
      {list('ampm', 'k-ampm', 'AM or PM', 'AM/PM', [['AM', 'AM'], ['PM', 'PM']])}
    </div>
  );
}
