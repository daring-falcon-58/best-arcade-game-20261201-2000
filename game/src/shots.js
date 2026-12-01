// Lumen Drift — staged screenshot scenes behind ?shot=title|play|fever|over.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (chase the chain-colour
// spore, keep clear of urchins, dash through one when it lines up), so the
// frame is what a real game looks like and the same seed always gives the
// same frame. The end scene's pilot looks only a moment ahead, so it is
// caught out once the reef speeds up, as a hurried player is.
import { FIELD, PLAYER, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, stepWorld } from './world.js';

const SAMPLE = 1 / 30;
const START_SECONDS = 6;
const PLAY_SECONDS = 12;
const FEVER_BUILD_SECONDS = 25;
const FEVER_SECONDS = 2;
const END_LIMIT_SECONDS = 600;
const HORIZON_PLAY = 0.9;

/** Seconds until moving in `direction` runs Pip into an urchin; Infinity if never. */
function timeToHit(state, dir, horizon) {
  const p = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - p.radius, Math.max(p.radius, p.x + dir.x * PLAYER.speed * t));
    const y = Math.min(FIELD.height - p.radius, Math.max(56 + p.radius, p.y + dir.y * PLAYER.speed * t));
    for (const u of state.urchins) {
      if (!u.active) continue;
      const ux = u.x + u.vx * t;
      const uy = u.y + u.vy * t;
      if (Math.hypot(ux - x, uy - y) < u.radius + p.radius + 6) return t;
    }
  }
  return Infinity;
}

/** Steer toward the nearest spore of the chain colour (or any spore), unless an urchin is near.
 *  A reckless pilot chases spores and ignores urchins entirely — that is how
 *  the end scene loses all three lives, as a hurried player does. */
function autopilot(state, horizon, reckless = false) {
  const p = state.player;
  let target = null;
  let bestD = Infinity;
  for (const s of state.spores) {
    if (!s.active) continue;
    if (state.chainColour !== null && s.colour !== state.chainColour) continue;
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < bestD) { bestD = d; target = s; }
  }
  if (target === null) {
    for (const s of state.spores) {
      if (!s.active) continue;
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (d < bestD) { bestD = d; target = s; }
    }
  }
  let dir = { x: 0, y: 0 };
  if (target !== null) {
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    dir = { x: dx / len, y: dy / len };
  }
  // Flee the nearest urchin when it closes in — unless reckless.
  let near = null;
  let nearD = Infinity;
  for (const u of state.urchins) {
    if (!u.active) continue;
    const d = Math.hypot(u.x - p.x, u.y - p.y);
    if (d < nearD) { nearD = d; near = u; }
  }
  if (reckless) return { dir, dash: false };
  if (near !== null && nearD < 130) {
    const dx = p.x - near.x;
    const dy = p.y - near.y;
    const len = Math.hypot(dx, dy) || 1;
    const flee = { x: dx / len, y: dy / len };
    // Blend flee over chase when the urchin is very close.
    const w = nearD < 70 ? 1 : 0.5;
    dir = { x: dir.x * (1 - w) + flee.x * w, y: dir.y * (1 - w) + flee.y * w };
    const len2 = Math.hypot(dir.x, dir.y) || 1;
    dir = { x: dir.x / len2, y: dir.y / len2 };
  }
  // Dash when an urchin sits right ahead and the dash is ready.
  let dash = false;
  if (near !== null && nearD < 90 && p.dashCooldown <= 0) {
    const ahead = (near.x - p.x) * dir.x + (near.y - p.y) * dir.y;
    if (ahead > 0) dash = true;
  }
  // Prefer the direction that survives longest when the wanted one is doomed.
  const wantedTime = timeToHit(state, dir, horizon);
  if (wantedTime < 0.25) {
    const options = [
      { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
      { x: 0.7, y: 0.7 }, { x: -0.7, y: 0.7 }, { x: 0.7, y: -0.7 }, { x: -0.7, y: -0.7 },
    ];
    let best = dir;
    let bestTime = wantedTime;
    for (const o of options) {
      const t = timeToHit(state, o, horizon);
      if (t > bestTime) { bestTime = t; best = o; }
    }
    dir = best;
  }
  return { dir, dash };
}

/**
 * Set `world` to the named scene (title, play, fever or over; any other name
 * is title) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'fever' && name !== 'over') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) stepWorld(world, STEP, { x: 0, y: 0 }, false);
    return { screen: SCREEN_TITLE };
  }
  world.screen = SCREEN_PLAY;
  if (name === 'fever') {
    // Play a lively run first, then prime FEVER at full burn and play on
    // briefly, so the frame shows the fever banner, the gold edge and a
    // chain at max while the reef is still busy.
    for (let i = 0; i < FEVER_BUILD_SECONDS / STEP; i += 1) {
      const { dir, dash } = autopilot(world.state, HORIZON_PLAY);
      if (stepWorld(world, STEP, dir, dash) & 1) break;
      if (world.screen !== SCREEN_PLAY) break;
    }
    const st = world.state;
    st.chain = 5;
    st.chainColour = 'cyan';
    st.fever = 8;
    for (let i = 0; i < FEVER_SECONDS / STEP; i += 1) {
      const { dir, dash } = autopilot(world.state, HORIZON_PLAY);
      if (stepWorld(world, STEP, dir, dash) & 1) break;
      if (world.screen !== SCREEN_PLAY) break;
    }
    return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }
  const limit = name === 'over' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const reckless = name === 'over';
  for (let i = 0; i < limit / STEP; i += 1) {
    const { dir, dash } = autopilot(world.state, HORIZON_PLAY, reckless);
    if (stepWorld(world, STEP, dir, dash) & 1) break;
    if (world.screen !== SCREEN_PLAY) break;
  }
  return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
}
