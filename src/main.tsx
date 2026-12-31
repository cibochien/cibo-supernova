import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './styles/modal-surface.css';
import './styles/mobile-optimize.css';
import './styles/panel-transitions.css';
import './styles/tool-skins.css';
import './styles/perf-tiers.css';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener(
    'load',
    () => {
      void navigator.serviceWorker.register('./sw.js');
    },
    { once: true },
  );
}
