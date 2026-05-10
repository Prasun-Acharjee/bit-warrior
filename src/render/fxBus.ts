// src/render/fxBus.ts

export type FXEvent =
  | { type: 'damage'; spriteId: string; amount: number; isCrit?: boolean }
  | { type: 'bitStream'; from: string; to: string; chars: '0' | '1' | 'mixed' }
  | { type: 'xorBlast'; spriteId: string }
  | { type: 'screenShake'; intensity: number; durationMs: number }
  | { type: 'spriteState'; spriteId: string; state: 'idle' | 'attack' | 'hurt' | 'die' };

type Subscriber = (event: FXEvent) => void;

const subscribers = new Set<Subscriber>();

export const fxBus = {
  subscribe(fn: Subscriber): () => void {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  },

  emit(event: FXEvent): void {
    // Snapshot to prevent mutation-during-iteration if a handler unsubscribes.
    for (const fn of [...subscribers]) {
      try {
        fn(event);
      } catch (err) {
        // Don't let one bad subscriber break the bus. Surface in dev.
        if (typeof console !== 'undefined') {
          console.error('[fxBus] subscriber threw:', err);
        }
      }
    }
  },

  /** @internal — for tests only. */
  _reset(): void {
    subscribers.clear();
  },
};
