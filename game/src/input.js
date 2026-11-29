// EMBER DUEL — keyboard input. Two players share one keyboard, so the input
// layer tracks every key by its `code` (layout-independent) and turns the raw
// held-set into per-frame snapshots: held booleans for movement/block, and
// edge pulses for attacks so one press is exactly one swing.

import { CONTROLS } from './config.js';

const held = new Set();
const pressed = new Set(); // keys that went down since the last snapshot

export function installInput() {
  window.addEventListener('keydown', (e) => {
    // Never scroll the page on arrows/space while fighting.
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => { held.delete(e.code); });
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
}

/** Snapshot for one player: held movement, edge-triggered attacks. */
export function readPlayer(map) {
  return {
    left: held.has(map.left),
    right: held.has(map.right),
    jump: pressed.has(map.jump),
    block: held.has(map.block),
    jab: pressed.has(map.jab),
    sweep: pressed.has(map.sweep),
    fireball: pressed.has(map.fireball),
    dash: pressed.has(map.dash),
  };
}

/** Read both players' snapshots at once (call once per frame). */
export function readInputs() {
  const snap = { p1: readPlayer(CONTROLS.p1), p2: readPlayer(CONTROLS.p2) };
  pressed.clear();
  return snap;
}

/** True if any of these keys was pressed since the last snapshot. */
export function anyPressed(codes) {
  return codes.some((c) => pressed.has(c));
}

/** Clear the edge set without reading (used when leaving a menu). */
export function clearPressed() { pressed.clear(); }

/** Expose the held set for menus that need a "press any key" check. */
export function anyKeyDown() { return held.size > 0 || pressed.size > 0; }
