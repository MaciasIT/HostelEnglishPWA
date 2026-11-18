import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render as rtlRender, screen, fireEvent } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
const render = (ui: React.ReactElement) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>);
import RoleSelectionModal from './RoleSelectionModal';
import RoleScopeTabs, { type RoleScope } from './RoleScopeTabs';
import { useAppStore } from '@/store/useAppStore';
import type { JobRole } from '@/store/types';
import { filterByRole, roleMatchesCategory } from '@/utils/roleFilter';

const setRole = (r: JobRole | null) =>
  useAppStore.setState((s) => ({ prefs: { ...s.prefs, selectedRole: r } }));

describe('RoleSelectionModal', () => {
  beforeEach(() => {
    useAppStore.setState({ isPremium: false, licenseInfo: null });
    setRole(null);
  });

  it('se muestra en el primer arranque y guarda el rol básico elegido (Recepción)', () => {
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

  it('desde Ajustes permite cambiar entre roles básicos y cierra', () => {
    setRole('recepcion');
    const onClose = vi.fn();
    render(<RoleSelectionModal open onClose={onClose} />);
    fireEvent.click(screen.getByRole('radio', { name: /Restaurante/ }));
    expect(useAppStore.getState().prefs.selectedRole).toBe('restaurante');
    expect(onClose).toHaveBeenCalled();
  });

  it('bloquea roles Pro (Limpieza) sin licencia y no cambia el rol', () => {
    setRole('recepcion');
    render(<RoleSelectionModal open onClose={() => {}} />);
    fireEvent.click(screen.getByRole('radio', { name: /Limpieza/ }));
    expect(useAppStore.getState().prefs.selectedRole).toBe('recepcion');
    expect(screen.getByText(/HostelEnglish Pro/i)).toBeTruthy();
  });

  it('permite seleccionar roles Pro si isPremium es true', () => {
    useAppStore.setState({ isPremium: true });
    setRole('recepcion');
    const onClose = vi.fn();
    render(<RoleSelectionModal open onClose={onClose} />);
    fireEvent.click(screen.getByRole('radio', { name: /Limpieza/ }));
    expect(useAppStore.getState().prefs.selectedRole).toBe('limpieza');
    expect(onClose).toHaveBeenCalled();
  });

  it('general no altera preferredRole de retos', () => {
    useAppStore.setState({ isPremium: true });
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
  it('alterna entre mi departamento y todo con licencia activa', () => {
    useAppStore.setState({ isPremium: true });
    render(<Wrapper role="bar" />);
    expect(screen.getByRole('tab', { name: 'Bar' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: 'Todo' }));
    expect(screen.getByRole('tab', { name: 'Todo' }).getAttribute('aria-selected')).toBe('true');
  });
  it('solicita Pro al pulsar Todo sin licencia', () => {
    useAppStore.setState({ isPremium: false });
    render(<Wrapper role="recepcion" />);
    fireEvent.click(screen.getByRole('tab', { name: /Todo/ }));
    expect(screen.getByText(/HostelEnglish Pro/i)).toBeTruthy();
  });
  it('se oculta con rol general', () => {
    render(<Wrapper role="general" />);
    expect(screen.queryByRole('tablist')).toBeNull();
  });
});
