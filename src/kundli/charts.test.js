import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import ChartSection from './ChartSection';
import StrengthSections from './StrengthSections';
import { chartList } from './chartList';

const planets = { Sun: 3, Moon: 11, Mars: 5, Mercury: 4, Jupiter: 7, Venus: 3, Saturn: 10, Rahu: 6, Ketu: 0 };
const varga = { ascendant: 5, planets };
const base = { planets: [], vargas: { d1: varga, d9: varga } };
const sarva = [28, 29, 30, 27, 28, 29, 28, 27, 29, 26, 30, 26];

test('a kundli from the older server still lists its charts', () => {
  expect(chartList(base).map((c) => c.key)).toEqual(['d1', 'd9']);
  const { container } = render(<StrengthSections kundli={base} />);
  expect(container.textContent).toBe('');
});
test('choosing a chart from the menu shows it', () => {
  const k = { ...base, ashtakavarga: { sarva, bhinna: {} } };
  render(<ChartSection kundli={k} style="north" onStyle={() => {}} />);
  fireEvent.change(screen.getByLabelText('Choose a chart'), { target: { value: 'av-sarva' } });
  expect(screen.getByRole('heading', { name: 'Sarvashtakavarga' })).toBeTruthy();
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Virgo 29 points');
});

test('planets are listed Sun to Saturn whatever order the server sends', () => {
  const zero = Array(12).fill(0);
  const bhinna = Object.fromEntries(['Jupiter', 'Mars', 'Mercury', 'Moon', 'Saturn', 'Sun', 'Venus'].map((n) => [n, zero]));
  expect(chartList({ ...base, ashtakavarga: { sarva, bhinna } }).slice(3).map((c) => c.label.split(' ')[0]))
    .toEqual(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']);
});

test('each chart shows its own degrees', () => {
  const k = { planets: [{ name: 'Sun', longitude: 12.5 }], ascendant: { longitude: 40 }, vargas: { d1: varga, d9: varga, d30: varga } };
  const [d1, d9, d30] = chartList(k);
  expect(d1.varga.degrees).toEqual({ Sun: 12.5, Asc: 10 });
  expect(d9.varga.degrees.Sun).toBeCloseTo(22.5);
  expect(d30.varga.degrees.Sun).toBeCloseTo(9.375); // Sun: 10 to 18 degrees of an odd sign
  render(<ChartSection kundli={k} style="north" onStyle={() => {}} />);
  expect(screen.getByRole('img').textContent).toContain('Su 12°30′');
});
