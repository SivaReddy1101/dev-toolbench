import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/index.css';

// A hosted copy should send the two isolation headers itself (public/_headers, vercel.json). Where the host cannot,
// a small service worker adds them; it takes over after one reload. Only on a secure (https) built site.
if (import.meta.env.PROD && !window.crossOriginIsolated && window.isSecureContext && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register(`${import.meta.env.BASE_URL}coi-sw.js`)
    .then((reg) => {
      const reloadOnce = () => {
        if (sessionStorage.getItem('dev-toolbench:coi-reload')) return;
        sessionStorage.setItem('dev-toolbench:coi-reload', '1');
        window.location.reload();
      };
      if (navigator.serviceWorker.controller) reloadOnce();
      else (reg.installing ?? reg.waiting)?.addEventListener('statechange', (e) => {
        if ((e.target as ServiceWorker).state === 'activated') reloadOnce();
      });
    })
    .catch(() => {
      // the XSLT engine will explain that it cannot start; everything else works without isolation
    });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
