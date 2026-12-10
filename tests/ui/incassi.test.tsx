import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../src/db/db';
import * as repo from '../../src/db/repo';
import Incassi from '../../src/ui/screens/Incassi';

const d = (y: number, mo: number, g: number, h: number, mi: number) => new Date(y, mo - 1, g, h, mi).getTime();
const ora = d(2026, 11, 17, 12, 0);

beforeEach(async () => {
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear()]);
  await repo.aggiungiTaglioGiaFatto('A', d(2026, 11, 16, 10, 0), 1000, 'contanti');
  await repo.aggiungiTaglioGiaFatto('A', d(2026, 11, 22, 23, 45), 500, 'carta');
  await repo.aggiungiTaglioGiaFatto('A', d(2026, 11, 15, 18, 0), 700, 'contanti');
  await repo.aggiungiTaglioGiaFatto('A', d(2026, 10, 31, 23, 59), 0, null);
  const c = await repo.trovaOCreaCliente('A');
  await db.appuntamenti.add({
    id: 'storico', clienteId: c.id, inizio: d(2024, 5, 3, 16, 0), stato: 'completato',
    importoCent: 700, metodo: 'nonSpecificato', stimato: true, completatoIl: 1,
  });
});

test('Settimana: 15 € e 2 tagli', async () => {
  render(<Incassi ora={ora} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Settimana' }));
  expect(await screen.findByTestId('totale')).toHaveTextContent('15 €');
  expect(screen.getByTestId('tagli')).toHaveTextContent('2');
  expect(screen.queryByText(/Stimato/)).toBeNull();
});

test('Sempre: 29 € e riga Stimato 7 €', async () => {
  render(<Incassi ora={ora} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Sempre' }));
  expect(await screen.findByTestId('totale')).toHaveTextContent('29 €');
  expect(screen.getByTestId('tagli')).toHaveTextContent('5');
  expect(screen.getByTestId('stimato')).toHaveTextContent('7 €');
});

test('Oggi senza tagli: media —', async () => {
  render(<Incassi ora={ora} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Oggi' }));
  expect(await screen.findByTestId('media')).toHaveTextContent('—');
});
