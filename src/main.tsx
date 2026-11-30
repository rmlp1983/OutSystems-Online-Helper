/**
 * Browser entry point, loaded by `index.html` as a module script.
 *
 * Mounts the app into `#root` inside the app-wide providers (TanStack Query
 * and theme). Global styles (tokens and base rules) are imported once here.
 * The theme attribute is already set by `public/theme-init.js` before this
 * runs, so the first render doesn't flash the wrong theme.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { AppProviders } from './app/AppProviders';
import './styles/global.css';

const container = document.getElementById('root');
// Fail loudly if index.html and this file ever disagree on the mount point.
if (!container) throw new Error('Root element #root not found.');

createRoot(container).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>,
);
