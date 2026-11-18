import React from 'react';
import { StarIcon } from '@heroicons/react/24/outline';

interface AchievementBadgeProps {
  title: string;
  desc: string;
  icon: React.ElementType;
  color: string;
  isUnlocked: boolean;
}

export default function AchievementBadge({ title, desc, icon: Icon, color, isUnlocked }: AchievementBadgeProps) {
  return (
    <div
      className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${
        isUnlocked 
          ? 'bg-surface/10 border-border/10 shadow-lg' 
          : 'bg-surface/5 border-border/5'
      }`}
      role="listitem"
      aria-label={`${title}: ${isUnlocked ? 'Desbloqueado' : 'Bloqueado'}. ${desc}`}
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isUnlocked ? `bg-gradient-to-br ${color} shadow-lg shadow-black/20` : 'bg-surface/20 grayscale'}`}>
        <Icon className={`w-6 h-6 ${isUnlocked ? 'text-primary' : 'text-tertiary'}`} />
      </div>
      <div>
        <h4 className={`text-sm font-bold uppercase tracking-tight ${isUnlocked ? 'text-primary' : 'text-secondary'}`}>
          {title}
        </h4>
        <p className="text-[10px] text-tertiary font-medium">
          {desc}
        </p>
      </div>
      {isUnlocked && (
        <div className="ml-auto">
          <StarIcon className="w-4 h-4 text-warning-text fill-yellow-500" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
