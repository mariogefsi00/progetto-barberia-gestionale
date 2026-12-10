import { accoda, db } from './db';
import { normalizzaNome, pulisciNome } from '../domain/nomi';
import { salitoDiLivello } from '../domain/livelli';
import { statsCliente } from '../domain/statistiche';
import type { Appuntamento, Cliente, Livello } from '../domain/types';

type MetodoPagamento = 'contanti' | 'carta' | null;

function controllaPagamento(importoCent: number, metodo: MetodoPagamento) {
  if (!Number.isInteger(importoCent) || importoCent < 0) throw new Error('Importo non valido');
  if (importoCent === 0 && metodo !== null) throw new Error('Il Free non ha metodo di pagamento');
  if (importoCent > 0 && metodo === null) throw new Error('Scegli contanti o carta');
}

const tagliCliente = async (clienteId: string) =>
  db.appuntamenti.where('clienteId').equals(clienteId).filter((a) => a.stato === 'completato').count();

export async function trovaOCreaCliente(nome: string): Promise<Cliente> {
  const nomeNorm = normalizzaNome(nome);
  if (!nomeNorm) throw new Error('Nome cliente vuoto');
  return db.transaction('rw', db.clienti, db.coda, async () => {
    const esistente = await db.clienti.where('nomeNorm').equals(nomeNorm).first();
    if (esistente) return esistente;
    const c: Cliente = { id: crypto.randomUUID(), nome: pulisciNome(nome), nomeNorm, note: '', creatoIl: Date.now() };
    await db.clienti.add(c);
    await accoda('clienti', c.id, 'upsert');
    return c;
  });
}

export async function aggiungiAppuntamento(nomeCliente: string, inizio: number): Promise<Appuntamento> {
  const c = await trovaOCreaCliente(nomeCliente);
  const a: Appuntamento = {
    id: crypto.randomUUID(), clienteId: c.id, inizio, stato: 'programmato',
    importoCent: null, metodo: null, stimato: false, completatoIl: null,
  };
  await db.transaction('rw', db.appuntamenti, db.coda, async () => {
    await db.appuntamenti.add(a);
    await accoda('appuntamenti', a.id, 'upsert');
  });
  return a;
}

export async function completaTaglio(
  id: string, importoCent: number, metodo: MetodoPagamento,
): Promise<{ salitoA: Livello | null }> {
  controllaPagamento(importoCent, metodo);
  return db.transaction('rw', db.appuntamenti, db.coda, async () => {
    const a = await db.appuntamenti.get(id);
    if (!a) throw new Error('Appuntamento non trovato');
    const prima = await tagliCliente(a.clienteId);
    const giaFatto = a.stato === 'completato';
    await db.appuntamenti.update(id, { stato: 'completato', importoCent, metodo, completatoIl: Date.now() });
    await accoda('appuntamenti', id, 'upsert');
    return { salitoA: giaFatto ? null : salitoDiLivello(prima, prima + 1) };
  });
}

export async function aggiungiTaglioGiaFatto(
  nomeCliente: string, inizio: number, importoCent: number, metodo: MetodoPagamento,
): Promise<{ app: Appuntamento; salitoA: Livello | null }> {
  controllaPagamento(importoCent, metodo);
  const c = await trovaOCreaCliente(nomeCliente);
  return db.transaction('rw', db.appuntamenti, db.coda, async () => {
    const prima = await tagliCliente(c.id);
    const app: Appuntamento = {
      id: crypto.randomUUID(), clienteId: c.id, inizio, stato: 'completato',
      importoCent, metodo, stimato: false, completatoIl: Date.now(),
    };
    await db.appuntamenti.add(app);
    await accoda('appuntamenti', app.id, 'upsert');
    return { app, salitoA: salitoDiLivello(prima, prima + 1) };
  });
}

/** Toglie l'appuntamento; sul server viene solo segnato deleted = true. */
export async function annullaAppuntamento(id: string): Promise<void> {
  await db.transaction('rw', db.appuntamenti, db.coda, async () => {
    await db.appuntamenti.delete(id);
    await accoda('appuntamenti', id, 'delete');
  });
}

async function modificaAppuntamento(id: string, campi: Partial<Appuntamento>): Promise<void> {
  await db.transaction('rw', db.appuntamenti, db.coda, async () => {
    await db.appuntamenti.update(id, campi);
    await accoda('appuntamenti', id, 'upsert');
  });
}

async function modificaCliente(id: string, campi: Partial<Cliente>): Promise<void> {
  await db.transaction('rw', db.clienti, db.coda, async () => {
    await db.clienti.update(id, campi);
    await accoda('clienti', id, 'upsert');
  });
}

export async function riapriTaglio(id: string): Promise<void> {
  await modificaAppuntamento(id, { stato: 'programmato', importoCent: null, metodo: null, completatoIl: null });
}

export async function spostaAppuntamento(id: string, inizio: number): Promise<void> {
  await modificaAppuntamento(id, { inizio });
}

export async function aggiornaNoteCliente(id: string, note: string): Promise<void> {
  await modificaCliente(id, { note });
}

export async function rinominaCliente(id: string, nome: string): Promise<void> {
  const nomeNorm = normalizzaNome(nome);
  if (!nomeNorm) throw new Error('Nome cliente vuoto');
  await db.transaction('rw', db.clienti, db.coda, async () => {
    const altro = await db.clienti.where('nomeNorm').equals(nomeNorm).filter((c) => c.id !== id).first();
    if (altro) throw new Error(`Esiste già un cliente "${altro.nome}": usa Unisci`);
    await db.clienti.update(id, { nome: pulisciNome(nome), nomeNorm });
    await accoda('clienti', id, 'upsert');
  });
}

export async function unisciClienti(tenereId: string, eliminareId: string): Promise<void> {
  if (tenereId === eliminareId) return;
  await db.transaction('rw', db.clienti, db.appuntamenti, db.coda, async () => {
    const [tenere, eliminare] = await Promise.all([db.clienti.get(tenereId), db.clienti.get(eliminareId)]);
    if (!tenere || !eliminare) throw new Error('Cliente non trovato');
    const spostati = await db.appuntamenti.where('clienteId').equals(eliminareId).primaryKeys();
    await db.appuntamenti.where('clienteId').equals(eliminareId).modify({ clienteId: tenereId });
    for (const id of spostati) await accoda('appuntamenti', id, 'upsert');
    const note = [tenere.note, eliminare.note].map((n) => n.trim()).filter(Boolean);
    const unite = [...new Set(note)].join('\n');
    if (unite !== tenere.note) {
      await db.clienti.update(tenereId, { note: unite });
      await accoda('clienti', tenereId, 'upsert');
    }
    await db.clienti.delete(eliminareId);
    await accoda('clienti', eliminareId, 'delete');
  });
}

/** Elimina il cliente e tutti i suoi appuntamenti (spariscono anche dagli incassi).
 *  Sul server vengono solo segnati deleted = true. */
export async function eliminaCliente(id: string): Promise<void> {
  await db.transaction('rw', db.clienti, db.appuntamenti, db.coda, async () => {
    const apps = await db.appuntamenti.where('clienteId').equals(id).primaryKeys();
    await db.appuntamenti.bulkDelete(apps);
    for (const a of apps) await accoda('appuntamenti', a, 'delete');
    await db.clienti.delete(id);
    await accoda('clienti', id, 'delete');
  });
}

export type ClienteConStats = Cliente & { tagli: number; spesoCent: number; ultimaVisita: number | null };

export async function clientiConStats(): Promise<ClienteConStats[]> {
  const [clienti, apps] = await Promise.all([db.clienti.toArray(), db.appuntamenti.toArray()]);
  const perCliente = new Map<string, Appuntamento[]>();
  for (const a of apps) {
    const l = perCliente.get(a.clienteId);
    if (l) l.push(a);
    else perCliente.set(a.clienteId, [a]);
  }
  return clienti
    .map((c) => ({ ...c, ...statsCliente(perCliente.get(c.id) ?? []) }))
    .sort((a, b) => b.tagli - a.tagli || a.nome.localeCompare(b.nome, 'it'));
}

export async function getUltimoBackup(): Promise<number | null> {
  const v = (await db.meta.get('ultimoBackup'))?.valore;
  return typeof v === 'number' ? v : null;
}

export async function setUltimoBackup(t: number): Promise<void> {
  await db.meta.put({ chiave: 'ultimoBackup', valore: t });
}
