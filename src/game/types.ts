export type CharacterId = 'snoopy' | 'woodstock' | 'charlie' | 'linus';

export type Difficulty = 'normal' | 'dificil' | 'experto';

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_CLEAR'
  | 'GAME_OVER';

export type BiomeId = 'pradera' | 'otono' | 'cometas' | 'nocturno';

export enum TileType {
  EMPTY = 0,
  SOLID = 1,
  ONE_WAY = 2,
  SPIKE_UP = 3,
  SPIKE_DOWN = 4,
  SPIKE_LEFT = 5,
  SPIKE_RIGHT = 6,
}

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  subtitle: string;
  description: string;
  accentColor: string;
  trailColor: string;
  voicePitch: number;
}

export interface MovingPlatform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  speed: number;
  progress: number;
  dir: 1 | -1;
  vx: number;
  vy: number;
}

export interface CrumbleBlock {
  id: number;
  tx: number;
  ty: number;
  x: number;
  y: number;
  state: 'idle' | 'shaking' | 'broken';
  timer: number;
}

export interface BouncePad {
  id: number;
  x: number;
  y: number;
  animTimer: number;
}

export interface RefreshOrb {
  id: number;
  x: number;
  y: number;
  cooldown: number;
  bobOffset: number;
}

export interface Collectible {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  bobOffset: number;
}

export interface Checkpoint {
  id: number;
  x: number;
  y: number;
  activated: boolean;
}

export interface GoalHouse {
  x: number;
  y: number;
}

export interface LevelData {
  seed: string;
  levelNumber: number;
  difficulty: Difficulty;
  biome: BiomeId;
  width: number;
  height: number;
  tiles: TileType[][];
  spawnX: number;
  spawnY: number;
  goal: GoalHouse;
  movingPlatforms: MovingPlatform[];
  crumbleBlocks: CrumbleBlock[];
  bouncePads: BouncePad[];
  refreshOrbs: RefreshOrb[];
  collectibles: Collectible[];
  checkpoints: Checkpoint[];
  segmentCount: number;
}

export interface AfterImage {
  x: number;
  y: number;
  facing: 1 | -1;
  frame: SpritePose;
  alpha: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export type SpritePose =
  | 'idle'
  | 'run1'
  | 'run2'
  | 'run3'
  | 'jump'
  | 'fall'
  | 'wall'
  | 'dash';

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  wallDir: -1 | 0 | 1;
  coyoteTimer: number;
  jumpBufferTimer: number;
  wallCoyoteTimer: number;
  lastWallDir: -1 | 0 | 1;
  wallJumpLockTimer: number;
  canDash: boolean;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  dropThroughTimer: number;
  respawnX: number;
  respawnY: number;
  deadTimer: number;
  animTimer: number;
  pose: SpritePose;
  scaleX: number;
  scaleY: number;
  afterImages: AfterImage[];
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  dashPressed: boolean;
}

export interface RunStats {
  levelNumber: number;
  seed: string;
  elapsedSeconds: number;
  deaths: number;
  bonesCollected: number;
  totalBones: number;
  totalScore: number;
  levelsCleared: number;
}

export interface BestRecord {
  highestLevel: number;
  bestScore: number;
  totalBones: number;
}

export interface RunCheckpoint {
  levelNumber: number;
  seed: string;
  difficulty: Difficulty;
  characterId: CharacterId;
  totalScore: number;
  levelsCleared: number;
  updatedAt: number;
}

export interface RunHistoryEntry {
  id: string;
  levelReached: number;
  score: number;
  bonesCollected: number;
  characterId: CharacterId;
  difficulty: Difficulty;
  seed: string;
  completedAt: number;
}
