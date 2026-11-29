// EMBER DUEL — sound, synthesized live with WebAudio. No audio files: every
// hit, block, jump and jingle is a small oscillator/noise envelope built at
// run time. Audio starts on the first user gesture (browser policy) and a
// mute toggle (M) silences it.

let ctx = null;
let muted = false;
let musicTimer = null;

/** Create/resume the audio context. Call from a keydown or click handler. */
export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

/** A short tone: oscillator + gain envelope. */
function tone(freq, dur, type = 'square', vol = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** A burst of filtered noise: the thud of a hit, the clang of a block. */
function noise(dur, vol = 0.2, freq = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

/** Named sound effects, called from the game loop. */
export function playSfx(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'swing':  noise(0.08, 0.07, 2400); break;
    case 'hit':    noise(0.14, 0.28, 900); tone(180, 0.12, 'triangle', 0.18, 60); break;
    case 'block':  tone(620, 0.07, 'square', 0.1, 420); noise(0.06, 0.12, 3200); break;
    case 'jump':   tone(280, 0.12, 'sine', 0.08, 560); break;
    case 'dash':   noise(0.1, 0.09, 1800); break;
    case 'charge': tone(220, 0.25, 'sawtooth', 0.06, 880); break;
    case 'fireball': noise(0.25, 0.16, 700); tone(440, 0.2, 'sawtooth', 0.09, 110); break;
    case 'ko':     noise(0.5, 0.3, 500); tone(90, 0.6, 'sawtooth', 0.2, 30); break;
    case 'round':  tone(523, 0.12, 'square', 0.12); tone(784, 0.18, 'square', 0.12, null, 0.12); break;
    case 'win':    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'square', 0.11, null, i * 0.13)); break;
    case 'select': tone(880, 0.06, 'square', 0.09); break;
    case 'count':  tone(440, 0.09, 'square', 0.1); break;
    default: break;
  }
}

// ---- a quiet pentatonic music loop ----------------------------------------
// A slow, soft loop over a pentatonic scale, one note per beat, so the arena
// hums under the fight without fighting the sound effects for attention.
const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];
let musicStep = 0;

export function startMusic() {
  if (!ctx || musicTimer) return;
  musicTimer = window.setInterval(() => {
    if (muted || !ctx) return;
    // A wandering melody: mostly stepwise, sometimes a leap, never random noise.
    const r = Math.random();
    if (r < 0.55) musicStep += Math.random() < 0.5 ? 1 : -1;
    else if (r < 0.8) musicStep += Math.random() < 0.5 ? 2 : -2;
    musicStep = Math.max(0, Math.min(SCALE.length - 1, musicStep));
    tone(SCALE[musicStep], 0.5, 'sine', 0.045);
    if (musicStep % 4 === 0) tone(SCALE[Math.max(0, musicStep - 4)] / 2, 0.9, 'triangle', 0.03);
  }, 420);
}

export function stopMusic() {
  if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
}
