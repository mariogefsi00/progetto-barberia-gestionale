import { parseImporto, formatEuro } from '../../src/domain/soldi';

test('parseImporto accetta formati comuni', () => {
  expect(parseImporto('7,50')).toBe(750);
  expect(parseImporto('7.5')).toBe(750);
  expect(parseImporto('7€')).toBe(700);
  expect(parseImporto('7 €')).toBe(700);
  expect(parseImporto(' 12 ')).toBe(1200);
  expect(parseImporto('1000')).toBe(100000);
});

test('parseImporto rifiuta valori non validi', () => {
  for (const s of ['', 'abc', '-3', '0', '7,555', '1000,01', '0,00', '1.000,50']) {
    expect(parseImporto(s)).toBeNull();
  }
});

test('formatEuro', () => {
  expect(formatEuro(700)).toBe('7 €');
  expect(formatEuro(750)).toBe('7,50 €');
  expect(formatEuro(0)).toBe('0 €');
  expect(formatEuro(123405)).toBe('1234,05 €');
});
