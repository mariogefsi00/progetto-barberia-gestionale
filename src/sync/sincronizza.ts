import { accoda, db, type Tabella, type VoceCoda } from '../db/db';
import type { Appuntamento, Cliente } from '../domain/types';
import type { RigaServer, Server } from './server';

const GIA_SINCRONIZZATO = 'sincronizzato';
const cursore = (t: Tabella) => `cursore:${t}`;

function comeCliente(r: Record<string, unknown>): Cliente {
  return { id: r.id as string, nome: r.nome as string, nomeNorm: r.nomeNorm as string, note: (r.note as string) ?? '', creatoIl: Number(r.creatoIl) };
}

function comeAppuntamento(r: Record<string, unknown>): Appuntamento {
  return {
    id: r.id as string,
    clienteId: r.clienteId as string,
    inizio: Number(r.inizio),
    stato: r.stato as Appuntamento['stato'],
    importoCent: r.importoCent === null || r.importoCent === undefined ? null : Number(r.importoCent),
    metodo: (r.metodo as Appuntamento['metodo']) ?? null,
    stimato: Boolean(r.stimato),
    completatoIl: r.completatoIl === null || r.completatoIl === undefined ? null : Number(r.completatoIl),
  };
}

/** Allinea app e Supabase: prima invia le modifiche locali, poi scarica le novità.
 *  Al primo accesso i dati locali vengono sostituiti da quelli del server (che è la fonte di verità). */
export async function sincronizza(server: Server): Promise<void> {
  const primo = !(await db.meta.get(GIA_SINCRONIZZATO));
  if (primo) {
    await db.transaction('rw', db.clienti, db.appuntamenti, db.coda, db.meta, async () => {
      await Promise.all([db.clienti.clear(), db.appuntamenti.clear(), db.coda.clear()]);
      await db.meta.bulkDelete([cursore('clienti'), cursore('appuntamenti')]);
    });
  } else {
    await invia(server);
  }
  await scarica(server);
  if (primo) await db.meta.put({ chiave: GIA_SINCRONIZZATO, valore: Date.now() });
}

async function invia(server: Server, tentativo = 0): Promise<void> {
  const voci = await db.coda.orderBy('t').toArray();
  if (!voci.length) return;
  const di = (tab: Tabella, op: VoceCoda['op']) => voci.filter((v) => v.tabella === tab && v.op === op);

  try {
    const clienti = di('clienti', 'upsert');
    const righeC = (await db.clienti.bulkGet(clienti.map((v) => v.id))).filter((c): c is Cliente => !!c);
    if (righeC.length) await server.invia('clienti', righeC.map((c) => ({ ...c, deleted: false })));
  } catch (e) {
    const doppio = (e as { nomeNormDoppio?: string }).nomeNormDoppio;
    if (doppio && tentativo < 3) {
      await usaClienteDelServer(server, doppio);
      return invia(server, tentativo + 1);
    }
    throw e;
  }

  const apps = di('appuntamenti', 'upsert');
  const righeA = (await db.appuntamenti.bulkGet(apps.map((v) => v.id))).filter((a): a is Appuntamento => !!a);
  if (righeA.length) await server.invia('appuntamenti', righeA.map((a) => ({ ...a, deleted: false })));

  const cancA = di('appuntamenti', 'delete');
  if (cancA.length) await server.segnaCancellati('appuntamenti', cancA.map((v) => v.id));
  const cancC = di('clienti', 'delete');
  if (cancC.length) await server.segnaCancellati('clienti', cancC.map((v) => v.id));

  // tolgo dalla coda solo le voci non modificate nel frattempo
  await db.transaction('rw', db.coda, async () => {
    for (const v of voci) {
      const ora = await db.coda.get(v.chiave);
      if (ora && ora.t === v.t && ora.op === v.op) await db.coda.delete(v.chiave);
    }
  });
}

/** Sul server esiste già un cliente vivo con questo nome (es. creato da Muse): sposto lì i tagli del doppione locale. */
async function usaClienteDelServer(server: Server, nomeNorm: string): Promise<void> {
  const delServer = await server.clienteVivoPerNome(nomeNorm);
  if (!delServer) return;
  const buono = comeCliente(delServer);
  await db.transaction('rw', db.clienti, db.appuntamenti, db.coda, async () => {
    const locali = await db.clienti.where('nomeNorm').equals(nomeNorm).filter((c) => c.id !== buono.id).toArray();
    await db.clienti.put(buono);
    for (const l of locali) {
      const spostati = await db.appuntamenti.where('clienteId').equals(l.id).primaryKeys();
      await db.appuntamenti.where('clienteId').equals(l.id).modify({ clienteId: buono.id });
      for (const id of spostati) await accoda('appuntamenti', id, 'upsert');
      await db.clienti.delete(l.id);
      await db.coda.delete(`clienti:${l.id}`);
    }
  });
}

async function scarica(server: Server): Promise<void> {
  for (const tabella of ['clienti', 'appuntamenti'] as const) {
    const da = (await db.meta.get(cursore(tabella)))?.valore;
    const righe = await server.scarica(tabella, typeof da === 'string' ? da : null);
    if (!righe.length) continue;
    await applica(tabella, righe);
  }
}

async function applica(tabella: Tabella, righe: RigaServer[]): Promise<void> {
  await db.transaction('rw', db.clienti, db.appuntamenti, db.coda, db.meta, async () => {
    const inSospeso = new Set(await db.coda.toCollection().primaryKeys());
    let ultimo = '';
    for (const r of righe) {
      if (r.updated_at > ultimo) ultimo = r.updated_at;
      if (inSospeso.has(`${tabella}:${r.id}`)) continue; // vince la modifica locale non ancora inviata
      if (tabella === 'clienti') {
        if (r.deleted) await db.clienti.delete(r.id);
        else await db.clienti.put(comeCliente(r));
      } else if (r.deleted) await db.appuntamenti.delete(r.id);
      else await db.appuntamenti.put(comeAppuntamento(r));
    }
    if (ultimo) await db.meta.put({ chiave: cursore(tabella), valore: ultimo });
  });
}
