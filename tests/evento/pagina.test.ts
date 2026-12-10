import { mostraEvento, preparaAggiungi } from '../../src/evento/pagina';

const t = new Date(2026, 10, 20, 17, 0).getTime();

test('mostra Taglio capelli, data, orario e i due pulsanti', () => {
  const root = document.createElement('div');
  mostraEvento(root, `#t=${t}`);
  expect(root.textContent).toContain('Taglio capelli');
  expect(root.textContent).toContain('venerdì 20 novembre');
  expect(root.textContent).toContain('17:00 – 17:30');
  const add = root.querySelector<HTMLAnchorElement>('a.aggiungi')!;
  expect(add.textContent).toContain('Aggiungi al calendario');
  expect(add.getAttribute('href')).toBe(`t/${t / 60_000}.ics`);
  expect(add.hasAttribute('download')).toBe(false);
  const g = [...root.querySelectorAll('a')].find((a) => a.textContent!.includes('Google'))!;
  expect(g.href).toContain('calendar.google.com');
});

test('link rotto: messaggio chiaro, nessun pulsante', () => {
  const root = document.createElement('div');
  mostraEvento(root, '#t=xyz');
  expect(root.textContent).toContain('Link non valido');
  expect(root.querySelector('a.aggiungi')).toBeNull();
});

test('nessun nome o riferimento all\'app nella pagina', () => {
  const root = document.createElement('div');
  mostraEvento(root, `#t=${t}`);
  expect(root.innerHTML).not.toMatch(/goffi|barbershop|€/i);
});

test('file calendario pubblicato: su iPhone si apre da solo', async () => {
  const root = document.createElement('div');
  mostraEvento(root, `#t=${t}`);
  const apri = vi.fn();
  await preparaAggiungi(root, t, { esiste: async () => true, iPhone: true, apri });
  expect(apri).toHaveBeenCalledWith(`t/${t / 60_000}.ics`);
});

test('file calendario pubblicato: su Android non apre niente da solo', async () => {
  const root = document.createElement('div');
  mostraEvento(root, `#t=${t}`);
  const apri = vi.fn();
  await preparaAggiungi(root, t, { esiste: async () => true, iPhone: false, apri });
  expect(apri).not.toHaveBeenCalled();
});

test('orario senza file pubblicato: ripiega sul file creato nella pagina', async () => {
  const root = document.createElement('div');
  mostraEvento(root, `#t=${t}`);
  const apri = vi.fn();
  await preparaAggiungi(root, t, { esiste: async () => false, iPhone: true, apri });
  const add = root.querySelector<HTMLAnchorElement>('a.aggiungi')!;
  expect(add.href.startsWith('data:text/calendar')).toBe(true);
  expect(add.download).toBe('taglio-capelli.ics');
  expect(apri).not.toHaveBeenCalled();
});
