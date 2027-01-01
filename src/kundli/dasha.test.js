import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import DashaSection from './DashaSection';
import { SYSTEMS, YEAR_DAYS, balanceAtBirth, mahadashas, runningAt, subPeriods } from './dasha';

const DAY = 86400000;
const birth = Date.parse('1995-08-15T10:30:00Z');
const years = (p) => (p.end - p.start) / DAY / YEAR_DAYS;
const SPAN = 360 / 27;

test('starts with the lord of the Moon nakshatra', () => {
  expect(mahadashas('vimshottari', 0, birth)[0].lord).toBe('Ketu');
  expect(mahadashas('vimshottari', 26.5 * SPAN, birth)[0].lord).toBe('Mercury'); // Revati
  expect(mahadashas('vimshottari', 3 * SPAN, birth)[0].lord).toBe('Moon'); // Rohini
});
test('balance at birth is the unexpired part of the nakshatra', () => {
  expect(balanceAtBirth('vimshottari', 0.5 * SPAN, birth)).toEqual({ lord: 'Ketu', text: '3 years 6 months 0 days' });
});
test('yogini start lord', () => {
  expect(mahadashas('yogini', 0, birth)[0].lord).toBe('Bhramari (Mars)'); // Ashwini: (1+3)%8 = 4th
  expect(mahadashas('yogini', 4 * SPAN, birth)[0].lord).toBe('Sankata (Rahu)'); // nakshatra 5: remainder 0 = 8th
});
test.each(Object.keys(SYSTEMS))('%s sub-periods fill the parent with no gaps at every level', (system) => {
  let parent = mahadashas(system, 123.456, birth)[2];
  for (let level = 1; level < SYSTEMS[system].levels; level += 1) {
    const subs = subPeriods(system, parent);
    expect(subs[0].lord).toBe(parent.lord);
    expect(subs[0].start).toBe(parent.start);
    subs.slice(1).forEach((s, i) => expect(s.start).toBe(subs[i].end));
    expect(Math.abs(subs[subs.length - 1].end - parent.end)).toBeLessThan(1000);
    parent = subs[3];
  }
});
test('known proportions: Venus antardasha in Venus is 40 months, Sun in Venus is 12', () => {
  const venus = mahadashas('vimshottari', SPAN, birth)[0];
  const subs = subPeriods('vimshottari', venus);
  expect(years(venus)).toBeCloseTo(20, 6);
  expect(years(subs[0]) * 12).toBeCloseTo(40, 6);
  expect(years(subs[1]) * 12).toBeCloseTo(12, 6);
});
test('running chain has five nested levels', () => {
  const chain = runningAt('vimshottari', 200, birth, Date.parse('2026-12-26T00:00:00Z'));
  expect(chain).toHaveLength(5);
  chain.slice(1).forEach((p, i) => { expect(p.start).toBeGreaterThanOrEqual(chain[i].start); expect(p.end).toBeLessThanOrEqual(chain[i].end + 1000); });
});
test('tapping a lord opens its sub-periods', () => {
  const kundli = { birth: { date: '1995-08-15', time: '10:30:00' }, meta: { offsetMinutes: 330 }, planets: [{ name: 'Moon', longitude: 353.5 }] };
  render(<DashaSection kundli={kundli} />);
  fireEvent.click(screen.getByRole('button', { name: 'Ketu: show Antardasha periods' }));
  expect(screen.getByRole('heading', { name: 'Antardasha periods' })).toBeTruthy();
});
