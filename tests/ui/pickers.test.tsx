import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrarioPicker from '../../src/ui/components/OrarioPicker';
import DataPicker from '../../src/ui/components/DataPicker';

const t = (g: number, h: number, m: number) => new Date(2026, 10, g, h, m).getTime();

test('OrarioPicker mostra l\'ora e cambia ora e minuti', async () => {
  const onCambia = vi.fn();
  render(<OrarioPicker giorno={new Date(t(17, 0, 0))} valore={t(17, 17, 15)} onCambia={onCambia} occupati={[t(17, 18, 0)]} />);
  const btn = screen.getByRole('button', { name: /Orario/ });
  expect(btn).toHaveTextContent('17:15');
  await userEvent.click(btn);
  await userEvent.click(screen.getByRole('button', { name: 'Ore 15' }));
  expect(onCambia).toHaveBeenLastCalledWith(t(17, 15, 15));
  await userEvent.click(screen.getByRole('button', { name: 'Minuti 45' }));
  expect(onCambia).toHaveBeenLastCalledWith(t(17, 17, 45));
});

test('OrarioPicker segnala gli orari occupati', async () => {
  render(<OrarioPicker giorno={new Date(t(17, 0, 0))} valore={t(17, 18, 0)} onCambia={() => {}} occupati={[t(17, 18, 0)]} />);
  await userEvent.click(screen.getByRole('button', { name: /Orario/ }));
  expect(screen.getByRole('button', { name: 'Minuti 00' })).toHaveAttribute('data-occupato', 'true');
  expect(screen.getByRole('button', { name: 'Minuti 45' })).toHaveAttribute('data-occupato', 'false');
});

test('DataPicker cambia giorno mantenendo l\'orario', async () => {
  const onCambia = vi.fn();
  render(<DataPicker valore={t(17, 17, 15)} onCambia={onCambia} />);
  const btn = screen.getByRole('button', { name: /Giorno/ });
  expect(btn).toHaveTextContent(/17 nov/i);
  await userEvent.click(btn);
  await userEvent.click(screen.getByRole('button', { name: '20 novembre 2026' }));
  expect(onCambia).toHaveBeenCalledWith(t(20, 17, 15));
});

test('DataPicker va al mese successivo', async () => {
  render(<DataPicker valore={t(17, 17, 15)} onCambia={() => {}} />);
  await userEvent.click(screen.getByRole('button', { name: /Giorno/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Mese successivo' }));
  expect(screen.getByText(/dicembre 2026/i)).toBeInTheDocument();
});
