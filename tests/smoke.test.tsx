import { render, screen } from '@testing-library/react';
import App from '../src/App';

test('App mostra il logo GOFFI', () => {
  render(<App />);
  expect(screen.getByText('GOFFI')).toBeInTheDocument();
});
