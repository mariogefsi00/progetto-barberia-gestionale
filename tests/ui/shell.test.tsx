import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';

vi.mock('../../src/sync/controllo', () => ({
  avviaSincronizzazione: vi.fn(),
  useStatoSync: () => ({ fase: 'ok', ultima: null, inAttesa: 0 }),
  controllo: { sincronizzaOra: async () => {} },
}));

beforeEach(() => localStorage.setItem('goffi-sessione', JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: 9e9 })));

test('senza accesso compare la schermata Accedi', () => {
  localStorage.clear();
  render(<App />);
  expect(screen.getByRole('button', { name: 'Entra' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Incassi/ })).toBeNull();
});

test('la tab bar cambia schermata', async () => {
  render(<App />);
  const incassi = screen.getByRole('button', { name: /Incassi/ });
  expect(screen.getByRole('button', { name: /Oggi/ })).toHaveAttribute('aria-current', 'page');
  await userEvent.click(incassi);
  expect(incassi).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('button', { name: /Oggi/ })).not.toHaveAttribute('aria-current');
});

test('il logo mostra GOFFI e BARBERSHOP', () => {
  render(<App />);
  expect(screen.getByText('GOFFI')).toBeInTheDocument();
  expect(screen.getByText('BARBERSHOP')).toBeInTheDocument();
});
