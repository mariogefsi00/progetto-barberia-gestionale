import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../src/db/db';
import * as repo from '../../src/db/repo';
import Agenda from '../../src/ui/screens/Agenda';

beforeEach(async () => {
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear()]);
});

test('Elimina in Agenda usa la conferma dell\'app (non window.confirm)', async () => {
  const spy = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const futuro = new Date(); futuro.setHours(23, 45, 0, 0);
  const a = await repo.aggiungiAppuntamento('Marco', futuro.getTime());
  render(<Agenda onFesta={() => {}} />);
  await userEvent.click(await screen.findByRole('button', { name: /Marco/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Elimina' }));
  const dialogo = await screen.findByRole('alertdialog');
  expect(dialogo).toHaveTextContent("Eliminare l'appuntamento di Marco?");
  await userEvent.click(within(dialogo).getByRole('button', { name: 'Elimina' }));
  await waitFor(async () => expect(await db.appuntamenti.get(a.id)).toBeUndefined());
  expect(spy).not.toHaveBeenCalled();
});

test('Annulla nella conferma non elimina', async () => {
  const futuro = new Date(); futuro.setHours(23, 45, 0, 0);
  const a = await repo.aggiungiAppuntamento('Marco', futuro.getTime());
  render(<Agenda onFesta={() => {}} />);
  await userEvent.click(await screen.findByRole('button', { name: /Marco/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Elimina' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Annulla' }));
  await new Promise((r) => setTimeout(r, 30));
  expect(await db.appuntamenti.get(a.id)).toBeDefined();
  expect(screen.queryByRole('alertdialog')).toBeNull();
});
