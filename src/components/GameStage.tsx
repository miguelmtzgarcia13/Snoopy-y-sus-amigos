import React from 'react';
import { BiomeId, GameState, InputState, RunStats } from '../game/types';
import { StageOverlay, TopHudBar, TouchControls } from './GameHUD';

interface GameHUDWrapperProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  virtualWidth: number;
  virtualHeight: number;
  gameState: GameState;
  stats: RunStats;
  biome: BiomeId;
  canDash: boolean;
  lastLevelScore: number;
  showTouchControls: boolean;
  characterName: string;
  onPauseToggle: () => void;
  onRestartLevel: () => void;
  onNextLevel: () => void;
  onNewSeed: () => void;
  onBackToMenu: () => void;
  onCopyShareLink: () => void;
  onTouchControl: (key: keyof InputState, active: boolean, isEdge?: boolean) => void;
}

export const GameHUDWrapper: React.FC<GameHUDWrapperProps> = ({
  canvasRef,
  virtualWidth,
  virtualHeight,
  gameState,
  stats,
  biome,
  canDash,
  lastLevelScore,
  showTouchControls,
  characterName,
  onPauseToggle,
  onRestartLevel,
  onNextLevel,
  onNewSeed,
  onBackToMenu,
  onCopyShareLink,
  onTouchControl,
}) => {
  return (
    <div className="w-full max-w-[1040px] mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col items-center">
      <TopHudBar
        stats={stats}
        biome={biome}
        canDash={canDash}
        onPauseToggle={onPauseToggle}
        onRestartLevel={onRestartLevel}
        onCopyShareLink={onCopyShareLink}
      />

      {/* Framed Pixel Art Stage */}
      <div className="relative w-full aspect-video bg-[#1C1917] border-x border-b border-[#1C1917] rounded-b-xl overflow-hidden shadow-md">
        <canvas
          ref={canvasRef}
          width={virtualWidth}
          height={virtualHeight}
          className="pixel-canvas w-full h-full block"
        />

        <StageOverlay
          gameState={gameState}
          stats={stats}
          lastLevelScore={lastLevelScore}
          onResume={onPauseToggle}
          onRestart={onRestartLevel}
          onNextLevel={onNextLevel}
          onNewSeed={onNewSeed}
          onBackToMenu={onBackToMenu}
        />
      </div>

      {/* Subtle Control Legend Below Stage */}
      <div className="w-full flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-2.5 text-xs text-[#57534E]">
        <span>
          Jugando con <strong className="text-[#1C1917]">{characterName}</strong> · Puntuación total:{' '}
          <strong className="font-mono-tabular text-[#1C1917]">
            {stats.totalScore.toLocaleString('es-ES')} pts
          </strong>
        </span>
        <span className="font-mono-tabular hidden sm:inline">
          ← → / A D Mover · Espacio / Z Saltar · Shift / X Dash · ↓ + Saltar Bajar · R Reiniciar
        </span>
      </div>

      {showTouchControls && <TouchControls onControlChange={onTouchControl} />}
    </div>
  );
};
