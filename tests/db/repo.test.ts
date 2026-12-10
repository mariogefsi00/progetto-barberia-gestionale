import { db } from '../../src/db/db';
import * as repo from '../../src/db/repo';

const t0 = new Date(2026, 10, 17, 17, 0).getTime();

beforeEach(async () => {
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear(), db.meta.clear()]);
});

async function tagliFatti(nome: string, n: number) {
  for (let i = 0; i < n; i++) {
    const a = await repo.aggiungiAppuntamento(nome, t0 - (i + 1) * 86_400_000);
    await repo.completaTaglio(a.id, 1000, 'contanti');
  }
}

test('trovaOCreaCliente non duplica nomi uguali', async () => {
  const a = await repo.trovaOCreaCliente('Marco');
  const b = await repo.trovaOCreaCliente(' marco ');
  expect(b.id).toBe(a.id);
  expect(await db.clienti.count()).toBe(1);
});

test('trovaOCreaCliente rifiuta nome vuoto', async () => {
  await expect(repo.trovaOCreaCliente('   ')).rejects.toThrow();
});

test('completaTaglio con carta', async () => {
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  await repo.completaTaglio(a.id, 500, 'carta');
  const r = await db.appuntamenti.get(a.id);
  expect(r).toMatchObject({ stato: 'completato', importoCent: 500, metodo: 'carta' });
  expect(r!.completatoIl).not.toBeNull();
});

test('completaTaglio: importo > 0 senza metodo è errore', async () => {
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  await expect(repo.completaTaglio(a.id, 500, null)).rejects.toThrow();
  expect((await db.appuntamenti.get(a.id))!.stato).toBe('programmato');
});

test('completaTaglio Free', async () => {
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  await repo.completaTaglio(a.id, 0, null);
  expect(await db.appuntamenti.get(a.id)).toMatchObject({ stato: 'completato', importoCent: 0, metodo: null });
});

test('il decimo taglio fa salire a Fedele', async () => {
  await tagliFatti('Marco', 9);
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  const { salitoA } = await repo.completaTaglio(a.id, 0, null);
  expect(salitoA?.id).toBe('fedele');
});

test('annulla elimina il record ma il cliente resta con 0 tagli', async () => {
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  await repo.annullaAppuntamento(a.id);
  expect(await db.appuntamenti.get(a.id)).toBeUndefined();
  const lista = await repo.clientiConStats();
  expect(lista).toHaveLength(1);
  expect(lista[0].tagli).toBe(0);
});

test('riapriTaglio toglie il taglio dalle statistiche', async () => {
  await tagliFatti('Marco', 2);
  const [primo] = await db.appuntamenti.toArray();
  await repo.riapriTaglio(primo.id);
  expect((await repo.clientiConStats())[0].tagli).toBe(1);
  expect(await db.appuntamenti.get(primo.id)).toMatchObject({ stato: 'programmato', importoCent: null, metodo: null, completatoIl: null });
});

test('aggiungiTaglioGiaFatto nasce completato', async () => {
  const { app, salitoA } = await repo.aggiungiTaglioGiaFatto('Gianni', t0, 1000, 'contanti');
  expect(app).toMatchObject({ stato: 'completato', importoCent: 1000, metodo: 'contanti', stimato: false });
  expect(salitoA?.id).toBe('nuovo');
});

test('spostaAppuntamento cambia orario', async () => {
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  await repo.spostaAppuntamento(a.id, t0 + 3_600_000);
  expect((await db.appuntamenti.get(a.id))!.inizio).toBe(t0 + 3_600_000);
});

test('unisciClienti sposta appuntamenti e note', async () => {
  await tagliFatti('Marco', 2);
  await tagliFatti('Marco R.', 3);
  const marco = await repo.trovaOCreaCliente('Marco');
  const marcoR = await repo.trovaOCreaCliente('Marco R.');
  await repo.aggiornaNoteCliente(marcoR.id, 'sfumatura alta');
  await repo.unisciClienti(marco.id, marcoR.id);
  expect(await db.clienti.get(marcoR.id)).toBeUndefined();
  expect(await db.appuntamenti.where('clienteId').equals(marco.id).count()).toBe(5);
  expect((await db.clienti.get(marco.id))!.note).toBe('sfumatura alta');
});

test('rinominaCliente aggiorna nomeNorm', async () => {
  const c = await repo.trovaOCreaCliente('marco');
  await repo.rinominaCliente(c.id, 'Marco Rossi');
  expect(await db.clienti.get(c.id)).toMatchObject({ nome: 'Marco Rossi', nomeNorm: 'marco rossi' });
});

test('clientiConStats ordinati per tagli decrescenti', async () => {
  await tagliFatti('Marco', 3);
  await tagliFatti('Luca', 12);
  const l = await repo.clientiConStats();
  expect(l.map((c) => [c.nome, c.tagli])).toEqual([['Luca', 12], ['Marco', 3]]);
});

test('ultimo backup', async () => {
  expect(await repo.getUltimoBackup()).toBeNull();
  await repo.setUltimoBackup(123);
  expect(await repo.getUltimoBackup()).toBe(123);
});

test('eliminaCliente cancella il cliente e i suoi appuntamenti', async () => {
  await tagliFatti('Marco', 2);
  await tagliFatti('Luca', 1);
  const marco = await repo.trovaOCreaCliente('Marco');
  await repo.eliminaCliente(marco.id);
  expect(await db.clienti.get(marco.id)).toBeUndefined();
  expect(await db.appuntamenti.where('clienteId').equals(marco.id).count()).toBe(0);
  expect(await db.appuntamenti.count()).toBe(1);
});

