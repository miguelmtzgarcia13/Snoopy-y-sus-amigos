import React from 'react';
import { AchievementDef } from '../game/achievements';
import { MedalBadge } from './MedalBadge';

interface AchievementToastProps {
  achievement: AchievementDef | null;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({ achievement }) => {
  if (!achievement) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 pointer-events-none max-w-xs w-full bg-white border border-[#1C1917] rounded-xl p-3.5 shadow-lg flex items-center gap-3.5 transition-transform duration-200"
    >
      <MedalBadge tier={achievement.tier} unlocked={true} size="sm" />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-[#D93829]">
          Medalla desbloqueada · {achievement.tierLabel}
        </p>
        <p className="font-display font-bold text-sm text-[#1C1917] truncate">
          {achievement.title}
        </p>
        <p className="text-xs text-[#57534E] line-clamp-1">
          {achievement.description}
        </p>
      </div>
    </div>
  );
};
