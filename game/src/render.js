// EMBER DUEL — everything the player sees: the HUD (health bars, timer,
// round pips, ember meters), the two fighters drawn from code, fireballs,
// particles, and the title / round / K.O. screens. Bold silhouettes with a
// neon glow so the fight reads at a glance, even shrunken to a thumbnail.

import { STAGE } from './config.js';
import { drawArena } from './arena.js';
import { CONTROL_LABELS } from './config.js';

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  const fw = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = '#00000088';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

/** The top HUD: names, health bars draining toward the centre, timer, pips. */
export function drawHud(ctx, match) {
  const { p1, p2, timer, phase } = match;
  const W = STAGE.width;

  // Health bars — P1 drains right-to-left, P2 drains left-to-right, so the
  // gap between them grows toward the timer in the middle.
  const bw = 480, bh = 22, y = 14;
  bar(ctx, 24, y, bw, bh, p1.health / 100, '#ff5a3c', '#2a0d08');
  // P2: background, then fill anchored to the right edge.
  ctx.fillStyle = '#2a0d08';
  ctx.fillRect(W - 24 - bw, y, bw, bh);
  ctx.fillStyle = '#ff5a3c';
  ctx.fillRect(W - 24 - bw * (p2.health / 100), y, bw * (p2.health / 100), bh);
  ctx.strokeStyle = '#00000088';
  ctx.lineWidth = 2;
  ctx.strokeRect(W - 24 - bw, y, bw, bh);
  // Ghost of damage taken this round (a pale trailing edge).
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(24 + bw * (p1.health / 100), y, 3, bh);
  ctx.fillRect(W - 24 - bw + bw * (p2.health / 100) - 3, y, 3, bh);

  // Names and round pips under each bar.
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3c4';
  ctx.fillText('LUMA — Paper-Lantern Spirit', 24, y + 42);
  ctx.textAlign = 'right';
  ctx.fillText('KOGANE — Brass-Beetle Brawler', W - 24, y + 42);
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd166' : '#ffffff33';
    ctx.beginPath(); ctx.arc(30 + i * 24, y + 58, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd166' : '#ffffff33';
    ctx.beginPath(); ctx.arc(W - 30 - i * 24, y + 58, 7, 0, Math.PI * 2); ctx.fill();
  }

  // Round timer in the middle.
  ctx.fillStyle = '#1c0f33';
  ctx.fillRect(W / 2 - 44, 8, 88, 40);
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  ctx.strokeRect(W / 2 - 44, 8, 88, 40);
  ctx.fillStyle = timer <= 10 ? '#ff5a3c' : '#fff3c4';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), W / 2, 38);

  // Ember meters under the health bars.
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('EMBER', 24, y + 78);
  bar(ctx, 24, y + 82, 220, 8, p1.ember / 100, '#ff7a1a', '#ffffff22');
  ctx.textAlign = 'right';
  ctx.fillText('EMBER', W - 24, y + 78);
  ctx.fillStyle = '#ff7a1a';
  ctx.fillRect(W - 24 - 220 + 220 * (1 - p2.ember / 100), y + 82, 220 * (p2.ember / 100), 8);
  ctx.strokeStyle = '#00000088';
  ctx.strokeRect(W - 24 - 220, y + 82, 220, 8);
  if (p1.ember >= 25) { ctx.fillStyle = '#ffd166'; ctx.fillText('E = FIREBALL READY', 250, y + 90); }
  if (p2.ember >= 25) { ctx.textAlign = 'right'; ctx.fillStyle = '#ffd166'; ctx.fillText('I = FIREBALL READY', W - 250, y + 90); }

  if (phase === 'intro') {
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(match.introText, W / 2, 210);
  }
}

/** One fighter, drawn from code: LUMA is a glowing paper lantern with a
 *  tassel and a wide paper hat; KOGANE is a squat brass beetle with a horn,
 *  shell plates and heavy boots. Poses change with the fighter's state. */
export function drawFighter(ctx, f, t) {
  const d = f.def;
  const x = f.x, feet = f.y;
  const dir = f.facing;
  const flash = f.flash > 0;
  const busy = !!f.move;
  const attacking = busy && f.moveFrame >= f.moveDef.startup;
  const crouch = f.move === 'sweep' && f.moveFrame < f.moveDef.startup + f.moveDef.active;

  ctx.save();
  ctx.translate(x, feet);
  ctx.scale(dir, 1);
  if (flash) ctx.globalAlpha = 0.55;

  const bob = f.grounded && !busy ? Math.sin(t / 16 + f.walkCycle * 0.2) * 2 : 0;
  const h = f.height;

  if (f.defId === 'luma') {
    // Glow halo behind the lantern body.
    const g = ctx.createRadialGradient(0, -h * 0.55, 6, 0, -h * 0.55, 62);
    g.addColorStop(0, d.glow + '55'); g.addColorStop(1, d.glow + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -h * 0.55, 62, 0, Math.PI * 2); ctx.fill();
    // Legs (two little feet, stepping when walking).
    ctx.fillStyle = d.dark;
    const step = f.walkCycle % 20 < 10 ? 5 : -5;
    ctx.fillRect(-14 + (f.vx !== 0 ? step : 0), -12, 10, 12);
    ctx.fillRect(4 - (f.vx !== 0 ? step : 0), -12, 10, 12);
    // Paper-lantern body.
    ctx.fillStyle = d.body;
    ctx.beginPath(); ctx.ellipse(0, -h * 0.55 + bob, 30, 42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.trim;
    ctx.beginPath(); ctx.ellipse(0, -h * 0.55 + bob, 16, 30, 0, 0, Math.PI * 2); ctx.fill();
    // Face: two glowing eyes and a small smile.
    ctx.fillStyle = '#2a1500';
    ctx.beginPath(); ctx.arc(-8, -h * 0.55 + bob - 6, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -h * 0.55 + bob - 6, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a1500'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -h * 0.55 + bob + 4, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    // Paper hat and tassel.
    ctx.fillStyle = '#b3391f';
    ctx.beginPath(); ctx.moveTo(-34, -h * 0.55 + bob - 34); ctx.lineTo(34, -h * 0.55 + bob - 34); ctx.lineTo(0, -h - 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -h * 0.55 + bob + 40); ctx.lineTo(0, -h * 0.55 + bob + 56); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-4, -h * 0.55 + bob + 54, 8, 8);
    // Arms: a punch extends forward; a sweep drops low; block raises both.
    drawArms(ctx, f, d, attacking, crouch, h, bob);
  } else {
    // KOGANE: brass beetle.
    const g = ctx.createRadialGradient(0, -h * 0.5, 6, 0, -h * 0.5, 56);
    g.addColorStop(0, d.glow + '44'); g.addColorStop(1, d.glow + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -h * 0.5, 56, 0, Math.PI * 2); ctx.fill();
    // Heavy boots.
    ctx.fillStyle = d.dark;
    const step = f.walkCycle % 20 < 10 ? 5 : -5;
    ctx.fillRect(-18 + (f.vx !== 0 ? step : 0), -12, 14, 12);
    ctx.fillRect(4 - (f.vx !== 0 ? step : 0), -12, 14, 12);
    // Shell body with plates.
    ctx.fillStyle = d.body;
    ctx.beginPath(); ctx.ellipse(0, -h * 0.5 + bob, 34, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = d.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -h * 0.5 + bob - 40); ctx.lineTo(0, -h * 0.5 + bob + 38); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -h * 0.5 + bob, 26, -0.9, 0.9); ctx.stroke();
    // Horn and eyes.
    ctx.fillStyle = d.trim;
    ctx.beginPath(); ctx.moveTo(6, -h * 0.5 + bob - 36); ctx.lineTo(30, -h * 0.5 + bob - 62); ctx.lineTo(22, -h * 0.5 + bob - 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(12, -h * 0.5 + bob - 18, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(24, -h * 0.5 + bob - 16, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1200';
    ctx.beginPath(); ctx.arc(13, -h * 0.5 + bob - 18, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(25, -h * 0.5 + bob - 16, 2, 0, Math.PI * 2); ctx.fill();
    // Mandibles.
    ctx.strokeStyle = d.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(30, -h * 0.5 + bob - 6); ctx.quadraticCurveTo(44, -h * 0.5 + bob, 32, -h * 0.5 + bob + 8); ctx.stroke();
    drawArms(ctx, f, d, attacking, crouch, h, bob);
  }

  // Block shimmer: a translucent shield in front.
  if (f.blocking) {
    ctx.fillStyle = '#7ec8ff44';
    ctx.strokeStyle = '#bfe6ff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(34, -h * 0.55, 10, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Arms for either fighter: punch, sweep, leap kick, idle guard. */
function drawArms(ctx, f, d, attacking, crouch, h, bob) {
  const reach = attacking ? (f.move === 'sweep' ? 58 : f.move === 'leapKick' ? 52 : 46) : 0;
  const armY = crouch ? -h * 0.28 : -h * 0.62;
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  if (f.move === 'sweep' && attacking) {
    // Low sweeping arm, and the leg extended along the floor.
    ctx.beginPath(); ctx.moveTo(0, armY + bob); ctx.lineTo(56, -8); ctx.stroke();
    ctx.strokeStyle = d.body; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(58, -6); ctx.stroke();
  } else if (attacking) {
    ctx.beginPath(); ctx.moveTo(6, armY + bob); ctx.lineTo(6 + reach, armY + bob - 4); ctx.stroke();
    ctx.fillStyle = d.trim;
    ctx.beginPath(); ctx.arc(6 + reach, armY + bob - 4, 7, 0, Math.PI * 2); ctx.fill();
  } else if (f.blocking) {
    ctx.beginPath(); ctx.moveTo(0, armY + bob); ctx.lineTo(26, armY + bob - 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, armY + bob + 8); ctx.lineTo(24, armY + bob - 6); ctx.stroke();
  } else {
    // Idle guard: both fists up.
    ctx.beginPath(); ctx.moveTo(0, armY + bob); ctx.lineTo(20, armY + bob - 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, armY + bob + 10); ctx.lineTo(16, armY + bob); ctx.stroke();
  }
  // The other arm, always tucked.
  if (!attacking) {
    ctx.strokeStyle = d.dark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-2, armY + bob + 12); ctx.lineTo(-20, armY + bob + 4); ctx.stroke();
  }
}

/** Fireballs: a glowing ember orb with a fading trail. */
export function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    for (let i = 0; i < p.trail.length; i++) {
      const tp = p.trail[i];
      const a = (i / p.trail.length) * 0.5;
      ctx.fillStyle = `rgba(255,122,26,${a})`;
      ctx.beginPath(); ctx.arc(tp.x, tp.y, p.r * (0.4 + 0.6 * (i / p.trail.length)), 0, Math.PI * 2); ctx.fill();
    }
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r * 2.2);
    g.addColorStop(0, '#fff3c4'); g.addColorStop(0.4, '#ff7a1a'); g.addColorStop(1, '#ff7a1a00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('火', p.x, p.y + 4);
  }
}

/** Sparks and drifting ember motes. */
export function drawParticles(ctx, p) {
  for (const m of p.motes) {
    ctx.fillStyle = `rgba(255,179,71,${Math.min(1, m.life / 60)})`;
    ctx.beginPath(); ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of p.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Big centre text with a dark outline, for ROUND / FIGHT / K.O. */
export function drawCentreText(ctx, text, sub, color = '#ffd166') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.shadowColor = '#000000cc';
  ctx.shadowBlur = 18;
  ctx.fillText(text, STAGE.width / 2, 220);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(sub, STAGE.width / 2, 262);
  }
  ctx.restore();
}

// ---- screens --------------------------------------------------------------

/** Title screen: the game name, the two fighters posed, mode choice. */
export function drawTitle(ctx, t, selectedMode) {
  drawArena(ctx, t);
  ctx.fillStyle = '#0a0618cc';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = '#ff5a3c';
  ctx.shadowBlur = 30;
  ctx.fillText('EMBER DUEL', STAGE.width / 2, 130);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('two lantern-spirits trade blows across a night market', STAGE.width / 2, 168);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('6 moves  •  3 rounds  •  1 ring  •  first to 2 round wins', STAGE.width / 2, 196);

  // Mode choice, highlighted.
  const modes = [
    ['1', 'VERSUS — two players, one keyboard'],
    ['2', 'VS CPU — fight KOGANE alone'],
  ];
  modes.forEach(([key, label], i) => {
    const y = 246 + i * 42;
    const sel = selectedMode === i;
    ctx.fillStyle = sel ? '#ff7a1a' : '#ffffff14';
    ctx.fillRect(STAGE.width / 2 - 260, y - 28, 520, 36);
    ctx.strokeStyle = sel ? '#ffd166' : '#ffffff33';
    ctx.lineWidth = 2;
    ctx.strokeRect(STAGE.width / 2 - 260, y - 28, 520, 36);
    ctx.fillStyle = sel ? '#1a1200' : '#fff3c4';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(`${key} — ${label}`, STAGE.width / 2, y - 3);
  });

  drawControls(ctx, 318);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press 1 or 2 to choose a mode — Enter starts the fight — M mutes', STAGE.width / 2, 464);
}

function drawControls(ctx, y) {
  // Two compact columns, 8 rows each at 13 px — fits between the mode
  // buttons and the footer on a 480 px stage.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('P1 — LUMA', 300, y);
  ctx.fillText('P2 — KOGANE', 700, y);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#fff3c4';
  CONTROL_LABELS.p1.forEach(([k, what], i) => ctx.fillText(`${k}  ${what}`, 300, y + 17 + i * 13));
  CONTROL_LABELS.p2.forEach(([k, what], i) => ctx.fillText(`${k}  ${what}`, 700, y + 17 + i * 13));
}

/** Winner screen: the victor's name, the score, restart hint. */
export function drawWinner(ctx, match) {
  const winner = match.winner;
  const w = winner === 'p1' ? match.p1 : match.p2;
  ctx.fillStyle = '#0a0618d9';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  drawCentreText(ctx, 'K.O.', `${w.def.name} WINS THE DUEL`, '#ff5a3c');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${match.p1.def.name} ${match.p1.roundsWon} — ${match.p2.roundsWon} ${match.p2.def.name}`, STAGE.width / 2, 300);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('Press R to fight again — T for the title screen', STAGE.width / 2, 336);
}

/** Small footer shown during a fight: mode + controls reminder. */
export function drawFightFooter(ctx, match) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff88';
  ctx.font = '13px system-ui, sans-serif';
  const mode = match.mode === 'cpu' ? 'VS CPU' : 'VERSUS';
  ctx.fillText(`${mode}  •  P1: A/D move, W jump, S block, F jab, G sweep, E fireball  •  P2: ←/→ move, ↑ jump, ↓ block, K jab, L sweep, I fireball  •  P pause`, STAGE.width / 2, STAGE.height - 8);
}
