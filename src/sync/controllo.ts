import { useSyncExternalStore } from 'react';
import { db } from '../db/db';
import { NonAutenticato, tokenValido } from './auth';
import { sincronizza } from './sincronizza';
import { ServerSupabase } from './supabase';

export interface StatoSync {
  fase: 'ferma' | 'sincronizzo' | 'ok' | 'offline' | 'accesso';
  ultima: number | null;
  inAttesa: number;
}

/** Fa partire una sincronizzazione alla volta e tiene lo stato per l'interfaccia. */
export function creaControllo(esegui: () => Promise<void>, adesso: () => number = Date.now) {
  let stato: StatoSync = { fase: 'ferma', ultima: null, inAttesa: 0 };
  const ascoltatori = new Set<() => void>();
  let corsa: Promise<void> | null = null;
  let ancora = false;

  const imposta = (s: Partial<StatoSync>) => {
    stato = { ...stato, ...s };
    ascoltatori.forEach((a) => a());
  };

  async function giro(): Promise<void> {
    imposta({ fase: 'sincronizzo' });
    try {
      await esegui();
      imposta({ fase: 'ok', ultima: adesso(), inAttesa: await db.coda.count() });
    } catch (e) {
      imposta({ fase: e instanceof NonAutenticato ? 'accesso' : 'offline', inAttesa: await db.coda.count() });
    }
  }

  function sincronizzaOra(): Promise<void> {
    if (corsa) {
      ancora = true; // arrivata una richiesta mentre ne girava un'altra: rifaccio dopo
      return corsa;
    }
    corsa = (async () => {
      do {
        ancora = false;
        await giro();
      } while (ancora && stato.fase === 'ok');
    })().finally(() => (corsa = null));
    return corsa;
  }

  return {
    sincronizzaOra,
    stato: () => stato,
    ascolta(a: () => void) {
      ascoltatori.add(a);
      return () => ascoltatori.delete(a);
    },
  };
}

const server = new ServerSupabase(() => tokenValido());
export const controllo = creaControllo(() => sincronizza(server));

let avviato = false;
let attesa: ReturnType<typeof setTimeout> | undefined;

/** Sincronizza subito, poi ogni 30 secondi con l'app aperta, al ritorno della rete
 *  e poco dopo ogni modifica fatta nell'app. */
export function avviaSincronizzazione(): void {
  if (avviato) return;
  avviato = true;
  const presto = () => {
    clearTimeout(attesa);
    attesa = setTimeout(() => controllo.sincronizzaOra(), 1500);
  };
  db.coda.hook('creating', presto);
  db.coda.hook('updating', presto);
  setInterval(() => document.visibilityState === 'visible' && controllo.sincronizzaOra(), 30_000);
  window.addEventListener('online', () => controllo.sincronizzaOra());
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && controllo.sincronizzaOra());
  controllo.sincronizzaOra();
}

export function useStatoSync(): StatoSync {
  return useSyncExternalStore(controllo.ascolta, controllo.stato);
}
