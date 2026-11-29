// EMBER DUEL — deterministic screenshot staging. `?shot=title|fight|ko`
// puts the game into a fixed, photogenic state and freezes the simulation
// so a screenshot is a real render of the game's own code, not a mock-up.
// The staged states use the same match, fighters and renderers as live play.

import { STAGE } from './config.js';
import { startMatch } from './game.js';
import { burstSparks } from './particles.js';

/**
 * Stage a screenshot. Returns true when a shot was staged (the caller then
 * renders frozen frames). `seed` is accepted for API symmetry with the kit
 * starter; the staging is fully deterministic without it.
 */
export function stageShot(m, shot) {
  if (shot === 'title') {
    m.phase = 'title';
    m.selectedMode = 0;
    return true;
  }
  if (shot === 'fight') {
    startMatch(m, 'versus');
    m.phase = 'fight';
    m.timer = 47;
    // Mid-fight: LUMA mid-leap-kick, KOGANE mid-sweep, health already dented.
    m.p1.x = 560; m.p1.y = STAGE.floorY - 96; m.p1.grounded = false;
    m.p1.move = 'leapKick'; m.p1.moveFrame = 4; m.p1.moveDef = { startup: 2, active: 8, recovery: 10 };
    m.p1.facing = 1;
    m.p1.health = 82; m.p1.ember = 61;
    m.p2.x = 668; m.p2.facing = -1;
    m.p2.move = 'sweep'; m.p2.moveFrame = 10; m.p2.moveDef = { startup: 9, active: 4, recovery: 16 };
    m.p2.health = 64; m.p2.ember = 38;
    // A fireball in flight between them, plus fresh hit sparks.
    m.projectiles = [{
      owner: m.p1, x: 620, y: STAGE.floorY - 72, vx: 7.5, r: 13,
      damage: 9, life: 100, dead: false,
      trail: [{ x: 596, y: STAGE.floorY - 72 }, { x: 604, y: STAGE.floorY - 72 }, { x: 612, y: STAGE.floorY - 72 }],
    }];
    burstSparks(m.particles, 640, STAGE.floorY - 80, '#ffd166', 16, 7);
    return true;
  }
  if (shot === 'ko') {
    startMatch(m, 'versus');
    m.phase = 'matchEnd';
    m.p1.roundsWon = 2; m.p2.roundsWon = 1;
    m.p1.health = 41; m.p1.ember = 12;
    m.p2.health = 0; m.p2.ko = true;
    m.p2.x = 900; m.p2.y = STAGE.floorY;
    m.winner = 'p1';
    burstSparks(m.particles, 900, STAGE.floorY - 70, '#ffd166', 22, 8);
    return true;
  }
  if (shot === 'round') {
    startMatch(m, 'cpu');
    m.phase = 'fight';
    m.timer = 58;
    m.p1.x = 480; m.p1.facing = 1; m.p1.health = 100; m.p1.ember = 25;
    m.p2.x = 800; m.p2.facing = -1; m.p2.health = 100; m.p2.ember = 25;
    return true;
  }
  return false;
}
