// EMBER DUEL — the CPU opponent. A simple, readable brain: it walks into
// range, picks a move that fits the distance, sometimes blocks, sometimes
// jumps, and throws a fireball when its ember meter is full enough. It
// reacts on a timer so it feels like a person, not a frame-perfect machine.

import { EMBER } from './config.js';

/** Fresh brain state for one CPU fighter. */
export function makeBrain(difficulty = 0.55) {
  return {
    difficulty,          // 0..1: higher = faster reactions, better choices
    thinkIn: 0,          // frames until the next decision
    plan: null,          // the input snapshot currently being held
    holdFrames: 0,
    aggression: 0.5 + Math.random() * 0.3,
  };
}

/**
 * Decide the CPU's input for this frame. `me` is the CPU fighter, `foe` the
 * human. Returns an input snapshot like the keyboard produces. The brain only
 * re-decides every few frames; between decisions it holds its plan, so its
 * movement looks deliberate instead of jittery.
 */
export function cpuInput(brain, me, foe, rand = Math.random) {
  const input = { left: false, right: false, jump: false, block: false, jab: false, sweep: false, fireball: false, dash: false };
  if (me.ko || me.hitstun > 0 || me.blockstun > 0) return input;

  brain.thinkIn -= 1;
  if (brain.thinkIn > 0 && brain.plan) {
    // Keep holding the current plan (movement only; attacks are edge pulses).
    input.left = brain.plan.left; input.right = brain.plan.right;
    input.block = brain.plan.block;
    return input;
  }

  // --- decide ---
  const gap = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  const d = brain.difficulty;
  const plan = { left: false, right: false, block: false };
  let pulse = {};

  const foeAttacking = !!foe.move && foe.moveFrame < 14;
  const foeClose = gap < 90;

  // Defense first: a fast incoming attack nearby is worth a block or a hop.
  if (foeAttacking && foeClose && rand() < 0.35 + d * 0.3) {
    if (rand() < 0.7) plan.block = true;
    else pulse.jump = true;
    brain.thinkIn = 14 + Math.floor(rand() * 10);
    brain.plan = plan;
    return { ...input, ...plan, ...pulse };
  }

  // Fireball when the meter allows and the foe is far away.
  if (me.ember >= EMBER.fireballCost && gap > 320 && rand() < 0.55) {
    pulse.fireball = true;
    brain.thinkIn = 30;
    brain.plan = plan;
    return { ...input, ...plan, ...pulse };
  }

  // In range: pick a punish. Sweep when the foe is at sweep distance and
  // likely to walk in; jab up close; leap kick when the foe is jumping.
  if (gap < 62 && rand() < 0.6 + d * 0.25) {
    pulse.jab = true;
    brain.thinkIn = 16 + Math.floor(rand() * 14);
  } else if (gap < 92 && rand() < 0.4) {
    pulse.sweep = true;
    brain.thinkIn = 26 + Math.floor(rand() * 12);
  } else if (!foe.grounded && gap < 130 && rand() < 0.5) {
    pulse.jump = true;
    pulse.jab = true; // jump + jab in the air = leap kick
    brain.thinkIn = 24;
  } else if (gap > 110) {
    // Walk in. Occasionally dash to close the gap fast.
    plan[toward] = true;
    if (gap > 300 && rand() < 0.12) pulse.dash = true;
    brain.thinkIn = 8 + Math.floor(rand() * (18 - d * 10));
  } else if (gap > 62) {
    // Shuffle at mid range: step in, step out, stay unpredictable.
    plan[rand() < 0.65 ? toward : away] = true;
    brain.thinkIn = 10 + Math.floor(rand() * 12);
  } else {
    // Point blank and not attacking: back off a step or hold ground.
    if (rand() < 0.4) plan[away] = true;
    brain.thinkIn = 12 + Math.floor(rand() * 10);
  }

  brain.plan = plan;
  return { ...input, ...plan, ...pulse };
}
