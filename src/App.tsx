import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { AchievementsModal } from './components/AchievementsModal';
import { AchievementToast } from './components/AchievementToast';
import { GameHUDWrapper } from './components/GameStage';
import { TitleScreen } from './components/TitleScreen';
import {
  ACHIEVEMENTS,
  AchievementDef,
  AchievementId,
  AchievementProgress,
  createEmptyAchievementProgress,
  getAchievementById,
  loadAchievementProgress,
  saveAchievementProgress,
} from './game/achievements';
import { sfx } from './game/audio';
import { generateLevel, generateRandomSeed } from './game/levelGenerator';
import {
  createPlayer,
  stepGamePhysics,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
} from './game/physics';
import { CameraState, createCamera, renderGame, updateCamera } from './game/renderer';
import {
  buildPlayableShareUrl,
  copyTextWithFallback,
  parseShareParamsFromUrl,
} from './game/shareLink';
import { CHARACTERS } from './game/sprites';
import {
  BestRecord,
  CharacterId,
  Difficulty,
  GameState,
  InputState,
  LevelData,
  Particle,
  PlayerState,
  RunCheckpoint,
  RunHistoryEntry,
  RunStats,
} from './game/types';

const RECORD_STORAGE_KEY = 'snoopy_pixel_jump_record_v1';
const CHECKPOINT_STORAGE_KEY = 'snoopy_pixel_jump_checkpoint_v1';
const HISTORY_STORAGE_KEY = 'snoopy_pixel_jump_history_v1';

function loadBestRecord(): BestRecord {
  try {
    const raw = localStorage.getItem(RECORD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BestRecord;
      return {
        highestLevel: parsed.highestLevel || 0,
        bestScore: parsed.bestScore || 0,
        totalBones: parsed.totalBones || 0,
      };
    }
  } catch {
    // Ignore storage read failure
  }
  return { highestLevel: 0, bestScore: 0, totalBones: 0 };
}

function saveBestRecord(record: BestRecord) {
  try {
    localStorage.setItem(RECORD_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage write failure
  }
}

function loadRunCheckpoint(): RunCheckpoint | null {
  try {
    const raw = localStorage.getItem(CHECKPOINT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RunCheckpoint;
      if (parsed && typeof parsed.levelNumber === 'number' && parsed.levelNumber >= 1 && parsed.seed) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return null;
}

function saveRunCheckpoint(cp: RunCheckpoint) {
  try {
    localStorage.setItem(CHECKPOINT_STORAGE_KEY, JSON.stringify(cp));
  } catch {
    // Ignore storage write failure
  }
}

function clearStoredCheckpoint() {
  try {
    localStorage.removeItem(CHECKPOINT_STORAGE_KEY);
  } catch {
    // Ignore storage remove failure
  }
}

function loadRunHistory(): RunHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.slice(0, 5);
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return [];
}

function saveRunHistory(entries: RunHistoryEntry[]) {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries.slice(0, 5)));
  } catch {
    // Ignore storage write failure
  }
}

export default function App() {
  const [savedCheckpoint, setSavedCheckpoint] = useState<RunCheckpoint | null>(() =>
    loadRunCheckpoint()
  );
  const [launchParams] = useState(() => parseShareParamsFromUrl());
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>(
    () => launchParams.characterId || loadRunCheckpoint()?.characterId || 'snoopy'
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(
    () => launchParams.difficulty || loadRunCheckpoint()?.difficulty || 'normal'
  );
  const [seed, setSeed] = useState<string>(
    () => launchParams.seed || loadRunCheckpoint()?.seed || generateRandomSeed()
  );
  const [muted, setMuted] = useState<boolean>(false);
  const [showControlsModal, setShowControlsModal] = useState<boolean>(false);
  const [showAchievementsModal, setShowAchievementsModal] = useState<boolean>(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return (
        window.matchMedia('(pointer: coarse)').matches ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth < 768
      );
    }
    return false;
  });
  const [bestRecord, setBestRecord] = useState<BestRecord>(() => loadBestRecord());
  const [runHistory, setRunHistory] = useState<RunHistoryEntry[]>(() => loadRunHistory());
  const [achievementProgress, setAchievementProgress] = useState<AchievementProgress>(() =>
    loadAchievementProgress()
  );
  const [toastQueue, setToastQueue] = useState<AchievementDef[]>([]);
  const achievementProgressRef = useRef<AchievementProgress>(achievementProgress);
  const currentRunIdRef = useRef<string>(`run-${Date.now()}`);

  const [hudStats, setHudStats] = useState<RunStats>({
    levelNumber: 1,
    seed,
    elapsedSeconds: 0,
    deaths: 0,
    bonesCollected: 0,
    totalBones: 3,
    totalScore: 0,
    levelsCleared: 0,
  });
  const [hudCanDash, setHudCanDash] = useState<boolean>(true);
  const [hudBiome, setHudBiome] = useState<LevelData['biome']>('pradera');
  const [lastLevelScore, setLastLevelScore] = useState<number>(0);

  // Mutable engine refs for 120Hz fixed-timestep loop
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameStateRef = useRef<GameState>('TITLE_MENU');
  const levelRef = useRef<LevelData | null>(null);
  const playerRef = useRef<PlayerState | null>(null);
  const cameraRef = useRef<CameraState | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const statsRef = useRef<RunStats>(hudStats);
  const characterRef = useRef(CHARACTERS[0]);
  const timeSecRef = useRef<number>(0);

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    jumpHeld: false,
    jumpPressed: false,
    dashPressed: false,
  });

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    characterRef.current =
      CHARACTERS.find((c) => c.id === selectedCharacter) || CHARACTERS[0];
  }, [selectedCharacter]);

  useEffect(() => {
    if (toastQueue.length === 0) return;
    const timer = setTimeout(() => {
      setToastQueue((q) => q.slice(1));
    }, 3100);
    return () => clearTimeout(timer);
  }, [toastQueue]);

  const recordMilestones = useCallback(
    (events: {
      jumped?: boolean;
      wallJumped?: boolean;
      dashed?: boolean;
      cleared?: boolean;
      elapsedSeconds?: number;
      bonesCollected?: number;
      totalBones?: number;
      deaths?: number;
      diff?: Difficulty;
    }) => {
      const current = achievementProgressRef.current;
      let dirty = false;
      const next: AchievementProgress = {
        unlocked: { ...current.unlocked },
        counters: { ...current.counters },
      };
      const newlyUnlocked: AchievementDef[] = [];

      const unlock = (id: AchievementId) => {
        if (!next.unlocked[id]) {
          next.unlocked[id] = Date.now();
          newlyUnlocked.push(getAchievementById(id));
          dirty = true;
        }
      };

      if (events.jumped) {
        next.counters.jumps += 1;
        dirty = true;
        unlock('primer_salto');
      }
      if (events.dashed) {
        next.counters.dashes += 1;
        dirty = true;
        unlock('primer_dash');
      }
      if (events.wallJumped) {
        next.counters.wallJumps += 1;
        dirty = true;
        if (next.counters.wallJumps >= 3) {
          unlock('acrobata_muro');
        }
      }
      if (events.cleared) {
        next.counters.levelsCleared += 1;
        dirty = true;
        if (next.counters.levelsCleared >= 3) {
          unlock('explorador');
        }
        if ((events.totalBones ?? 0) > 0 && (events.bonesCollected ?? 0) >= (events.totalBones ?? 0)) {
          unlock('coleccionista_huesos');
        }
        if ((events.elapsedSeconds ?? 999) < 25) {
          unlock('velocista');
        }
        if ((events.deaths ?? 1) === 0) {
          unlock('sin_rasguno');
        }
        if (events.diff === 'experto') {
          unlock('veterano_experto');
        }
      }

      if (dirty) {
        achievementProgressRef.current = next;
        saveAchievementProgress(next);
        setAchievementProgress(next);
      }

      if (newlyUnlocked.length > 0) {
        sfx.playAchievement();
        setToastQueue((q) => [...q, ...newlyUnlocked]);
      }
    },
    []
  );

  const handleResetAchievements = useCallback(() => {
    const empty = createEmptyAchievementProgress();
    achievementProgressRef.current = empty;
    saveAchievementProgress(empty);
    setAchievementProgress(empty);
    setToastQueue([]);
  }, []);

  const loadLevelIntoEngine = useCallback(
    (levelSeed: string, levelNumber: number, diff: Difficulty, carryScore = 0, carryCleared = 0) => {
      const level = generateLevel(levelSeed, levelNumber, diff);
      const player = createPlayer(level.spawnX, level.spawnY);
      const camera = createCamera(player, level);

      levelRef.current = level;
      playerRef.current = player;
      cameraRef.current = camera;
      particlesRef.current = [];
      inputRef.current = {
        left: false,
        right: false,
        up: false,
        down: false,
        jumpHeld: false,
        jumpPressed: false,
        dashPressed: false,
      };

      const nextStats: RunStats = {
        levelNumber,
        seed: level.seed,
        elapsedSeconds: 0,
        deaths: 0,
        bonesCollected: 0,
        totalBones: level.collectibles.length,
        totalScore: carryScore,
        levelsCleared: carryCleared,
      };
      statsRef.current = nextStats;
      setHudStats(nextStats);
      setHudBiome(level.biome);
      setHudCanDash(true);
    },
    []
  );

  const startNewRun = useCallback(() => {
    const cleanSeed = seed.trim().toUpperCase() || generateRandomSeed();
    setSeed(cleanSeed);
    currentRunIdRef.current = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    loadLevelIntoEngine(cleanSeed, 1, difficulty, 0, 0);
    setShowControlsModal(false);
    setGameState('PLAYING');
  }, [seed, difficulty, loadLevelIntoEngine]);

  const continueFromCheckpoint = useCallback(() => {
    if (!savedCheckpoint || savedCheckpoint.levelNumber <= 1) {
      startNewRun();
      return;
    }
    setSeed(savedCheckpoint.seed);
    setDifficulty(savedCheckpoint.difficulty);
    currentRunIdRef.current = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    loadLevelIntoEngine(
      savedCheckpoint.seed,
      savedCheckpoint.levelNumber,
      savedCheckpoint.difficulty,
      savedCheckpoint.totalScore,
      savedCheckpoint.levelsCleared
    );
    setShowControlsModal(false);
    setGameState('PLAYING');
  }, [savedCheckpoint, loadLevelIntoEngine, startNewRun]);

  const handleClearCheckpoint = useCallback(() => {
    clearStoredCheckpoint();
    setSavedCheckpoint(null);
  }, []);

  const handleClearHistory = useCallback(() => {
    saveRunHistory([]);
    setRunHistory([]);
  }, []);

  const handleCopyShareLink = useCallback(() => {
    const isPlaying = gameStateRef.current !== 'TITLE_MENU';
    const url = buildPlayableShareUrl({
      seed: isPlaying ? statsRef.current.seed : seed.trim().toUpperCase() || generateRandomSeed(),
      levelNumber: isPlaying ? statsRef.current.levelNumber : 1,
      difficulty,
      characterId: selectedCharacter,
    });
    copyTextWithFallback(url);
    return url;
  }, [seed, difficulty, selectedCharacter]);

  // Auto-launch if opened via a direct playable share link
  useEffect(() => {
    if (!launchParams.autoPlay) return;
    const targetSeed = launchParams.seed || seed || generateRandomSeed();
    const targetLevel = launchParams.levelNumber || 1;
    const targetDiff = launchParams.difficulty || difficulty;
    const targetChar = launchParams.characterId || selectedCharacter;
    characterRef.current = CHARACTERS.find((c) => c.id === targetChar) || CHARACTERS[0];
    currentRunIdRef.current = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    loadLevelIntoEngine(targetSeed, targetLevel, targetDiff, 0, 0);
    setGameState('PLAYING');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const restartCurrentLevel = useCallback(() => {
    const current = statsRef.current;
    loadLevelIntoEngine(
      current.seed,
      current.levelNumber,
      difficulty,
      current.totalScore,
      current.levelsCleared
    );
    setGameState('PLAYING');
  }, [difficulty, loadLevelIntoEngine]);

  const startNextLevel = useCallback(() => {
    const current = statsRef.current;
    const nextLevel = current.levelNumber + 1;
    loadLevelIntoEngine(
      current.seed,
      nextLevel,
      difficulty,
      current.totalScore,
      current.levelsCleared
    );
    setGameState('PLAYING');
  }, [difficulty, loadLevelIntoEngine]);

  const generateAndStartNewSeed = useCallback(() => {
    const freshSeed = generateRandomSeed();
    setSeed(freshSeed);
    currentRunIdRef.current = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    loadLevelIntoEngine(freshSeed, 1, difficulty, 0, 0);
    setGameState('PLAYING');
  }, [difficulty, loadLevelIntoEngine]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sfx.setMuted(next);
      return next;
    });
  }, []);

  const togglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  }, []);

  const handleTouchControl = useCallback(
    (key: keyof InputState, active: boolean, isEdge = false) => {
      inputRef.current[key] = active;
      if (key === 'jumpHeld' && isEdge && active) {
        inputRef.current.jumpPressed = true;
      }
      if (key === 'dashPressed' && isEdge && active) {
        inputRef.current.dashPressed = true;
      }
    },
    []
  );

  // Keyboard listener
  useEffect(() => {
    const isTypingInInput = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingInInput(e)) return;

      const code = e.code;
      const state = gameStateRef.current;

      if (code === 'Escape' || code === 'KeyP') {
        if (showControlsModal) {
          setShowControlsModal(false);
          return;
        }
        if (showAchievementsModal) {
          setShowAchievementsModal(false);
          return;
        }
        if (state === 'PLAYING' || state === 'PAUSED') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (code === 'KeyR' && (state === 'PLAYING' || state === 'PAUSED')) {
        e.preventDefault();
        restartCurrentLevel();
        return;
      }

      if (state !== 'PLAYING') return;

      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      if (code === 'ArrowLeft' || code === 'KeyA') inputRef.current.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') inputRef.current.right = true;
      if (code === 'ArrowUp' || code === 'KeyW') inputRef.current.up = true;
      if (code === 'ArrowDown' || code === 'KeyS') inputRef.current.down = true;

      if (code === 'Space' || code === 'KeyZ' || code === 'KeyJ') {
        if (!e.repeat) {
          inputRef.current.jumpPressed = true;
        }
        inputRef.current.jumpHeld = true;
      }

      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX' || code === 'KeyK') {
        if (!e.repeat) {
          inputRef.current.dashPressed = true;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (gameStateRef.current === 'PLAYING' && code === 'Space') {
        e.preventDefault();
      }
      if (code === 'ArrowLeft' || code === 'KeyA') inputRef.current.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') inputRef.current.right = false;
      if (code === 'ArrowUp' || code === 'KeyW') inputRef.current.up = false;
      if (code === 'ArrowDown' || code === 'KeyS') inputRef.current.down = false;
      if (code === 'Space' || code === 'KeyZ' || code === 'KeyJ') {
        inputRef.current.jumpHeld = false;
      }
    };

    const onBlur = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.up = false;
      inputRef.current.down = false;
      inputRef.current.jumpHeld = false;
      inputRef.current.jumpPressed = false;
      inputRef.current.dashPressed = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [restartCurrentLevel, showAchievementsModal, showControlsModal, togglePause]);

  // Fixed-timestep Game Loop (120Hz physics + RAF render)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let hudSyncAccum = 0;
    let prevDashReady = true;
    const FIXED_DT = 1 / 120;

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const state = gameStateRef.current;
      const level = levelRef.current;
      const player = playerRef.current;
      const cam = cameraRef.current;

      if (level && player && cam) {
        if (state === 'PLAYING') {
          accumulator += rawDt;
          timeSecRef.current += rawDt;

          while (accumulator >= FIXED_DT) {
            const res = stepGamePhysics(
              FIXED_DT,
              player,
              level,
              inputRef.current,
              particlesRef.current,
              characterRef.current
            );

            // Clear edge-triggered inputs after first physics step
            inputRef.current.jumpPressed = false;
            inputRef.current.dashPressed = false;

            if (player.deadTimer <= 0) {
              statsRef.current.elapsedSeconds += FIXED_DT;
            }

            if (res.shake > 0) {
              cam.shakeTimer = 0.16;
              cam.shakeIntensity = res.shake;
            }

            if (res.died) {
              statsRef.current.deaths += 1;
              setHudStats({ ...statsRef.current });
            }

            if (res.jumped || res.wallJumped || res.dashed) {
              recordMilestones({
                jumped: res.jumped,
                wallJumped: res.wallJumped,
                dashed: res.dashed,
              });
            }

            if (res.boneCollected) {
              statsRef.current.bonesCollected += 1;
              setHudStats({ ...statsRef.current });
            }

            if (res.cleared) {
              const speedBonus = Math.max(100, Math.round(1200 - statsRef.current.elapsedSeconds * 18));
              const boneBonus = statsRef.current.bonesCollected * 350;
              const deathPenalty = statsRef.current.deaths * 60;
              const diffMult = difficulty === 'experto' ? 1.6 : difficulty === 'dificil' ? 1.25 : 1;
              const earned = Math.max(150, Math.round((speedBonus + boneBonus - deathPenalty) * diffMult));

              statsRef.current.totalScore += earned;
              statsRef.current.levelsCleared += 1;
              setLastLevelScore(earned);
              setHudStats({ ...statsRef.current });

              recordMilestones({
                cleared: true,
                elapsedSeconds: statsRef.current.elapsedSeconds,
                bonesCollected: statsRef.current.bonesCollected,
                totalBones: statsRef.current.totalBones,
                deaths: statsRef.current.deaths,
                diff: difficulty,
              });

              setBestRecord((prev) => {
                const updated: BestRecord = {
                  highestLevel: Math.max(prev.highestLevel, statsRef.current.levelNumber),
                  bestScore: Math.max(prev.bestScore, statsRef.current.totalScore),
                  totalBones: prev.totalBones + statsRef.current.bonesCollected,
                };
                saveBestRecord(updated);
                return updated;
              });

              const nextLevelNum = statsRef.current.levelNumber + 1;
              setSavedCheckpoint((prev) => {
                if (!prev || nextLevelNum >= prev.levelNumber) {
                  const cp: RunCheckpoint = {
                    levelNumber: nextLevelNum,
                    seed: statsRef.current.seed,
                    difficulty,
                    characterId: characterRef.current.id,
                    totalScore: statsRef.current.totalScore,
                    levelsCleared: statsRef.current.levelsCleared,
                    updatedAt: Date.now(),
                  };
                  saveRunCheckpoint(cp);
                  return cp;
                }
                return prev;
              });

              const runId = currentRunIdRef.current;
              setRunHistory((prev) => {
                const existing = prev.find((e) => e.id === runId);
                const entry: RunHistoryEntry = {
                  id: runId,
                  levelReached: statsRef.current.levelNumber,
                  score: statsRef.current.totalScore,
                  bonesCollected: (existing?.bonesCollected || 0) + statsRef.current.bonesCollected,
                  characterId: characterRef.current.id,
                  difficulty,
                  seed: statsRef.current.seed,
                  completedAt: Date.now(),
                };
                const filtered = prev.filter((e) => e.id !== runId);
                const updated = [entry, ...filtered].slice(0, 5);
                saveRunHistory(updated);
                return updated;
              });

              setGameState('LEVEL_CLEAR');
              break;
            }

            updateCamera(cam, player, level, FIXED_DT);
            accumulator -= FIXED_DT;
          }

          if (player.canDash !== prevDashReady) {
            prevDashReady = player.canDash;
            setHudCanDash(player.canDash);
          }

          hudSyncAccum += rawDt;
          if (hudSyncAccum >= 0.1) {
            hudSyncAccum = 0;
            setHudStats({ ...statsRef.current });
          }
        }

        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            renderGame(
              ctx,
              level,
              player,
              cam,
              particlesRef.current,
              characterRef.current,
              timeSecRef.current
            );
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [difficulty, recordMilestones]);

  const unlockedMedalsCount = ACHIEVEMENTS.filter((a) =>
    Boolean(achievementProgress.unlocked[a.id])
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F2EB] text-[#1C1917]">
      {/* Top Bar Contract: Brand wordmark — Nav Links — 1 Primary Action */}
      <header className="w-full border-b border-[#E7E5E4] bg-[#FAF8F5]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setGameState('TITLE_MENU')}
            className="font-display text-lg font-extrabold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Snoopy Pixel Jump
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]">
            <button
              type="button"
              onClick={() => setGameState('TITLE_MENU')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Personajes
            </button>
            <button
              type="button"
              onClick={() => setShowAchievementsModal(true)}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-mono-tabular"
            >
              Logros ({unlockedMedalsCount}/{ACHIEVEMENTS.length})
            </button>
            <button
              type="button"
              onClick={() => setShowControlsModal(true)}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Controles
            </button>
            <button
              type="button"
              onClick={() => setShowTouchControls((v) => !v)}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showTouchControls ? 'Ocultar táctil' : 'Táctil'}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex items-center gap-1.5 hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {muted ? 'Sin sonido' : 'Sonido'}
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={
                gameState === 'TITLE_MENU'
                  ? savedCheckpoint && savedCheckpoint.levelNumber > 1
                    ? continueFromCheckpoint
                    : startNewRun
                  : generateAndStartNewSeed
              }
              className="px-4 py-2 text-xs font-bold text-white bg-[#1C1917] hover:bg-[#292524] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {gameState === 'TITLE_MENU'
                ? savedCheckpoint && savedCheckpoint.levelNumber > 1
                  ? `Continuar Nivel ${savedCheckpoint.levelNumber}`
                  : 'Iniciar Partida'
                : 'Nueva Semilla'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {gameState === 'TITLE_MENU' ? (
          <TitleScreen
            selectedCharacter={selectedCharacter}
            onSelectCharacter={setSelectedCharacter}
            difficulty={difficulty}
            onSelectDifficulty={setDifficulty}
            seed={seed}
            onChangeSeed={setSeed}
            onRandomSeed={() => setSeed(generateRandomSeed())}
            onStartGame={startNewRun}
            bestRecord={bestRecord}
            savedCheckpoint={savedCheckpoint}
            onContinueCheckpoint={continueFromCheckpoint}
            onClearCheckpoint={handleClearCheckpoint}
            unlockedMedalsCount={unlockedMedalsCount}
            totalMedalsCount={ACHIEVEMENTS.length}
            onOpenAchievements={() => setShowAchievementsModal(true)}
            runHistory={runHistory}
            onClearHistory={handleClearHistory}
            onCopyShareLink={handleCopyShareLink}
          />
        ) : (
          <GameHUDWrapper
            canvasRef={canvasRef}
            virtualWidth={VIRTUAL_WIDTH}
            virtualHeight={VIRTUAL_HEIGHT}
            gameState={gameState}
            stats={hudStats}
            biome={hudBiome}
            canDash={hudCanDash}
            lastLevelScore={lastLevelScore}
            showTouchControls={showTouchControls}
            onPauseToggle={togglePause}
            onRestartLevel={restartCurrentLevel}
            onNextLevel={startNextLevel}
            onNewSeed={generateAndStartNewSeed}
            onBackToMenu={() => setGameState('TITLE_MENU')}
            onCopyShareLink={handleCopyShareLink}
            onTouchControl={handleTouchControl}
            characterName={characterRef.current.name}
          />
        )}
      </main>

      {/* Controls Reference Modal */}
      {showControlsModal && (
        <div className="fixed inset-0 bg-[#1C1917]/60 backdrop-blur-[2px] flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-white border border-[#E7E5E4] rounded-xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-[#1C1917]">
                Controles y técnicas
              </h2>
              <button
                type="button"
                onClick={() => setShowControlsModal(false)}
                className="p-1.5 text-[#57534E] hover:text-[#1C1917] rounded-md cursor-pointer"
                aria-label="Cerrar controles"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm text-[#44403C]">
              <div className="flex justify-between py-1.5 border-b border-[#F5F2EB]">
                <span>Moverse</span>
                <span className="font-mono-tabular font-semibold text-[#1C1917]">← → o A / D</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F5F2EB]">
                <span>Saltar (altura variable)</span>
                <span className="font-mono-tabular font-semibold text-[#1C1917]">Espacio / Z / J</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F5F2EB]">
                <span>Dash en 8 direcciones</span>
                <span className="font-mono-tabular font-semibold text-[#1C1917]">Shift / X / K</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F5F2EB]">
                <span>Bajar por plataforma de madera</span>
                <span className="font-mono-tabular font-semibold text-[#1C1917]">↓ + Saltar</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F5F2EB]">
                <span>Reiniciar rápido</span>
                <span className="font-mono-tabular font-semibold text-[#1C1917]">R</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>Pausa</span>
                <span className="font-mono-tabular font-semibold text-[#1C1917]">Esc / P</span>
              </div>
            </div>
            <p className="text-xs text-[#78716C] leading-relaxed">
              Consejo avanzado: si saltas justo durante un dash horizontal cerca del suelo ejecutarás un súper impulso hacia adelante.
            </p>
            <button
              type="button"
              onClick={() => setShowControlsModal(false)}
              className="w-full py-2.5 text-sm font-bold text-white bg-[#1C1917] hover:bg-[#292524] rounded-lg transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* Achievements / Medals Modal */}
      <AchievementsModal
        open={showAchievementsModal}
        progress={achievementProgress}
        onClose={() => setShowAchievementsModal(false)}
        onResetAchievements={handleResetAchievements}
      />

      {/* Non-intrusive Medal Unlock Toast */}
      <AchievementToast achievement={toastQueue[0] ?? null} />
    </div>
  );
}
