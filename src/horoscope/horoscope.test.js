import React from 'react';
import { render, screen } from '@testing-library/react';
import { horoscope } from './calc';
import LiveJyotish from '../jyotish/LiveJyotish';

test('each rashi counts the Moon from itself', () => {
  const h = horoscope(new Date('2027-01-01T06:00:00+05:30'));
  expect(h.signs).toHaveLength(12);
  expect(h.signs[h.moon].house).toBe(1);
  expect(new Set(h.signs.map((s) => s.house)).size).toBe(12);
  expect(h.colour).toBe('Pink'); // Friday
});

test('Live Jyotish opens WhatsApp', () => {
  render(<LiveJyotish />);
  expect(screen.getByRole('link', { name: /Live Jyotish/ }).getAttribute('href')).toContain('wa.me/918625815099');
});
