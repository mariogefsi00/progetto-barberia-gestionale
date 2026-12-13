import { render, screen } from '@testing-library/react';
import App from '../src/App';

test('App mostra il logo BARBER', () => {
  render(<App />);
  expect(screen.getByText('BARBER')).toBeInTheDocument();
});
