import { aggiornaAltezza, seguiAltezzaSchermo } from '../../src/ui/schermo';

test('aggiornaAltezza mette l\'altezza reale della finestra in --altezza', () => {
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
  aggiornaAltezza();
  expect(document.documentElement.style.getPropertyValue('--altezza')).toBe('844px');
});

test('al rientro nell\'app (visibilitychange) l\'altezza viene ricalcolata', () => {
  seguiAltezzaSchermo();
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 812 });
  document.dispatchEvent(new Event('visibilitychange'));
  expect(document.documentElement.style.getPropertyValue('--altezza')).toBe('812px');
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
  window.dispatchEvent(new Event('resize'));
  expect(document.documentElement.style.getPropertyValue('--altezza')).toBe('900px');
});
