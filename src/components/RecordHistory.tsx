import React from 'react';
import { CHARACTERS } from '../game/sprites';
import { Difficulty, RunHistoryEntry } from '../game/types';

interface RecordHistoryProps {
  entries: RunHistoryEntry[];
  onClearHistory: () => void;
}

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  normal: 'Normal',
  dificil: 'Difícil',
  experto: 'Experto',
};

function formatShortDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export const RecordHistory: React.FC<RecordHistoryProps> = ({
  entries,
  onClearHistory,
}) => {
  return (
    <section
      aria-label="Historial de Récords"
      className="bg-white border border-[#E7E5E4] rounded-xl p-5 space-y-3.5 shadow-xs"
    >
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold text-[#1C1917]">
            Historial de Récords
          </h2>
          <p className="text-xs text-[#78716C]">
            Últimas 5 partidas completadas
          </p>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="text-xs font-medium text-[#78716C] hover:text-[#D93829] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Limpiar
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="text-xs text-[#78716C] py-3 border-t border-[#F5F2EB]">
          Completa tu primer nivel para registrar tu historial de partidas.
        </p>
      ) : (
        <ul className="divide-y divide-[#F5F2EB] border-t border-[#F5F2EB]">
          {entries.slice(0, 5).map((entry, idx) => {
            const charName =
              CHARACTERS.find((c) => c.id === entry.characterId)?.name || 'Snoopy';
            const dateLabel = formatShortDate(entry.completedAt);

            return (
              <li
                key={entry.id}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 text-[#1C1917]">
                    <span className="font-mono-tabular text-[#78716C] w-4 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <strong className="font-semibold">
                      Nivel {entry.levelReached}
                    </strong>
                    <span aria-hidden="true" className="text-[#A8A29E]">·</span>
                    <span className="truncate text-[#44403C]">{charName}</span>
                  </div>
                  <div className="pl-6 flex flex-wrap items-center gap-x-2 text-[11px] text-[#78716C] font-mono-tabular">
                    <span className="font-sans">{DIFFICULTY_LABELS[entry.difficulty]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.seed}</span>
                    {dateLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{dateLabel}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono-tabular">
                  <div className="font-bold text-sm text-[#D93829]">
                    {entry.score.toLocaleString('es-ES')} pts
                  </div>
                  <div className="text-[11px] text-[#78716C]">
                    {entry.bonesCollected} {entry.bonesCollected === 1 ? 'hueso' : 'huesos'}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
