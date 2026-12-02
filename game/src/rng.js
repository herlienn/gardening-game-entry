// Seeded random numbers for Sprout & Season. Every random choice in the
// game (rain days, butterflies, sparkles) comes from one of these, so a
// fixed seed replays the same garden every time.

/** Mulberry32: a small deterministic generator. `seed` is any integer. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick an integer in [min, max] from a generator. */
export function pickInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one element of an array from a generator. */
export function pickOne(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
