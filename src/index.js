import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const isKundli = window.location.pathname.replace(/\/+$/, '') === '/kundli';

const root = ReactDOM.createRoot(document.getElementById('root'));
const show = (Page) => root.render(
  <React.StrictMode>
    <Page />
  </React.StrictMode>
);
if (isKundli) import('./kundli/KundliPage').then((m) => show(m.default));
else show(App);
