import { TILE_SIZE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './physics';
import { getBoneSprite, getCharacterSprite, getDoghouseSprite } from './sprites';
import {
  BiomeId,
  CharacterConfig,
  LevelData,
  Particle,
  PlayerState,
  TileType,
} from './types';

interface BiomePalette {
  skyTop: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  cloud: string;
  groundFill: string;
  groundDark: string;
  grassTop: string;
  grassShade: string;
  oneWayTop: string;
  oneWayBody: string;
  starColor?: string;
}

const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  pradera: {
    skyTop: '#BAE6FD',
    skyBottom: '#F0F9FF',
    hillFar: '#A7F3D0',
    hillNear: '#6EE7B7',
    cloud: '#FFFFFF',
    groundFill: '#92400E',
    groundDark: '#78350F',
    grassTop: '#22C55E',
    grassShade: '#16A34A',
    oneWayTop: '#F59E0B',
    oneWayBody: '#B45309',
  },
  otono: {
    skyTop: '#FDBA74',
    skyBottom: '#FEF3C7',
    hillFar: '#FCA5A5',
    hillNear: '#F59E0B',
    cloud: '#FFFBEB',
    groundFill: '#7C2D12',
    groundDark: '#5C1E0B',
    grassTop: '#EA580C',
    grassShade: '#C2410C',
    oneWayTop: '#FACC15',
    oneWayBody: '#A16207',
  },
  cometas: {
    skyTop: '#DDD6FE',
    skyBottom: '#FCE7F3',
    hillFar: '#C4B5FD',
    hillNear: '#86EFAC',
    cloud: '#FDF4FF',
    groundFill: '#57534E',
    groundDark: '#44403C',
    grassTop: '#10B981',
    grassShade: '#059669',
    oneWayTop: '#F472B6',
    oneWayBody: '#BE185D',
  },
  nocturno: {
    skyTop: '#0F172A',
    skyBottom: '#1E293B',
    hillFar: '#312E81',
    hillNear: '#1E1B4B',
    cloud: '#334155',
    groundFill: '#334155',
    groundDark: '#1E293B',
    grassTop: '#38BDF8',
    grassShade: '#0284C7',
    oneWayTop: '#F59E0B',
    oneWayBody: '#92400E',
    starColor: '#FEF08A',
  },
};

export interface CameraState {
  x: number;
  y: number;
  shakeTimer: number;
  shakeIntensity: number;
}

export function createCamera(player: PlayerState, level: LevelData): CameraState {
  const maxCamX = Math.max(0, level.width * TILE_SIZE - VIRTUAL_WIDTH);
  const maxCamY = Math.max(0, level.height * TILE_SIZE - VIRTUAL_HEIGHT);
  return {
    x: Math.max(0, Math.min(maxCamX, player.x - VIRTUAL_WIDTH * 0.35)),
    y: Math.max(0, Math.min(maxCamY, player.y - VIRTUAL_HEIGHT * 0.55)),
    shakeTimer: 0,
    shakeIntensity: 0,
  };
}

export function updateCamera(
  cam: CameraState,
  player: PlayerState,
  level: LevelData,
  dt: number
) {
  const lookAhead = player.facing * 26;
  const targetX = player.x + player.w / 2 + lookAhead - VIRTUAL_WIDTH * 0.42;
  const targetY = player.y + player.h / 2 - VIRTUAL_HEIGHT * 0.56;

  const maxCamX = Math.max(0, level.width * TILE_SIZE - VIRTUAL_WIDTH);
  const maxCamY = Math.max(0, level.height * TILE_SIZE - VIRTUAL_HEIGHT);

  const clampedX = Math.max(0, Math.min(maxCamX, targetX));
  const clampedY = Math.max(0, Math.min(maxCamY, targetY));

  const smoothX = 1 - Math.exp(-9 * dt);
  const smoothY = 1 - Math.exp(-7 * dt);

  cam.x += (clampedX - cam.x) * smoothX;
  cam.y += (clampedY - cam.y) * smoothY;

  if (cam.shakeTimer > 0) {
    cam.shakeTimer = Math.max(0, cam.shakeTimer - dt);
  }
}

function drawPixelCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, 8);
  ctx.fillRect(Math.round(x + 6), Math.round(y - 5), w - 12, 5);
  ctx.fillRect(Math.round(x + 12), Math.round(y - 8), Math.max(8, w - 24), 3);
}

function drawSpike(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  dir: 'up' | 'down' | 'left' | 'right'
) {
  ctx.fillStyle = '#1C1917';
  if (dir === 'up') {
    ctx.fillRect(sx + 1, sy + 13, 6, 3);
    ctx.fillRect(sx + 2, sy + 10, 4, 3);
    ctx.fillRect(sx + 3, sy + 7, 2, 3);
    ctx.fillRect(sx + 9, sy + 13, 6, 3);
    ctx.fillRect(sx + 10, sy + 10, 4, 3);
    ctx.fillRect(sx + 11, sy + 7, 2, 3);
    ctx.fillStyle = '#E7E5E4';
    ctx.fillRect(sx + 2, sy + 13, 4, 2);
    ctx.fillRect(sx + 3, sy + 9, 2, 4);
    ctx.fillRect(sx + 10, sy + 13, 4, 2);
    ctx.fillRect(sx + 11, sy + 9, 2, 4);
  } else if (dir === 'down') {
    ctx.fillRect(sx + 1, sy, 6, 3);
    ctx.fillRect(sx + 2, sy + 3, 4, 3);
    ctx.fillRect(sx + 3, sy + 6, 2, 3);
    ctx.fillRect(sx + 9, sy, 6, 3);
    ctx.fillRect(sx + 10, sy + 3, 4, 3);
    ctx.fillRect(sx + 11, sy + 6, 2, 3);
    ctx.fillStyle = '#E7E5E4';
    ctx.fillRect(sx + 2, sy + 1, 4, 2);
    ctx.fillRect(sx + 3, sy + 3, 2, 4);
    ctx.fillRect(sx + 10, sy + 1, 4, 2);
    ctx.fillRect(sx + 11, sy + 3, 2, 4);
  } else if (dir === 'left') {
    ctx.fillRect(sx + 13, sy + 1, 3, 6);
    ctx.fillRect(sx + 10, sy + 2, 3, 4);
    ctx.fillRect(sx + 7, sy + 3, 3, 2);
    ctx.fillRect(sx + 13, sy + 9, 3, 6);
    ctx.fillRect(sx + 10, sy + 10, 3, 4);
    ctx.fillRect(sx + 7, sy + 11, 3, 2);
    ctx.fillStyle = '#E7E5E4';
    ctx.fillRect(sx + 13, sy + 2, 2, 4);
    ctx.fillRect(sx + 9, sy + 3, 4, 2);
    ctx.fillRect(sx + 13, sy + 10, 2, 4);
    ctx.fillRect(sx + 9, sy + 11, 4, 2);
  } else {
    ctx.fillRect(sx, sy + 1, 3, 6);
    ctx.fillRect(sx + 3, sy + 2, 3, 4);
    ctx.fillRect(sx + 6, sy + 3, 3, 2);
    ctx.fillRect(sx, sy + 9, 3, 6);
    ctx.fillRect(sx + 3, sy + 10, 3, 4);
    ctx.fillRect(sx + 6, sy + 11, 3, 2);
    ctx.fillStyle = '#E7E5E4';
    ctx.fillRect(sx + 1, sy + 2, 2, 4);
    ctx.fillRect(sx + 3, sy + 3, 4, 2);
    ctx.fillRect(sx + 1, sy + 10, 2, 4);
    ctx.fillRect(sx + 3, sy + 11, 4, 2);
  }
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  level: LevelData,
  player: PlayerState,
  cam: CameraState,
  particles: Particle[],
  character: CharacterConfig,
  timeSec: number
) {
  ctx.imageSmoothingEnabled = false;
  const pal = BIOME_PALETTES[level.biome];

  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  // Night stars or Sun/Moon
  if (pal.starColor) {
    ctx.fillStyle = pal.starColor;
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 73 + 19) % VIRTUAL_WIDTH) - ((cam.x * 0.05) % VIRTUAL_WIDTH);
      const sy = (i * 41 + 11) % 130;
      const wrappedX = sx < 0 ? sx + VIRTUAL_WIDTH : sx;
      if (Math.sin(timeSec * 3 + i) > -0.4) {
        ctx.fillRect(Math.floor(wrappedX), sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
      }
    }
    // Harvest Moon
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(390, 28, 22, 22);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(392, 30, 18, 18);
  } else {
    // Comic Sun
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(398, 24, 20, 20);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(401, 27, 14, 14);
  }

  // Parallax Clouds
  for (let i = 0; i < 7; i++) {
    const rawX = i * 95 - cam.x * 0.14 + timeSec * 4;
    const cx = ((rawX % (VIRTUAL_WIDTH + 80)) + (VIRTUAL_WIDTH + 80)) % (VIRTUAL_WIDTH + 80) - 40;
    const cy = 28 + (i % 3) * 24;
    drawPixelCloud(ctx, cx, cy, 34 + (i % 2) * 14, pal.cloud);
  }

  // Far Parallax Rolling Hills
  ctx.fillStyle = pal.hillFar;
  for (let i = -1; i < 8; i++) {
    const hx = i * 90 - ((cam.x * 0.22) % 90);
    const hy = 185 + (i % 2) * 14;
    ctx.fillRect(Math.floor(hx), hy, 92, VIRTUAL_HEIGHT - hy);
    ctx.fillRect(Math.floor(hx + 12), hy - 12, 68, 12);
    ctx.fillRect(Math.floor(hx + 24), hy - 20, 44, 8);
  }

  // Near Parallax Hills
  ctx.fillStyle = pal.hillNear;
  for (let i = -1; i < 9; i++) {
    const hx = i * 74 - ((cam.x * 0.38) % 74);
    const hy = 212 + ((i + 1) % 2) * 12;
    ctx.fillRect(Math.floor(hx), hy, 76, VIRTUAL_HEIGHT - hy);
    ctx.fillRect(Math.floor(hx + 10), hy - 10, 56, 10);
  }

  // Apply Camera Transform with Shake
  let shakeX = 0;
  let shakeY = 0;
  if (cam.shakeTimer > 0) {
    shakeX = Math.round((Math.random() - 0.5) * cam.shakeIntensity * 2);
    shakeY = Math.round((Math.random() - 0.5) * cam.shakeIntensity * 2);
  }

  ctx.save();
  const offsetX = -Math.round(cam.x) + shakeX;
  const offsetY = -Math.round(cam.y) + shakeY;
  ctx.translate(offsetX, offsetY);

  // Visible tile window
  const startTx = Math.max(0, Math.floor(cam.x / TILE_SIZE) - 1);
  const endTx = Math.min(level.width - 1, Math.ceil((cam.x + VIRTUAL_WIDTH) / TILE_SIZE) + 1);
  const startTy = Math.max(0, Math.floor(cam.y / TILE_SIZE) - 1);
  const endTy = Math.min(level.height - 1, Math.ceil((cam.y + VIRTUAL_HEIGHT) / TILE_SIZE) + 1);

  // Draw Moving Platform Tracks behind tiles
  for (const mp of level.movingPlatforms) {
    ctx.strokeStyle = 'rgba(28, 25, 23, 0.25)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(Math.round(mp.startX + mp.w / 2), Math.round(mp.startY + mp.h / 2));
    ctx.lineTo(Math.round(mp.endX + mp.w / 2), Math.round(mp.endY + mp.h / 2));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Draw Static Tiles
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const tile = level.tiles[ty][tx];
      if (tile === TileType.EMPTY) continue;

      const sx = tx * TILE_SIZE;
      const sy = ty * TILE_SIZE;

      if (tile === TileType.SOLID) {
        const aboveEmpty = ty === 0 || level.tiles[ty - 1][tx] !== TileType.SOLID;
        ctx.fillStyle = pal.groundFill;
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

        // Subtle pixel brick/earth detail
        ctx.fillStyle = pal.groundDark;
        ctx.fillRect(sx + 2, sy + 6, 4, 3);
        ctx.fillRect(sx + 10, sy + 11, 4, 3);

        // Ink borders on exposed edges
        ctx.fillStyle = '#1C1917';
        if (aboveEmpty) {
          ctx.fillStyle = pal.grassTop;
          ctx.fillRect(sx, sy, TILE_SIZE, 4);
          ctx.fillStyle = pal.grassShade;
          ctx.fillRect(sx, sy + 4, TILE_SIZE, 2);
          ctx.fillStyle = '#1C1917';
          ctx.fillRect(sx, sy, TILE_SIZE, 1);
        }
        if (tx > 0 && level.tiles[ty][tx - 1] !== TileType.SOLID) {
          ctx.fillRect(sx, sy, 1, TILE_SIZE);
        }
        if (tx < level.width - 1 && level.tiles[ty][tx + 1] !== TileType.SOLID) {
          ctx.fillRect(sx + TILE_SIZE - 1, sy, 1, TILE_SIZE);
        }
        if (ty < level.height - 1 && level.tiles[ty + 1][tx] !== TileType.SOLID) {
          ctx.fillRect(sx, sy + TILE_SIZE - 1, TILE_SIZE, 1);
        }
      } else if (tile === TileType.ONE_WAY) {
        ctx.fillStyle = '#1C1917';
        ctx.fillRect(sx, sy, TILE_SIZE, 6);
        ctx.fillStyle = pal.oneWayTop;
        ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 2, 2);
        ctx.fillStyle = pal.oneWayBody;
        ctx.fillRect(sx + 1, sy + 3, TILE_SIZE - 2, 2);
        ctx.fillStyle = '#1C1917';
        ctx.fillRect(sx + 4, sy + 1, 1, 4);
        ctx.fillRect(sx + 11, sy + 1, 1, 4);
      } else if (tile === TileType.SPIKE_UP) {
        drawSpike(ctx, sx, sy, 'up');
      } else if (tile === TileType.SPIKE_DOWN) {
        drawSpike(ctx, sx, sy, 'down');
      } else if (tile === TileType.SPIKE_LEFT) {
        drawSpike(ctx, sx, sy, 'left');
      } else if (tile === TileType.SPIKE_RIGHT) {
        drawSpike(ctx, sx, sy, 'right');
      }
    }
  }

  // Draw Crumble Blocks
  for (const cb of level.crumbleBlocks) {
    if (cb.state === 'broken') {
      ctx.strokeStyle = 'rgba(28, 25, 23, 0.35)';
      ctx.setLineDash([2, 2]);
      ctx.strokeRect(cb.x + 1.5, cb.y + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
      ctx.setLineDash([]);
    } else {
      const jitter = cb.state === 'shaking' ? Math.round(Math.sin(timeSec * 55) * 1.5) : 0;
      const bx = cb.x + jitter;
      const by = cb.y;
      ctx.fillStyle = '#1C1917';
      ctx.fillRect(bx, by, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = cb.state === 'shaking' ? '#FBBF24' : '#D97706';
      ctx.fillRect(bx + 1, by + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.fillStyle = '#92400E';
      ctx.fillRect(bx + 3, by + 4, 4, 2);
      ctx.fillRect(bx + 9, by + 9, 4, 2);
      ctx.fillRect(bx + 6, by + 6, 2, 4);
    }
  }

  // Draw Moving Platforms
  for (const mp of level.movingPlatforms) {
    const mx = Math.round(mp.x);
    const my = Math.round(mp.y);
    ctx.fillStyle = '#1C1917';
    ctx.fillRect(mx, my, mp.w, mp.h);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(mx + 1, my + 1, mp.w - 2, 3);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(mx + 1, my + 4, mp.w - 2, mp.h - 5);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(mx + 3, my + 2, 2, 2);
    ctx.fillRect(mx + mp.w - 5, my + 2, 2, 2);
  }

  // Draw Bounce Pads (Red Dog Supper Bowl Spring!)
  for (const pad of level.bouncePads) {
    const squash = pad.animTimer > 0 ? Math.round(Math.sin(pad.animTimer * 25) * 3) : 0;
    const py = pad.y + 6 - Math.max(0, squash);
    ctx.fillStyle = '#1C1917';
    ctx.fillRect(pad.x + 1, py, 14, 10 - (py - (pad.y + 6)));
    ctx.fillStyle = '#D93829';
    ctx.fillRect(pad.x + 2, py + 1, 12, 5);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(pad.x + 3, py - 1, 10, 2);
  }

  // Draw Refresh Orbs (Woodstock Golden Feathers)
  for (const orb of level.refreshOrbs) {
    const bob = Math.sin(timeSec * 4 + orb.bobOffset) * 2.5;
    const ox = Math.round(orb.x);
    const oy = Math.round(orb.y + bob);

    if (orb.cooldown > 0) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.fillRect(ox - 7, oy - 7, 14, 14);
      ctx.fillStyle = '#1C1917';
      ctx.fillRect(ox - 5, oy - 5, 10, 10);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(ox - 4, oy - 4, 8, 8);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(ox - 2, oy - 2, 4, 4);
    }
  }

  // Draw Checkpoints (Peanuts Red Mailbox)
  for (const cp of level.checkpoints) {
    const cx = Math.round(cp.x);
    const cy = Math.round(cp.y);
    // Wooden post
    ctx.fillStyle = '#1C1917';
    ctx.fillRect(cx + 5, cy - 12, 4, 12);
    ctx.fillStyle = '#92400E';
    ctx.fillRect(cx + 6, cy - 11, 2, 11);
    // Mailbox body
    ctx.fillStyle = '#1C1917';
    ctx.fillRect(cx + 1, cy - 19, 12, 8);
    ctx.fillStyle = cp.activated ? '#D93829' : '#64748B';
    ctx.fillRect(cx + 2, cy - 18, 10, 6);
    // Flag
    if (cp.activated) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(cx + 11, cy - 24, 3, 6);
      ctx.fillRect(cx + 11, cy - 24, 6, 3);
    } else {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(cx + 4, cy - 15, 5, 2);
    }
  }

  // Draw Collectibles (Golden Bones)
  const boneSprite = getBoneSprite();
  for (const bone of level.collectibles) {
    if (bone.collected) continue;
    const bob = Math.round(Math.sin(timeSec * 3.8 + bone.bobOffset) * 2.5);
    ctx.drawImage(boneSprite, Math.round(bone.x - 7), Math.round(bone.y - 4 + bob));
  }

  // Draw Goal (Snoopy's Iconic Red Doghouse)
  const doghouseSprite = getDoghouseSprite();
  ctx.drawImage(doghouseSprite, Math.round(level.goal.x), Math.round(level.goal.y));
  // Subtle bobbing heart/star marker above doghouse
  const goalBob = Math.round(Math.sin(timeSec * 3.2) * 2);
  ctx.fillStyle = '#D93829';
  ctx.fillRect(Math.round(level.goal.x + 10), Math.round(level.goal.y - 8 + goalBob), 4, 4);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(Math.round(level.goal.x + 11), Math.round(level.goal.y - 7 + goalBob), 2, 2);

  // Draw Dash Afterimages
  for (const ghost of player.afterImages) {
    const sprite = getCharacterSprite(character.id, ghost.frame);
    ctx.save();
    ctx.globalAlpha = Math.max(0, ghost.alpha * 0.55);
    ctx.translate(Math.round(ghost.x + player.w / 2), Math.round(ghost.y + player.h));
    if (ghost.facing === -1) ctx.scale(-1, 1);
    ctx.drawImage(sprite, -8, -17);
    ctx.restore();
  }

  // Draw Player (if alive)
  if (player.deadTimer <= 0) {
    const sprite = getCharacterSprite(character.id, player.pose);
    ctx.save();
    const drawX = Math.round(player.x + player.w / 2);
    const drawY = Math.round(player.y + player.h);
    ctx.translate(drawX, drawY);
    ctx.scale(player.facing * player.scaleX, player.scaleY);
    ctx.drawImage(sprite, -8, -17);
    ctx.restore();

    // Subtle dash-ready indicator pixel glint on air-time if dash is available
    if (!player.grounded && player.canDash) {
      ctx.fillStyle = character.trailColor;
      ctx.fillRect(Math.round(player.x + player.w / 2 - 1), Math.round(player.y - 5), 2, 2);
    }
  }

  // Draw Particles
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    ctx.restore();
  }

  ctx.restore();
}
