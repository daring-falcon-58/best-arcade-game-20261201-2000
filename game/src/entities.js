// Lumen Drift — entities: spores, urchins, particles, floating score texts.
// Factories build them, updaters move them; the world decides when they spawn
// and die, this file decides how each one behaves.
import { FIELD, SPORE, URCHIN, WAVE, SPORE_COLOUR } from './config.js';

export const KIND_SPORE = 'spore';
export const KIND_URCHIN = 'urchin';

/** A glowing spore, drifting slowly with a gentle bob. */
export function makeSpore(rng, colour = null) {
  const c = colour ?? rng.pick(SPORE.colours);
  return {
    kind: KIND_SPORE,
    colour: c,
    x: rng.range(40, FIELD.width - 40),
    y: rng.range(70, FIELD.height - 60),
    vx: rng.range(-SPORE.drift, SPORE.drift),
    vy: rng.range(-SPORE.drift * 0.6, SPORE.drift),
    radius: SPORE.radius,
    age: 0,
    life: SPORE.lifetime * rng.range(0.8, 1.2),
    phase: rng.range(0, Math.PI * 2),
    active: true,
  };
}

export function updateSpore(spore, dt) {
  spore.age += dt;
  spore.phase += dt * 2;
  spore.x += spore.vx * dt + Math.sin(spore.phase) * 8 * dt;
  spore.y += spore.vy * dt + Math.cos(spore.phase * 0.8) * 6 * dt;
  if (spore.x < 20) spore.x = 20;
  if (spore.x > FIELD.width - 20) spore.x = FIELD.width - 20;
  if (spore.y < 60) spore.y = 60;
  if (spore.y > FIELD.height - 20) spore.y = FIELD.height - 20;
  if (spore.age > spore.life) spore.active = false; // stale: fades, world respawns
}

/** A void urchin: a dark spiked orb drifting across the reef. */
export function makeUrchin(rng, wave, player) {
  // Spawn at an edge, away from the player, so nothing appears on top of Pip.
  let x = 0;
  let y = 0;
  for (let tries = 0; tries < 12; tries += 1) {
    const edge = rng.int(0, 3);
    if (edge === 0) { x = rng.range(30, FIELD.width - 30); y = 30; }
    if (edge === 1) { x = rng.range(30, FIELD.width - 30); y = FIELD.height - 30; }
    if (edge === 2) { x = 30; y = rng.range(80, FIELD.height - 30); }
    if (edge === 3) { x = FIELD.width - 30; y = rng.range(80, FIELD.height - 30); }
    if (Math.hypot(x - player.x, y - player.y) > 240) break;
  }
  const angle = rng.range(0, Math.PI * 2);
  const speed = Math.min(
    URCHIN.baseSpeed + wave * URCHIN.speedPerWave,
    WAVE.urchinSpeedCap,
  );
  return {
    kind: KIND_URCHIN,
    x,
    y,
    vx: Math.cos(angle) * speed * rng.range(0.7, 1.2),
    vy: Math.sin(angle) * speed * rng.range(0.7, 1.2),
    radius: rng.range(URCHIN.radiusMin, URCHIN.radiusMax),
    phase: rng.range(0, Math.PI * 2),
    pulse: rng.range(0.8, 1.4),
    grazed: false, // one graze bonus per urchin per pass
    active: true,
  };
}

export function updateUrchin(urchin, dt) {
  urchin.phase += dt * urchin.pulse;
  urchin.x += urchin.vx * dt;
  urchin.y += urchin.vy * dt;
  // Bounce softly off the walls, staying inside the reef.
  if (urchin.x < urchin.radius + 8) { urchin.x = urchin.radius + 8; urchin.vx = Math.abs(urchin.vx); }
  if (urchin.x > FIELD.width - urchin.radius - 8) { urchin.x = FIELD.width - urchin.radius - 8; urchin.vx = -Math.abs(urchin.vx); }
  if (urchin.y < 56 + urchin.radius) { urchin.y = 56 + urchin.radius; urchin.vy = Math.abs(urchin.vy); }
  if (urchin.y > FIELD.height - urchin.radius - 8) { urchin.y = FIELD.height - urchin.radius - 8; urchin.vy = -Math.abs(urchin.vy); }
}

/** A burst of sparks: collect pops, shatters, hits. */
export function makeBurst(x, y, colour, count, speed = 160) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const v = speed * (0.4 + Math.random() * 0.8);
    parts.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.45 + Math.random() * 0.3,
      age: 0,
      size: 2 + Math.random() * 3,
      colour,
    });
  }
  return parts;
}

export function updateParticle(p, dt) {
  p.age += dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vx *= 1 - 2.2 * dt;
  p.vy *= 1 - 2.2 * dt;
}

/** Floating score text: "+30", "GRAZE +25", "SHATTER +150". */
export function makeFloatText(x, y, text, colour) {
  return { x, y, text, colour, age: 0, life: 1.0 };
}

export function updateFloatText(t, dt) {
  t.age += dt;
  t.y -= 34 * dt;
}

export { SPORE_COLOUR };
