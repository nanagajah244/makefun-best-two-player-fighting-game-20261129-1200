// EMBER DUEL — arena configuration, fighter definitions and shared constants.
// One ring, one night market, two lantern-spirits. All numbers are in canvas pixels
// (logical stage 1280 x 480) and in frames at 60 fps.

export const STAGE = {
  width: 1280,
  height: 480,
  floorY: 402,          // the stone floor fighters stand on
  leftWall: 48,         // fighters may not walk past these
  rightWall: 1232,
  roundTime: 60,        // seconds per round
  roundsToWin: 2,       // best of 3
  gravity: 1.6,         // px / frame^2 while airborne
  walkSpeed: 4.6,
  dashSpeed: 11,
};

export const EMBER = {
  max: 100,             // ember meter cap
  fireballCost: 25,     // one fireball costs a quarter of a full meter
  gainOnHit: 7,         // meter gained by the attacker on a landed hit
  gainOnHurt: 4,        // meter gained by the defender when hit
  gainOnBlock: 2,
};

// The two fighters. Same skeleton, different bodies, reach and temperament:
// LUMA the paper-lantern spirit is fast with a short jab; KOGANE the brass
// beetle is slower, heavier-hitting, and reaches further with his sweep.
export const FIGHTERS = {
  luma: {
    id: 'luma',
    name: 'LUMA',
    title: 'Paper-Lantern Spirit',
    body: '#ffb347',        // warm lantern glow
    glow: '#ff7a1a',
    trim: '#fff3c4',
    dark: '#7a3d00',
    width: 62,
    height: 118,
    walkSpeed: 5.0,
    jumpSpeed: -19.5,
    jabDamage: 5,
    sweepDamage: 8,
    leapDamage: 11,
    fireballDamage: 9,
    aiAggression: 0.62,
  },
  kogane: {
    id: 'kogane',
    name: 'KOGANE',
    title: 'Brass-Beetle Brawler',
    body: '#c9a227',
    glow: '#ffe066',
    trim: '#3a2c00',
    dark: '#4a3400',
    width: 74,
    height: 104,
    walkSpeed: 4.1,
    jumpSpeed: -18.0,
    jabDamage: 6,
    sweepDamage: 10,
    leapDamage: 12,
    fireballDamage: 9,
    aiAggression: 0.5,
  },
};

// Frame data for every move. startup = frames before the hitbox appears,
// active = frames the hitbox lives, recovery = frames before you can act.
// A whiffed sweep is punishable: 16 recovery frames is a long time to stand
// still in front of a lantern spirit.
export const MOVES = {
  jab:      { startup: 4,  active: 3,  recovery: 8,  range: 58,  height: 78, damage: 'jabDamage',    hitstun: 11, blockstun: 6,  knockback: 3.5, ember: 7 },
  sweep:    { startup: 9,  active: 4,  recovery: 16, range: 76,  height: 34, damage: 'sweepDamage',  hitstun: 16, blockstun: 9,  knockback: 6,   ember: 9 },
  leapKick: { startup: 2,  active: 8,  recovery: 10, range: 66,  height: 60, damage: 'leapDamage',   hitstun: 18, blockstun: 10, knockback: 7,   ember: 10 },
  fireball: { startup: 12, active: 1,  recovery: 18, range: 0,   height: 0,  damage: 'fireballDamage', hitstun: 14, blockstun: 8, knockback: 4,   ember: 0 },
};

// Keyboard maps. Two humans, one keyboard: P1 on the left hand, P2 on the right.
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', sweep: 'KeyG', fireball: 'KeyE', dash: 'KeyQ' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'KeyK', sweep: 'KeyL', fireball: 'KeyI', dash: 'KeyO' },
};

export const CONTROL_LABELS = {
  p1: [
    ['A / D', 'move'], ['W', 'jump'], ['S', 'block'], ['Q', 'dash'],
    ['F', 'jab'], ['G', 'sweep'], ['E', 'fireball'], ['F in air', 'leap kick'],
  ],
  p2: [
    ['← / →', 'move'], ['↑', 'jump'], ['↓', 'block'], ['O', 'dash'],
    ['K', 'jab'], ['L', 'sweep'], ['I', 'fireball'], ['K in air', 'leap kick'],
  ],
};
