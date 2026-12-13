import { datiDemo } from '../../src/demo/dati';
import { daCompletare } from '../../src/domain/tempo';

const ora = new Date(2026, 11, 13, 17, 20).getTime();

test('dati demo: sempre uguali a parità di giorno', () => {
  expect(JSON.stringify(datiDemo(ora))).toBe(JSON.stringify(datiDemo(ora)));
});

test('dati demo: clienti e tagli credibili', () => {
  const { clienti, appuntamenti } = datiDemo(ora);
  expect(clienti.length).toBeGreaterThanOrEqual(20);
  const fatti = appuntamenti.filter((a) => a.stato === 'completato');
  expect(fatti.length).toBeGreaterThan(150);
  expect(fatti.every((a) => a.inizio < ora)).toBe(true);
  expect(appuntamenti.every((a) => clienti.some((c) => c.id === a.clienteId))).toBe(true);
  expect(appuntamenti.every((a) => new Date(a.inizio).getMinutes() % 15 === 0)).toBe(true);
  expect(fatti.every((a) => (a.importoCent === 0) === (a.metodo === null))).toBe(true);
});

test('dati demo: c\'è qualcosa da chiudere oggi e qualcosa in programma', () => {
  const { appuntamenti } = datiDemo(ora);
  expect(appuntamenti.some((a) => daCompletare(a, ora))).toBe(true);
  expect(appuntamenti.some((a) => a.stato === 'programmato' && a.inizio > ora)).toBe(true);
});
