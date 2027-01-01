import { Link } from 'react-router';
import { MapIcon } from '@heroicons/react/24/outline';
import PageContainer from '@/components/layout/PageContainer';

export default function NoEncontrado() {
  return (
    <PageContainer>
      <div className="max-w-md mx-auto py-16 text-center">
        <MapIcon className="w-16 h-16 text-accent-text mx-auto mb-6" aria-hidden="true" />
        <h1 className="text-3xl font-black text-primary mb-3">Página no encontrada</h1>
        <p className="text-secondary mb-8">
          Esta dirección no existe o ha cambiado. Tu progreso sigue guardado.
        </p>
        <Link
          to="/"
          className="min-h-11 inline-flex items-center justify-center px-8 py-3 rounded-2xl bg-accent text-on-accent font-black"
        >
          Volver al inicio
        </Link>
      </div>
    </PageContainer>
  );
}
