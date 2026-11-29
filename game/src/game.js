// EMBER DUEL — the match: phases, rounds, timer, K.O. and the winner.
// Phases: title -> intro (ROUND 1 / FIGHT) -> fight -> roundEnd -> matchEnd.
// Best of 3: first fighter to 2 round wins takes the duel. A round ends on a
// K.O. or when the 60-second timer runs out (higher health wins the round;
// a tie goes to neither fighter and the round replays).

import { STAGE } from './config.js';
import { makeFighter, resetFighter, stepFighter, separateBodies, resolveHit, resolveProjectileHit } from './fighters.js';
import { attackHitbox, moveIsActive, spawnFireball, updateProjectiles } from './moves.js';
import { makeBrain, cpuInput } from './ai.js';
import { makeParticles, burstSparks, burstDust, addShake, stepParticles } from './particles.js';
import { playSfx } from './audio.js';

export function makeMatch() {
  return {
    mode: 'versus',             // 'versus' | 'cpu'
    phase: 'title',             // title | intro | fight | roundEnd | matchEnd
    selectedMode: 0,            // title-screen highlight (0 versus, 1 cpu)
    p1: makeFighter('luma', 'p1', 420),
    p2: makeFighter('kogane', 'p2', 860),
    brain: makeBrain(0.55),
    projectiles: [],
    particles: makeParticles(),
    timer: STAGE.roundTime,
    round: 1,
    roundEndTimer: 0,
    introTimer: 0,
    introText: 'ROUND 1',
    winner: null,
    roundWinner: null,
    paused: false,
    time: 0,                    // global frame counter (drives arena sway)
    stats: { hits: 0, blocks: 0, fireballs: 0 },
  };
}

/** Start a fresh match in the chosen mode. */
export function startMatch(m, mode) {
  m.mode = mode;
  m.round = 1;
  m.p1.roundsWon = 0;
  m.p2.roundsWon = 0;
  m.winner = null;
  m.roundWinner = null;
  m.projectiles = [];
  startRound(m);
}

function startRound(m) {
  resetFighter(m.p1, 420);
  resetFighter(m.p2, 860);
  m.projectiles = [];
  m.timer = STAGE.roundTime;
  m.phase = 'intro';
  m.introTimer = 110; // ~1.8s: ROUND n, then FIGHT
  m.introText = `ROUND ${m.round}`;
  m.roundWinner = null;
  playSfx('count');
}

/** End the current round, award the pip, and either start the next round or
 *  end the match. `winner` is 'p1' | 'p2' | 'draw'. */
function endRound(m, winner) {
  m.phase = 'roundEnd';
  m.roundEndTimer = 150;
  m.roundWinner = winner;
  if (winner === 'p1') m.p1.roundsWon += 1;
  if (winner === 'p2') m.p2.roundsWon += 1;
  const loser = winner === 'p1' ? m.p2 : m.p1;
  if (winner !== 'draw') {
    loser.ko = true;
    addShake(m.particles, 10, 16);
    m.particles.slowmo = 18;
    burstSparks(m.particles, loser.x, loser.y - 60, '#ffd166', 26, 9);
    playSfx('ko');
  } else {
    playSfx('round');
  }
}

/** Called once per frame from the main loop while a match is running. */
export function stepMatch(m, inputs) {
  m.time += 1;
  stepParticles(m.particles);

  if (m.phase === 'intro') {
    m.introTimer -= 1;
    if (m.introTimer === 70) { m.introText = 'FIGHT!'; playSfx('round'); }
    if (m.introTimer <= 0) m.phase = 'fight';
    return;
  }
  if (m.phase === 'roundEnd') {
    m.roundEndTimer -= 1;
    if (m.roundEndTimer <= 0) {
      if (m.p1.roundsWon >= STAGE.roundsToWin || m.p2.roundsWon >= STAGE.roundsToWin) {
        m.phase = 'matchEnd';
        m.winner = m.p1.roundsWon >= STAGE.roundsToWin ? 'p1' : 'p2';
        playSfx('win');
      } else {
        m.round += 1;
        startRound(m);
      }
    }
    return;
  }
  if (m.phase !== 'fight' || m.paused) return;

  // Timer (60 fps).
  m.timer -= 1 / 60;

  // Inputs: P2 is the CPU in cpu mode.
  const in1 = inputs.p1;
  const in2 = m.mode === 'cpu' ? cpuInput(m.brain, m.p2, m.p1) : inputs.p2;

  const onFireball = (f) => {
    spawnFireball(f, m.projectiles);
    m.stats.fireballs += 1;
  };
  const sfx = (name) => playSfx(name);

  const p1WasGrounded = m.p1.grounded;
  const p2WasGrounded = m.p2.grounded;
  stepFighter(m.p1, in1, m.p2, onFireball, sfx);
  stepFighter(m.p2, in2, m.p1, onFireball, sfx);
  separateBodies(m.p1, m.p2);

  // Landing dust.
  if (!p1WasGrounded && m.p1.grounded) burstDust(m.particles, m.p1.x, m.p1.y);
  if (!p2WasGrounded && m.p2.grounded) burstDust(m.particles, m.p2.x, m.p2.y);

  // Melee hits: each live hitbox against the other fighter, once per swing.
  for (const [att, def] of [[m.p1, m.p2], [m.p2, m.p1]]) {
    const hb = attackHitbox(att);
    if (!hb) continue;
    const res = resolveHit(att, def, hb, sfx);
    if (res === 'hit') {
      m.stats.hits += 1;
      burstSparks(m.particles, def.x - att.facing * 20, def.y - 70, '#ffd166', 16, 7);
      addShake(m.particles, 5, 8);
    } else if (res === 'blocked') {
      m.stats.blocks += 1;
      burstSparks(m.particles, def.x - att.facing * 20, def.y - 70, '#7ec8ff', 8, 4);
    }
  }

  // Projectiles: move, then test against both fighters.
  m.projectiles = updateProjectiles(m.projectiles);
  for (const p of [...m.projectiles]) {
    const target = p.owner === m.p1 ? m.p2 : m.p1;
    const res = resolveProjectileHit(p, target, sfx);
    if (res === 'hit') {
      m.stats.hits += 1;
      burstSparks(m.particles, target.x, target.y - 70, '#ff7a1a', 18, 8);
      addShake(m.particles, 6, 9);
    } else if (res === 'blocked') {
      m.stats.blocks += 1;
      burstSparks(m.particles, target.x, target.y - 70, '#7ec8ff', 8, 4);
    }
  }
  m.projectiles = m.projectiles.filter((p) => !p.dead);

  // Round end: K.O. or time.
  if (m.p1.ko || m.p2.ko) {
    endRound(m, m.p1.ko ? 'p2' : 'p1');
  } else if (m.timer <= 0) {
    if (m.p1.health === m.p2.health) endRound(m, 'draw');
    else endRound(m, m.p1.health > m.p2.health ? 'p1' : 'p2');
  }
}

/** Title-screen keys: 1/2 pick a mode, Enter starts. Returns true if a match started. */
export function titleKey(m, code) {
  if (code === 'Digit1') { m.selectedMode = 0; playSfx('select'); return false; }
  if (code === 'Digit2') { m.selectedMode = 1; playSfx('select'); return false; }
  if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') {
    startMatch(m, m.selectedMode === 0 ? 'versus' : 'cpu');
    playSfx('select');
    return true;
  }
  return false;
}
