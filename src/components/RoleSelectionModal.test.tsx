import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render as rtlRender, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
const render = (ui: React.ReactElement) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>);
import RoleSelectionModal from './RoleSelectionModal';
import RoleScopeTabs, { type RoleScope } from './RoleScopeTabs';
import { useAppStore } from '@/store/useAppStore';
import type { JobRole } from '@/store/types';
import { JOB_ROLES, filterByRole, roleMatchesCategory } from '@/utils/roleFilter';

const setRole = (r: JobRole | null) =>
  useAppStore.setState((s) => ({ prefs: { ...s.prefs, selectedRole: r } }));

describe('RoleSelectionModal', () => {
  beforeEach(() => {
    setRole(null);
  });

  it('se muestra en el primer arranque y guarda el rol elegido (Recepción)', () => {
    render(<RoleSelectionModal />);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /Recepción/ }));
    expect(useAppStore.getState().prefs.selectedRole).toBe('recepcion');
    expect(useAppStore.getState().prefs.preferredRole).toBe('recepcion');
  });

  it('no se muestra si ya hay rol', () => {
    setRole('recepcion');
    render(<RoleSelectionModal />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('desde Ajustes permite cambiar entre roles y cierra', () => {
    setRole('recepcion');
    const onClose = vi.fn();
    render(<RoleSelectionModal open onClose={onClose} />);
    fireEvent.click(screen.getByRole('radio', { name: /Restaurante/ }));
    expect(useAppStore.getState().prefs.selectedRole).toBe('restaurante');
    expect(onClose).toHaveBeenCalled();
  });

  it.each(JOB_ROLES.map((r) => [r.label, r.id, r.desc] as const))('el puesto %s está abierto a todo el mundo', (label, id, desc) => {
    const onClose = vi.fn();
    render(<RoleSelectionModal open onClose={onClose} />);
    fireEvent.click(screen.getByRole('radio', { name: `${label}: ${desc}` }));
    expect(useAppStore.getState().prefs.selectedRole).toBe(id);
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByText(/\bpro\b|🔒/i)).toBeNull();
  });

  it('el teclado entra en la ventana, no se sale y al elegir pasa al contenido', async () => {
    const user = userEvent.setup();
    render(
      <>
        <main id="main-content" tabIndex={-1}>
          <button>Detrás</button>
        </main>
        <RoleSelectionModal />
      </>,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('link', { name: /Soy encargado/ })).toHaveFocus();
    await user.tab();
    expect(screen.getAllByRole('radio')[0]).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('main')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Detrás' })).toHaveFocus();
  });

  it('al cancelar, el foco vuelve al botón que la abrió', async () => {
    setRole('bar');
    const user = userEvent.setup();
    const Screen = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Cambiar</button>
          {open && <RoleSelectionModal open onClose={() => setOpen(false)} />}
        </>
      );
    };
    render(<Screen />);
    await user.click(screen.getByRole('button', { name: 'Cambiar' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByRole('button', { name: 'Cambiar' })).toHaveFocus();
  });

  it('general no altera preferredRole de retos', () => {
    useAppStore.getState().setSelectedRole('bar');
    useAppStore.getState().setSelectedRole('general');
    expect(useAppStore.getState().prefs.selectedRole).toBe('general');
    expect(useAppStore.getState().prefs.preferredRole).toBe('bar');
  });
});

describe('roleFilter', () => {
  const items = [
    { id: 1, categoria: 'Bar' },
    { id: 2, categoria: 'Recepción' },
    { id: 3, categoria: 'General' },
    { id: 4, categoria: 'Limpieza' },
    { id: 5, categoria: 'Room Service' },
  ];
  it('filtra por departamento incluyendo General', () => {
    expect(filterByRole(items, 'bar').map((i) => i.id)).toEqual([1, 3]);
    expect(filterByRole(items, 'restaurante').map((i) => i.id)).toEqual([3, 5]);
  });
  it('general o sin rol no filtra', () => {
    expect(filterByRole(items, 'general')).toHaveLength(5);
    expect(filterByRole(items, null)).toHaveLength(5);
    expect(roleMatchesCategory('recepcion', 'Harrera')).toBe(true);
  });
});

describe('RoleScopeTabs', () => {
  const Wrapper = ({ role }: { role: JobRole | null }) => {
    const [scope, setScope] = useState<RoleScope>('role');
    return <RoleScopeTabs role={role} scope={scope} onChange={setScope} />;
  };
  it('alterna entre mi departamento y todo', () => {
    render(<Wrapper role="bar" />);
    expect(screen.getByRole('tab', { name: 'Bar' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: 'Todo' }));
    expect(screen.getByRole('tab', { name: 'Todo' }).getAttribute('aria-selected')).toBe('true');
  });
  it('se oculta con rol general', () => {
    render(<Wrapper role="general" />);
    expect(screen.queryByRole('tablist')).toBeNull();
  });
});
