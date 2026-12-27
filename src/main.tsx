import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/index.css';
import { App } from '@/app/App';
import { applyTimePicks } from '@/features/shared/timePicks';

// Once per visit, before the first render, so the pages open with the time’s kind of food.
applyTimePicks();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
