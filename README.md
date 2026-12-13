# Barber Manager

Gestionale per barbieri: agenda, chiusura dei tagli con incasso, statistiche e clienti fedeli. È un'app web installabile sull'iPhone (PWA), funziona anche offline e si sincronizza con Supabase.

**[▶ Provala](https://mariogefsi00.github.io/progetto-barberia-gestionale/)** → tocca *Prova senza account*: si apre con dati di esempio, salvati solo sul tuo dispositivo.

> Pensata per i barbieri che lavorano da soli e vogliono tenere sotto controllo agenda, clienti e incassi dal telefono. Sviluppata con **[Claude Code](https://claude.com/claude-code)**.

## Cosa fa

- **Oggi**: incasso del giorno col confronto con lo stesso giorno della settimana prima, tagli da chiudere con un tocco (Free · 5 € · 10 € · importo libero · annullato), contanti o carta.
- **Agenda**: settimana a colpo d'occhio, appuntamenti a quarti d'ora da 30 minuti, sposta / chiudi / elimina.
- **+ al centro**: nuovo appuntamento o taglio già fatto, con calendario e orari sempre visibili.
- **Incassi**: oggi, settimana, mese, da sempre; grafico per giorno, media a taglio, contanti/carta, confronto col periodo prima.
- **Clienti**: podio dei più fedeli, livelli ✂️ 💈 💎 👑 con barra verso il livello successivo, note e storico.
- **Condividi su WhatsApp**: il cliente riceve un link e aggiunge l'appuntamento al suo calendario.
- **Backup** in JSON da salvare dove vuoi (es. Google Drive) e ripristino.

## Come è fatta

```
 iPhone (PWA, React)
 ┌──────────────────────────────┐
 │ interfaccia ⇄ IndexedDB      │   funziona anche senza rete
 │              (copia locale)  │
 │      coda delle modifiche ──────► Supabase (Postgres + RLS)
 │      ◄── novità per updated_at ─┘  login obbligatorio
 └──────────────────────────────┘
```

- **Offline-first**: l'app legge sempre dalla copia locale (Dexie / IndexedDB). Ogni modifica finisce in una **coda** e parte appena c'è rete; le novità arrivano scaricando solo le righe cambiate (`updated_at`), ogni 30 secondi e al ritorno nell'app.
- **Niente cancellazioni fisiche**: si segna `deleted = true` (tombstone), così una riga tolta non ricompare da un altro dispositivo.
- **Sicurezza**: Row Level Security su Postgres, accesso solo da utenti autenticati, iscrizioni chiuse, nessun permesso di `DELETE`. Nel client c'è solo la chiave *publishable*. Script in [`supabase/sicurezza.sql`](supabase/sicurezza.sql).
- **Senza dipendenze pesanti**: Supabase via REST (`fetch`), grafici in SVG, ~120 KB gzip in tutto.
- **Test**: oltre 150 test (Vitest + Testing Library) su logica, sincronizzazione, backup e interfaccia.
- **Pubblicazione** automatica su GitHub Pages con GitHub Actions.

**Stack**: React 19 · TypeScript · Vite · Dexie · vite-plugin-pwa · Supabase · Vitest · date-fns

## Avvio in locale

```bash
npm install
npm run dev      # http://localhost:5173/progetto-barberia-gestionale/
npm test
npm run build
```

---

### English

**Barber Manager** is an offline-first PWA for barbers: daily agenda, one-tap checkout of each haircut, revenue analytics and a client loyalty ranking. Local IndexedDB copy with an outbox that syncs to Supabase (Postgres + RLS, soft deletes, incremental pull by `updated_at`). Built with React, TypeScript and Vite, 150+ tests, developed with Claude Code. **[Try the demo](https://mariogefsi00.github.io/progetto-barberia-gestionale/)** → *Prova senza account*.
