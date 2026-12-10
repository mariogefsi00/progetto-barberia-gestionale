import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../src/db/db';
import * as repo from '../../src/db/repo';
import Clienti from '../../src/ui/screens/Clienti';

async function tagli(nome: string, n: number) {
  for (let i = 0; i < n; i++) await repo.aggiungiTaglioGiaFatto(nome, Date.UTC(2026, 0, 1 + i), 1000, 'contanti');
}

beforeEach(async () => {
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear()]);
  await tagli('Marco', 3);
  await tagli('Luca', 12);
});

test('lista ordinata per tagli con emoji e numero', async () => {
  render(<Clienti />);
  const righe = await screen.findAllByRole('button', { name: /tagli/ });
  expect(righe[0]).toHaveTextContent('Luca');
  expect(righe[0]).toHaveTextContent('💈');
  expect(righe[0]).toHaveTextContent('12');
  expect(righe[1]).toHaveTextContent('Marco');
  expect(righe[1]).toHaveTextContent('✂️');
});

test('scheda mostra quanto manca al prossimo livello', async () => {
  render(<Clienti />);
  await userEvent.click(await screen.findByRole('button', { name: /Marco/ }));
  expect(await screen.findByText('ancora 7 tagli per 💈 Fedele')).toBeInTheDocument();
});

test('unire Marco in Luca', async () => {
  
  render(<Clienti />);
  await userEvent.click(await screen.findByRole('button', { name: /Luca/ }));
  await userEvent.click(await screen.findByRole('button', { name: 'Unisci con…' }));
  const dialog = screen.getByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Marco' }));
  await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Unisci' }));
  await waitFor(async () => expect(await db.clienti.count()).toBe(1));
  const [luca] = await repo.clientiConStats();
  expect(luca).toMatchObject({ nome: 'Luca', tagli: 15 });
});

test('ricerca filtra la lista', async () => {
  render(<Clienti />);
  await userEvent.type(await screen.findByLabelText('Cerca cliente'), 'mar');
  await waitFor(() => expect(screen.queryByRole('button', { name: /Luca/ })).toBeNull());
  expect(screen.getByRole('button', { name: /Marco/ })).toBeInTheDocument();
});

test('eliminare un cliente dalla scheda', async () => {
  render(<Clienti />);
  await userEvent.click(await screen.findByRole('button', { name: /Marco/ }));
  await userEvent.click(await screen.findByRole('button', { name: 'Elimina cliente' }));
  const dialogo = await screen.findByRole('alertdialog');
  expect(dialogo).toHaveTextContent('3 tagli');
  await userEvent.click(within(dialogo).getByRole('button', { name: 'Elimina' }));
  await waitFor(async () => expect(await db.clienti.count()).toBe(1));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});
