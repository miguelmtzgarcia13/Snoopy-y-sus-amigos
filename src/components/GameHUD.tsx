import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Zap,
} from 'lucide-react';
import { BiomeId, GameState, InputState, RunStats } from '../game/types';

const BIOME_LABELS: Record<BiomeId, string> = {
  pradera: 'Pradera Soleada',
  otono: 'Campo de Otoño',
  cometas: 'Bosque de Cometas',
  nocturno: 'Noche de Calabaza',
};

export function formatRunTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

interface TopHudBarProps {
  stats: RunStats;
  biome: BiomeId;
  canDash: boolean;
  onPauseToggle: () => void;
  onRestartLevel: () => void;
  onCopyShareLink: () => void;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({
  stats,
  biome,
  canDash,
  onPauseToggle,
  onRestartLevel,
  onCopyShareLink,
}) => {
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const handleCopySeed = () => {
    navigator.clipboard?.writeText(stats.seed).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  };

  return (
    <div className="w-full flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5 bg-white border border-[#E7E5E4] rounded-t-xl text-xs">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#44403C]">
        <span className="font-display font-bold text-sm text-[#1C1917]">
          Nivel {stats.levelNumber}
        </span>
        <span aria-hidden="true" className="text-[#A8A29E]">·</span>
        <span>{BIOME_LABELS[biome]}</span>
        <span aria-hidden="true" className="text-[#A8A29E]">·</span>
        <button
          type="button"
          onClick={handleCopySeed}
          className="inline-flex items-center gap-1 font-mono-tabular text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
          title="Copiar semilla"
        >
          <span>{stats.seed}</span>
          {copied ? (
            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tabular text-[#1C1917]">
        <span>
          Tiempo: <strong>{formatRunTime(stats.elapsedSeconds)}</strong>
        </span>
        <span aria-hidden="true" className="text-[#D6D3D1]">|</span>
        <span>
          Huesos: <strong>{stats.bonesCollected}/{stats.totalBones}</strong>
        </span>
        <span aria-hidden="true" className="text-[#D6D3D1]">|</span>
        <span>
          Muertes: <strong>{stats.deaths}</strong>
        </span>
        <span aria-hidden="true" className="text-[#D6D3D1]">|</span>
        <span
          className={`inline-flex items-center gap-1 font-sans font-semibold ${
            canDash ? 'text-[#15803D]' : 'text-[#78716C]'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          {canDash ? 'Dash listo' : 'Recargando'}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onCopyShareLink();
            setLinkCopied(true);
            setTimeout(() => setLinkCopied(false), 1800);
          }}
          title="Copiar enlace directo de este nivel"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#44403C] hover:text-[#1C1917] bg-[#F5F2EB] hover:bg-[#E7E5E4] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {linkCopied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Share2 className="w-3.5 h-3.5" />}
          {linkCopied ? 'Copiado' : 'Compartir'}
        </button>
        <button
          type="button"
          onClick={onRestartLevel}
          title="Reiniciar nivel (R)"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#44403C] hover:text-[#1C1917] bg-[#F5F2EB] hover:bg-[#E7E5E4] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reiniciar
        </button>
        <button
          type="button"
          onClick={onPauseToggle}
          title="Pausar (Esc / P)"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1C1917] bg-[#F5F2EB] hover:bg-[#E7E5E4] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Pause className="w-3.5 h-3.5" />
          Pausa
        </button>
      </div>
    </div>
  );
};

interface StageOverlayProps {
  gameState: GameState;
  stats: RunStats;
  lastLevelScore: number;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onNewSeed: () => void;
  onBackToMenu: () => void;
}

export const StageOverlay: React.FC<StageOverlayProps> = ({
  gameState,
  stats,
  lastLevelScore,
  onResume,
  onRestart,
  onNextLevel,
  onNewSeed,
  onBackToMenu,
}) => {
  if (gameState !== 'PAUSED' && gameState !== 'LEVEL_CLEAR') return null;

  return (
    <div className="absolute inset-0 bg-[#1C1917]/65 backdrop-blur-[2px] flex items-center justify-center p-4 z-20">
      <div className="w-full max-w-sm bg-white border border-[#E7E5E4] rounded-xl p-6 shadow-lg space-y-5">
        {gameState === 'PAUSED' ? (
          <>
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-[#1C1917]">
                Juego en pausa
              </h2>
              <p className="text-xs text-[#78716C] font-mono-tabular">
                Nivel {stats.levelNumber} · Semilla {stats.seed}
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={onResume}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#D93829] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Reanudar
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full px-4 py-2 text-sm font-semibold text-[#1C1917] bg-[#F5F2EB] hover:bg-[#E7E5E4] rounded-lg transition-colors cursor-pointer"
              >
                Reiniciar Nivel
              </button>
              <button
                type="button"
                onClick={onNewSeed}
                className="w-full px-4 py-2 text-sm font-semibold text-[#1C1917] bg-[#F5F2EB] hover:bg-[#E7E5E4] rounded-lg transition-colors cursor-pointer"
              >
                Generar Nueva Semilla
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="w-full px-4 py-2 text-sm font-medium text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
              >
                Volver al Menú
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#15803D]">
                Caseta alcanzada
              </p>
              <h2 className="font-display text-2xl font-bold text-[#1C1917]">
                Nivel {stats.levelNumber} completado
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 py-3 border-y border-[#E7E5E4] text-xs">
              <div>
                <div className="text-[#78716C]">Tiempo</div>
                <div className="font-mono-tabular font-bold text-base text-[#1C1917]">
                  {formatRunTime(stats.elapsedSeconds)}
                </div>
              </div>
              <div>
                <div className="text-[#78716C]">Huesos dorados</div>
                <div className="font-mono-tabular font-bold text-base text-[#1C1917]">
                  {stats.bonesCollected} / {stats.totalBones}
                </div>
              </div>
              <div>
                <div className="text-[#78716C]">Muertes</div>
                <div className="font-mono-tabular font-bold text-base text-[#1C1917]">
                  {stats.deaths}
                </div>
              </div>
              <div>
                <div className="text-[#78716C]">Puntos del nivel</div>
                <div className="font-mono-tabular font-bold text-base text-[#D93829]">
                  +{lastLevelScore.toLocaleString('es-ES')}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onNextLevel}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#D93829] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Siguiente Nivel
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onRestart}
                  className="px-3 py-2 text-xs font-semibold text-[#1C1917] bg-[#F5F2EB] hover:bg-[#E7E5E4] rounded-lg transition-colors cursor-pointer"
                >
                  Repetir Nivel
                </button>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="px-3 py-2 text-xs font-semibold text-[#57534E] hover:text-[#1C1917] bg-[#F5F2EB] hover:bg-[#E7E5E4] rounded-lg transition-colors cursor-pointer"
                >
                  Menú Principal
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface TouchControlsProps {
  onControlChange: (key: keyof InputState, active: boolean, isEdge?: boolean) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({ onControlChange }) => {
  const bindHold = (key: keyof InputState, isEdge = false) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      onControlChange(key, true, isEdge);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onControlChange(key, false, false);
    },
    onPointerCancel: (e: React.PointerEvent) => {
      e.preventDefault();
      onControlChange(key, false, false);
    },
  });

  return (
    <div className="w-full flex items-center justify-between gap-4 pt-3 select-none touch-none">
      {/* Left/Right/Up/Down cluster */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Mover izquierda"
          {...bindHold('left')}
          className="w-12 h-12 flex items-center justify-center bg-white border border-[#D6D3D1] active:bg-[#1C1917] active:text-white rounded-xl text-[#1C1917] shadow-xs"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            aria-label="Apuntar arriba"
            {...bindHold('up')}
            className="w-11 h-11 flex items-center justify-center bg-white border border-[#D6D3D1] active:bg-[#1C1917] active:text-white rounded-lg text-[#1C1917] shadow-xs"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Apuntar abajo"
            {...bindHold('down')}
            className="w-11 h-11 flex items-center justify-center bg-white border border-[#D6D3D1] active:bg-[#1C1917] active:text-white rounded-lg text-[#1C1917] shadow-xs"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          aria-label="Mover derecha"
          {...bindHold('right')}
          className="w-12 h-12 flex items-center justify-center bg-white border border-[#D6D3D1] active:bg-[#1C1917] active:text-white rounded-xl text-[#1C1917] shadow-xs"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {/* Action buttons: Dash & Jump */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          {...bindHold('dashPressed', true)}
          className="h-12 px-5 flex items-center justify-center bg-[#1C1917] active:bg-[#44403C] text-white font-bold text-sm rounded-xl shadow-xs"
        >
          Dash
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
            onControlChange('jumpHeld', true, true);
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            onControlChange('jumpHeld', false, false);
          }}
          onPointerCancel={(e) => {
            e.preventDefault();
            onControlChange('jumpHeld', false, false);
          }}
          className="h-12 px-6 flex items-center justify-center bg-[#D93829] active:bg-[#B91C1C] text-white font-bold text-sm rounded-xl shadow-xs"
        >
          Saltar
        </button>
      </div>
    </div>
  );
};
