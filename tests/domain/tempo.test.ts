import { arrotondaQuartoSu, prossimoSlotLibero, daCompletare, quartiDelGiorno } from '../../src/domain/tempo';
import type { Appuntamento } from '../../src/domain/types';

const t = (h: number, m: number, s = 0) => new Date(2026, 10, 17, h, m, s).getTime();

const app = (inizio: number, stato: Appuntamento['stato'] = 'programmato'): Appuntamento => ({
  id: 'a', clienteId: 'c', inizio, stato, importoCent: null, metodo: null, stimato: false, completatoIl: null,
});

describe('arrotondaQuartoSu', () => {
  test('17:07 diventa 17:15', () => expect(arrotondaQuartoSu(t(17, 7))).toBe(t(17, 15)));
  test('17:15 esatte restano 17:15', () => expect(arrotondaQuartoSu(t(17, 15))).toBe(t(17, 15)));
  test('17:15:30 diventa 17:30', () => expect(arrotondaQuartoSu(t(17, 15, 30))).toBe(t(17, 30)));
});

describe('prossimoSlotLibero', () => {
  test('salta lo slot occupato delle 17:15', () => expect(prossimoSlotLibero(t(17, 7), [t(17, 15)])).toBe(t(17, 45)));
  test('17:15 si sovrappone a 17:30, quindi 18:00', () => expect(prossimoSlotLibero(t(17, 7), [t(17, 30)])).toBe(t(18, 0)));
  test('nessun occupato', () => expect(prossimoSlotLibero(t(17, 7), [])).toBe(t(17, 15)));
});

describe('daCompletare', () => {
  test('vero alle 17:00 esatte', () => expect(daCompletare(app(t(17, 0)), t(17, 0))).toBe(true));
  test('falso alle 16:59', () => expect(daCompletare(app(t(17, 0)), t(16, 59))).toBe(false));
  test('falso se completato', () => expect(daCompletare(app(t(17, 0), 'completato'), t(18, 0))).toBe(false));
});

describe('quartiDelGiorno', () => {
  test('giorno del cambio ora: da 00:00 a 23:45', () => {
    const q = quartiDelGiorno(new Date(2026, 2, 29));
    expect(q[0]).toBe(new Date(2026, 2, 29, 0, 0).getTime());
    expect(q[q.length - 1]).toBe(new Date(2026, 2, 29, 23, 45).getTime());
    expect(new Set(q).size).toBe(q.length);
  });
  test('giorno normale: 96 quarti', () => expect(quartiDelGiorno(new Date(2026, 10, 17))).toHaveLength(96));
});

import { backupScaduto } from '../../src/domain/tempo';
describe('backupScaduto', () => {
  const ora = new Date(2026, 10, 17, 12, 0).getTime();
  const giorni = (n: number) => ora - n * 86_400_000;
  test('mai fatto', () => expect(backupScaduto(null, ora)).toBe(true));
  test('31 giorni fa', () => expect(backupScaduto(giorni(31), ora)).toBe(true));
  test('29 giorni fa', () => expect(backupScaduto(giorni(29), ora)).toBe(false));
});
