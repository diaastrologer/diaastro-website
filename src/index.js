import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const KundliPage = React.lazy(() => import('./kundli/KundliPage'));
const isKundli = window.location.pathname.replace(/\/+$/, '') === '/kundli';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    {isKundli ? <React.Suspense fallback={null}><KundliPage /></React.Suspense> : <App />}
  </React.StrictMode>
);
