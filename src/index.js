import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import LiveJyotish from './jyotish/LiveJyotish';

const route = window.location.pathname.replace(/\/+$/, '');
const isKundli = route === '/kundli';

const root = ReactDOM.createRoot(document.getElementById('root'));
const show = (Page) => root.render(
  <React.StrictMode>
    <Page />
    <LiveJyotish />
  </React.StrictMode>
);
if (isKundli) import('./kundli/KundliPage').then((m) => show(m.default));
else if (route === '/panchang') import('./panchang/PanchangPage').then((m) => show(m.default));
else show(App);
