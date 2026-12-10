import { calcolaStatistiche, incassiPerGiorno, intervalloPeriodo, statsCliente } from '../../src/domain/statistiche';
import type { Appuntamento, Metodo } from '../../src/domain/types';

const d = (y: number, mo: number, g: number, h: number, mi: number) => new Date(y, mo - 1, g, h, mi).getTime();
let n = 0;
const fatto = (inizio: number, cent: number, metodo: Metodo | null, stimato = false): Appuntamento => ({
  id: String(n++), clienteId: 'c', inizio, stato: 'completato', importoCent: cent, metodo, stimato, completatoIl: inizio,
});
const ora = d(2026, 11, 17, 12, 0);
const apps: Appuntamento[] = [
  fatto(d(2026, 11, 16, 10, 0), 1000, 'contanti'),
  fatto(d(2026, 11, 22, 23, 45), 500, 'carta'),
  fatto(d(2026, 11, 15, 18, 0), 700, 'contanti'),
  fatto(d(2026, 10, 31, 23, 59), 0, null),
  { ...fatto(d(2026, 11, 17, 18, 0), 0, null), stato: 'programmato', importoCent: null },
  fatto(d(2024, 5, 3, 16, 0), 700, 'nonSpecificato', true),
];

test('oggi', () => expect(calcolaStatistiche(apps, 'oggi', ora).tagli).toBe(0));

test('settimana lun-dom include domenica 23:45', () => {
  expect(calcolaStatistiche(apps, 'settimana', ora)).toEqual({
    tagli: 2, incassoCent: 1500, contantiCent: 1000, cartaCent: 500, stimatoCent: 0,
  });
});

test('mese: include il 15/11, esclude il Free del 31/10', () => {
  const s = calcolaStatistiche(apps, 'mese', ora);
  expect(s.tagli).toBe(3);
  expect(s.incassoCent).toBe(2200);
});

test('sempre: conta Free e stimati', () => {
  const s = calcolaStatistiche(apps, 'sempre', ora);
  expect(s.tagli).toBe(5);
  expect(s.incassoCent).toBe(2900);
  expect(s.stimatoCent).toBe(700);
});

test('intervalloPeriodo sempre è null; settimana parte lunedì', () => {
  expect(intervalloPeriodo('sempre', ora)).toBeNull();
  expect(intervalloPeriodo('settimana', ora)![0]).toBe(d(2026, 11, 16, 0, 0));
});

test('incassiPerGiorno settimana: 7 giorni, primo lunedì 16/11', () => {
  const g = incassiPerGiorno(apps, 'settimana', ora);
  expect(g).toHaveLength(7);
  expect(g[0]).toEqual({ giorno: d(2026, 11, 16, 0, 0), cent: 1000 });
  expect(g[6].cent).toBe(500);
});

test('incassiPerGiorno mese: 30 giorni a novembre', () => {
  expect(incassiPerGiorno(apps, 'mese', ora)).toHaveLength(30);
});

test('statsCliente ignora i programmati', () => {
  const s = statsCliente([apps[0], apps[2], apps[4]]);
  expect(s).toEqual({ tagli: 2, spesoCent: 1700, ultimaVisita: apps[0].inizio });
  expect(statsCliente([])).toEqual({ tagli: 0, spesoCent: 0, ultimaVisita: null });
});
