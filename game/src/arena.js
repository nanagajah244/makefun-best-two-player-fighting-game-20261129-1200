// EMBER DUEL — the night-market arena. A dark street at festival hour: paper
// lanterns strung overhead, market stalls and a crowd of silhouettes behind
// the ring, a stone floor with a painted ring circle. Everything is drawn
// from code — no image assets — so the world is generated every frame and
// always looks the same at any window size.

import { STAGE } from './config.js';

// Lantern positions are fixed (seeded by index, not random) so the arena is
// identical on every load and in every screenshot.
const LANTERNS = [
  { x: 90, y: 66, r: 26, hue: '#ff5a3c' }, { x: 210, y: 44, r: 20, hue: '#ffb347' },
  { x: 340, y: 70, r: 24, hue: '#ff7a1a' }, { x: 470, y: 40, r: 18, hue: '#ff5a3c' },
  { x: 600, y: 62, r: 28, hue: '#ffd166' }, { x: 730, y: 42, r: 20, hue: '#ff7a1a' },
  { x: 860, y: 68, r: 24, hue: '#ff5a3c' }, { x: 990, y: 46, r: 20, hue: '#ffb347' },
  { x: 1120, y: 66, r: 26, hue: '#ff7a1a' }, { x: 1215, y: 44, r: 18, hue: '#ffd166' },
];

const STALLS = [
  { x: 30, w: 150, color: '#5b2a6e', sign: 'DUMPLING' },
  { x: 230, w: 130, color: '#123f5c', sign: 'TEA' },
  { x: 900, w: 140, color: '#5c2a12', sign: 'NOODLES' },
  { x: 1100, w: 150, color: '#1d4d33', sign: 'SWEETS' },
];

const CROWD = [70, 150, 260, 380, 500, 640, 770, 900, 1010, 1140, 1220];

/** The whole backdrop: sky, stalls, crowd, strings, lanterns, floor, ring. */
export function drawArena(ctx, t) {
  const W = STAGE.width, H = STAGE.height;

  // Night sky, darker at the top.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a0618');
  sky.addColorStop(0.55, '#1c0f33');
  sky.addColorStop(1, '#2c1530');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Distant rooftops.
  ctx.fillStyle = '#120a24';
  for (let i = 0; i < 9; i++) {
    const x = i * 150 - 20;
    ctx.beginPath();
    ctx.moveTo(x, 300); ctx.lineTo(x + 75, 238); ctx.lineTo(x + 150, 300);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x + 60, 236, 30, 10);
  }

  // Market stalls with glowing signs.
  for (const s of STALLS) {
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, 268, s.w, 92);
    ctx.fillStyle = '#00000055';
    ctx.fillRect(s.x, 268, s.w, 8);
    ctx.fillStyle = '#ffdf8a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.sign, s.x + s.w / 2, 296);
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(s.x + 8, 310, s.w - 16, 26);
    ctx.fillStyle = '#7a3d00';
    for (let i = 0; i < 4; i++) ctx.fillRect(s.x + 16 + i * ((s.w - 32) / 4), 316, 10, 14);
  }

  // The crowd: bobbing silhouettes behind the rope line.
  ctx.fillStyle = '#0d0716';
  for (const x of CROWD) {
    const bob = Math.sin(t / 38 + x) * 3;
    ctx.beginPath(); ctx.arc(x, 330 + bob, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 15, 342 + bob, 30, 34);
  }
  // A few raised hands and a waving flag in the crowd.
  ctx.strokeStyle = '#0d0716';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(500, 330); ctx.lineTo(512, 300); ctx.stroke();
  ctx.fillStyle = '#ff5a3c';
  ctx.fillRect(512, 296, 22, 12);

  // Rope line in front of the crowd.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 372); ctx.lineTo(W, 372); ctx.stroke();

  // Lantern strings.
  ctx.strokeStyle = '#3a2a4a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 30); ctx.quadraticCurveTo(640, 92, W, 28); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.quadraticCurveTo(640, 118, W, 56); ctx.stroke();

  // Glowing paper lanterns, gently swaying.
  for (const L of LANTERNS) {
    const sway = Math.sin(t / 55 + L.x) * 4;
    const x = L.x + sway;
    const glow = ctx.createRadialGradient(x, L.y, 4, x, L.y, L.r * 2.6);
    glow.addColorStop(0, L.hue + 'cc');
    glow.addColorStop(1, L.hue + '00');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, L.y, L.r * 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = L.hue;
    ctx.beginPath(); ctx.ellipse(x, L.y, L.r * 0.62, L.r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.ellipse(x, L.y, L.r * 0.34, L.r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a3d00';
    ctx.fillRect(x - 5, L.y - L.r - 5, 10, 5);
    ctx.fillRect(x - 5, L.y + L.r, 10, 5);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('福', x, L.y + 4);
  }

  // Stone floor with a painted ring circle.
  const floor = ctx.createLinearGradient(0, STAGE.floorY, 0, H);
  floor.addColorStop(0, '#3d2c4d');
  floor.addColorStop(1, '#241a30');
  ctx.fillStyle = floor;
  ctx.fillRect(0, STAGE.floorY, W, H - STAGE.floorY);
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(640, STAGE.floorY + 34, 560, 26, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffb34755';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(640, STAGE.floorY + 34, 420, 18, 0, 0, Math.PI * 2); ctx.stroke();
  // Floor lanterns at the ring's edge, small and warm.
  for (const x of [70, 1210]) {
    const g = ctx.createRadialGradient(x, 428, 2, x, 428, 34);
    g.addColorStop(0, '#ff7a1acc'); g.addColorStop(1, '#ff7a1a00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, 428, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.ellipse(x, 430, 12, 15, 0, 0, Math.PI * 2); ctx.fill();
  }
}
