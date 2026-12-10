import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../src/db/db';
import * as repo from '../../src/db/repo';
import ChiudiTaglio from '../../src/ui/components/ChiudiTaglio';
import type { Appuntamento } from '../../src/domain/types';

let app: Appuntamento;
const onFatto = vi.fn();

beforeEach(async () => {
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear()]);
  app = await repo.aggiungiAppuntamento('Marco', new Date(2026, 10, 17, 17, 0).getTime());
  onFatto.mockClear();
  render(<ChiudiTaglio app={app} nomeCliente="Marco" onFatto={onFatto} />);
});

const salvato = () => db.appuntamenti.get(app.id);

test('Free chiude con 0 €', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Free' }));
  await waitFor(async () => expect(await salvato()).toMatchObject({ stato: 'completato', importoCent: 0, metodo: null }));
  expect(onFatto).toHaveBeenCalledWith(expect.objectContaining({ id: 'nuovo' }));
});

test('5 € poi Carta', async () => {
  await userEvent.click(screen.getByRole('button', { name: '5 €' }));
  expect((await salvato())!.stato).toBe('programmato');
  await userEvent.click(screen.getByRole('button', { name: 'Carta' }));
  await waitFor(async () => expect(await salvato()).toMatchObject({ importoCent: 500, metodo: 'carta' }));
});

test('Personalizza: importo non valido non salva', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Personalizza' }));
  await userEvent.type(screen.getByLabelText('Importo'), 'abc');
  await userEvent.click(screen.getByRole('button', { name: 'Avanti' }));
  expect(screen.getByText('Importo non valido')).toBeInTheDocument();
  expect((await salvato())!.stato).toBe('programmato');
});

test('Personalizza 7,50 contanti', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Personalizza' }));
  await userEvent.type(screen.getByLabelText('Importo'), '7,50');
  await userEvent.click(screen.getByRole('button', { name: 'Avanti' }));
  await userEvent.click(screen.getByRole('button', { name: 'Contanti' }));
  await waitFor(async () => expect(await salvato()).toMatchObject({ importoCent: 750, metodo: 'contanti' }));
});

test('✕ elimina dopo conferma', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Annullato' }));
  expect(screen.getByText("Eliminare l'appuntamento di Marco?")).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Elimina' }));
  await waitFor(async () => expect(await salvato()).toBeUndefined());
  expect(onFatto).toHaveBeenCalledWith(null);
});

test('✕ poi Indietro non elimina', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Annullato' }));
  await userEvent.click(screen.getByRole('button', { name: 'Indietro' }));
  await waitFor(async () => expect(await salvato()).toBeDefined());
});
