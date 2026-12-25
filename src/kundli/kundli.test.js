import React from 'react';
import { render, screen } from '@testing-library/react';
import Chart from './Chart';
import { chartShapes } from './chartShapes';
import { EMPTY, composeDate, composeTime, toRequest, validate } from './form';

const varga = { ascendant: 5, planets: { Sun: 3, Moon: 11, Mars: 5, Mercury: 4, Jupiter: 7, Venus: 3, Saturn: 10, Rahu: 6, Ketu: 0 } };

test('required fields are reported', () => {
  expect(Object.keys(validate(EMPTY)).sort()).toEqual(['date', 'gender', 'name', 'place', 'time']);
});
test('bad dates and coordinates are rejected', () => {
  const f = { ...EMPTY, name: 'A', gender: 'male', date: '1850-01-01', time: '10:00', latitude: '80', longitude: '0', offsetHours: '0' };
  expect(Object.keys(validate(f)).sort()).toEqual(['date', 'latitude']);
});
test('request shape', () => {
  const f = { ...EMPTY, name: ' A ', gender: 'male', date: '1995-08-15', time: '10:30', place: { id: 7 }, offsetHours: '5.5' };
  expect(toRequest(f)).toEqual({ name: 'A', gender: 'male', dateOfBirth: '1995-08-15', timeOfBirth: '10:30',
    birthPlace: { placeId: 7, utcOffsetMinutes: 330 }, settings: { ayanamsa: 'lahiri' } });
});
test.each(['north', 'south'])('%s chart shows every planet once', (style) => {
  const words = chartShapes(style, varga).texts.flatMap((t) => t.t.split(' '));
  ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'].forEach((p) => expect(words.filter((w) => w === p)).toHaveLength(1));
});
test('chart renders with a description', () => {
  render(<Chart style="north" varga={varga} title="D1 Rashi" />);
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Ascendant Virgo');
});
test('date is built from day, month and year', () => {
  expect(composeDate({ day: '4', month: '1', year: '1983' })).toBe('1983-01-04');
  expect(composeDate({ day: '31', month: '2', year: '1983' })).toBe('');
  expect(composeDate({ day: '4', month: '', year: '1983' })).toBe('');
});
test('time is built from hour, minute and AM/PM', () => {
  expect(composeTime({ hour: '8', minute: '5', ampm: 'AM' })).toBe('08:05');
  expect(composeTime({ hour: '12', minute: '0', ampm: 'AM' })).toBe('00:00');
  expect(composeTime({ hour: '12', minute: '30', ampm: 'PM' })).toBe('12:30');
  expect(composeTime({ hour: '5', minute: '35', ampm: '' })).toBe('');
});
