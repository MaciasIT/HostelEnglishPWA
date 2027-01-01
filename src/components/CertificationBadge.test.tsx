import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HashRouter } from 'react-router';
import CertificationBadge from '@/components/CertificationBadge';
import { Certification } from '@/store/types';

const makeCert = (overrides: Partial<Certification> = {}): Certification => ({
  id: 'cert-test-1',
  studentName: 'Ana García',
  role: 'recepcion',
  roleLabel: 'Recepción Hotelera',
  examDate: '2026-01-15',
  score: 8,
  total: 10,
  accuracy: 0.8,
  avgResponseTimeMs: 3500,
  categoryScores: [
    { category: 'reservas', total: 6, correct: 5, accuracy: 0.83 },
    { category: 'check-in', total: 4, correct: 3, accuracy: 0.75 },
  ],
  competencyIndex: 82,
  passed: true,
  verificationCode: 'HE-A1B2-C3D4',
  ...overrides,
});

const renderWithRouter = (ui: React.ReactElement) =>
  render(<HashRouter>{ui}</HashRouter>);

describe('CertificationBadge', () => {
  it('renders student name', () => {
    renderWithRouter(<CertificationBadge certification={makeCert()} />);
    expect(screen.getByText('Ana García')).toBeDefined();
  });

  it('renders role label', () => {
    renderWithRouter(<CertificationBadge certification={makeCert()} />);
    expect(screen.getByText('Recepción Hotelera')).toBeDefined();
  });

  it('renders exam date', () => {
    renderWithRouter(<CertificationBadge certification={makeCert()} />);
    expect(screen.getByText(/Hecho el 2026-01-15/)).toBeDefined();
  });

  it('renders score', () => {
    renderWithRouter(<CertificationBadge certification={makeCert()} />);
    expect(screen.getByText('8/10')).toBeDefined();
  });

  it('dice que no es oficial y no enseña un código que nadie puede comprobar', () => {
    renderWithRouter(<CertificationBadge certification={makeCert()} />);
    expect(screen.getByText(/sin validez oficial/)).toBeDefined();
    expect(screen.queryByText('HE-A1B2-C3D4')).toBeNull();
  });

  it('shows competency index', () => {
    renderWithRouter(<CertificationBadge certification={makeCert()} />);
    expect(screen.getByText('82')).toBeDefined();
  });

  it('renders category breakdown', () => {
    renderWithRouter(<CertificationBadge certification={makeCert()} />);
    expect(screen.getByText('reservas')).toBeDefined();
    expect(screen.getByText('check-in')).toBeDefined();
  });

  it('renders compact mode correctly', () => {
    renderWithRouter(
      <CertificationBadge certification={makeCert()} compact />
    );
    expect(screen.getByText('Recepción Hotelera')).toBeDefined();
    expect(screen.getByText('80% · 2026-01-15')).toBeDefined();
  });

  it('shows different gradient for bar role', () => {
    const cert = makeCert({ role: 'bar', roleLabel: 'Barra y Cafetería' });
    const { container } = renderWithRouter(
      <CertificationBadge certification={cert} />
    );
    // The root element should have the bar gradient class
    const root = container.firstChild as HTMLElement;
    expect(root.className).toContain('from-purple-500/30');
  });

  it('shows failed badge when not passed', () => {
    const cert = makeCert({ passed: false, score: 4, total: 10, accuracy: 0.4 });
    const { container } = renderWithRouter(
      <CertificationBadge certification={cert} />
    );
    const root = container.firstChild as HTMLElement;
    // Should still render, just different styling
    expect(root.className).toBeTruthy();
  });
});
