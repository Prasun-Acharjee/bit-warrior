import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fxBus, type FXEvent } from '../../src/render/fxBus';

beforeEach(() => {
  // Reset any leftover subscribers from previous tests.
  fxBus._reset();
});

describe('fxBus', () => {
  it('emits events to subscribers', () => {
    const seen: FXEvent[] = [];
    const unsub = fxBus.subscribe(e => seen.push(e));
    fxBus.emit({ type: 'screenShake', intensity: 1, durationMs: 200 });
    expect(seen).toHaveLength(1);
    expect(seen[0]?.type).toBe('screenShake');
    unsub();
  });

  it('unsubscribe stops further deliveries', () => {
    const fn = vi.fn();
    const unsub = fxBus.subscribe(fn);
    fxBus.emit({ type: 'screenShake', intensity: 1, durationMs: 100 });
    unsub();
    fxBus.emit({ type: 'screenShake', intensity: 2, durationMs: 100 });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('multiple subscribers each receive every event', () => {
    const a = vi.fn();
    const b = vi.fn();
    const ua = fxBus.subscribe(a);
    const ub = fxBus.subscribe(b);
    fxBus.emit({ type: 'spriteState', spriteId: 'warrior', state: 'attack' });
    expect(a).toHaveBeenCalledOnce();
    expect(b).toHaveBeenCalledOnce();
    ua(); ub();
  });

  it('an exception in one subscriber does not prevent others from running', () => {
    const ok = vi.fn();
    fxBus.subscribe(() => { throw new Error('boom'); });
    fxBus.subscribe(ok);
    expect(() => fxBus.emit({
      type: 'damage', spriteId: 'enemy', amount: 6,
    })).not.toThrow();
    expect(ok).toHaveBeenCalledOnce();
  });
});
