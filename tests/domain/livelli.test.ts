import { livelloPer, prossimoLivello, salitoDiLivello, LIVELLI } from '../../src/domain/livelli';

test('livelloPer alle soglie', () => {
  expect(livelloPer(0)).toBeNull();
  expect(livelloPer(1)?.emoji).toBe('✂️');
  expect(livelloPer(9)?.id).toBe('nuovo');
  expect(livelloPer(10)?.id).toBe('fedele');
  expect(livelloPer(10)?.emoji).toBe('💈');
  expect(livelloPer(49)?.id).toBe('fedele');
  expect(livelloPer(50)?.id).toBe('vip');
  expect(livelloPer(50)?.emoji).toBe('💎');
  expect(livelloPer(100)?.id).toBe('leggenda');
  expect(livelloPer(100)?.emoji).toBe('👑');
  expect(livelloPer(250)?.id).toBe('leggenda');
});

test('prossimoLivello', () => {
  expect(prossimoLivello(7)).toEqual({ livello: LIVELLI[1], mancano: 3 });
  expect(prossimoLivello(0)).toEqual({ livello: LIVELLI[0], mancano: 1 });
  expect(prossimoLivello(100)).toBeNull();
});

test('salitoDiLivello', () => {
  expect(salitoDiLivello(9, 10)?.id).toBe('fedele');
  expect(salitoDiLivello(10, 11)).toBeNull();
  expect(salitoDiLivello(0, 1)?.id).toBe('nuovo');
  expect(salitoDiLivello(10, 9)).toBeNull();
});

import { iniziali } from '../../src/domain/nomi';

test('iniziali per l\'avatar', () => {
  expect(iniziali('Marco Rossi')).toBe('MR');
  expect(iniziali('ciri')).toBe('CI');
  expect(iniziali('Riccardo amico Giovi')).toBe('RA');
  expect(iniziali('  ')).toBe('?');
});
