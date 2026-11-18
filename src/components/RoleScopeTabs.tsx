import React, { useState } from 'react';
import type { JobRole } from '@/store/types';
import { ROLE_LABELS } from '@/utils/roleFilter';
import { useIsPremium } from '@/hooks/useIsPremium';
import UpgradeProModal from '@/components/UpgradeProModal';

export type RoleScope = 'role' | 'all';

interface Props {
  role: JobRole | null | undefined;
  scope: RoleScope;
  onChange: (s: RoleScope) => void;
}

/** Pestañas "Mi departamento" / "Todo". No se muestra para rol general o sin rol. */
const RoleScopeTabs: React.FC<Props> = ({ role, scope, onChange }) => {
  const isPremium = useIsPremium();
  const [proModalOpen, setProModalOpen] = useState(false);

  if (!role || role === 'general') return null;

  const handleTabClick = (id: RoleScope) => {
    if (id === 'all' && !isPremium) {
      setProModalOpen(true);
      return;
    }
    onChange(id);
  };

  const tab = (id: RoleScope, label: string, isLocked = false) => (
    <button
      type="button"
      role="tab"
      aria-selected={scope === id}
      onClick={() => handleTabClick(id)}
      className={`px-5 py-2 rounded-xl text-sm font-black transition-all ${
        scope === id ? 'bg-accent text-on-accent shadow-lg' : 'bg-surface/5 text-tertiary hover:text-on-accent'
      }`}
    >
      {label}
      {isLocked && <span className="ml-1.5 text-xs" aria-hidden="true">🔒</span>}
    </button>
  );

  return (
    <>
      <div role="tablist" aria-label="Ámbito de contenido" className="flex gap-2 mb-4">
        {tab('role', ROLE_LABELS[role])}
        {tab('all', isPremium ? 'Todo' : 'Todo (Pro)', !isPremium)}
      </div>
      <UpgradeProModal isOpen={proModalOpen} onClose={() => setProModalOpen(false)} />
    </>
  );
};

export default RoleScopeTabs;
