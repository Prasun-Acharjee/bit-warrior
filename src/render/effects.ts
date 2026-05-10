// src/render/effects.ts
import { ParticlePool } from './particles';
import { getCenterPx } from './coords';

// --- Particle spawners ---

export function spawnDamageNumber(
  pool: ParticlePool,
  spriteId: string,
  amount: number,
): void {
  const center = getCenterPx(spriteId);
  if (!center) return;
  pool.spawn({
    x: center.x,
    y: center.y - 20,
    vx: 0,
    vy: -60,        // float up; gravity will slow & reverse it
    life: 900,
    kind: 'damage',
    text: String(amount),
  });
}

export function spawnBitStream(
  pool: ParticlePool,
  fromId: string,
  toId: string,
  chars: '0' | '1' | 'mixed',
): void {
  const from = getCenterPx(fromId);
  const to = getCenterPx(toId);
  if (!from || !to) return;

  const COUNT = 12;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const dirX = dx / Math.max(dist, 1);
  const dirY = dy / Math.max(dist, 1);
  const speed = dist / 0.4; // arrive in ~400ms

  for (let i = 0; i < COUNT; i++) {
    const t = i / COUNT;
    const x = from.x + dx * t * 0.2;       // start near origin, staggered
    const y = from.y + dy * t * 0.2;
    const wobble = (Math.random() - 0.5) * 30;
    const ch =
      chars === 'mixed' ? (Math.random() < 0.5 ? '0' : '1') :
      chars === '0'     ? '0' : '1';
    pool.spawn({
      x, y,
      vx: dirX * speed + (Math.random() - 0.5) * 30,
      vy: dirY * speed + wobble,
      life: 400 + i * 20,
      kind: 'bit',
      text: ch,
    });
  }
}

export function spawnXorRing(pool: ParticlePool, spriteId: string): void {
  const center = getCenterPx(spriteId);
  if (!center) return;
  pool.spawn({
    x: center.x,
    y: center.y,
    vx: 0,
    vy: 0,
    life: 600,
    kind: 'ring',
    radius: 5,
  });
}

// --- Screen shake (pure data; the canvas applies the offset to a CSS transform) ---

export interface ScreenShakeState {
  /** Current effective intensity, falls 1 → 0 across the duration. */
  intensity: number;
  /** Intensity at start; used to compute linear falloff. */
  initialIntensity: number;
  durationMs: number;
  elapsedMs: number;
}

export const initialScreenShake: ScreenShakeState = {
  intensity: 0,
  initialIntensity: 0,
  durationMs: 0,
  elapsedMs: 0,
};

export function startScreenShake(intensity: number, durationMs: number): ScreenShakeState {
  return { intensity, initialIntensity: intensity, durationMs, elapsedMs: 0 };
}

export function applyScreenShake(
  state: ScreenShakeState,
  dtMs: number,
): ScreenShakeState {
  if (state.initialIntensity === 0 || state.durationMs === 0) {
    return initialScreenShake;
  }
  const elapsed = state.elapsedMs + dtMs;
  if (elapsed >= state.durationMs) {
    return initialScreenShake;
  }
  const remaining = 1 - elapsed / state.durationMs;
  return {
    intensity: state.initialIntensity * remaining,
    initialIntensity: state.initialIntensity,
    durationMs: state.durationMs,
    elapsedMs: elapsed,
  };
}
