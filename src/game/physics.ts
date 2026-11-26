import { sfx } from './audio';
import {
  CharacterConfig,
  CrumbleBlock,
  InputState,
  LevelData,
  MovingPlatform,
  Particle,
  PlayerState,
  TileType,
} from './types';

export const TILE_SIZE = 16;
export const VIRTUAL_WIDTH = 480;
export const VIRTUAL_HEIGHT = 270;

export const PHYSICS = {
  GRAVITY: 980,
  FALL_GRAVITY: 1480,
  APEX_THRESHOLD: 45,
  APEX_GRAVITY_MULT: 0.56,
  MAX_FALL_SPEED: 325,
  MAX_RUN_SPEED: 138,
  GROUND_ACCEL: 1650,
  GROUND_DECEL: 1950,
  AIR_ACCEL: 1120,
  AIR_DECEL: 780,
  JUMP_VEL: -292,
  JUMP_CUT_MULT: 0.46,
  COYOTE_TIME: 0.095,
  JUMP_BUFFER: 0.115,
  WALL_SLIDE_SPEED: 52,
  WALL_COYOTE_TIME: 0.1,
  WALL_JUMP_VX: 158,
  WALL_JUMP_VY: -278,
  WALL_JUMP_LOCK: 0.11,
  DASH_SPEED: 305,
  DASH_DURATION: 0.135,
  DASH_END_SPEED: 142,
  DASH_COOLDOWN: 0.16,
  BOUNCE_VEL: -355,
  CORNER_NUDGE_PX: 4,
};

export function createPlayer(spawnX: number, spawnY: number): PlayerState {
  return {
    x: spawnX,
    y: spawnY,
    vx: 0,
    vy: 0,
    w: 10,
    h: 14,
    facing: 1,
    grounded: false,
    wallDir: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    wallCoyoteTimer: 0,
    lastWallDir: 0,
    wallJumpLockTimer: 0,
    canDash: true,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    dropThroughTimer: 0,
    respawnX: spawnX,
    respawnY: spawnY,
    deadTimer: 0,
    animTimer: 0,
    pose: 'idle',
    scaleX: 1,
    scaleY: 1,
    afterImages: [],
  };
}

function getTile(level: LevelData, tx: number, ty: number): TileType {
  if (tx < 0 || tx >= level.width) return TileType.SOLID;
  if (ty < 0) return TileType.EMPTY;
  if (ty >= level.height) return TileType.EMPTY;
  return level.tiles[ty][tx];
}

function isSolidTile(tile: TileType): boolean {
  return tile === TileType.SOLID;
}

function isOneWayTile(tile: TileType): boolean {
  return tile === TileType.ONE_WAY;
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function checkSolidCollision(
  x: number,
  y: number,
  w: number,
  h: number,
  level: LevelData,
  crumbleBlocks: CrumbleBlock[]
): boolean {
  const left = Math.floor(x / TILE_SIZE);
  const right = Math.floor((x + w - 0.001) / TILE_SIZE);
  const top = Math.floor(y / TILE_SIZE);
  const bottom = Math.floor((y + h - 0.001) / TILE_SIZE);

  for (let ty = top; ty <= bottom; ty++) {
    for (let tx = left; tx <= right; tx++) {
      if (isSolidTile(getTile(level, tx, ty))) {
        return true;
      }
    }
  }

  for (let i = 0; i < crumbleBlocks.length; i++) {
    const cb = crumbleBlocks[i];
    if (cb.state !== 'broken') {
      if (rectsOverlap(x, y, w, h, cb.x, cb.y, TILE_SIZE, TILE_SIZE)) {
        return true;
      }
    }
  }

  return false;
}

function checkPlatformSupport(
  x: number,
  y: number,
  w: number,
  h: number,
  prevBottom: number,
  level: LevelData,
  dropThroughTimer: number
): { hit: boolean; snapY: number; standingCrumble?: CrumbleBlock; standingMoving?: MovingPlatform } {
  // Check solid & crumble tiles first
  if (checkSolidCollision(x, y, w, h, level, level.crumbleBlocks)) {
    const bottomTile = Math.floor((y + h - 0.001) / TILE_SIZE);
    let standingCrumble: CrumbleBlock | undefined;
    for (const cb of level.crumbleBlocks) {
      if (
        cb.state !== 'broken' &&
        rectsOverlap(x, y, w, h, cb.x, cb.y, TILE_SIZE, TILE_SIZE)
      ) {
        standingCrumble = cb;
        return { hit: true, snapY: cb.y - h, standingCrumble };
      }
    }
    return { hit: true, snapY: bottomTile * TILE_SIZE - h };
  }

  // Check one-way tiles if not dropping through
  if (dropThroughTimer <= 0) {
    const left = Math.floor(x / TILE_SIZE);
    const right = Math.floor((x + w - 0.001) / TILE_SIZE);
    const bottom = Math.floor((y + h - 0.001) / TILE_SIZE);
    const top = Math.floor(y / TILE_SIZE);

    for (let ty = top; ty <= bottom; ty++) {
      const tileTopY = ty * TILE_SIZE;
      if (prevBottom <= tileTopY + 1.5 && y + h >= tileTopY) {
        for (let tx = left; tx <= right; tx++) {
          if (isOneWayTile(getTile(level, tx, ty))) {
            return { hit: true, snapY: tileTopY - h };
          }
        }
      }
    }

    // Check moving platforms (one-way top landing)
    for (let i = 0; i < level.movingPlatforms.length; i++) {
      const mp = level.movingPlatforms[i];
      if (
        x + w > mp.x &&
        x < mp.x + mp.w &&
        prevBottom <= mp.y + 3 &&
        y + h >= mp.y
      ) {
        return { hit: true, snapY: mp.y - h, standingMoving: mp };
      }
    }
  }

  return { hit: false, snapY: y };
}

function checkHazardCollision(
  player: PlayerState,
  level: LevelData
): boolean {
  // Out of bottom bounds
  if (player.y > level.height * TILE_SIZE + 24) {
    return true;
  }

  // Forgiving inner spike hitbox
  const px = player.x + 2;
  const py = player.y + 2;
  const pw = player.w - 4;
  const ph = player.h - 3;

  const left = Math.floor(px / TILE_SIZE);
  const right = Math.floor((px + pw) / TILE_SIZE);
  const top = Math.floor(py / TILE_SIZE);
  const bottom = Math.floor((py + ph) / TILE_SIZE);

  for (let ty = top; ty <= bottom; ty++) {
    for (let tx = left; tx <= right; tx++) {
      const t = getTile(level, tx, ty);
      const sx = tx * TILE_SIZE;
      const sy = ty * TILE_SIZE;

      if (t === TileType.SPIKE_UP) {
        if (rectsOverlap(px, py, pw, ph, sx + 3, sy + 9, 10, 7)) return true;
      } else if (t === TileType.SPIKE_DOWN) {
        if (rectsOverlap(px, py, pw, ph, sx + 3, sy, 10, 7)) return true;
      } else if (t === TileType.SPIKE_LEFT) {
        if (rectsOverlap(px, py, pw, ph, sx + 9, sy + 3, 7, 10)) return true;
      } else if (t === TileType.SPIKE_RIGHT) {
        if (rectsOverlap(px, py, pw, ph, sx, sy + 3, 7, 10)) return true;
      }
    }
  }

  return false;
}

export function spawnParticles(
  particles: Particle[],
  x: number,
  y: number,
  count: number,
  color: string,
  speedMin: number,
  speedMax: number,
  life: number,
  gravity = 220,
  size = 2
) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = speedMin + Math.random() * (speedMax - speedMin);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 15,
      size: Math.random() > 0.5 ? size : Math.max(1, size - 1),
      color,
      life,
      maxLife: life,
      gravity,
    });
  }
}

export interface StepResult {
  died: boolean;
  respawned: boolean;
  cleared: boolean;
  boneCollected: boolean;
  jumped: boolean;
  wallJumped: boolean;
  dashed: boolean;
  shake: number;
}

export function stepGamePhysics(
  dt: number,
  player: PlayerState,
  level: LevelData,
  input: InputState,
  particles: Particle[],
  character: CharacterConfig
): StepResult {
  const result: StepResult = {
    died: false,
    respawned: false,
    cleared: false,
    boneCollected: false,
    jumped: false,
    wallJumped: false,
    dashed: false,
    shake: 0,
  };

  // Update moving platforms
  for (let i = 0; i < level.movingPlatforms.length; i++) {
    const mp = level.movingPlatforms[i];
    const oldX = mp.x;
    const oldY = mp.y;
    const dx = mp.endX - mp.startX;
    const dy = mp.endY - mp.startY;
    const dist = Math.hypot(dx, dy) || 1;
    const step = (mp.speed * dt) / dist;

    mp.progress += step * mp.dir;
    if (mp.progress >= 1) {
      mp.progress = 1;
      mp.dir = -1;
    } else if (mp.progress <= 0) {
      mp.progress = 0;
      mp.dir = 1;
    }

    // Smooth ease-in-out sine curve
    const eased = 0.5 - 0.5 * Math.cos(mp.progress * Math.PI);
    mp.x = mp.startX + dx * eased;
    mp.y = mp.startY + dy * eased;
    mp.vx = (mp.x - oldX) / dt;
    mp.vy = (mp.y - oldY) / dt;
  }

  // Update crumble blocks
  for (let i = 0; i < level.crumbleBlocks.length; i++) {
    const cb = level.crumbleBlocks[i];
    if (cb.state === 'shaking') {
      cb.timer -= dt;
      if (cb.timer <= 0) {
        cb.state = 'broken';
        cb.timer = 2.2;
        sfx.playCrumble();
        spawnParticles(
          particles,
          cb.x + 8,
          cb.y + 8,
          8,
          '#D97706',
          25,
          80,
          0.4,
          420,
          2
        );
      }
    } else if (cb.state === 'broken') {
      cb.timer -= dt;
      if (cb.timer <= 0) {
        // Don't reform directly on top of player
        if (!rectsOverlap(player.x, player.y, player.w, player.h, cb.x, cb.y, TILE_SIZE, TILE_SIZE)) {
          cb.state = 'idle';
        }
      }
    }
  }

  // Update bounce pad anims
  for (const pad of level.bouncePads) {
    if (pad.animTimer > 0) pad.animTimer = Math.max(0, pad.animTimer - dt);
  }

  // Update refresh orbs
  for (const orb of level.refreshOrbs) {
    if (orb.cooldown > 0) orb.cooldown = Math.max(0, orb.cooldown - dt);
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  // Update afterimages
  for (let i = player.afterImages.length - 1; i >= 0; i--) {
    player.afterImages[i].alpha -= dt * 5.2;
    if (player.afterImages[i].alpha <= 0) {
      player.afterImages.splice(i, 1);
    }
  }

  // Handle death respawn countdown
  if (player.deadTimer > 0) {
    player.deadTimer -= dt;
    if (player.deadTimer <= 0) {
      player.x = player.respawnX;
      player.y = player.respawnY;
      player.vx = 0;
      player.vy = 0;
      player.canDash = true;
      player.dashTimer = 0;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.grounded = false;
      player.scaleX = 0.7;
      player.scaleY = 1.3;
      result.respawned = true;
      spawnParticles(particles, player.x + 5, player.y + 7, 10, '#FFFFFF', 20, 70, 0.3, 60, 2);
    }
    return result;
  }

  // Recover squash/stretch toward (1, 1)
  player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 16);
  player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 16);

  // Decrement timers
  if (player.coyoteTimer > 0) player.coyoteTimer -= dt;
  if (player.jumpBufferTimer > 0) player.jumpBufferTimer -= dt;
  if (player.wallCoyoteTimer > 0) player.wallCoyoteTimer -= dt;
  if (player.wallJumpLockTimer > 0) player.wallJumpLockTimer -= dt;
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.dropThroughTimer > 0) player.dropThroughTimer -= dt;

  if (input.jumpPressed) {
    player.jumpBufferTimer = PHYSICS.JUMP_BUFFER;
  }

  // Facing update
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0 && player.dashTimer <= 0 && player.wallJumpLockTimer <= 0) {
    player.facing = moveDir as 1 | -1;
  }

  // Drop through one-way platforms with Down + Jump
  if (input.down && input.jumpPressed && player.grounded) {
    const belowSolid = checkSolidCollision(
      player.x,
      player.y + 2,
      player.w,
      player.h,
      level,
      level.crumbleBlocks
    );
    if (!belowSolid) {
      player.dropThroughTimer = 0.16;
      player.jumpBufferTimer = 0;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.y += 2;
    }
  }

  // Check Dash Initiation
  if (input.dashPressed && player.canDash && player.dashCooldown <= 0 && player.dashTimer <= 0) {
    let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (dx === 0 && dy === 0) {
      dx = player.facing;
      dy = 0;
    }
    const len = Math.hypot(dx, dy) || 1;
    player.dashDirX = dx / len;
    player.dashDirY = dy / len;
    player.dashTimer = PHYSICS.DASH_DURATION;
    player.dashCooldown = PHYSICS.DASH_COOLDOWN;
    player.canDash = false;
    player.vx = player.dashDirX * PHYSICS.DASH_SPEED;
    player.vy = player.dashDirY * PHYSICS.DASH_SPEED;
    player.scaleX = dy === 0 ? 1.35 : 0.78;
    player.scaleY = dy === 0 ? 0.72 : 1.32;
    result.dashed = true;
    result.shake = Math.max(result.shake, 2.5);
    sfx.playDash();
    spawnParticles(
      particles,
      player.x + player.w / 2,
      player.y + player.h / 2,
      10,
      character.trailColor,
      30,
      95,
      0.28,
      20,
      2
    );
  }

  // Check Wall Contact (left / right 1px probe)
  const touchLeft = checkSolidCollision(player.x - 1, player.y + 2, 1, player.h - 4, level, level.crumbleBlocks);
  const touchRight = checkSolidCollision(player.x + player.w, player.y + 2, 1, player.h - 4, level, level.crumbleBlocks);
  player.wallDir = touchRight ? 1 : touchLeft ? -1 : 0;
  if (player.wallDir !== 0 && !player.grounded) {
    player.wallCoyoteTimer = PHYSICS.WALL_COYOTE_TIME;
    player.lastWallDir = player.wallDir;
  }

  // Jump Execution (Ground/Coyote, WaveDash, or Wall Jump)
  if (player.jumpBufferTimer > 0) {
    if (player.coyoteTimer > 0) {
      // Ground / Coyote Jump (or Super WaveDash if dashing horizontally!)
      const isWaveDash = player.dashTimer > 0 && Math.abs(player.dashDirX) > 0.5;
      player.vy = PHYSICS.JUMP_VEL;
      if (isWaveDash) {
        player.vx = player.facing * 205;
        player.dashTimer = 0;
        player.canDash = true;
      }
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.scaleX = 0.76;
      player.scaleY = 1.28;
      result.jumped = true;
      sfx.playJump(character.voicePitch);
      spawnParticles(particles, player.x + player.w / 2, player.y + player.h, 6, '#F5F5F4', 20, 65, 0.26, 80, 2);
    } else if (player.wallCoyoteTimer > 0 && player.lastWallDir !== 0) {
      // Wall Jump!
      const pushDir = -player.lastWallDir as 1 | -1;
      player.vx = pushDir * PHYSICS.WALL_JUMP_VX;
      player.vy = PHYSICS.WALL_JUMP_VY;
      player.facing = pushDir;
      player.wallJumpLockTimer = PHYSICS.WALL_JUMP_LOCK;
      player.wallCoyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.dashTimer = 0;
      player.scaleX = 0.75;
      player.scaleY = 1.26;
      result.jumped = true;
      result.wallJumped = true;
      sfx.playWallJump(character.voicePitch);
      const wx = player.lastWallDir === 1 ? player.x + player.w : player.x;
      spawnParticles(particles, wx, player.y + player.h / 2, 7, '#E7E5E4', 25, 80, 0.25, 110, 2);
    }
  }

  // Active Dash vs Normal Movement
  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    player.vx = player.dashDirX * PHYSICS.DASH_SPEED;
    player.vy = player.dashDirY * PHYSICS.DASH_SPEED;

    // Emit ghost afterimage
    if (Math.random() < 0.75) {
      player.afterImages.push({
        x: player.x,
        y: player.y,
        facing: player.facing,
        frame: 'dash',
        alpha: 0.65,
        color: character.trailColor,
      });
    }

    if (player.dashTimer <= 0) {
      player.vx = player.dashDirX * PHYSICS.DASH_END_SPEED;
      player.vy = Math.min(player.vy, player.dashDirY * PHYSICS.DASH_END_SPEED * 0.65);
    }
  } else {
    // Horizontal acceleration
    if (player.wallJumpLockTimer <= 0) {
      const targetVx = moveDir * PHYSICS.MAX_RUN_SPEED;
      const accel = player.grounded
        ? moveDir !== 0
          ? PHYSICS.GROUND_ACCEL
          : PHYSICS.GROUND_DECEL
        : moveDir !== 0
          ? PHYSICS.AIR_ACCEL
          : PHYSICS.AIR_DECEL;

      if (player.vx < targetVx) {
        player.vx = Math.min(targetVx, player.vx + accel * dt);
      } else if (player.vx > targetVx) {
        player.vx = Math.max(targetVx, player.vx - accel * dt);
      }
    }

    // Variable jump height cut
    if (!input.jumpHeld && player.vy < -75) {
      player.vy *= Math.pow(PHYSICS.JUMP_CUT_MULT, dt * 18);
    }

    // Gravity with Apex Hang & Wall Slide
    let grav = player.vy > 0 ? PHYSICS.FALL_GRAVITY : PHYSICS.GRAVITY;
    if (Math.abs(player.vy) < PHYSICS.APEX_THRESHOLD && input.jumpHeld) {
      grav *= PHYSICS.APEX_GRAVITY_MULT;
    }

    player.vy += grav * dt;

    // Wall slide friction when pressing toward wall and falling
    const pressingIntoWall =
      (player.wallDir === 1 && input.right) ||
      (player.wallDir === -1 && input.left);

    if (!player.grounded && pressingIntoWall && player.vy > PHYSICS.WALL_SLIDE_SPEED) {
      player.vy = PHYSICS.WALL_SLIDE_SPEED;
      if (Math.random() < 0.35) {
        const wx = player.wallDir === 1 ? player.x + player.w : player.x;
        spawnParticles(particles, wx, player.y + 4, 1, '#D6D3D1', 8, 24, 0.25, 40, 2);
      }
    } else if (player.vy > PHYSICS.MAX_FALL_SPEED) {
      player.vy = PHYSICS.MAX_FALL_SPEED;
    }
  }

  // Carry by moving platform if standing on one before moving
  if (player.grounded) {
    for (const mp of level.movingPlatforms) {
      if (
        player.x + player.w > mp.x &&
        player.x < mp.x + mp.w &&
        Math.abs(player.y + player.h - mp.y) <= 2.2
      ) {
        player.x += mp.vx * dt;
        player.y += mp.vy * dt;
        break;
      }
    }
  }

  // Horizontal Movement & Collision
  const nextX = player.x + player.vx * dt;
  if (!checkSolidCollision(nextX, player.y, player.w, player.h, level, level.crumbleBlocks)) {
    player.x = nextX;
  } else {
    const stepDir = Math.sign(player.vx);
    while (
      stepDir !== 0 &&
      !checkSolidCollision(player.x + stepDir * 0.5, player.y, player.w, player.h, level, level.crumbleBlocks)
    ) {
      player.x += stepDir * 0.5;
    }
    player.vx = 0;
  }

  // Clamp within horizontal level bounds
  if (player.x < 0) {
    player.x = 0;
    player.vx = 0;
  }
  if (player.x + player.w > level.width * TILE_SIZE) {
    player.x = level.width * TILE_SIZE - player.w;
    player.vx = 0;
  }

  // Vertical Movement & Collision
  const prevBottom = player.y + player.h;
  const wasGrounded = player.grounded;
  const nextY = player.y + player.vy * dt;

  if (player.vy >= 0) {
    // Moving down / standing
    const support = checkPlatformSupport(
      player.x,
      nextY,
      player.w,
      player.h,
      prevBottom,
      level,
      player.dropThroughTimer
    );

    if (support.hit) {
      player.y = support.snapY;
      if (!wasGrounded && player.vy > 110) {
        player.scaleX = 1.24;
        player.scaleY = 0.78;
        spawnParticles(particles, player.x + player.w / 2, player.y + player.h, 5, '#E7E5E4', 15, 55, 0.22, 90, 2);
      }
      player.vy = 0;
      player.grounded = true;
      player.coyoteTimer = PHYSICS.COYOTE_TIME;
      if (player.dashTimer <= 0) {
        player.canDash = true;
      }
      if (support.standingCrumble && support.standingCrumble.state === 'idle') {
        support.standingCrumble.state = 'shaking';
        support.standingCrumble.timer = 0.52;
      }
    } else {
      player.y = nextY;
      player.grounded = false;
    }
  } else {
    // Moving up — check ceiling collision + Corner Correction Nudge!
    if (!checkSolidCollision(player.x, nextY, player.w, player.h, level, level.crumbleBlocks)) {
      player.y = nextY;
      player.grounded = false;
    } else {
      let nudged = false;
      for (let offset = 1; offset <= PHYSICS.CORNER_NUDGE_PX; offset++) {
        if (!checkSolidCollision(player.x - offset, nextY, player.w, player.h, level, level.crumbleBlocks)) {
          player.x -= offset;
          player.y = nextY;
          nudged = true;
          break;
        }
        if (!checkSolidCollision(player.x + offset, nextY, player.w, player.h, level, level.crumbleBlocks)) {
          player.x += offset;
          player.y = nextY;
          nudged = true;
          break;
        }
      }
      if (!nudged) {
        while (!checkSolidCollision(player.x, player.y - 0.5, player.w, player.h, level, level.crumbleBlocks)) {
          player.y -= 0.5;
        }
        player.vy = 0;
      }
      player.grounded = false;
    }
  }

  // Bounce Pads
  for (const pad of level.bouncePads) {
    if (rectsOverlap(player.x, player.y, player.w, player.h, pad.x + 1, pad.y + 6, 14, 10)) {
      player.vy = PHYSICS.BOUNCE_VEL;
      player.grounded = false;
      player.canDash = true;
      player.dashTimer = 0;
      player.scaleX = 0.7;
      player.scaleY = 1.35;
      pad.animTimer = 0.25;
      sfx.playBounce();
      spawnParticles(particles, pad.x + 8, pad.y + 6, 8, '#FACC15', 30, 90, 0.3, 120, 2);
    }
  }

  // Refresh Orbs (Woodstock golden feathers)
  for (const orb of level.refreshOrbs) {
    if (orb.cooldown <= 0 && rectsOverlap(player.x, player.y, player.w, player.h, orb.x - 6, orb.y - 6, 12, 12)) {
      orb.cooldown = 2.4;
      player.canDash = true;
      sfx.playRefresh();
      spawnParticles(particles, orb.x, orb.y, 10, '#FACC15', 25, 85, 0.32, 40, 2);
    }
  }

  // Collectibles (Golden Bones)
  for (const bone of level.collectibles) {
    if (!bone.collected && rectsOverlap(player.x, player.y, player.w, player.h, bone.x - 6, bone.y - 5, 14, 12)) {
      bone.collected = true;
      result.boneCollected = true;
      sfx.playCollect();
      spawnParticles(particles, bone.x, bone.y, 12, '#FACC15', 35, 105, 0.4, 90, 2);
    }
  }

  // Checkpoints
  for (const cp of level.checkpoints) {
    if (!cp.activated && rectsOverlap(player.x, player.y, player.w, player.h, cp.x - 2, cp.y - 16, 18, 24)) {
      cp.activated = true;
      player.respawnX = cp.x + 2;
      player.respawnY = cp.y - player.h;
      sfx.playCheckpoint();
      spawnParticles(particles, cp.x + 7, cp.y - 12, 12, '#D93829', 30, 95, 0.42, 120, 2);
    }
  }

  // Hazard check
  if (checkHazardCollision(player, level)) {
    player.deadTimer = 0.34;
    result.died = true;
    result.shake = 4.5;
    sfx.playDeath();
    spawnParticles(
      particles,
      player.x + player.w / 2,
      player.y + player.h / 2,
      16,
      character.accentColor,
      40,
      140,
      0.42,
      260,
      3
    );
    return result;
  }

  // Goal check (Snoopy's Doghouse!)
  if (rectsOverlap(player.x, player.y, player.w, player.h, level.goal.x + 2, level.goal.y + 2, 20, 18)) {
    result.cleared = true;
    sfx.playLevelClear();
    spawnParticles(particles, level.goal.x + 12, level.goal.y + 8, 24, '#FACC15', 45, 160, 0.7, 160, 3);
    spawnParticles(particles, level.goal.x + 12, level.goal.y + 8, 16, '#D93829', 45, 145, 0.7, 160, 2);
  }

  // Update Pose Animation
  player.animTimer += dt;
  if (player.dashTimer > 0) {
    player.pose = 'dash';
  } else if (!player.grounded) {
    if (player.wallDir !== 0 && ((player.wallDir === 1 && input.right) || (player.wallDir === -1 && input.left)) && player.vy > 0) {
      player.pose = 'wall';
    } else if (player.vy < 0) {
      player.pose = 'jump';
    } else {
      player.pose = 'fall';
    }
  } else if (Math.abs(player.vx) > 12) {
    const frameIdx = Math.floor(player.animTimer * 12) % 3;
    player.pose = frameIdx === 0 ? 'run1' : frameIdx === 1 ? 'run2' : 'run3';
  } else {
    player.pose = 'idle';
  }

  return result;
}
