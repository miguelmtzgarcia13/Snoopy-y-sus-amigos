import {
  BiomeId,
  BouncePad,
  Checkpoint,
  Collectible,
  CrumbleBlock,
  Difficulty,
  LevelData,
  MovingPlatform,
  RefreshOrb,
  TileType,
} from './types';
import { TILE_SIZE } from './physics';

function hashSeed(seedStr: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr: string) {
  let a = hashSeed(seedStr) || 1;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateRandomSeed(): string {
  const prefixes = ['SNOOPY', 'WOOD', 'PEANUT', 'CASETA', 'COMETA', 'LINUS'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

const BIOMES: BiomeId[] = ['pradera', 'otono', 'cometas', 'nocturno'];

export function generateLevel(
  seedInput: string,
  levelNumber: number,
  difficulty: Difficulty
): LevelData {
  const cleanSeed = seedInput.trim().toUpperCase() || generateRandomSeed();
  const levelSeed = levelNumber > 1 ? `${cleanSeed}-N${levelNumber}` : cleanSeed;
  const rng = createRng(levelSeed);

  const randInt = (min: number, max: number) =>
    Math.floor(rng() * (max - min + 1)) + min;
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];

  const biome = BIOMES[(levelNumber - 1 + (hashSeed(cleanSeed) % BIOMES.length)) % BIOMES.length];

  const targetSegments =
    difficulty === 'normal'
      ? Math.min(12, 7 + Math.floor(levelNumber / 2))
      : difficulty === 'dificil'
        ? Math.min(14, 9 + Math.floor(levelNumber / 2))
        : Math.min(16, 10 + Math.floor(levelNumber / 2));

  const height = 22;
  const maxWidth = 220;

  const tiles: TileType[][] = Array.from({ length: height }, () =>
    Array(maxWidth).fill(TileType.EMPTY)
  );

  const movingPlatforms: MovingPlatform[] = [];
  const crumbleBlocks: CrumbleBlock[] = [];
  const bouncePads: BouncePad[] = [];
  const refreshOrbs: RefreshOrb[] = [];
  const collectibles: Collectible[] = [];
  const checkpoints: Checkpoint[] = [];

  let nextId = 1;

  const setTile = (tx: number, ty: number, type: TileType) => {
    if (tx >= 0 && tx < maxWidth && ty >= 0 && ty < height) {
      tiles[ty][tx] = type;
    }
  };

  const fillSolidRect = (x: number, y: number, w: number, h: number, type = TileType.SOLID) => {
    for (let ry = y; ry < y + h; ry++) {
      for (let rx = x; rx < x + w; rx++) {
        setTile(rx, ry, type);
      }
    }
  };

  const clearRect = (x: number, y: number, w: number, h: number) => {
    for (let ry = y; ry < y + h; ry++) {
      for (let rx = x; rx < x + w; rx++) {
        if (rx >= 0 && rx < maxWidth && ry >= 0 && ry < height) {
          tiles[ry][rx] = TileType.EMPTY;
        }
      }
    }
  };

  // Starting safe sanctuary (x = 0..7, surface y = 14)
  let cx = 0;
  let cy = 14;

  // Left boundary wall above start
  fillSolidRect(0, 0, 1, cy, TileType.SOLID);
  fillSolidRect(0, cy, 7, height - cy, TileType.SOLID);

  const spawnX = 3 * TILE_SIZE;
  const spawnY = (cy - 1) * TILE_SIZE;
  cx = 7;

  // Decide which segments get checkpoints & collectibles
  const checkpointSlots =
    difficulty === 'normal'
      ? [Math.floor(targetSegments * 0.38), Math.floor(targetSegments * 0.72)]
      : difficulty === 'dificil'
        ? [Math.floor(targetSegments * 0.52)]
        : [];

  const boneSlots = [
    Math.max(1, Math.floor(targetSegments * 0.25)),
    Math.max(2, Math.floor(targetSegments * 0.58)),
    Math.max(3, Math.floor(targetSegments * 0.85)),
  ];

  type SegmentKind =
    | 'gap_hops'
    | 'crumble_bridge'
    | 'wall_chimney'
    | 'dash_feather'
    | 'bounce_ascent'
    | 'moving_ferry';

  let lastKind: SegmentKind | null = null;

  for (let seg = 0; seg < targetSegments; seg++) {
    // Checkpoint safe island before selected segments
    if (checkpointSlots.includes(seg)) {
      const gap = 2;
      cx += gap;
      fillSolidRect(cx, cy, 4, height - cy, TileType.SOLID);
      clearRect(cx, cy - 5, 4, 5);
      checkpoints.push({
        id: nextId++,
        x: (cx + 1) * TILE_SIZE + 4,
        y: cy * TILE_SIZE,
        activated: false,
      });
      cx += 4;
    }

    // Choose segment type avoiding immediate repeats
    const pool: SegmentKind[] = ['gap_hops', 'crumble_bridge', 'dash_feather', 'bounce_ascent', 'moving_ferry'];
    if (cy >= 10) {
      pool.push('wall_chimney');
    }
    const filtered = pool.filter((k) => k !== lastKind);
    const kind = pick(filtered);
    lastKind = kind;

    const placeBoneHere = boneSlots.includes(seg);

    if (kind === 'gap_hops') {
      const steps = randInt(2, 3);
      for (let s = 0; s < steps; s++) {
        const gap = difficulty === 'normal' ? randInt(2, 3) : randInt(2, 4);
        const dy = randInt(-2, 2);
        const nextY = Math.max(7, Math.min(17, cy + dy));
        const platW = difficulty === 'experto' ? randInt(2, 3) : randInt(2, 4);

        cx += gap;
        cy = nextY;

        const useOneWay = rng() < 0.45;
        if (useOneWay) {
          fillSolidRect(cx, cy, platW, 1, TileType.ONE_WAY);
          // Floor spikes far below for visual tension
          if (cy + 4 < height) {
            fillSolidRect(cx - 1, height - 2, platW + 2, 2, TileType.SOLID);
            for (let sx = cx; sx < cx + platW; sx++) {
              setTile(sx, height - 3, TileType.SPIKE_UP);
            }
          }
        } else {
          fillSolidRect(cx, cy, platW, height - cy, TileType.SOLID);
          // Add middle spike on 4-tile platforms on harder difficulties
          if (platW >= 4 && difficulty !== 'normal' && rng() < 0.7) {
            setTile(cx + 1, cy - 1, TileType.SPIKE_UP);
          }
        }

        clearRect(cx, cy - 5, platW, 5);

        if (placeBoneHere && s === 1) {
          collectibles.push({
            id: nextId++,
            x: (cx + platW / 2) * TILE_SIZE,
            y: (cy - 3) * TILE_SIZE,
            collected: false,
            bobOffset: rng() * Math.PI * 2,
          });
        }

        cx += platW;
      }
    } else if (kind === 'crumble_bridge') {
      const count = difficulty === 'normal' ? 3 : randInt(3, 4);
      const bridgeY = Math.max(8, Math.min(16, cy + randInt(-1, 1)));
      cy = bridgeY;

      for (let i = 0; i < count; i++) {
        const gap = difficulty === 'experto' ? 3 : randInt(2, 3);
        cx += gap;
        clearRect(cx, cy - 5, 2, 6);
        crumbleBlocks.push({
          id: nextId++,
          tx: cx,
          ty: cy,
          x: cx * TILE_SIZE,
          y: cy * TILE_SIZE,
          state: 'idle',
          timer: 0,
        });
        if (difficulty === 'normal') {
          crumbleBlocks.push({
            id: nextId++,
            tx: cx + 1,
            ty: cy,
            x: (cx + 1) * TILE_SIZE,
            y: cy * TILE_SIZE,
            state: 'idle',
            timer: 0,
          });
          cx += 2;
        } else {
          cx += 1;
        }

        if (placeBoneHere && i === Math.floor(count / 2)) {
          collectibles.push({
            id: nextId++,
            x: (cx - 1) * TILE_SIZE + 8,
            y: (cy - 2) * TILE_SIZE,
            collected: false,
            bobOffset: rng() * Math.PI * 2,
          });
        }
      }

      // Safe landing ledge after crumble chain
      cx += 2;
      fillSolidRect(cx, cy, 3, height - cy, TileType.SOLID);
      clearRect(cx, cy - 5, 3, 5);
      cx += 3;
    } else if (kind === 'wall_chimney') {
      // Rhythmic wall-jump shaft climbing 5-6 tiles upward
      const climbTiles = randInt(5, 6);
      const topY = Math.max(6, cy - climbTiles);
      const shaftGap = 4; // 64px clear corridor between walls

      // Approach floor
      cx += 2;
      fillSolidRect(cx, cy, 3, height - cy, TileType.SOLID);
      clearRect(cx, topY - 4, 3, cy - topY + 4);

      const leftWallX = cx;
      const rightWallX = cx + shaftGap + 1;

      // Left wall rises above entry (leave 3-tile doorway at bottom on left!)
      fillSolidRect(leftWallX, topY, 1, cy - topY - 3, TileType.SOLID);
      // Right wall goes from floor all the way to topY + 1
      fillSolidRect(rightWallX, topY + 1, 1, height - (topY + 1), TileType.SOLID);

      // Clear inside shaft
      clearRect(leftWallX + 1, topY - 4, shaftGap, cy - topY + 4);

      // Optional hazard spike on right wall middle on expert
      if (difficulty === 'experto') {
        const spikeY = Math.floor((topY + cy) / 2);
        setTile(rightWallX - 1, spikeY, TileType.SPIKE_LEFT);
      }

      if (placeBoneHere) {
        collectibles.push({
          id: nextId++,
          x: (leftWallX + 2) * TILE_SIZE + 8,
          y: (topY + 1) * TILE_SIZE,
          collected: false,
          bobOffset: rng() * Math.PI * 2,
        });
      }

      // Exit platform on top-right
      cy = topY + 1;
      fillSolidRect(rightWallX, cy, 4, height - cy, TileType.SOLID);
      clearRect(rightWallX, cy - 5, 4, 5);
      cx = rightWallX + 4;
    } else if (kind === 'dash_feather') {
      // Long chasm with mid-air Woodstock feather dash refresh orbs!
      const orbCount = difficulty === 'normal' ? 1 : randInt(1, 2);
      const gapPerOrb = difficulty === 'experto' ? 5 : 4;
      const startY = cy;
      const endY = Math.max(7, Math.min(16, cy + randInt(-2, 1)));

      // Launch pad
      cx += 2;
      fillSolidRect(cx, startY, 3, height - startY, TileType.SOLID);
      clearRect(cx, startY - 5, 3, 5);
      cx += 3;

      const totalGap = orbCount * gapPerOrb + 2;
      clearRect(cx, Math.min(startY, endY) - 6, totalGap, 14);

      for (let i = 0; i < orbCount; i++) {
        const frac = (i + 1) / (orbCount + 1);
        const orbX = (cx + totalGap * frac) * TILE_SIZE;
        const orbY = (startY + (endY - startY) * frac - 1.5) * TILE_SIZE;
        refreshOrbs.push({
          id: nextId++,
          x: orbX,
          y: orbY,
          cooldown: 0,
          bobOffset: rng() * Math.PI * 2,
        });

        if (placeBoneHere && i === 0) {
          collectibles.push({
            id: nextId++,
            x: orbX,
            y: orbY - 26,
            collected: false,
            bobOffset: rng() * Math.PI * 2,
          });
        }
      }

      cx += totalGap;
      cy = endY;
      fillSolidRect(cx, cy, 3, height - cy, TileType.SOLID);
      clearRect(cx, cy - 5, 3, 5);
      cx += 3;
    } else if (kind === 'bounce_ascent') {
      // Bounce pad launching to an elevated platform
      cx += 2;
      fillSolidRect(cx, cy, 3, height - cy, TileType.SOLID);
      clearRect(cx, cy - 7, 3, 7);

      bouncePads.push({
        id: nextId++,
        x: (cx + 1) * TILE_SIZE,
        y: (cy - 1) * TILE_SIZE,
        animTimer: 0,
      });

      const targetY = Math.max(6, cy - 4);
      const gap = randInt(3, 4);

      if (placeBoneHere) {
        collectibles.push({
          id: nextId++,
          x: (cx + 2) * TILE_SIZE + 8,
          y: (targetY - 2) * TILE_SIZE,
          collected: false,
          bobOffset: rng() * Math.PI * 2,
        });
      }

      cx += 3 + gap;
      cy = targetY;
      fillSolidRect(cx, cy, 4, 1, TileType.ONE_WAY);
      clearRect(cx, cy - 5, 4, 5);
      cx += 4;
    } else {
      // moving_ferry
      cx += 2;
      fillSolidRect(cx, cy, 2, height - cy, TileType.SOLID);
      clearRect(cx, cy - 5, 2, 5);
      cx += 2;

      const chasmW = difficulty === 'normal' ? 6 : 8;
      const startTileX = cx + 1;
      const endTileX = cx + chasmW - 3;
      const targetY = Math.max(8, Math.min(16, cy + randInt(-2, 1)));

      clearRect(cx, Math.min(cy, targetY) - 6, chasmW, 12);

      movingPlatforms.push({
        id: nextId++,
        x: startTileX * TILE_SIZE,
        y: cy * TILE_SIZE,
        w: 32,
        h: 8,
        startX: startTileX * TILE_SIZE,
        startY: cy * TILE_SIZE,
        endX: endTileX * TILE_SIZE,
        endY: targetY * TILE_SIZE,
        speed: difficulty === 'experto' ? 54 : 38,
        progress: 0,
        dir: 1,
        vx: 0,
        vy: 0,
      });

      if (placeBoneHere) {
        collectibles.push({
          id: nextId++,
          x: (cx + chasmW / 2) * TILE_SIZE,
          y: (Math.min(cy, targetY) - 3) * TILE_SIZE,
          collected: false,
          bobOffset: rng() * Math.PI * 2,
        });
      }

      cx += chasmW;
      cy = targetY;
      fillSolidRect(cx, cy, 3, height - cy, TileType.SOLID);
      clearRect(cx, cy - 5, 3, 5);
      cx += 3;
    }
  }

  // Final Doghouse Sanctuary
  cx += 2;
  fillSolidRect(cx, cy, 8, height - cy, TileType.SOLID);
  clearRect(cx, cy - 6, 8, 6);

  const goalX = (cx + 3) * TILE_SIZE;
  const goalY = cy * TILE_SIZE - 20;

  // Right boundary wall
  const finalWidth = Math.min(maxWidth, cx + 8);
  fillSolidRect(finalWidth - 1, 0, 1, cy, TileType.SOLID);

  // Trim tiles matrix to exact finalWidth
  const trimmedTiles = tiles.map((row) => row.slice(0, finalWidth));

  return {
    seed: cleanSeed,
    levelNumber,
    difficulty,
    biome,
    width: finalWidth,
    height,
    tiles: trimmedTiles,
    spawnX,
    spawnY,
    goal: { x: goalX, y: goalY },
    movingPlatforms,
    crumbleBlocks,
    bouncePads,
    refreshOrbs,
    collectibles,
    checkpoints,
    segmentCount: targetSegments,
  };
}
