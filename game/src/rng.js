// Lumen Drift — seeded random numbers. Mulberry32: small, fast, and the same
// seed always deals the same reef, so a screenshot can be reproduced exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random helper bound to one stream: range, pick, chance. */
export function makeRng(seed) {
  const random = mulberry32(seed);
  return {
    next: random,
    range: (min, max) => min + random() * (max - min),
    int: (min, max) => Math.floor(min + random() * (max - min + 1)),
    pick: (list) => list[Math.floor(random() * list.length)],
    chance: (p) => random() < p,
  };
}
