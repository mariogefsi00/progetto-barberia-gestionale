import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Appuntamento, Cliente } from '../domain/types';

/** Ora corrente, aggiornata ogni 30 secondi e quando l'app torna in primo piano. */
export function useOra(): number {
  const [ora, setOra] = useState(Date.now());
  useEffect(() => {
    const agg = () => setOra(Date.now());
    const id = setInterval(agg, 30_000);
    document.addEventListener('visibilitychange', agg);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', agg);
    };
  }, []);
  return ora;
}

export function useDati(): { apps: Appuntamento[]; clienti: Map<string, Cliente>; pronto: boolean } {
  const apps = useLiveQuery(() => db.appuntamenti.orderBy('inizio').toArray(), []);
  const clienti = useLiveQuery(async () => new Map((await db.clienti.toArray()).map((c) => [c.id, c])), []);
  return { apps: apps ?? [], clienti: clienti ?? new Map(), pronto: apps !== undefined && clienti !== undefined };
}
