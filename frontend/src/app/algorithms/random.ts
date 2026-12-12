/** Random source returning a float in [0, 1); injectable so that tests are deterministic. */
export type Random = () => number;

/** Mulberry32: tiny seeded PRNG, good enough for reproducible demo arrays. */
export function seededRandom(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInt(min: number, max: number, random: Random = Math.random): number {
  return min + Math.floor(random() * (max - min + 1));
}

/** Array of `size` integers in [min, max] (defaults match the back-end limits: 1..1000). */
export function randomArray(size: number, random: Random = Math.random, min = 1, max = 1000): number[] {
  return Array.from({ length: size }, () => randomInt(min, max, random));
}
