// Lumen Drift — the world: state machine, spawning, collisions, scoring,
// waves and FEVER. The world owns every rule; render.js only draws it and
// main.js only steps it, so the same world drives live play and the staged
// screenshot scenes in shots.js.
import { CHAIN, FIELD, PALETTE, PLAYER, SPORE, STEP, URCHIN, WAVE } from './config.js';
import { makeRng } from './rng.js';
import {
  KIND_SPORE, KIND_URCHIN, makeBurst, makeFloatText, makeSpore, makeUrchin,
  updateFloatText, updateParticle, updateSpore, updateUrchin,
} from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

export const EVENT_OVER = 1 << 0;
export const EVENT_WAVE = 1 << 1;
export const EVENT_FEVER = 1 << 2;
export const EVENT_HIT = 1 << 3;

export function createWorld(seed = 1, audio = null) {
  const rng = makeRng(seed);
  const world = {
    rng,
    audio,
    screen: SCREEN_TITLE,
    time: 0,
    state: null,
    // Ambient reef life behind the title screen: spores drift even before play.
    ambient: [],
    kelp: [],
  };
  for (let i = 0; i < 10; i += 1) world.ambient.push(makeSpore(rng));
  for (let i = 0; i < 7; i += 1) {
    world.kelp.push({
      x: rng.range(0, FIELD.width),
      height: rng.range(90, 260),
      sway: rng.range(0.4, 1.1),
      phase: rng.range(0, Math.PI * 2),
      width: rng.range(14, 30),
    });
  }
  world.reset = () => reset(world);
  reset(world);
  return world;
}

function freshState() {
  return {
    score: 0,
    best: 0,
    lives: PLAYER.lives,
    wave: 1,
    sporesEaten: 0,
    sporesThisWave: 0,
    chainColour: null,
    chain: 0,
    fever: 0, // seconds of FEVER left
    player: {
      x: FIELD.width / 2,
      y: FIELD.height / 2 + 60,
      vx: 0,
      vy: 0,
      radius: PLAYER.radius,
      facing: 0,
      dashTime: 0,
      dashCooldown: 0,
      invuln: 0,
      moving: false,
    },
    spores: [],
    urchins: [],
    particles: [],
    floats: [],
    shake: 0,
    waveFlash: 0,
    grazedThisLife: 0,
    shattered: 0,
  };
}

function reset(world) {
  world.state = freshState();
  world.screen = SCREEN_TITLE;
  world.time = 0;
  for (let i = 0; i < SPORE.targetCount; i += 1) world.state.spores.push(makeSpore(world.rng));
  for (let i = 0; i < URCHIN.baseCount; i += 1) {
    world.state.urchins.push(makeUrchin(world.rng, 1, world.state.player));
  }
}

function addScore(world, points, x, y, label) {
  const st = world.state;
  st.score += points;
  if (st.score > st.best) st.best = st.score;
  if (label) st.floats.push(makeFloatText(x, y, label, PALETTE.text));
}

/** Start a run from the title screen. */
function startRun(world) {
  reset(world);
  world.screen = SCREEN_PLAY;
  if (world.audio) world.audio.start();
}

/** The wave rises: faster urchins, more of them, and a wave bonus. */
function waveUp(world) {
  const st = world.state;
  st.wave += 1;
  st.sporesThisWave = 0;
  st.waveFlash = 1.2;
  addScore(world, WAVE.waveBonus * st.wave, FIELD.width / 2, FIELD.height / 2 - 40, `WAVE ${st.wave}  +${WAVE.waveBonus * st.wave}`);
  const want = Math.min(URCHIN.baseCount + st.wave * URCHIN.countPerWave, URCHIN.maxCount);
  while (st.urchins.length < want) st.urchins.push(makeUrchin(world.rng, st.wave, st.player));
  if (world.audio) world.audio.waveUp();
}

/** Eat a spore: chain builds on the same colour, resets on a new one. */
function eatSpore(world, spore, dashing = false) {
  const st = world.state;
  spore.active = false;
  st.sporesEaten += 1;
  st.sporesThisWave += 1;
  if (st.chainColour === spore.colour) {
    st.chain = Math.min(st.chain + 1, CHAIN.max);
  } else {
    st.chainColour = spore.colour;
    st.chain = 1;
  }
  let points = SPORE.basePoints * st.chain;
  if (st.fever > 0) points *= CHAIN.feverMultiplier;
  if (dashing) points *= 2; // a dashing pickup pays double: risk, rewarded.
  const label = st.chain >= 3 ? `+${points}  x${st.chain}` : `+${points}`;
  addScore(world, points, spore.x, spore.y - 14, label);
  st.particles.push(...makeBurst(spore.x, spore.y, spore.colour, 10));
  if (world.audio) world.audio.pickup(st.chain);
  if (st.chain === CHAIN.max && st.fever <= 0) {
    st.fever = CHAIN.feverSeconds;
    st.floats.push(makeFloatText(FIELD.width / 2, FIELD.height / 2 - 80, 'FEVER!  ALL SPORES x2', PALETTE.amber));
    if (world.audio) world.audio.fever();
  }
  if (st.sporesThisWave >= WAVE.sporesPerWave) waveUp(world);
}

/** Touch an urchin while vulnerable: lose a life, briefly invulnerable. */
function hitUrchin(world, urchin) {
  const st = world.state;
  st.lives -= 1;
  st.player.invuln = PLAYER.hitInvuln;
  st.chain = 0;
  st.chainColour = null;
  st.shake = 0.45;
  st.particles.push(...makeBurst(st.player.x, st.player.y, PALETTE.danger, 22, 240));
  if (world.audio) world.audio.hit();
  if (st.lives <= 0) {
    world.screen = SCREEN_OVER;
    st.floats.length = 0; // no drifting score text over the final screen
    if (world.audio) world.audio.gameOver();
  }
}

/** Dash through an urchin: shatter it for a big bonus. */
function shatterUrchin(world, urchin) {
  const st = world.state;
  urchin.active = false;
  st.shattered += 1;
  addScore(world, URCHIN.shatterPoints, urchin.x, urchin.y - 16, `SHATTER +${URCHIN.shatterPoints}`);
  st.particles.push(...makeBurst(urchin.x, urchin.y, PALETTE.magenta, 20, 260));
  if (world.audio) world.audio.shatter();
}

/** One fixed step. `move` is a unit vector (or zero); `dash` starts a dash. */
export function stepWorld(world, dt, move, dash) {
  const st = world.state;
  let events = 0;
  world.time += dt;

  // The reef keeps breathing behind every screen.
  for (const k of world.kelp) k.phase += dt * k.sway * 0.4;
  for (const spore of world.ambient) updateSpore(spore, dt);
  world.ambient = world.ambient.filter((s) => s.active);
  while (world.ambient.length < 10) world.ambient.push(makeSpore(world.rng));

  if (world.screen === SCREEN_TITLE || world.screen === SCREEN_OVER) {
    // Ambient drift only; the run's own entities idle.
    for (const p of st.particles) updateParticle(p, dt);
    st.particles = st.particles.filter((p) => p.age < p.life);
    return events;
  }
  if (world.screen === SCREEN_PAUSE) return events;

  const p = st.player;
  if (st.fever > 0) st.fever -= dt;
  if (st.waveFlash > 0) st.waveFlash -= dt;
  if (st.shake > 0) st.shake -= dt;

  // --- dash ---
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (dash && p.dashCooldown <= 0 && p.dashTime <= 0 && (move.x !== 0 || move.y !== 0)) {
    p.dashTime = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.invuln = Math.max(p.invuln, PLAYER.dashInvuln);
    p.vx = move.x * PLAYER.dashSpeed;
    p.vy = move.y * PLAYER.dashSpeed;
    if (world.audio) world.audio.dash();
  }
  if (p.dashTime > 0) {
    p.dashTime -= dt;
  } else {
    p.vx = move.x * PLAYER.speed;
    p.vy = move.y * PLAYER.speed;
  }
  p.moving = move.x !== 0 || move.y !== 0;
  if (p.moving) p.facing = Math.atan2(move.y, move.x);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.min(FIELD.width - p.radius - 4, Math.max(p.radius + 4, p.x));
  p.y = Math.min(FIELD.height - p.radius - 4, Math.max(56 + p.radius, p.y));
  if (p.invuln > 0) p.invuln -= dt;

  // --- spores ---
  for (const spore of st.spores) updateSpore(spore, dt);
  st.spores = st.spores.filter((s) => s.active);
  while (st.spores.length < SPORE.targetCount) st.spores.push(makeSpore(world.rng));
  for (const spore of st.spores) {
    const d = Math.hypot(spore.x - p.x, spore.y - p.y);
    if (d < spore.radius + p.radius + 2) eatSpore(world, spore, p.dashTime > 0);
  }

  // --- urchins ---
  for (const urchin of st.urchins) updateUrchin(urchin, dt);
  st.urchins = st.urchins.filter((u) => u.active);
  for (const urchin of st.urchins) {
    const d = Math.hypot(urchin.x - p.x, urchin.y - p.y);
    const touch = urchin.radius + p.radius;
    if (d < touch) {
      if (p.dashTime > 0) {
        shatterUrchin(world, urchin);
      } else if (p.invuln <= 0) {
        hitUrchin(world, urchin);
        events |= EVENT_HIT;
        if (world.screen === SCREEN_OVER) events |= EVENT_OVER;
      }
    } else if (d < touch + URCHIN.grazeRing && !urchin.grazed && p.invuln <= 0) {
      // Graze: a near miss pays, once per urchin per pass.
      urchin.grazed = true;
      st.grazedThisLife += 1;
      addScore(world, URCHIN.grazePoints, p.x, p.y - 24, `GRAZE +${URCHIN.grazePoints}`);
      if (world.audio) world.audio.graze();
    } else if (d > touch + URCHIN.grazeRing + 60) {
      urchin.grazed = false; // far away again: the next pass can graze
    }
  }

  // --- particles and floating texts ---
  for (const part of st.particles) updateParticle(part, dt);
  st.particles = st.particles.filter((part) => part.age < part.life);
  for (const t of st.floats) updateFloatText(t, dt);
  st.floats = st.floats.filter((t) => t.age < t.life);

  return events;
}

/** Drive the state machine from input: title -> play -> pause -> over -> play. */
export function driveWorld(world, input) {
  if (input.mutePressed() && world.audio) world.audio.toggleMute();
  if (world.screen === SCREEN_TITLE) {
    if (input.startPressed()) startRun(world);
    return;
  }
  if (world.screen === SCREEN_PLAY) {
    if (input.pausePressed()) {
      world.screen = SCREEN_PAUSE;
      return;
    }
    const move = input.moveVector(world.state.player);
    stepWorld(world, STEP, move, input.dashPressed());
    return;
  }
  if (world.screen === SCREEN_PAUSE) {
    if (input.pausePressed() || input.startPressed()) world.screen = SCREEN_PLAY;
    return;
  }
  if (world.screen === SCREEN_OVER) {
    if (input.restartPressed() || input.startPressed()) startRun(world);
  }
}
