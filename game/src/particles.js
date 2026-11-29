// EMBER DUEL — particles and screen shake. Hit sparks, ember motes that
// drift up from the floor lanterns, fireball trails and the dust a landing
// kicks up. Pure decoration: nothing here changes the fight, it only sells it.

export function makeParticles() {
  return { sparks: [], motes: [], shake: 0, shakeX: 0, shakeY: 0, slowmo: 0 };
}

/** A burst of sparks at (x, y): the visible proof a hit landed. */
export function burstSparks(p, x, y, color, count = 14, speed = 7) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * speed;
    p.sparks.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5,
      life: 14 + Math.floor(Math.random() * 12),
      maxLife: 26,
      size: 2 + Math.random() * 3.5,
      color,
    });
  }
}

/** A small dust puff where feet land. */
export function burstDust(p, x, y, count = 6) {
  for (let i = 0; i < count; i++) {
    p.sparks.push({
      x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 4,
      vx: (Math.random() - 0.5) * 2.4, vy: -Math.random() * 1.6,
      life: 10 + Math.floor(Math.random() * 8), maxLife: 18,
      size: 2 + Math.random() * 3, color: '#8a7a5a',
    });
  }
}

/** Start a screen shake of `power` pixels, decaying over `frames`. */
export function addShake(p, power, frames = 10) {
  p.shake = Math.max(p.shake, power);
  p.shakeFrames = frames;
}

/** One frame of particle physics. Call every frame, even on menus. */
export function stepParticles(p, dt = 1) {
  for (const s of p.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 0.35 * dt;
    s.vx *= 0.96;
    s.life -= dt;
  }
  p.sparks = p.sparks.filter((s) => s.life > 0);

  // Ambient ember motes: spawn near the floor lanterns, drift upward, fade.
  if (Math.random() < 0.35) {
    p.motes.push({
      x: 60 + Math.random() * 1160,
      y: 402,
      vy: -(0.4 + Math.random() * 0.9),
      vx: (Math.random() - 0.5) * 0.3,
      life: 90 + Math.random() * 90,
      size: 1.5 + Math.random() * 2.5,
    });
  }
  for (const m of p.motes) {
    m.x += m.vx; m.y += m.vy; m.life -= 1;
  }
  p.motes = p.motes.filter((m) => m.life > 0 && m.y > 40);

  if (p.shake > 0) {
    p.shakeX = (Math.random() - 0.5) * 2 * p.shake;
    p.shakeY = (Math.random() - 0.5) * 2 * p.shake;
    p.shake *= 0.82;
    if (p.shake < 0.3) { p.shake = 0; p.shakeX = 0; p.shakeY = 0; }
  }
  if (p.slowmo > 0) p.slowmo -= 1;
}
