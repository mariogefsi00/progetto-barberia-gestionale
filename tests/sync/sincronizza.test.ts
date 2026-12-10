import { db } from '../../src/db/db';
import * as repo from '../../src/db/repo';
import { sincronizza } from '../../src/sync/sincronizza';
import type { RigaServer, Server } from '../../src/sync/server';
import type { Tabella } from '../../src/db/db';

/** Supabase finto in memoria: upsert per id, updated_at crescente, nomeNorm unico tra i vivi. */
class ServerFinto implements Server {
  righe: Record<Tabella, Map<string, RigaServer>> = { clienti: new Map(), appuntamenti: new Map() };
  orologio = 0;
  chiamate: string[] = [];
  private ts() {
    this.orologio++;
    return `2026-12-10T10:00:${String(this.orologio).padStart(2, '0')}.000000+00:00`;
  }
  metti(tabella: Tabella, riga: Record<string, unknown>) {
    const vecchia = this.righe[tabella].get(riga.id as string);
    this.righe[tabella].set(riga.id as string, { ...vecchia, deleted: false, ...riga, updated_at: this.ts() } as RigaServer);
  }
  async scarica(tabella: Tabella, dopo: string | null) {
    this.chiamate.push(`scarica:${tabella}:${dopo ?? '-'}`);
    return [...this.righe[tabella].values()]
      .filter((r) => !dopo || r.updated_at > dopo)
      .sort((a, b) => a.updated_at.localeCompare(b.updated_at));
  }
  async invia(tabella: Tabella, righe: Record<string, unknown>[]) {
    this.chiamate.push(`invia:${tabella}:${righe.length}`);
    for (const r of righe) {
      if (tabella === 'clienti') {
        const doppio = [...this.righe.clienti.values()].find(
          (c) => !c.deleted && c.id !== r.id && c.nomeNorm === r.nomeNorm,
        );
        if (doppio) throw Object.assign(new Error('duplicato'), { nomeNormDoppio: r.nomeNorm as string });
      }
      this.metti(tabella, r);
    }
  }
  async segnaCancellati(tabella: Tabella, ids: string[]) {
    this.chiamate.push(`cancella:${tabella}:${ids.length}`);
    for (const id of ids) {
      const r = this.righe[tabella].get(id);
      if (r) this.metti(tabella, { ...r, deleted: true });
    }
  }
  async clienteVivoPerNome(nomeNorm: string) {
    return [...this.righe.clienti.values()].find((c) => !c.deleted && c.nomeNorm === nomeNorm) ?? null;
  }
}

const t0 = new Date(2026, 11, 10, 17, 0).getTime();
const cliente = (id: string, nome: string) => ({ id, nome, nomeNorm: nome.toLowerCase(), note: '', creatoIl: 1 });
const app = (id: string, clienteId: string, extra: Record<string, unknown> = {}) => ({
  id, clienteId, inizio: t0, stato: 'completato', importoCent: 1000, metodo: 'contanti', stimato: false, completatoIl: 1, ...extra,
});

let s: ServerFinto;
beforeEach(async () => {
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear(), db.meta.clear(), db.coda.clear()]);
  s = new ServerFinto();
});

test('primo accesso: i dati locali vecchi vengono sostituiti da quelli del server', async () => {
  await db.clienti.add(cliente('vecchio', 'Vecchio'));
  s.metti('clienti', cliente('c1', 'Marco'));
  s.metti('appuntamenti', app('a1', 'c1'));
  await sincronizza(s);
  expect((await db.clienti.toArray()).map((c) => c.id)).toEqual(['c1']);
  const a = await db.appuntamenti.get('a1');
  expect(a).toMatchObject({ clienteId: 'c1', importoCent: 1000 });
  expect(a).not.toHaveProperty('updated_at');
  expect(a).not.toHaveProperty('deleted');
});

test('modifiche locali inviate al server, poi la coda si svuota', async () => {
  await sincronizza(s);
  const a = await repo.aggiungiAppuntamento('Luca', t0);
  await sincronizza(s);
  expect(s.righe.clienti.get(a.clienteId)).toMatchObject({ nome: 'Luca', deleted: false });
  expect(s.righe.appuntamenti.get(a.id)).toMatchObject({ stato: 'programmato', deleted: false });
  expect(await db.coda.count()).toBe(0);
});

test('i clienti vengono inviati prima degli appuntamenti', async () => {
  await sincronizza(s);
  await repo.aggiungiAppuntamento('Luca', t0);
  s.chiamate = [];
  await sincronizza(s);
  const invii = s.chiamate.filter((c) => c.startsWith('invia'));
  expect(invii[0]).toMatch(/^invia:clienti/);
  expect(invii[1]).toMatch(/^invia:appuntamenti/);
});

test('cancellazione in app → deleted = true sul server, mai cancellazione fisica', async () => {
  s.metti('clienti', cliente('c1', 'Marco'));
  s.metti('appuntamenti', app('a1', 'c1'));
  await sincronizza(s);
  await repo.annullaAppuntamento('a1');
  await sincronizza(s);
  expect(s.righe.appuntamenti.get('a1')).toMatchObject({ deleted: true });
  expect(await db.appuntamenti.get('a1')).toBeUndefined();
  await sincronizza(s);
  expect(await db.appuntamenti.get('a1')).toBeUndefined(); // non torna
});

test('una prenotazione di Muse sul server compare in app', async () => {
  s.metti('clienti', cliente('c1', 'Marco'));
  await sincronizza(s);
  s.metti('appuntamenti', app('muse1', 'c1', { stato: 'programmato', importoCent: null, metodo: null, completatoIl: null }));
  await sincronizza(s);
  expect(await db.appuntamenti.get('muse1')).toMatchObject({ stato: 'programmato' });
});

test('deleted = true sul server → sparisce dall\'app', async () => {
  s.metti('clienti', cliente('c1', 'Marco'));
  s.metti('appuntamenti', app('a1', 'c1'));
  await sincronizza(s);
  s.metti('appuntamenti', { ...s.righe.appuntamenti.get('a1')!, deleted: true });
  await sincronizza(s);
  expect(await db.appuntamenti.get('a1')).toBeUndefined();
});

test('dopo il primo accesso scarica solo le novità', async () => {
  s.metti('clienti', cliente('c1', 'Marco'));
  s.metti('appuntamenti', app('a1', 'c1'));
  await sincronizza(s);
  s.chiamate = [];
  await sincronizza(s);
  expect(s.chiamate.filter((c) => c.startsWith('scarica')).every((c) => !c.endsWith(':-'))).toBe(true);
});

test('una modifica locale non ancora inviata non viene sovrascritta dal server', async () => {
  s.metti('clienti', cliente('c1', 'Marco'));
  await sincronizza(s);
  await repo.aggiornaNoteCliente('c1', 'nota locale');
  s.metti('clienti', { ...s.righe.clienti.get('c1')!, note: 'nota server' });
  const scarica = s.scarica.bind(s);
  // il server risponde prima dell'invio: simuliamo scaricando senza inviare
  s.invia = async () => { throw new Error('offline'); };
  await sincronizza(s).catch(() => {});
  expect((await db.clienti.get('c1'))!.note).toBe('nota locale');
  void scarica;
});

test('offline: l\'errore non perde le modifiche, che partono alla volta dopo', async () => {
  await sincronizza(s);
  const a = await repo.aggiungiAppuntamento('Luca', t0);
  const invia = s.invia.bind(s);
  s.invia = async () => { throw new Error('offline'); };
  await expect(sincronizza(s)).rejects.toThrow('offline');
  expect(await db.coda.count()).toBe(2);
  s.invia = invia;
  await sincronizza(s);
  expect(s.righe.appuntamenti.has(a.id)).toBe(true);
  expect(await db.coda.count()).toBe(0);
});

test('stesso nome già sul server (es. creato da Muse): unisce sul cliente del server', async () => {
  await sincronizza(s);
  s.metti('clienti', cliente('server-marco', 'Marco'));
  const a = await repo.aggiungiAppuntamento('Marco', t0); // creato offline con un altro id
  expect(a.clienteId).not.toBe('server-marco');
  await sincronizza(s);
  expect(s.righe.appuntamenti.get(a.id)).toMatchObject({ clienteId: 'server-marco' });
  expect(await db.clienti.get(a.clienteId)).toBeUndefined();
  expect((await db.appuntamenti.get(a.id))!.clienteId).toBe('server-marco');
  expect(await db.coda.count()).toBe(0);
});
