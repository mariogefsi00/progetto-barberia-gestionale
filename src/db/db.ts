import Dexie, { type EntityTable } from 'dexie';
import type { Appuntamento, Cliente } from '../domain/types';
import { inDemo } from '../demo/modalita';

export interface Meta {
  chiave: string;
  valore: number | string;
}

export type Tabella = 'clienti' | 'appuntamenti';

/** Modifica locale ancora da inviare a Supabase (una sola voce per riga: vale l'ultima). */
export interface VoceCoda {
  chiave: string; // `${tabella}:${id}`
  tabella: Tabella;
  id: string;
  op: 'upsert' | 'delete';
  t: number;
}

export class GoffiDB extends Dexie {
  clienti!: EntityTable<Cliente, 'id'>;
  appuntamenti!: EntityTable<Appuntamento, 'id'>;
  meta!: EntityTable<Meta, 'chiave'>;
  coda!: EntityTable<VoceCoda, 'chiave'>;

  constructor() {
    // in demo un database a parte: i dati veri non vengono mai toccati
    super(inDemo() ? 'barber-demo' : 'goffi');
    this.version(1).stores({
      clienti: 'id, nomeNorm',
      appuntamenti: 'id, clienteId, inizio, stato',
      meta: 'chiave',
    });
    this.version(2).stores({ coda: 'chiave, t' });
  }
}

export const db = new GoffiDB();

/** Registra una modifica da inviare al server. Va chiamata dentro una transazione che include db.coda. */
export function accoda(tabella: Tabella, id: string, op: VoceCoda['op']): Promise<string> {
  return db.coda.put({ chiave: `${tabella}:${id}`, tabella, id, op, t: Date.now() });
}
