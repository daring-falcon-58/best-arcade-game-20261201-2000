// Lumen Drift — tuning constants. One place holds every number the game
// balances on, so a wave, a score or a speed is changed here, never in code.
export const FIELD = { width: 960, height: 640 };
export const STEP = 1 / 60;

// Player: Pip, the lumen-moth.
export const PLAYER = {
  radius: 14,
  speed: 340, // px/s, free 2D movement
  dashSpeed: 920, // px/s during a dash burst
  dashTime: 0.16, // seconds a dash lasts
  dashCooldown: 1.2, // seconds before the next dash
  dashInvuln: 0.35, // seconds of invulnerability a dash grants
  hitInvuln: 1.4, // seconds of invulnerability after losing a life
  lives: 3,
};

// Spores: the glowing dots Pip eats. Three colours; eating the same colour
// in a row builds the chain, a different colour resets it.
export const SPORE = {
  radius: 9,
  targetCount: 14, // spores kept on the field
  drift: 26, // px/s ambient drift
  lifetime: 14, // seconds before a stale spore fades and respawns
  basePoints: 10,
  colours: ['cyan', 'magenta', 'amber'],
};

// Void urchins: the spiked hazards. Touching one costs a life; dashing
// through one shatters it.
export const URCHIN = {
  radiusMin: 15,
  radiusMax: 22,
  baseSpeed: 42,
  speedPerWave: 6,
  baseCount: 2,
  countPerWave: 1,
  maxCount: 14,
  grazeRing: 34, // pass inside this ring (without touching) to graze
  grazePoints: 25,
  shatterPoints: 150,
};

// Waves: every SPORES_PER_WAVE spores eaten, the wave rises.
export const WAVE = {
  sporesPerWave: 20,
  waveBonus: 100, // points per wave number on wave-up
  urchinSpeedCap: 150,
};

// Chain: same-colour pickups in a row. Max chain triggers FEVER.
export const CHAIN = {
  max: 5,
  feverSeconds: 10,
  feverMultiplier: 2,
};

// Palette: deep indigo reef, neon spores, dark-violet urchins.
export const PALETTE = {
  bgTop: '#0a0e27',
  bgBottom: '#141b3d',
  kelp: '#0d2b33',
  kelpHi: '#12424a',
  cyan: '#35f0ff',
  magenta: '#ff4fd8',
  amber: '#ffc44d',
  urchin: '#2a1b4a',
  urchinSpike: '#ff4fd8',
  player: '#fff6c9',
  playerGlow: '#ffd94d',
  text: '#eaf6ff',
  dim: '#8fa3c7',
  danger: '#ff5d73',
};

export const SPORE_COLOUR = {
  cyan: PALETTE.cyan,
  magenta: PALETTE.magenta,
  amber: PALETTE.amber,
};
