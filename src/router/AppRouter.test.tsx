import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import AppRouter from './AppRouter';

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRouter />
    </MemoryRouter>,
  );

describe('AppRouter', () => {
  it.each(['/no-existe', '/frases/de/otro/sitio'])('%s enseña «Página no encontrada» con salida al inicio', (path) => {
    open(path);
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/');
  });

  it('una dirección buena no la enseña', () => {
    open('/privacidad');
    expect(screen.queryByText('Página no encontrada')).toBeNull();
  });

  it('una página nueva se abre por arriba', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    open('/no-existe');
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    scrollTo.mockRestore();
  });
});
