import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Accesso from '../../src/ui/screens/Accesso';

test('accesso riuscito: scarica i dati e poi entra', async () => {
  const accedi = vi.fn(async () => {});
  let finisci!: () => void;
  const sincronizza = vi.fn(() => new Promise<void>((r) => (finisci = r)));
  const onEntrato = vi.fn();
  render(<Accesso accedi={accedi} sincronizza={sincronizza} onEntrato={onEntrato} />);
  expect(screen.getByText('BARBER')).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('Email'), 'io@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'segreta');
  await userEvent.click(screen.getByRole('button', { name: 'Entra' }));
  expect(accedi).toHaveBeenCalledWith('io@example.com', 'segreta');
  expect(await screen.findByText(/Sto scaricando i tuoi dati/)).toBeInTheDocument();
  expect(onEntrato).not.toHaveBeenCalled();
  finisci();
  await waitFor(() => expect(onEntrato).toHaveBeenCalled());
});

test('password sbagliata: messaggio e si resta sulla schermata', async () => {
  const accedi = vi.fn(async () => { throw new Error('Email o password sbagliate'); });
  const onEntrato = vi.fn();
  render(<Accesso accedi={accedi} sincronizza={async () => {}} onEntrato={onEntrato} />);
  await userEvent.type(screen.getByLabelText('Email'), 'io@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'no');
  await userEvent.click(screen.getByRole('button', { name: 'Entra' }));
  expect(await screen.findByText('Email o password sbagliate')).toBeInTheDocument();
  expect(onEntrato).not.toHaveBeenCalled();
});

test('scaricamento fallito (es. senza rete): entra comunque con un avviso', async () => {
  const onEntrato = vi.fn();
  render(<Accesso accedi={async () => {}} sincronizza={async () => { throw new Error('rete'); }} onEntrato={onEntrato} />);
  await userEvent.type(screen.getByLabelText('Email'), 'io@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'x');
  await userEvent.click(screen.getByRole('button', { name: 'Entra' }));
  await waitFor(() => expect(onEntrato).toHaveBeenCalled());
});

test('Prova senza account apre la demo', async () => {
  const onDemo = vi.fn();
  render(<Accesso accedi={async () => {}} sincronizza={async () => {}} onEntrato={() => {}} onDemo={onDemo} />);
  await userEvent.click(screen.getByRole('button', { name: 'Prova senza account' }));
  expect(onDemo).toHaveBeenCalled();
});
