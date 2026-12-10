import { normalizzaNome, pulisciNome, suggerisciClienti } from '../../src/domain/nomi';
import type { Cliente } from '../../src/domain/types';

const c = (nome: string): Cliente => ({ id: nome, nome, nomeNorm: normalizzaNome(nome), note: '', creatoIl: 0 });

test('normalizzaNome toglie spazi, maiuscole e accenti', () => {
  expect(normalizzaNome('  Marco   Rossì ')).toBe('marco rossi');
  expect(normalizzaNome('MARCO')).toBe(normalizzaNome('marco '));
});

test('pulisciNome conserva maiuscole e accenti', () => {
  expect(pulisciNome('  Nicolò   Bianchi ')).toBe('Nicolò Bianchi');
});

test('suggerisciClienti: prima chi inizia, poi chi contiene', () => {
  const res = suggerisciClienti('ma', [c('Luca Mancini'), c('Marco'), c('Mattia'), c('Gianni')]);
  expect(res.map((x) => x.nome)).toEqual(['Marco', 'Mattia', 'Luca Mancini']);
});

test('suggerisciClienti: query vuota non suggerisce, max rispettato', () => {
  expect(suggerisciClienti('  ', [c('Marco')])).toEqual([]);
  expect(suggerisciClienti('a', [c('Aa'), c('Ab'), c('Ac')], 2)).toHaveLength(2);
});
