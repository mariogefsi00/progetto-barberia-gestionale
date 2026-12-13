import { testoConfronto } from '../../src/ui/screens/Oggi';

const martedi = new Date(2026, 10, 17, 12).getTime();
const domenica = new Date(2026, 10, 22, 12).getTime();

test('testoConfronto: su, giù, uguale', () => {
  expect(testoConfronto(1200, martedi)).toBe('▲ 12 € vs martedì scorso');
  expect(testoConfronto(-550, martedi)).toBe('▼ 5,50 € vs martedì scorso');
  expect(testoConfronto(0, martedi)).toBe('= come martedì scorso');
  expect(testoConfronto(500, domenica)).toBe('▲ 5 € vs domenica scorsa');
});
