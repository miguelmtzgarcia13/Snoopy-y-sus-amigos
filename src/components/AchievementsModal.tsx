import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ACHIEVEMENTS, AchievementProgress } from '../game/achievements';
import { MedalBadge } from './MedalBadge';

interface AchievementsModalProps {
  open: boolean;
  progress: AchievementProgress;
  onClose: () => void;
  onResetAchievements: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  open,
  progress,
  onClose,
  onResetAchievements,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const unlockedCount = ACHIEVEMENTS.filter((a) => Boolean(progress.unlocked[a.id])).length;
  const pct = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100);

  return (
    <div className="fixed inset-0 bg-[#1C1917]/60 backdrop-blur-[2px] flex items-center justify-center p-4 z-50">
      <div className="w-full max-w-2xl bg-white border border-[#E7E5E4] rounded-xl shadow-xl flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E7E5E4] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1C1917]">
              Medallas y logros
            </h2>
            <p className="text-xs text-[#57534E] font-mono-tabular mt-0.5">
              {unlockedCount} de {ACHIEVEMENTS.length} medallas ({pct}%) · {progress.counters.jumps} saltos · {progress.counters.wallJumps} saltos en pared
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#57534E] hover:text-[#1C1917] rounded-md cursor-pointer"
            aria-label="Cerrar logros"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Strip */}
        <div className="px-6 pt-4">
          <div className="w-full h-2 bg-[#F5F2EB] rounded-full overflow-hidden border border-[#E7E5E4]">
            <div
              className="h-full bg-[#D93829] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Medal Grid */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {ACHIEVEMENTS.map((ach) => {
            const unlockedAt = progress.unlocked[ach.id];
            const isUnlocked = Boolean(unlockedAt);

            return (
              <div
                key={ach.id}
                className={`p-4 rounded-xl border flex items-start gap-3.5 ${
                  isUnlocked
                    ? 'bg-[#FAF8F5] border-[#1C1917]'
                    : 'bg-white border-[#E7E5E4] opacity-75'
                }`}
              >
                <MedalBadge tier={ach.tier} unlocked={isUnlocked} size="md" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-[#1C1917] truncate">
                      {ach.title}
                    </h3>
                    <span
                      className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        isUnlocked ? 'text-[#B45309]' : 'text-[#78716C]'
                      }`}
                    >
                      {isUnlocked ? ach.tierLabel : 'Bloqueada'}
                    </span>
                  </div>
                  <p className="text-xs text-[#44403C] leading-snug">
                    {ach.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#E7E5E4] flex items-center justify-between gap-4 bg-[#FAF8F5] rounded-b-xl">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs font-medium text-[#78716C] hover:text-[#D93829] transition-colors cursor-pointer"
            >
              Reiniciar medallas
            </button>
          ) : (
            <div className="flex items-center gap-3 text-xs">
              <span className="text-[#44403C]">¿Borrar progreso de logros?</span>
              <button
                type="button"
                onClick={() => {
                  onResetAchievements();
                  setConfirmReset(false);
                }}
                className="font-bold text-[#D93829] hover:underline cursor-pointer"
              >
                Sí, borrar
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-white bg-[#1C1917] hover:bg-[#292524] rounded-lg transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
