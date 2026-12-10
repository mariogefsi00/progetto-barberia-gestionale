# Gestionale

PWA (React + Vite) che funziona anche offline e si sincronizza con Supabase.

- I dati stanno su Supabase e sono accessibili solo da utenti collegati (vedi `supabase/sicurezza.sql`).
- Sul telefono resta una copia locale (IndexedDB) per l'uso offline; le modifiche partono appena torna la rete.
- Le cancellazioni non sono mai fisiche: si segna `deleted = true`.
- Pubblicazione automatica su GitHub Pages a ogni push su `main` (`.github/workflows/pubblica.yml`).

```bash
npm install
npm run dev
npm test
npm run build
```
