import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../src/db/db';
import * as repo from '../../src/db/repo';
import NuovoAppuntamento from '../../src/ui/screens/NuovoAppuntamento';
import SchedaCliente from '../../src/ui/screens/SchedaCliente';
import Agenda from '../../src/ui/screens/Agenda';

beforeEach(async () => {
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear()]);
  vi.restoreAllMocks();
});

const ora = new Date(2026, 10, 17, 17, 7).getTime();

test('I1: doppio tocco su Contanti salva un solo taglio', async () => {
  const onChiudi = vi.fn();
  render(<NuovoAppuntamento modo="giaFatto" ora={ora} onChiudi={onChiudi} />);
  await userEvent.type(screen.getByLabelText('Cliente'), 'Luca');
  await userEvent.click(screen.getByRole('button', { name: '10 €' }));
  const contanti = screen.getByRole('button', { name: 'Contanti' });
  await userEvent.dblClick(contanti);
  await waitFor(() => expect(onChiudi).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r, 50));
  expect(await db.appuntamenti.count()).toBe(1);
});

test('I1: doppio tocco su Salva crea un solo appuntamento', async () => {
  const onChiudi = vi.fn();
  render(<NuovoAppuntamento modo="nuovo" ora={ora} onChiudi={onChiudi} />);
  await userEvent.type(screen.getByLabelText('Cliente'), 'Luca');
  await userEvent.dblClick(screen.getByRole('button', { name: 'Salva' }));
  await screen.findByText(/Appuntamento salvato/);
  await new Promise((r) => setTimeout(r, 50));
  expect(await db.appuntamenti.count()).toBe(1);
});

test('I2: rinominare con un nome già esistente è rifiutato', async () => {
  await repo.trovaOCreaCliente('Marco');
  const marc = await repo.trovaOCreaCliente('Marc');
  await expect(repo.rinominaCliente(marc.id, ' marco ')).rejects.toThrow(/Esiste già/);
  expect((await db.clienti.get(marc.id))!.nome).toBe('Marc');
});

test('I2: rinominare se stesso con maiuscole diverse è permesso', async () => {
  const m = await repo.trovaOCreaCliente('marco');
  await repo.rinominaCliente(m.id, 'Marco');
  expect((await db.clienti.get(m.id))!.nome).toBe('Marco');
});

test('I3: la nota si salva anche chiudendo senza uscire dal campo', async () => {
  const c = await repo.trovaOCreaCliente('Marco');
  const { unmount } = render(<SchedaCliente clienteId={c.id} onChiudi={() => {}} />);
  await userEvent.type(await screen.findByPlaceholderText(/sfumatura/), 'n.2 ai lati');
  unmount();
  await waitFor(async () => expect((await db.clienti.get(c.id))!.note).toBe('n.2 ai lati'));
});

test('I3: il nome si salva anche chiudendo senza uscire dal campo', async () => {
  const c = await repo.trovaOCreaCliente('Marco');
  const { unmount } = render(<SchedaCliente clienteId={c.id} onChiudi={() => {}} />);
  const campo = await screen.findByDisplayValue('Marco');
  await userEvent.type(campo, ' Rossi');
  unmount();
  await waitFor(async () => expect((await db.clienti.get(c.id))!.nome).toBe('Marco Rossi'));
});

test('I4: dopo Unisci le note mostrate sono quelle unite', async () => {
  
  const luca = await repo.trovaOCreaCliente('Luca');
  const luca2 = await repo.trovaOCreaCliente('Luca B');
  await repo.aggiornaNoteCliente(luca.id, 'corto');
  await repo.aggiornaNoteCliente(luca2.id, 'barba');
  render(<SchedaCliente clienteId={luca.id} onChiudi={() => {}} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Unisci con…' }));
  await userEvent.click(screen.getByRole('button', { name: 'Luca B' }));
  await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Unisci' }));
  await waitFor(() => expect(screen.getByPlaceholderText(/sfumatura/)).toHaveValue('corto\nbarba'));
});

test('I5: in Agenda un taglio da completare si può chiudere', async () => {
  const ora = Date.now();
  const quartoPassato = ora - (ora % (15 * 60_000)); // oggi, già passato
  const a = await repo.aggiungiAppuntamento('Marco', quartoPassato);
  render(<Agenda onFesta={() => {}} />);
  await userEvent.click(await screen.findByRole('button', { name: /Marco/ }));
  const dialog = screen.getByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Free' }));
  await waitFor(async () => expect((await db.appuntamenti.get(a.id))!.stato).toBe('completato'));
});
