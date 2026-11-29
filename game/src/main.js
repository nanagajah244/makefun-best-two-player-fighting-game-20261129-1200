// EMBER DUEL — boot and main loop. Fixed 60 fps simulation, canvas scaled to
// the window, title / intro / fight / round-end / winner phases. Exposes the
// live match on `window.__emberDuel` so a play-test can inspect it.

import { STAGE } from './config.js';
import { makeMatch, stepMatch, titleKey } from './game.js';
import { installInput, readInputs, clearPressed } from './input.js';
import { drawArena } from './arena.js';
import { drawHud, drawFighter, drawProjectiles, drawParticles, drawCentreText, drawTitle, drawWinner, drawFightFooter } from './render.js';
import { ensureAudio, playSfx, startMusic, toggleMute } from './audio.js';
import { stepParticles } from './particles.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = STAGE.width;
canvas.height = STAGE.height;

const match = makeMatch();
window.__emberDuel = match; // play-test hook: state, stats, phase

// Deterministic screenshot mode: ?shot=title|fight|ko|round freezes the sim.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const frozen = shot ? stageShot(match, shot) : false;

installInput();
ensureAudio();
startMusic();

let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, now - last);
  last = now;
  if (frozen) {
    render();
    return;
  }
  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    step();
  }
  render();
}

function step() {
  const inputs = readInputs();
  if (match.phase === 'title') {
    // Title keys are edge reads on the raw pressed set via the p1 snapshot.
    if (inputs.p1.jab) titleKey(match, 'Digit1'); // F on title = versus
    if (inputs.p2.jab) titleKey(match, 'Digit2'); // K on title = cpu
    // Direct key handling for 1 / 2 / Enter lives in the keydown listener below.
    match.time += 1;
    stepParticles(match.particles);
    return;
  }
  if (match.phase === 'matchEnd') {
    if (inputs.p1.jab || inputs.p2.jab) { // F or K restarts
      startMatchSafe();
    }
    match.time += 1;
    stepParticles(match.particles);
    clearPressed();
    return;
  }
  stepMatch(match, inputs);
}

function startMatchSafe() {
  startMatchFn(match, match.mode);
  clearPressed();
}

// Static import (hoisted): game.js does not import main.js, so no cycle.
import { startMatch as startMatchFn } from './game.js';

function render() {
  const t = match.time;
  ctx.save();
  if (match.particles.shake > 0) ctx.translate(match.particles.shakeX, match.particles.shakeY);

  if (match.phase === 'title') {
    drawTitle(ctx, t, match.selectedMode);
    ctx.restore();
    return;
  }

  drawArena(ctx, t);
  drawParticles(ctx, match.particles);
  drawFighter(ctx, match.p2, t);
  drawFighter(ctx, match.p1, t);
  drawProjectiles(ctx, match.projectiles);
  drawParticles(ctx, match.particles); // sparks draw above the fighters
  drawHud(ctx, match);

  if (match.phase === 'intro') {
    drawCentreText(ctx, match.introText, match.introText === 'FIGHT!' ? 'first to 2 rounds wins' : null);
  } else if (match.phase === 'roundEnd') {
    const w = match.roundWinner;
    if (w === 'draw') drawCentreText(ctx, 'DRAW', 'the round is replayed', '#fff3c4');
    else drawCentreText(ctx, 'K.O.', `${(w === 'p1' ? match.p1 : match.p2).def.name} takes round ${match.round}`, '#ff5a3c');
  } else if (match.phase === 'matchEnd') {
    drawWinner(ctx, match);
  } else if (match.phase === 'fight') {
    drawFightFooter(ctx, match);
    if (match.paused) {
      ctx.fillStyle = '#0a0618aa';
      ctx.fillRect(0, 0, STAGE.width, STAGE.height);
      drawCentreText(ctx, 'PAUSED', 'P to resume — R to restart', '#fff3c4');
    }
  }
  ctx.restore();
}

// ---- global keys: mode select, pause, restart, mute -----------------------
window.addEventListener('keydown', (e) => {
  ensureAudio();
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (match.phase === 'title') {
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
      if (titleKey(match, e.code)) clearPressed();
    }
    return;
  }
  if (e.code === 'KeyP' && (match.phase === 'fight' || match.phase === 'intro')) {
    match.paused = !match.paused;
    playSfx('select');
    return;
  }
  if (e.code === 'KeyR' && match.phase !== 'title') {
    startMatchFn(match, match.mode);
    clearPressed();
    return;
  }
  if (e.code === 'KeyT' && match.phase === 'matchEnd') {
    match.phase = 'title';
    match.selectedMode = 0;
    clearPressed();
  }
});

requestAnimationFrame(frame);
