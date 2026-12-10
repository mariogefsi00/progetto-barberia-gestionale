import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../src/db/db';
import * as repo from '../../src/db/repo';
import BannerBackup from '../../src/ui/components/BannerBackup';
import Impostazioni from '../../src/ui/screens/Impostazioni';

beforeEach(async () => {
  await Promise.all([db.clienti.clear(), db.appuntamenti.clear(), db.meta.clear()]);
});

test('banner nascosto con db vuoto', async () => {
  const { container } = render(<BannerBackup />);
  await new Promise((r) => setTimeout(r, 50));
  expect(container).toBeEmptyDOMElement();
});

test('banner visibile con dati e nessun backup', async () => {
  await repo.trovaOCreaCliente('Marco');
  render(<BannerBackup />);
  expect(await screen.findByText(/più di un mese/)).toBeInTheDocument();
});

test('ripristino con file non valido mostra errore', async () => {
  
  render(<Impostazioni />);
  const file = new File(['{rotto'], 'x.json', { type: 'application/json' });
  await userEvent.upload(screen.getByLabelText('Ripristina da file'), file);
  await userEvent.click(await screen.findByRole('button', { name: 'Ripristina' }));
  expect(await screen.findByText('File di backup non valido')).toBeInTheDocument();
});

test('mostra "mai" senza backup', async () => {
  render(<Impostazioni />);
  expect(await screen.findByText(/Ultimo backup: mai/)).toBeInTheDocument();
});

test('impostazioni: stato della sincronizzazione ed Esci', async () => {
  render(<Impostazioni />);
  expect(await screen.findByText(/Supabase/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Esci' })).toBeInTheDocument();
});
