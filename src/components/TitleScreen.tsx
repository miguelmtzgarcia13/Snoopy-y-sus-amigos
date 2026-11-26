import React, { useEffect, useRef, useState } from 'react';
import { Check, Dices, Play, RotateCcw, Share2 } from 'lucide-react';
import { CHARACTERS, getCharacterSprite } from '../game/sprites';
import { BestRecord, CharacterId, Difficulty, RunCheckpoint, RunHistoryEntry } from '../game/types';
import { RecordHistory } from './RecordHistory';

interface CharacterPreviewProps {
  characterId: CharacterId;
  active: boolean;
}

const CharacterPixelPreview: React.FC<CharacterPreviewProps> = ({ characterId, active }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let tick = 0;
    const render = () => {
      tick++;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const poses = active
            ? (['run1', 'run2', 'run3', 'run2'] as const)
            : (['idle', 'idle', 'run2', 'idle'] as const);
          const pose = poses[Math.floor(tick / 12) % poses.length];
          const sprite = getCharacterSprite(characterId, pose);
          ctx.drawImage(sprite, 0, 0, 16, 18, 8, 6, 48, 54);
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [characterId, active]);

  return (
    <canvas
      ref={canvasRef}
      width={64}
      height={64}
      className="pixel-canvas w-16 h-16 shrink-0"
      aria-hidden="true"
    />
  );
};

interface TitleScreenProps {
  selectedCharacter: CharacterId;
  onSelectCharacter: (id: CharacterId) => void;
  difficulty: Difficulty;
  onSelectDifficulty: (d: Difficulty) => void;
  seed: string;
  onChangeSeed: (seed: string) => void;
  onRandomSeed: () => void;
  onStartGame: () => void;
  bestRecord: BestRecord;
  savedCheckpoint: RunCheckpoint | null;
  onContinueCheckpoint: () => void;
  onClearCheckpoint: () => void;
  unlockedMedalsCount: number;
  totalMedalsCount: number;
  onOpenAchievements: () => void;
  runHistory: RunHistoryEntry[];
  onClearHistory: () => void;
  onCopyShareLink: () => string;
}

const DIFFICULTIES: { id: Difficulty; label: string; detail: string }[] = [
  { id: 'normal', label: 'Normal', detail: '2 puntos de control · saltos equilibrados' },
  { id: 'dificil', label: 'Difícil', detail: '1 punto de control · tramos rápidos' },
  { id: 'experto', label: 'Experto', detail: 'Sin puntos de control · pinchos en muros' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedCharacter,
  onSelectCharacter,
  difficulty,
  onSelectDifficulty,
  seed,
  onChangeSeed,
  onRandomSeed,
  onStartGame,
  bestRecord,
  savedCheckpoint,
  onContinueCheckpoint,
  onClearCheckpoint,
  unlockedMedalsCount,
  totalMedalsCount,
  onOpenAchievements,
  runHistory,
  onClearHistory,
  onCopyShareLink,
}) => {
  const [sharedUrl, setSharedUrl] = useState<string | null>(null);
  const hasResume = Boolean(savedCheckpoint && savedCheckpoint.levelNumber > 1);
  const resumeDiffLabel =
    DIFFICULTIES.find((d) => d.id === savedCheckpoint?.difficulty)?.label || 'Normal';

  const handleShareClick = () => {
    const url = onCopyShareLink();
    setSharedUrl(url);
  };
  return (
    <div className="w-full max-w-[1120px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Hero Split: Left Editorial Intro + Controls, Right Character Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium tracking-wide text-[#78716C]">
              Plataformas 2D procedurales · Pixel Art 16-bit
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1C1917] leading-[1.08] text-balance">
              Saltos de precisión con Snoopy y sus amigos
            </h1>
            <p className="text-[15px] leading-relaxed text-[#44403C] max-w-md">
              Cada nivel se genera por semilla con tramos garantizados, saltos en pared, plataformas que se desmoronan y dash aéreo en 8 direcciones.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[#57534E] border-y border-[#E7E5E4] py-3 font-mono-tabular">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              {bestRecord.highestLevel > 0 ? (
                <>
                  <span>Récord:</span>
                  <strong className="text-[#1C1917] font-bold">Nivel {bestRecord.highestLevel}</strong>
                  <span aria-hidden="true">·</span>
                  <span>{bestRecord.bestScore.toLocaleString('es-ES')} pts</span>
                  <span aria-hidden="true">·</span>
                  <span>{bestRecord.totalBones} huesos</span>
                </>
              ) : (
                <span>Aún sin partidas completadas</span>
              )}
            </div>
            <button
              type="button"
              onClick={onOpenAchievements}
              className="font-sans font-semibold text-[#D93829] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Medallas: {unlockedMedalsCount}/{totalMedalsCount}
            </button>
          </div>

          {/* Difficulty & Seed Setup */}
          <div className="bg-white border border-[#E7E5E4] rounded-xl p-5 space-y-5 shadow-xs">
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[#1C1917]">
                Dificultad del recorrido
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F5F2EB] rounded-lg border border-[#E7E5E4]">
                {DIFFICULTIES.map((item) => {
                  const active = difficulty === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectDifficulty(item.id)}
                      className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#1C1917] text-white'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#78716C]">
                {DIFFICULTIES.find((d) => d.id === difficulty)?.detail}
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="seed-input" className="block text-sm font-semibold text-[#1C1917]">
                Semilla del nivel
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="seed-input"
                  type="text"
                  value={seed}
                  onChange={(e) => onChangeSeed(e.target.value.toUpperCase())}
                  maxLength={18}
                  placeholder="SNOOPY-2026"
                  className="flex-1 min-w-0 px-3 py-2 text-sm font-mono-tabular bg-[#FAF8F5] border border-[#D6D3D1] rounded-lg text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#D93829]/40 focus:border-[#D93829]"
                />
                <button
                  type="button"
                  onClick={onRandomSeed}
                  title="Generar semilla aleatoria"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#F5F2EB] hover:bg-[#E7E5E4] text-[#1C1917] border border-[#D6D3D1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Dices className="w-4 h-4" />
                  Aleatoria
                </button>
              </div>
            </div>

            {hasResume && savedCheckpoint ? (
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={onContinueCheckpoint}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#D93829] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Continuar desde Nivel {savedCheckpoint.levelNumber}
                </button>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E] font-mono-tabular px-0.5">
                  <span>
                    Guardado: {savedCheckpoint.seed} · {resumeDiffLabel} ·{' '}
                    {savedCheckpoint.totalScore.toLocaleString('es-ES')} pts
                  </span>
                  <button
                    type="button"
                    onClick={onClearCheckpoint}
                    className="font-sans font-medium text-[#78716C] hover:text-[#D93829] transition-colors cursor-pointer"
                  >
                    Borrar checkpoint
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onStartGame}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-[#1C1917] bg-[#F5F2EB] hover:bg-[#E7E5E4] border border-[#D6D3D1] rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Iniciar nueva partida (Nivel 1)
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onStartGame}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#D93829] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Iniciar Partida
              </button>
            )}

            <button
              type="button"
              onClick={handleShareClick}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-[#FAF8F5] hover:bg-[#F5F2EB] border border-[#E7E5E4] rounded-lg transition-colors cursor-pointer"
            >
              {sharedUrl ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  Enlace copiado para compartir
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  Copiar enlace directo para jugar
                </>
              )}
            </button>

            {sharedUrl && (
              <input
                type="text"
                readOnly
                value={sharedUrl}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Enlace para compartir"
                className="w-full px-2.5 py-1.5 text-[11px] font-mono-tabular bg-[#FAF8F5] border border-[#D6D3D1] rounded-md text-[#44403C]"
              />
            )}
          </div>

          <RecordHistory entries={runHistory} onClearHistory={onClearHistory} />
        </div>

        {/* Right Column: Character Selector + Mechanics Summary */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-[#1C1917]">
                Elige tu personaje
              </h2>
              <span className="text-xs text-[#78716C]">
                Todos comparten físicas de precisión
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {CHARACTERS.map((char) => {
                const isSelected = selectedCharacter === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => onSelectCharacter(char.id)}
                    className={`text-left p-4 rounded-xl border transition-all flex items-center gap-4 cursor-pointer ${
                      isSelected
                        ? 'bg-white border-[#1C1917] ring-2 ring-[#1C1917]'
                        : 'bg-white/80 border-[#E7E5E4] hover:border-[#A8A29E] hover:bg-white'
                    }`}
                  >
                    <div className="bg-[#F5F2EB] border border-[#E7E5E4] rounded-lg p-1 shrink-0">
                      <CharacterPixelPreview characterId={char.id} active={isSelected} />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-base text-[#1C1917] truncate">
                          {char.name}
                        </span>
                        {isSelected && (
                          <span className="text-xs font-semibold text-[#D93829] whitespace-nowrap shrink-0">
                            Activo
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-[#78716C]">{char.subtitle}</p>
                      <p className="text-xs text-[#57534E] leading-snug line-clamp-2">
                        {char.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mechanics Breakdown */}
          <div className="bg-white border border-[#E7E5E4] rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#1C1917]">
              Mecánicas de salto y control
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs text-[#44403C]">
              <div>
                <strong className="text-[#1C1917]">Salto variable:</strong> Mantén{' '}
                <span className="font-mono-tabular font-semibold">Espacio / Z</span> para saltar más alto o suelta rápido para saltos cortos.
              </div>
              <div>
                <strong className="text-[#1C1917]">Coyote Time y Buffer:</strong> 95ms de margen tras salir del borde y respuesta anticipada al aterrizar.
              </div>
              <div>
                <strong className="text-[#1C1917]">Salto en pared:</strong> Deslízate pegado a un muro y pulsa salto para escalar chimeneas.
              </div>
              <div>
                <strong className="text-[#1C1917]">Dash en 8 direcciones:</strong> Pulsa{' '}
                <span className="font-mono-tabular font-semibold">Shift / X / K</span> en el aire; recarga al pisar suelo o tocar plumas doradas.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
