import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import HoroscopeSection from './HoroscopeSection';

test('scrolls to the reading when a sign is chosen, not on later re-renders', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const scroll = jest.fn();
  window.HTMLElement.prototype.scrollIntoView = scroll;
  const el = document.createElement('div');
  const root = createRoot(el);
  await act(async () => { root.render(<HoroscopeSection />); });
  await act(async () => { await import('./calc'); });
  const cards = el.querySelectorAll('.h-card');

  await act(async () => { cards[0].click(); });
  expect(scroll).toHaveBeenCalledTimes(1);

  await act(async () => { root.render(<HoroscopeSection />); });
  await act(async () => { root.render(<HoroscopeSection />); });
  expect(scroll).toHaveBeenCalledTimes(1);

  await act(async () => { cards[1].click(); });
  expect(scroll).toHaveBeenCalledTimes(2);
  act(() => root.unmount());
});
