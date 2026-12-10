import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../src/db/db';
import * as repo from '../../src/db/repo';
import NuovoAppuntamento from '../../src/ui/screens/NuovoAppuntamento';

const ora = new Date(2026, 10, 17, 17, 7).getTime();
const onChiudi = vi.fn();

beforeEach(async () => {
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear()]);
  onChiudi.mockClear();
});

test('suggerisce un cliente esistente e lo usa', async () => {
  const marco = await repo.trovaOCreaCliente('Marco');
  render(<NuovoAppuntamento modo="nuovo" ora={ora} onChiudi={onChiudi} />);
  await userEvent.type(screen.getByLabelText('Cliente'), 'ma');
  await userEvent.click(await screen.findByRole('button', { name: 'Marco' }));
  expect(screen.getByLabelText('Cliente')).toHaveValue('Marco');
  await userEvent.click(screen.getByRole('button', { name: 'Salva' }));
  await screen.findByText(/Appuntamento salvato/);
  const apps = await db.appuntamenti.toArray();
  expect(apps).toHaveLength(1);
  expect(apps[0].clienteId).toBe(marco.id);
  expect(await db.clienti.count()).toBe(1);
  expect(onChiudi).not.toHaveBeenCalled();
});

test('orario di default: prossimo quarto libero', () => {
  render(<NuovoAppuntamento modo="nuovo" ora={ora} onChiudi={onChiudi} />);
  expect(screen.getByRole('button', { name: /Orario/ })).toHaveTextContent('17:15');
});

test('nome nuovo crea il cliente', async () => {
  render(<NuovoAppuntamento modo="nuovo" ora={ora} onChiudi={onChiudi} />);
  await userEvent.type(screen.getByLabelText('Cliente'), 'Gianni');
  await userEvent.click(screen.getByRole('button', { name: 'Salva' }));
  await screen.findByText(/Appuntamento salvato/);
  expect((await db.clienti.toArray()).map((c) => c.nome)).toEqual(['Gianni']);
  expect((await db.appuntamenti.toArray())[0].inizio).toBe(new Date(2026, 10, 17, 17, 15).getTime());
});

test('Salva disabilitato senza nome', () => {
  render(<NuovoAppuntamento modo="nuovo" ora={ora} onChiudi={onChiudi} />);
  expect(screen.getByRole('button', { name: 'Salva' })).toBeDisabled();
});

test('taglio già fatto: 10 € contanti alle 15:00', async () => {
  render(<NuovoAppuntamento modo="giaFatto" ora={ora} onChiudi={onChiudi} />);
  await userEvent.type(screen.getByLabelText('Cliente'), 'Luca');
  await userEvent.click(screen.getByRole('button', { name: /Orario/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Ore 15' }));
  await userEvent.click(screen.getByRole('button', { name: 'Minuti 00' }));
  await userEvent.click(screen.getByRole('button', { name: '10 €' }));
  await userEvent.click(screen.getByRole('button', { name: 'Contanti' }));
  await waitFor(() => expect(onChiudi).toHaveBeenCalled());
  const [a] = await db.appuntamenti.toArray();
  expect(a).toMatchObject({ stato: 'completato', importoCent: 1000, metodo: 'contanti', inizio: new Date(2026, 10, 17, 15, 0).getTime() });
  expect(screen.queryByRole('button', { name: 'Annullato' })).toBeNull();
});

test('dopo Salva propone di condividere su WhatsApp; ✕ chiude senza condividere', async () => {
  render(<NuovoAppuntamento modo="nuovo" ora={ora} onChiudi={onChiudi} />);
  await userEvent.type(screen.getByLabelText('Cliente'), 'Gianni');
  await userEvent.click(screen.getByRole('button', { name: 'Salva' }));
  expect(await screen.findByText(/Appuntamento salvato/)).toBeInTheDocument();
  const wa = screen.getByRole('link', { name: /Condividi su WhatsApp/ }) as HTMLAnchorElement;
  const testo = new URL(wa.href).searchParams.get('text')!;
  expect(testo).toContain('Taglio capelli · martedì 17 novembre, ore 17:15');
  expect(testo).toContain('evento.html#t=');
  expect(testo).not.toContain('Gianni');
  expect(onChiudi).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Non condividere' }));
  expect(onChiudi).toHaveBeenCalled();
});
