// EMBER DUEL — move frame data, hitboxes and projectile (fireball) logic.
// A move is a small state machine: startup -> active -> recovery. During the
// active window the attack owns a hitbox in front of the fighter; the first
// frame it overlaps the opponent, the hit lands exactly once per swing.

import { MOVES, STAGE } from './config.js';

/** Build a fresh attack state for `moveName` on fighter `owner`. */
export function startMove(owner, moveName) {
  const def = MOVES[moveName];
  owner.move = moveName;
  owner.moveFrame = 0;
  owner.moveHitDone = false;
  owner.moveDef = def;
  if (moveName === 'fireball') owner.ember -= 25;
}

/** True while the current move's hitbox is live this frame. */
export function moveIsActive(f) {
  if (!f.move) return false;
  const d = f.moveDef;
  return f.moveFrame >= d.startup && f.moveFrame < d.startup + d.active;
}

/** True while the fighter is locked in a move and cannot act. */
export function moveIsBusy(f) {
  if (!f.move) return false;
  const d = f.moveDef;
  return f.moveFrame < d.startup + d.active + d.recovery;
}

/** Advance the move clock by one frame; clear the move when it finishes. */
export function advanceMove(f) {
  if (!f.move) return;
  f.moveFrame += 1;
  const d = f.moveDef;
  if (f.moveFrame >= d.startup + d.active + d.recovery) {
    f.move = null;
    f.moveFrame = 0;
    f.moveDef = null;
  }
}

/**
 * The attack hitbox for fighter `f` this frame, in stage coordinates, or null
 * when no hitbox is live. Jab is a mid punch, sweep is low and long, the leap
 * kick is an airborne boot. The box always faces the opponent.
 */
export function attackHitbox(f) {
  if (!moveIsActive(f) || f.move === 'fireball') return null;
  const d = f.moveDef;
  const dir = f.facing;
  const reach = d.range + f.width / 2;
  const x = dir > 0 ? f.x + f.width / 2 : f.x - f.width / 2 - reach + f.width;
  // Sweep stays low; jab rides at chest height; the leap kick travels with
  // the fighter's feet, since it is thrown from the air.
  const y = f.move === 'sweep'
    ? STAGE.floorY - d.height
    : f.move === 'leapKick'
      ? f.y - d.height - 10
      : STAGE.floorY - d.height - 34;
  return { x, y, w: reach, h: d.height, move: f.move, def: d, owner: f };
}

/** Axis-aligned box overlap test, the only collision check the game needs. */
export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** The body box a fighter occupies (used for hit tests and push-apart). */
export function bodyBox(f) {
  return { x: f.x - f.width / 2, y: f.y - f.height, w: f.width, h: f.height };
}

// ---- fireballs ------------------------------------------------------------

/** Spawn a fireball projectile from fighter `f` at the end of its startup. */
export function spawnFireball(f, projectiles) {
  const dir = f.facing;
  projectiles.push({
    owner: f,
    x: f.x + dir * (f.width / 2 + 14),
    y: STAGE.floorY - 72,
    vx: dir * 7.5,
    r: 13,
    damage: f.def.fireballDamage,
    life: 110, // frames before it fizzles at the far wall
    dead: false,
    trail: [],
  });
}

/** Move every projectile one frame; flag the ones that hit a wall or expire. */
export function updateProjectiles(projectiles) {
  for (const p of projectiles) {
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 7) p.trail.shift();
    p.x += p.vx;
    p.life -= 1;
    if (p.x < STAGE.leftWall - 20 || p.x > STAGE.rightWall + 20 || p.life <= 0) p.dead = true;
  }
  return projectiles.filter((p) => !p.dead);
}
