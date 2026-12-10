import { db } from '../../src/db/db';
import * as repo from '../../src/db/repo';

const t0 = new Date(2026, 11, 10, 17, 0).getTime();
const coda = async () => (await db.coda.toArray()).map((c) => `${c.op}:${c.tabella}:${c.id}`).sort();

beforeEach(async () => {
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear(), db.meta.clear(), db.coda.clear()]);
});

test('nuovo appuntamento: in coda cliente e appuntamento da inviare', async () => {
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  expect(await coda()).toEqual([`upsert:appuntamenti:${a.id}`, `upsert:clienti:${a.clienteId}`].sort());
});

test('modifiche ripetute alla stessa riga restano una sola voce in coda', async () => {
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  await repo.spostaAppuntamento(a.id, t0 + 900_000);
  await repo.completaTaglio(a.id, 1000, 'contanti');
  expect((await db.coda.toArray()).filter((c) => c.id === a.id)).toHaveLength(1);
});

test('annullare un appuntamento lo segna come da cancellare (mai cancellazione fisica sul server)', async () => {
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  await db.coda.clear();
  await repo.annullaAppuntamento(a.id);
  expect(await coda()).toEqual([`delete:appuntamenti:${a.id}`]);
  expect(await db.appuntamenti.get(a.id)).toBeUndefined();
});

test('eliminare un cliente segna da cancellare anche i suoi appuntamenti', async () => {
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  const b = await repo.aggiungiAppuntamento('Marco', t0 + 3_600_000);
  await db.coda.clear();
  await repo.eliminaCliente(a.clienteId);
  expect(await coda()).toEqual(
    [`delete:appuntamenti:${a.id}`, `delete:appuntamenti:${b.id}`, `delete:clienti:${a.clienteId}`].sort(),
  );
});

test('unire clienti: appuntamenti spostati da inviare, cliente assorbito da cancellare', async () => {
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  const b = await repo.aggiungiAppuntamento('Marco R', t0 + 3_600_000);
  await db.coda.clear();
  await repo.unisciClienti(a.clienteId, b.clienteId);
  const c = await coda();
  expect(c).toContain(`upsert:appuntamenti:${b.id}`);
  expect(c).toContain(`delete:clienti:${b.clienteId}`);
});

test('note e nome del cliente finiscono in coda', async () => {
  const c = await repo.trovaOCreaCliente('Marco');
  await db.coda.clear();
  await repo.aggiornaNoteCliente(c.id, 'sfumatura');
  await repo.rinominaCliente(c.id, 'Marco Rossi');
  expect(await coda()).toEqual([`upsert:clienti:${c.id}`]);
});
