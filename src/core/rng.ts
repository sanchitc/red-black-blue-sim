// RNG that uses crypto.getRandomValues in browser, with a seedable PRNG for tests.
export type RNG = {
  float: () => number;     // [0,1)
  int: (max: number) => number; // [0, max) integer
};

function mulberry32(seed: number): () => number {
  return function() {
    let t = (seed += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRNG(seed?: string): RNG {
  if (seed) {
    // Convert seed string to 32-bit hash
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const gen = mulberry32(h >>> 0);
    return {
      float: () => gen(),
      int: (max: number) => Math.floor(gen() * max),
    };
  }

  // crypto-based RNG for production
  const getFloat = () => {
    const buffer = new Uint32Array(1);
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(buffer);
    } else if (typeof globalThis !== 'undefined' && (globalThis as any).crypto) {
      // Node crypto fallback for tests that don't pass a seed
      // (Vitest will usually pass a seed; but keep a fallback)
      const nodeCrypto = (globalThis as any).crypto || undefined;
      if (nodeCrypto?.getRandomValues) nodeCrypto.getRandomValues(buffer);
      else {
        // Last resort: Math.random (shouldn't happen in prod)
        return Math.random();
      }
    } else {
      return Math.random();
    }
    return buffer[0] / 4294967296;
  };

  return {
    float: getFloat,
    int: (max: number) => Math.floor(getFloat() * max),
  };
}
