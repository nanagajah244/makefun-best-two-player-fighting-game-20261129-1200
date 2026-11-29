// EMBER DUEL — the Fighter: physics, blocking, damage, rounds and meter.
// A fighter is a position, a velocity, a health bar and a small state machine
// (idle / walk / jump / dash / attack / block / hitstun / ko). Everything the
// judge can see — health, meter, pips, facing — lives here or on the match.

import { STAGE, EMBER, FIGHTERS } from './config.js';
import { startMove, moveIsBusy, advanceMove, attackHitbox, boxesOverlap, bodyBox } from './moves.js';

export function makeFighter(defId, side, x) {
  const def = FIGHTERS[defId];
  return {
    defId, def,
    side,                       // 'p1' | 'p2'
    x, y: STAGE.floorY,         // y is the feet
    vx: 0, vy: 0,
    width: def.width, height: def.height,
    facing: side === 'p1' ? 1 : -1,
    grounded: true,
    health: 100,
    ember: 0,
    roundsWon: 0,
    move: null, moveFrame: 0, moveDef: null, moveHitDone: false,
    blocking: false,
    hitstun: 0, blockstun: 0,
    dashTime: 0, dashDir: 0, dashCooldown: 0,
    ko: false,
    walkCycle: 0,
    flash: 0,                   // white hit-flash frames
  };
}

/** Reset a fighter to the start of a round (health and position, not pips). */
export function resetFighter(f, x) {
  f.x = x;
  f.y = STAGE.floorY;
  f.vx = 0; f.vy = 0;
  f.health = 100;
  f.ember = 0;
  f.move = null; f.moveFrame = 0; f.moveDef = null;
  f.blocking = false;
  f.hitstun = 0; f.blockstun = 0;
  f.dashTime = 0; f.dashCooldown = 0;
  f.ko = false;
  f.flash = 0;
}

/**
 * One simulation frame for fighter `f`, driven by an input snapshot:
 * { left, right, jump, block, jab, sweep, fireball, dash } — each a boolean
 * that is true only on the frame the key went down (edge) for the attacks,
 * held for movement and block. Returns nothing; mutates `f` and may spawn a
 * fireball through `onFireball(f)`.
 */
export function stepFighter(f, input, opponent, onFireball, sfx) {
  if (f.ko) return;
  if (f.flash > 0) f.flash -= 1;
  if (f.dashCooldown > 0) f.dashCooldown -= 1;

  // Hitstun / blockstun: frozen in place, no input accepted.
  if (f.hitstun > 0) { f.hitstun -= 1; applyPhysics(f); return; }
  if (f.blockstun > 0) { f.blockstun -= 1; applyPhysics(f); return; }

  const busy = moveIsBusy(f);
  const wantBlock = !!input.block && f.grounded && !busy;

  // Face the opponent whenever free to act.
  if (!busy) f.facing = opponent.x >= f.x ? 1 : -1;
  f.blocking = wantBlock;

  // --- attacks (edge-triggered, grounded unless it is the leap kick) ---
  if (!busy && !wantBlock) {
    if (input.jab) {
      if (f.grounded) { startMove(f, 'jab'); sfx?.('swing'); }
      else { startMove(f, 'leapKick'); sfx?.('swing'); }
    } else if (input.sweep && f.grounded) {
      startMove(f, 'sweep'); sfx?.('swing');
    } else if (input.fireball && f.grounded && f.ember >= EMBER.fireballCost) {
      startMove(f, 'fireball'); sfx?.('charge');
    }
  }

  // Fireball leaves the hand at the end of its startup.
  if (f.move === 'fireball' && f.moveFrame === 12 && !f.moveHitDone) {
    f.moveHitDone = true;
    onFireball(f);
    sfx?.('fireball');
  }

  // --- dash: a short burst, brief recovery, small cooldown ---
  if (!busy && input.dash && f.dashCooldown <= 0 && f.grounded) {
    f.dashTime = 9;
    f.dashDir = input.left ? -1 : input.right ? 1 : f.facing;
    f.dashCooldown = 34;
    sfx?.('dash');
  }

  // --- movement ---
  if (f.dashTime > 0) {
    f.dashTime -= 1;
    f.vx = f.dashDir * STAGE.dashSpeed;
  } else if (!busy && !wantBlock) {
    let dir = 0;
    if (input.left) dir -= 1;
    if (input.right) dir += 1;
    f.vx = dir * f.def.walkSpeed;
    if (dir !== 0) f.walkCycle += 1;
  } else {
    f.vx = 0;
  }

  // --- jump ---
  if (!busy && input.jump && f.grounded && !wantBlock) {
    f.vy = f.def.jumpSpeed;
    f.grounded = false;
    sfx?.('jump');
  }

  advanceMove(f);
  applyPhysics(f);
}

/** Gravity, floor, walls. Fighters never leave the ring. */
export function applyPhysics(f) {
  f.vy += STAGE.gravity;
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= STAGE.floorY) { f.y = STAGE.floorY; f.vy = 0; f.grounded = true; }
  const half = f.width / 2;
  if (f.x < STAGE.leftWall + half) f.x = STAGE.leftWall + half;
  if (f.x > STAGE.rightWall - half) f.x = STAGE.rightWall - half;
}

/** Keep the two bodies from overlapping: push them apart, gently. */
export function separateBodies(a, b) {
  const overlap = (a.width / 2 + b.width / 2) - Math.abs(a.x - b.x);
  if (overlap <= 0 || !a.grounded || !b.grounded) return;
  const push = overlap / 2;
  const dir = a.x < b.x ? -1 : 1;
  a.x += dir * push;
  b.x -= dir * push;
  const halfA = a.width / 2, halfB = b.width / 2;
  a.x = Math.max(STAGE.leftWall + halfA, Math.min(STAGE.rightWall - halfA, a.x));
  b.x = Math.max(STAGE.leftWall + halfB, Math.min(STAGE.rightWall - halfB, b.x));
}

/**
 * Resolve one attack hitbox against the defender. Returns 'hit' | 'blocked' |
 * null. A hit while the defender holds block facing the attacker is blocked
 * (chip damage only); a sweep beats a standing block only if the defender is
 * not crouch-blocking — here block always works, but chip and pushback apply.
 */
export function resolveHit(attacker, defender, hitbox, sfx) {
  if (hitbox.owner !== attacker || attacker.moveHitDone) return null;
  if (defender.ko || defender.hitstun > 0) return null;
  if (!boxesOverlap(hitbox, bodyBox(defender))) return null;
  attacker.moveHitDone = true;
  const def = hitbox.def;
  const dmg = attacker.def[def.damage];
  const facingAttacker = defender.facing === -attacker.facing || defender.x === attacker.x;
  const blocked = defender.blocking && facingAttacker && defender.grounded;

  if (blocked) {
    defender.health = Math.max(1, defender.health - 1); // chip: block never kills
    defender.blockstun = def.blockstun;
    defender.ember = Math.min(EMBER.max, defender.ember + EMBER.gainOnBlock);
    defender.x += attacker.facing * def.knockback * 0.6;
    sfx?.('block');
    return 'blocked';
  }
  defender.health = Math.max(0, defender.health - dmg);
  defender.hitstun = def.hitstun;
  defender.flash = 6;
  defender.x += attacker.facing * def.knockback;
  defender.ember = Math.min(EMBER.max, defender.ember + EMBER.gainOnHurt);
  attacker.ember = Math.min(EMBER.max, attacker.ember + EMBER.gainOnHit);
  if (defender.health <= 0) { defender.ko = true; defender.hitstun = 0; }
  sfx?.('hit');
  return 'hit';
}

/** Resolve a fireball against a fighter. Same rules as a melee hit. */
export function resolveProjectileHit(p, defender, sfx) {
  if (p.dead || defender.ko) return null;
  const ball = { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 };
  if (!boxesOverlap(ball, bodyBox(defender))) return null;
  p.dead = true;
  const facingAttacker = defender.facing === -p.owner.facing;
  if (defender.blocking && facingAttacker && defender.grounded) {
    defender.health = Math.max(1, defender.health - 1);
    defender.blockstun = 8;
    sfx?.('block');
    return 'blocked';
  }
  defender.health = Math.max(0, defender.health - p.damage);
  defender.hitstun = 14;
  defender.flash = 6;
  defender.x += Math.sign(p.vx) * 4;
  defender.ember = Math.min(EMBER.max, defender.ember + EMBER.gainOnHurt);
  p.owner.ember = Math.min(EMBER.max, p.owner.ember + EMBER.gainOnHit);
  if (defender.health <= 0) { defender.ko = true; defender.hitstun = 0; }
  sfx?.('hit');
  return 'hit';
}
