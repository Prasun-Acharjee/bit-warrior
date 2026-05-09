// src/engine/random.ts

export interface Random {
  next(): number;                                  // [0, 1)
  intRange(minInclusive: number, maxExclusive: number): number;
  pickWeighted(weights: number[]): number;         // returns index
  shuffle<T>(arr: T[]): T[];                       // returns a NEW shuffled array
}

export function mulberry32(seed: number): Random {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    intRange(min, max) {
      return Math.floor(next() * (max - min)) + min;
    },
    pickWeighted(weights) {
      const total = weights.reduce((s, w) => s + w, 0);
      let r = next() * total;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i]!;
        if (r < 0) return i;
      }
      return weights.length - 1;
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      return a;
    },
  };
}

export function mathRandom(): Random {
  return {
    next: () => Math.random(),
    intRange(min, max) {
      return Math.floor(Math.random() * (max - min)) + min;
    },
    pickWeighted(weights) {
      const total = weights.reduce((s, w) => s + w, 0);
      let r = Math.random() * total;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i]!;
        if (r < 0) return i;
      }
      return weights.length - 1;
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      return a;
    },
  };
}
