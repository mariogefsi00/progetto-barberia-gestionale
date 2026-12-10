import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { richiediPersistenza } from './db/persistenza';

richiediPersistenza();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
