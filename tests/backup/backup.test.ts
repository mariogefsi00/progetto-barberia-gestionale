import { db } from '../../src/db/db';
import * as repo from '../../src/db/repo';
import { esportaBackup, importaBackup, nomeFileBackup } from '../../src/backup/backup';

beforeEach(async () => {
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear(), db.meta.clear()]);
});

const t0 = new Date(2026, 10, 17, 17, 0).getTime();

test('round-trip esporta → svuota → importa', async () => {
  const a = await repo.aggiungiAppuntamento('Marco', t0);
  await repo.completaTaglio(a.id, 500, 'carta');
  await repo.aggiungiAppuntamento('Luca', t0 + 3_600_000);
  const file = await esportaBackup();
  expect(file).toMatchObject({ app: 'goffi', versione: 1 });
  const testo = JSON.stringify(file);
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear()]);
  expect(await importaBackup(testo)).toEqual({ clienti: 2, appuntamenti: 2 });
  expect(await db.appuntamenti.get(a.id)).toMatchObject({ importoCent: 500, metodo: 'carta' });
});

test('import unisce: non cancella i dati che non sono nel file (es. prenotazioni di Muse)', async () => {
  await repo.trovaOCreaCliente('Prenotato da Muse');
  const vuoto = JSON.stringify({ app: 'goffi', versione: 1, creatoIl: 1, clienti: [], appuntamenti: [] });
  await importaBackup(vuoto);
  expect(await db.clienti.count()).toBe(1);
});

test('import mette in coda le righe del file da inviare a Supabase', async () => {
  const c = { id: 'c1', nome: 'Marco', nomeNorm: 'marco', note: '', creatoIl: 1 };
  const a = { id: 'a1', clienteId: 'c1', inizio: 1, stato: 'completato', importoCent: 700, metodo: 'contanti', stimato: false, completatoIl: 1 };
  await db.coda.clear();
  await importaBackup(JSON.stringify({ app: 'goffi', versione: 1, creatoIl: 1, clienti: [c], appuntamenti: [a] }));
  expect((await db.coda.toArray()).map((v) => v.chiave).sort()).toEqual(['appuntamenti:a1', 'clienti:c1']);
  expect(await db.appuntamenti.get('a1')).toMatchObject({ importoCent: 700 });
});

describe('file non validi non toccano i dati', () => {
  const casi: [string, string][] = [
    ['JSON rotto', '{rotto'],
    ['altra app', '{"app":"altro"}'],
    ['versione futura', JSON.stringify({ app: 'goffi', versione: 2, creatoIl: 1, clienti: [], appuntamenti: [] })],
    ['inizio non numerico', JSON.stringify({
      app: 'goffi', versione: 1, creatoIl: 1,
      clienti: [{ id: 'c', nome: 'X', nomeNorm: 'x', note: '', creatoIl: 1 }],
      appuntamenti: [{ id: 'a', clienteId: 'c', inizio: 'ieri', stato: 'programmato', importoCent: null, metodo: null, stimato: false, completatoIl: null }],
    })],
    ['appuntamento senza cliente', JSON.stringify({
      app: 'goffi', versione: 1, creatoIl: 1, clienti: [],
      appuntamenti: [{ id: 'a', clienteId: 'zz', inizio: 1, stato: 'programmato', importoCent: null, metodo: null, stimato: false, completatoIl: null }],
    })],
  ];
  test.each(casi)('%s', async (_n, testo) => {
    await repo.trovaOCreaCliente('Marco');
    await expect(importaBackup(testo)).rejects.toThrow('File di backup non valido');
    expect(await db.clienti.count()).toBe(1);
  });
});

test('nomeFileBackup', () => {
  expect(nomeFileBackup(t0)).toBe('barber-manager-backup-2026-11-17.json');
});
