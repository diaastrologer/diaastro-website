import React from 'react';
import { composeDate, dateParts } from './form';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// Three lists instead of the browser's calendar, so any year is one choice away.
export default function DateOfBirth({ form, onChange }) {
  const parts = dateParts(form);
  const change = (key, value) => {
    const next = { ...parts, [key]: value };
    onChange({ ...next, date: composeDate(next), fold: '' });
  };
  const list = (key, label, options) => (
    <select id={key === 'day' ? 'k-date' : `k-${key}`} aria-label={`Birth ${key}`} value={parts[key]} onChange={(e) => change(key, e.target.value)}>
      <option value="">{label}</option>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );
  return (
    <div className="k-dob">
      {list('day', 'Day', range(1, 31).map((d) => [String(d), d]))}
      {list('month', 'Month', MONTHS.map((m, i) => [String(i + 1), m]))}
      {list('year', 'Year', range(1900, new Date().getFullYear()).reverse().map((y) => [String(y), y]))}
    </div>
  );
}
