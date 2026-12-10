import { db } from '../../src/db/db';
import { creaControllo } from '../../src/sync/controllo';
import { NonAutenticato } from '../../src/sync/auth';

beforeEach(async () => {
  await db.coda.clear();
});

test('sincronizzazioni chiamate insieme partono una alla volta', async () => {
  let attive = 0, max = 0;
  const c = creaControllo(async () => {
    attive++; max = Math.max(max, attive);
    await new Promise((r) => setTimeout(r, 10));
    attive--;
  });
  await Promise.all([c.sincronizzaOra(), c.sincronizzaOra(), c.sincronizzaOra()]);
  expect(max).toBe(1);
});

test('stato: ok con ora dell\'ultima sincronizzazione', async () => {
  const c = creaControllo(async () => {}, () => 123);
  await c.sincronizzaOra();
  expect(c.stato()).toMatchObject({ fase: 'ok', ultima: 123, inAttesa: 0 });
});

test('senza rete: fase offline e modifiche in attesa contate', async () => {
  await db.coda.put({ chiave: 'clienti:x', tabella: 'clienti', id: 'x', op: 'upsert', t: 1 });
  const c = creaControllo(async () => { throw new TypeError('Failed to fetch'); });
  await c.sincronizzaOra();
  expect(c.stato()).toMatchObject({ fase: 'offline', inAttesa: 1 });
});

test('sessione scaduta: fase accesso', async () => {
  const c = creaControllo(async () => { throw new NonAutenticato(); });
  await c.sincronizzaOra();
  expect(c.stato().fase).toBe('accesso');
});

test('chi ascolta viene avvisato dei cambi di stato', async () => {
  const c = creaControllo(async () => {});
  const visti: string[] = [];
  c.ascolta(() => visti.push(c.stato().fase));
  await c.sincronizzaOra();
  expect(visti).toContain('sincronizzo');
  expect(visti.at(-1)).toBe('ok');
});
