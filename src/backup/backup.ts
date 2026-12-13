import { format } from 'date-fns';
import { accoda, db } from '../db/db';
import { setUltimoBackup } from '../db/repo';
import type { Appuntamento, Cliente } from '../domain/types';

export interface FileBackup {
  app: 'goffi';
  versione: 1;
  creatoIl: number;
  clienti: Cliente[];
  appuntamenti: Appuntamento[];
}

const ERRORE = 'File di backup non valido';

export async function esportaBackup(): Promise<FileBackup> {
  const [clienti, appuntamenti] = await Promise.all([db.clienti.toArray(), db.appuntamenti.toArray()]);
  return { app: 'goffi', versione: 1, creatoIl: Date.now(), clienti, appuntamenti };
}

export function nomeFileBackup(t: number): string {
  return `barber-manager-backup-${format(t, 'yyyy-MM-dd')}.json`;
}

const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isNumONull = (v: unknown) => v === null || isNum(v);

function clienteValido(c: any): c is Cliente {
  return c && isStr(c.id) && isStr(c.nome) && isStr(c.nomeNorm) && isStr(c.note) && isNum(c.creatoIl);
}

function appValido(a: any): a is Appuntamento {
  return (
    a && isStr(a.id) && isStr(a.clienteId) && isNum(a.inizio) &&
    (a.stato === 'programmato' || a.stato === 'completato') &&
    isNumONull(a.importoCent) &&
    (a.metodo === null || ['contanti', 'carta', 'nonSpecificato'].includes(a.metodo)) &&
    typeof a.stimato === 'boolean' && isNumONull(a.completatoIl)
  );
}

function valida(testo: string): FileBackup {
  let f: any;
  try {
    f = JSON.parse(testo);
  } catch {
    throw new Error(ERRORE);
  }
  if (!f || f.app !== 'goffi' || f.versione !== 1 || !Array.isArray(f.clienti) || !Array.isArray(f.appuntamenti)) {
    throw new Error(ERRORE);
  }
  if (!f.clienti.every(clienteValido) || !f.appuntamenti.every(appValido)) throw new Error(ERRORE);
  const ids = new Set(f.clienti.map((c: Cliente) => c.id));
  if (!f.appuntamenti.every((a: Appuntamento) => ids.has(a.clienteId))) throw new Error(ERRORE);
  return f as FileBackup;
}

/** Ripristina dal backup UNENDO: rimette clienti e tagli del file (e li invia a Supabase),
 *  senza cancellare quello che nel file non c'è (es. prenotazioni fatte da Muse dopo il backup). */
export async function importaBackup(testo: string): Promise<{ clienti: number; appuntamenti: number }> {
  const f = valida(testo);
  await db.transaction('rw', db.clienti, db.appuntamenti, db.coda, async () => {
    await db.clienti.bulkPut(f.clienti);
    await db.appuntamenti.bulkPut(f.appuntamenti);
    for (const c of f.clienti) await accoda('clienti', c.id, 'upsert');
    for (const a of f.appuntamenti) await accoda('appuntamenti', a.id, 'upsert');
  });
  return { clienti: f.clienti.length, appuntamenti: f.appuntamenti.length };
}

/** Prepara il file di backup in anticipo (prima del tocco dell'utente). */
export async function preparaFileBackup(): Promise<File> {
  const nome = nomeFileBackup(Date.now());
  return new File([JSON.stringify(await esportaBackup())], nome, { type: 'application/json' });
}

/**
 * Apre il pannello Condividi (es. Google Drive); se non disponibile scarica il file.
 * Va chiamata direttamente nel gestore del tocco: su iOS `navigator.share` deve partire
 * senza attese precedenti, altrimenti Safari lo rifiuta (NotAllowedError).
 */
export function condividiFile(file: File): Promise<'condiviso' | 'scaricato'> {
  if (navigator.canShare?.({ files: [file] })) {
    return navigator
      .share({ files: [file], title: file.name }) // AbortError se l'utente annulla
      .then(() => setUltimoBackup(Date.now()))
      .then(() => 'condiviso' as const);
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return setUltimoBackup(Date.now()).then(() => 'scaricato' as const);
}
